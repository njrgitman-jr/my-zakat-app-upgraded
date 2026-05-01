//server/controllers/customerPaymentController.js

const {
  sequelize,
  CustomerPaymentHeader,
  CustomerPaymentDetail,
  CustomerPaymentAttachment,
  InvoiceHeader,
  CustomerInfo,
  InvoiceReturnHeader, // ⭐ ADD THIS LINE
} = require("../models");
const { getNextNumber } = require("../utils/numberGenerator");
// ==========================================
// CREATE CUSTOMER PAYMENT (ACCOUNTING SAFE)
// ==========================================
exports.createPayment = async (req, res) => {
  const t = await sequelize.transaction();

  try {
    const {
      PaymentNumber,
      CustomerId,
      PaymentDate,
      Amount,
      PaymentMethod,
      BankName,
      ChequeNumber,
      ReferenceNo,
      Notes,
      allocations,
      attachments, //   NEW
    } = req.body;
    // ===============================
    //   SMART PAYMENT VALIDATION
    // ===============================

    let finalBankName = null;
    let finalChequeNumber = null;
    let finalReference = null;

    if (PaymentMethod === "Cheque") {
      if (!BankName || !ChequeNumber) {
        return res.status(400).json({
          message:
            "Bank Name and Cheque Number are required for Cheque payments",
        });
      }

      finalBankName = BankName;
      finalChequeNumber = ChequeNumber;
    }

    if (PaymentMethod === "Bank Transfer") {
      if (!BankName) {
        return res.status(400).json({
          message: "Bank Name is required for Bank Transfer",
        });
      }

      finalBankName = BankName;
    }

    if (PaymentMethod === "Card") {
      if (!ReferenceNo) {
        return res.status(400).json({
          message: "Reference Number required for Card payment",
        });
      }

      finalReference = ReferenceNo;
    }
    //   ALWAYS FROM TOKEN
    const CompanyId = req.user.companyId;
    // ===============================
    // 🔢 AUTO PAYMENT NUMBER
    // ===============================
    const generatedPaymentNumber = await getNextNumber("payment", CompanyId, t);
    // ===============================
    // 1️⃣ CREATE PAYMENT HEADER
    // ===============================
    const header = await CustomerPaymentHeader.create(
      {
        PaymentNumber: generatedPaymentNumber,
        CustomerId,
        PaymentDate,
        Amount,
        PaymentMethod,

        //   USE VALIDATED VALUES (THIS IS THE FIX)
        BankName: finalBankName,
        ChequeNumber: finalChequeNumber,
        ReferenceNo: finalReference,

        Notes,
        CompanyId,
        Status: "Draft",
        CreatedByUserId: req.user.id,
        UpdatedByUserId: req.user.id,
      },
      { transaction: t }
    );

    // ===============================
    // 2️⃣ CREATE DETAILS + UPDATE INVOICES
    // ===============================
    if (allocations && allocations.length > 0) {
      for (const a of allocations) {
        if (!a.AppliedAmount || a.AppliedAmount <= 0) continue;

        await CustomerPaymentDetail.create(
          {
            PaymentId: header.PaymentId,
            InvoiceId: a.InvoiceId,
            AppliedAmount: a.AppliedAmount,
            CompanyId,

            CreatedByUserId: req.user.id,
            UpdatedByUserId: req.user.id,
          },
          { transaction: t }
        );
      }
    }
    // ===============================
    // 📎 SAVE ATTACHMENTS
    // ===============================
    if (attachments && attachments.length > 0) {
      for (const file of attachments) {
        await CustomerPaymentAttachment.create(
          {
            PaymentId: header.PaymentId,
            FileName: file.name,
            FileType: file.type,
            FileData: file.base64, //   BASE64 STRING
            CompanyId,
          },
          { transaction: t }
        );
      }
    }
    await t.commit();

    res.json({
      success: true,
      message: "Payment saved as draft",
      PaymentId: header.PaymentId,
    });
  } catch (err) {
    await t.rollback();
    console.error(err);

    res.status(500).json({
      success: false,
      message: err.message,
      stack: err.stack,
    });
  }
};

// ==========================================
// ✅ POST PAYMENT (APPLY ACCOUNTING)
// ==========================================
exports.postPayment = async (req, res) => {
  const t = await sequelize.transaction();

  try {
    const paymentId = req.params.id;
    console.log("USER:", req.user);
    const CompanyId = req.user.companyId;

    // =====================================================
    // 1️⃣ LOAD PAYMENT
    // =====================================================
    const payment = await CustomerPaymentHeader.findOne({
      where: { PaymentId: paymentId, CompanyId },
      include: [
        {
          model: CustomerPaymentDetail,
          as: "PaymentDetails",
        },
      ],
      transaction: t,
      lock: t.LOCK.UPDATE,
    });

    if (!payment) {
      await t.rollback();
      return res.status(404).json({ message: "Payment not found" });
    }

    // 🔒 PREVENT DOUBLE POSTING (EXPLICIT)
    if (payment.Status === "Posted") {
      await t.rollback();
      return res.status(400).json({
        message: "Payment is already posted",
      });
    }

    // 🔒 PREVENT POSTING REVERSED PAYMENT
    if (payment.Status === "Reversed") {
      await t.rollback();
      return res.status(400).json({
        message: "Cannot post a reversed payment",
      });
    }

    // 🔒 ONLY DRAFT CAN BE POSTED
    if (payment.Status !== "Draft") {
      await t.rollback();
      return res.status(400).json({
        message: "Only draft payments can be posted",
      });
    }

    if (!payment.PaymentDetails || payment.PaymentDetails.length === 0) {
      await t.rollback();
      return res.status(400).json({
        message: "Cannot post payment without allocations",
      });
    }

    // =====================================================
    // 2️⃣ APPLY TO INVOICES
    // =====================================================
    for (const d of payment.PaymentDetails) {
      const invoice = await InvoiceHeader.findOne({
        where: { InvoiceId: d.InvoiceId, CompanyId },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });

      if (!invoice) continue;

      const total = parseFloat(invoice.TotalAmount || 0);
      const currentPaid = parseFloat(invoice.PaidAmount || 0);

      const newPaid = currentPaid + parseFloat(d.AppliedAmount);
      const newBalance = total - newPaid;

      // 🔒 VALIDATION: prevent overpayment
      if (newPaid > total) {
        await t.rollback();
        return res.status(400).json({
          message: `Overpayment detected for invoice ${invoice.ReceiptId}`,
        });
      }

      let status = "Open";
      if (newBalance <= 0) status = "Paid";
      else if (newPaid > 0) status = "Partial";

      await invoice.update(
        {
          PaidAmount: newPaid,
          BalanceAmount: newBalance,
          PaymentStatus: status,
        },
        { transaction: t }
      );
    }

    // =====================================================
    // 3️⃣ MARK AS POSTED
    // =====================================================
    await payment.update(
      {
        Status: "Posted",
      },
      { transaction: t }
    );

    // ==========================
    // 2b️⃣ OPTIONAL: Create another GL entry for cash/bank
    // ==========================
    await sequelize.models.JournalEntry.create(
      {
        PaymentId: payment.PaymentId,
        CompanyId,
        EntryDate: new Date(),
        Account: `Cash/Bank`, // placeholder
        Debit: 0,
        Credit: parseFloat(payment.Amount),
        Notes: `Cash/Bank credit for payment ${payment.PaymentNumber}`,
        CreatedByUserId: req.user.id,
        UpdatedByUserId: req.user.id,
      },
      { transaction: t }
    );

    // =====================================================
    // 4️⃣ COMMIT
    // =====================================================
    await t.commit();

    res.json({
      success: true,
      message: "Payment posted successfully",
    });
  } catch (err) {
    await t.rollback();
    console.error("POST PAYMENT ERROR:", err);

    res.status(500).json({
      success: false,
      message: err.message,
      stack: err.stack,
    });
  }
};

// ==========================================
// GET UNPAID INVOICES FOR CUSTOMER
// ==========================================
// ==========================================
// GET UNPAID INVOICES FOR CUSTOMER
// ==========================================
exports.getCustomerUnpaidInvoices = async (req, res) => {
  try {
    const customerId = req.params.customerId;
    const { companyId, role } = req.user;

    console.log("=== GET UNPAID INVOICES DEBUG ===");
    console.log("Customer ID:", customerId);
    console.log("User Company ID:", companyId);
    console.log("User Role:", role);

    // Build where condition
    let whereCondition = { 
      CustomerId: customerId,
      companyId: companyId  // Always filter by companyId from logged-in user
    };
    
    // If admin, also include their company filter
    if (role === "ADMIN") {
      // Admin can see all companies, but still filter by the selected customer
      whereCondition = { CustomerId: customerId };
    }

    console.log("Where condition:", JSON.stringify(whereCondition));

    // Get all invoices for this customer
    const invoices = await InvoiceHeader.findAll({
      where: whereCondition,
      order: [["InvoiceDate", "ASC"]],
    });

    console.log(`Found ${invoices.length} invoices for customer ${customerId}`);

    const result = invoices.map((inv) => {
      // Calculate actual balance
      const total = parseFloat(inv.TotalAmount) || 0;
      const paid = parseFloat(inv.PaidAmount) || 0;
      
      // Use BalanceAmount if available, otherwise calculate
      let balance = parseFloat(inv.BalanceAmount);
      if (isNaN(balance) || balance === null || balance === 0) {
        balance = total - paid;
      }
      
      // Ensure balance is never negative
      balance = Math.max(0, balance);
      
      console.log(`Invoice ${inv.ReceiptId}: Total=${total}, Paid=${paid}, Balance=${balance}, Status=${inv.PaymentStatus}`);

      return {
        InvoiceId: inv.InvoiceId,
        InvoiceNumber: inv.ReceiptId,
        InvoiceDate: inv.InvoiceDate,
        InvoiceTotal: total,
        PaidAmount: paid,
        Balance: balance,
        PaymentStatus: inv.PaymentStatus,
      };
    });

    // Only show invoices with balance > 0
    const unpaid = result.filter((r) => r.Balance > 0);

    console.log(`Returning ${unpaid.length} unpaid invoices`);
    console.log("================================");

    res.json(unpaid);
  } catch (err) {
    console.error("Error loading customer invoices:", err);
    res.status(500).json({
      message: "Error loading customer invoices",
      error: err.message,
    });
  }
};

// ==========================================
// GET ALL PAYMENTS (FIXED 🔥)
// ==========================================
exports.getAllPayments = async (req, res) => {
  try {
    const { companyId, role } = req.user;

    //   ADMIN → NO FILTER
    //   USER → FILTER BY COMPANY
    const whereCondition = role === "ADMIN" ? {} : { CompanyId: companyId };

    const payments = await CustomerPaymentHeader.findAll({
      where: whereCondition, // 🔥 MAIN FIX
      include: [
        {
          model: CustomerPaymentDetail,
          as: "PaymentDetails",
          include: [
            {
              model: InvoiceHeader,
              as: "InvoiceHeader", // 🔥 MUST MATCH MODEL
              attributes: ["ReceiptId"],
            },
          ],
        },
        {
          model: CustomerPaymentAttachment,
          as: "Attachments",
        },
        {
          model: CustomerInfo,
          as: "Customer",
        },
      ],
      order: [["PaymentId", "DESC"]],
    });

    res.json(payments);
  } catch (err) {
    console.error("GET PAYMENTS ERROR:", err);
    res.status(500).json({
      message: "Error fetching payments",
    });
  }
};

// ==========================================
// GET SINGLE PAYMENT (FIXED 🔥)
// ==========================================
exports.getPaymentById = async (req, res) => {
  try {
    const { companyId, role } = req.user;

    //   ADMIN → can access any payment
    //   USER → restricted
    const whereCondition =
      role === "ADMIN"
        ? { PaymentId: req.params.id }
        : { PaymentId: req.params.id, CompanyId: companyId };

    const payment = await CustomerPaymentHeader.findOne({
      where: whereCondition,
      include: [
        {
          model: CustomerPaymentDetail,
          as: "PaymentDetails",
          include: [
            {
              model: InvoiceHeader,
              as: "InvoiceHeader",
              attributes: [
                "ReceiptId",
                "InvoiceDate",
                "TotalAmount",
                "PaidAmount",
                "BalanceAmount",
                "PaymentStatus",
              ],
            },
          ],
        },
        {
          model: CustomerPaymentAttachment,
          as: "Attachments",
        },
        {
          model: CustomerInfo,
          as: "Customer",
        },
      ],
    });

    if (!payment) {
      return res.status(404).json({ message: "Payment not found" });
    }

    res.json(payment);
  } catch (err) {
    console.error("GET PAYMENT ERROR:", err);
    res.status(500).json({
      message: "Error fetching payment",
    });
  }
};

// ==========================================
// 🔁 REVERSE PAYMENT (ACCOUNTING SAFE)
// ==========================================
exports.reversePayment = async (req, res) => {
  const t = await sequelize.transaction();

  try {
    const paymentId = req.params.id;
    const CompanyId = req.user.companyId;

    // =====================================================
    // 1️⃣ LOAD ORIGINAL PAYMENT
    // =====================================================
    const original = await CustomerPaymentHeader.findOne({
      where: { PaymentId: paymentId, CompanyId },
      include: [
        {
          model: CustomerPaymentDetail,
          as: "PaymentDetails",
        },
      ],
      transaction: t,
      lock: t.LOCK.UPDATE,
    });

    if (!original) {
      await t.rollback();
      return res.status(404).json({ message: "Payment not found" });
    }
    // 🔒 PREVENT REVERSING A REVERSAL ENTRY ITSELF
    if (original.ReversedPaymentId) {
      await t.rollback();
      return res.status(400).json({
        message: "This payment is already a reversal entry",
      });
    }
    // 🔒 ONLY POSTED PAYMENTS CAN BE REVERSED
    if (original.Status !== "Posted") {
      await t.rollback();
      return res.status(400).json({
        message: "Only posted payments can be reversed",
      });
    }
    // 🔒 PREVENT REVERSING SAME PAYMENT TWICE
    const existingReversal = await CustomerPaymentHeader.findOne({
      where: {
        ReversedPaymentId: original.PaymentId,
        CompanyId,
      },
      transaction: t,
    });

    if (existingReversal) {
      await t.rollback();
      return res.status(400).json({
        message: "Payment already reversed",
      });
    }
    // =====================================================
    // 2️⃣ CREATE REVERSAL HEADER
    // =====================================================
    const reversedHeader = await CustomerPaymentHeader.create(
      {
        PaymentNumber: `REV-${original.PaymentId}`,
        CustomerId: original.CustomerId,
        PaymentDate: new Date(),

        // 🔴 NEGATIVE AMOUNT
        Amount: -Math.abs(original.Amount),

        PaymentMethod: original.PaymentMethod,
        BankName: original.BankName,
        ChequeNumber: original.ChequeNumber,
        ReferenceNo: original.ReferenceNo,

        Notes: `Reversal of Payment ${original.PaymentId}`,

        CompanyId,
        Status: "Posted",
        ReversedPaymentId: original.PaymentId,

        // ✅ ADD AUDIT FIELDS
        CreatedByUserId: req.user.id,
        UpdatedByUserId: req.user.id,
      },
      { transaction: t }
    );

    // =====================================================
    // 3️⃣ REVERSE DETAILS + UPDATE INVOICES
    // =====================================================
    for (const d of original.PaymentDetails) {
      const reversedAmount = -Math.abs(d.AppliedAmount);

      // 🔹 CREATE NEGATIVE DETAIL
      await CustomerPaymentDetail.create(
        {
          PaymentId: reversedHeader.PaymentId,
          InvoiceId: d.InvoiceId,
          AppliedAmount: reversedAmount,
          CompanyId,

          // ✅ ADD AUDIT FIELDS
          CreatedByUserId: req.user.id,
          UpdatedByUserId: req.user.id,
        },
        { transaction: t }
      );

      // 🔹 UPDATE INVOICE
      const invoice = await InvoiceHeader.findOne({
        where: { InvoiceId: d.InvoiceId, CompanyId },
        transaction: t,
      });

      if (!invoice) continue;

      const total = parseFloat(invoice.TotalAmount || 0);
      const currentPaid = parseFloat(invoice.PaidAmount || 0);

      // 🔴 SUBTRACT PAYMENT
      const newPaid = currentPaid + reversedAmount;
      const newBalance = total - newPaid;

      let status = "Open";
      if (newPaid <= 0) status = "Open";
      else if (newBalance <= 0) status = "Paid";
      else status = "Partial";

      await invoice.update(
        {
          PaidAmount: newPaid,
          BalanceAmount: newBalance,
          PaymentStatus: status,
        },
        { transaction: t }
      );
    }

    // =====================================================
    // 3️⃣b REVERSE JOURNAL ENTRIES (EXACT LOCATION)
    // =====================================================

    // Load original journals
    const originalJournals = await sequelize.models.JournalEntry.findAll({
      where: { PaymentId: original.PaymentId, CompanyId },
      transaction: t,
    });
    // 🔒 ENSURE ORIGINAL JOURNALS EXIST
    if (!originalJournals || originalJournals.length === 0) {
      await t.rollback();
      return res.status(400).json({
        message: "No journal entries found for original payment",
      });
    }
    for (const j of originalJournals) {
      await sequelize.models.JournalEntry.create(
        {
          PaymentId: reversedHeader.PaymentId,
          CompanyId,
          EntryDate: new Date(),

          // SAME ACCOUNT
          Account: j.Account,

          // 🔁 FLIP DEBIT/CREDIT
          Debit: j.Credit,
          Credit: j.Debit,

          Notes: `Reversal of journal ${j.JournalId} for payment ${original.PaymentId}`,
          CreatedByUserId: req.user.id,
          UpdatedByUserId: req.user.id,
        },
        { transaction: t }
      );
    }

    // =====================================================
    // 4️⃣ MARK ORIGINAL AS REVERSED
    // =====================================================
    await original.update({ Status: "Reversed" }, { transaction: t });

    // =====================================================
    // 5️⃣ COMMIT
    // =====================================================
    await t.commit();

    res.json({
      success: true,
      message: "Payment reversed successfully",
      reversedPaymentId: reversedHeader.PaymentId,
    });
  } catch (err) {
    await t.rollback();
    console.error("REVERSE PAYMENT ERROR:", err);

    res.status(500).json({
      success: false,
      message: "Error reversing payment",
    });
  }
};

// ==========================================
// 📊 CUSTOMER STATEMENT WITH RUNNING BALANCE
// ==========================================
exports.getCustomerStatement = async (req, res) => {
  try {
    const customerId = req.params.customerId;
    const CompanyId = req.user.companyId;

    // ===============================
    // 1️⃣ LOAD INVOICES (DEBIT)
    // ===============================
    const invoices = await InvoiceHeader.findAll({
      where: { CustomerId: customerId, CompanyId },
    });

    const invoiceRows = invoices.map((inv) => ({
      Date: inv.InvoiceDate,
      Type: "Invoice",
      RefNo: inv.ReceiptId,
      Debit: parseFloat(inv.TotalAmount || 0),
      Credit: 0,
    }));

    // ===============================
    // 1b️⃣ LOAD RETURNS (CREDIT)
    // ===============================
    const returns = await InvoiceReturnHeader.findAll({
      where: { CustomerId: customerId, companyId: CompanyId },
    });

    const returnRows = returns.map((ret) => ({
      Date: ret.InvoiceDate,
      Type: "Return",
      RefNo: ret.ReceiptId,
      Debit: 0,
      Credit: parseFloat(ret.TotalAmount || 0),
    }));

    // ===============================
    // 2️⃣ LOAD PAYMENTS (CREDIT)
    // ===============================
    const payments = await CustomerPaymentHeader.findAll({
      where: { CustomerId: customerId, CompanyId },
    });

    const paymentRows = payments.map((p) => ({
      Date: p.PaymentDate,
      Type: p.Amount < 0 ? "Payment Reversal" : "Payment",
      RefNo: p.PaymentNumber,
      Debit: p.Amount < 0 ? Math.abs(p.Amount) : 0,
      Credit: p.Amount > 0 ? p.Amount : 0,
    }));

    // ===============================
    // 3️⃣ MERGE + SORT
    // ===============================
    const allRows = [...invoiceRows, ...returnRows, ...paymentRows].sort(
      (a, b) => new Date(a.Date) - new Date(b.Date)
    );

    // ===============================
    // 4️⃣ RUNNING BALANCE
    // ===============================
    let balance = 0;

    const statement = allRows.map((row) => {
      balance += row.Debit - row.Credit;

      return {
        ...row,
        Balance: balance,
      };
    });

    // ===============================
    // 5️⃣ RESPONSE
    // ===============================
    res.json({
      CustomerId: customerId,
      Statement: statement,
      FinalBalance: balance,
    });
  } catch (err) {
    console.error("STATEMENT ERROR:", err);
    res.status(500).json({
      message: "Error generating statement",
    });
  }
};
