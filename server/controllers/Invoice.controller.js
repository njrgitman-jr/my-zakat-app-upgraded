//server/controllers/Invoice.controller.js
//with INVOICE LOCKDOWN

const {
  InvoiceHeader,
  InvoiceDetail,
  CustomerInfo,
  sequelize,
} = require("../models");

// Helper to build company filter based on role
const getCompanyFilter = (req) => {
  if (req.user.role === "ADMIN") {
    return {};
  }
  return { companyId: req.user.companyId };
};

exports.getAllInvoices = async (req, res) => {
  const data = await InvoiceHeader.findAll({
    where: getCompanyFilter(req),
    order: [["InvoiceId", "DESC"]],
  });

  res.json(data);
};

exports.getInvoiceById = async (req, res) => {
  try {
    const invoice = await InvoiceHeader.findOne({
      where: {
        InvoiceId: req.params.id,
        ...getCompanyFilter(req),
      },
      include: [
        {
          model: InvoiceDetail,
          as: "InvoiceDetails",
          include: [
            {
              model: require("../models").Product,
              as: "ProductInfo",
            },
          ],
        },
      ],
      order: [
        [
          { model: InvoiceDetail, as: "InvoiceDetails" },
          "InvoiceLineId",
          "ASC",
        ],
      ],
    });

    if (!invoice) return res.status(404).json({ message: "Invoice not found" });

    const invoiceData = invoice.toJSON();

    // Map frontend-friendly dates
    invoiceData.CreatedAt = invoiceData.CreatedDate;
    invoiceData.UpdatedAt = invoiceData.UpdatedDate;

    // Map ProductName from ProductInfo
    invoiceData.InvoiceDetails = invoiceData.InvoiceDetails.map((line) => ({
      ...line,
      ProductName: line.ProductInfo?.Name || "", // 🔹 correct mapping
    }));

    res.json(invoiceData);
  } catch (err) {
    console.error(err);
    res.status(500).json(err);
  }
};

exports.createInvoice = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { header, details } = req.body;

    //for Auto/Manual
    const { getNextNumber } = require("../utils/numberGenerator");

    // Fetch company settings
    const companySettings = await require("../models/Settings.model").findByPk(
      req.user.companyId,
      { transaction: t }
    );

    let receiptNumber;

    // 🔹 Return invoice: always system controlled
    if (header.isReturnInvoice) {
      receiptNumber = await getNextNumber(
        "returnInvoice",
        req.user.companyId,
        t
      );
    } else {
      // Check auto/manual setting from company Settings
      if (companySettings.enableAutoInvoice) {
        receiptNumber = await getNextNumber("invoice", req.user.companyId, t);
      } else {
        // Manual input allowed
        if (!header.ReceiptId || header.ReceiptId.trim() === "") {
          throw new Error("Manual invoice number required");
        }

        receiptNumber = header.ReceiptId.trim();
      }
    }

    const savedHeader = await InvoiceHeader.create(
      {
        InvoiceDate: header.InvoiceDate,
        ReceiptId: receiptNumber,
        CustomerId: header.CustomerId,

        //  CUSTOMER SNAPSHOT (AUDIT SAFE)
        CustName: header.CustName,
        CustAccount: header.CustAccount,
        VATNo: header.VATNo,
        CRNo: header.CRNo,
        City: header.City,
        Region: header.Region,
        Street: header.Street,
        PostalCode: header.PostalCode,
        BuildingNo: header.BuildingNo,
        AdditionNo: header.AdditionNo,
        Phone: header.Phone,
        ContactName: header.ContactName,
        companyId: req.user.companyId,
        CreatedDate: new Date(),
        // ✅ AUDIT FIELDS
        CreatedByUserId: req.user.id,
        UpdatedByUserId: req.user.id,
      },
      { transaction: t }
    );

    // =============================
    // 2️⃣ INSERT DETAILS + CALCULATE
    // =============================

    let subTotal = 0;
    for (const line of details) {
      const discount = Number(line.DiscountAmount || 0);
      const qty = Number(line.Qty);
      const price = Number(line.UnitPrice);

      const lineTotal = qty * price - discount;

      subTotal += lineTotal;
      // Use ProductId instead of ProductCode
      await InvoiceDetail.create(
        {
          InvoiceId: savedHeader.InvoiceId,
          ProductId: line.ProductId,
          Qty: line.Qty,
          UnitPrice: line.UnitPrice,
          DiscountAmount: line.DiscountAmount || 0,
          Unit: line.Unit,
          Packing: line.Packing,
          DeliveryTime: line.DeliveryTime,
        },
        { transaction: t }
      );
    }

    // =============================
    // 3️⃣ TAX + TOTAL
    // =============================

    const VAT_RATE = 0.15; // change if needed
    const taxAmount = subTotal * VAT_RATE;
    const totalAmount = subTotal + taxAmount;

    // =============================
    // 4️⃣ UPDATE HEADER TOTALS
    // =============================

    await savedHeader.update(
      {
        SubTotal: subTotal,
        TaxAmount: taxAmount,
        TotalAmount: totalAmount,
        PaidAmount: 0,
        BalanceAmount: totalAmount,
        PaymentStatus: "Open",
      },
      { transaction: t }
    );

    await t.commit();
    res.json(savedHeader);
  } catch (err) {
    await t.rollback();
    console.error("CREATE INVOICE ERROR:", err);
    res.status(500).json({
      message: "Failed to save invoice",
      error: err.message,
    });
  }
};

exports.updateInvoice = async (req, res) => {
  const t = await sequelize.transaction();

  try {
    const invoiceId = req.params.id;
    const { header, details } = req.body;

    // =====================================================
    // 1️⃣ LOAD EXISTING INVOICE (CRITICAL)
    // =====================================================

    const existingInvoice = await InvoiceHeader.findOne({
      where: {
        InvoiceId: invoiceId,
        ...getCompanyFilter(req),
      },
      transaction: t,
      lock: t.LOCK.UPDATE, // 🔒 prevents race conditions
    });

    if (!existingInvoice) {
      await t.rollback();
      return res.status(404).json({ message: "Invoice not found" });
    }

    const alreadyPaid = Number(existingInvoice.PaidAmount || 0);

    // =====================================================
    // 2️⃣ UPDATE HEADER SNAPSHOT FIELDS ONLY
    // =====================================================

    header.UpdatedDate = new Date();

    await InvoiceHeader.update(header, {
      where: { InvoiceId: invoiceId },
      transaction: t,
    });

    // =====================================================
    // 3️⃣ DELETE OLD DETAILS
    // =====================================================

    await InvoiceDetail.destroy({
      where: { InvoiceId: invoiceId },
      transaction: t,
    });

    // =====================================================
    // 4️⃣ INSERT NEW DETAILS + CALCULATE SUBTOTAL
    // =====================================================

    let subTotal = 0;

    for (const line of details) {
      const qty = Number(line.Qty);
      const price = Number(line.UnitPrice);
      const discount = Number(line.DiscountAmount || 0);

      const lineTotal = qty * price - discount;

      subTotal += lineTotal;

      await InvoiceDetail.create(
        {
          InvoiceId: invoiceId,
          ProductId: line.ProductId,
          Qty: qty,
          UnitPrice: price,
          DiscountAmount: discount,
          Unit: line.Unit,
          Packing: line.Packing,
          DeliveryTime: line.DeliveryTime,
        },
        { transaction: t }
      );
    }

    // =====================================================
    // 5️⃣ TAX + TOTAL
    // =====================================================

    const VAT_RATE = 0.15; // adjust if needed

    const taxAmount = subTotal * VAT_RATE;
    const totalAmount = subTotal + taxAmount;

    // =====================================================
    // 6️⃣ RECOMPUTE BALANCE USING EXISTING PAYMENTS
    // =====================================================

    const newBalance = totalAmount - alreadyPaid;

    let status = "Open";

    if (alreadyPaid === 0) status = "Open";
    else if (newBalance > 0) status = "Partial";
    else status = "Paid";

    // =====================================================
    // 7️⃣ UPDATE TOTAL FIELDS ON HEADER
    // =====================================================

    await existingInvoice.update(
      {
        SubTotal: subTotal,
        TaxAmount: taxAmount,
        TotalAmount: totalAmount,
        BalanceAmount: newBalance,
        PaymentStatus: status,
      },
      { transaction: t }
    );

    // =====================================================
    // 8️⃣ COMMIT
    // =====================================================

    await t.commit();

    // =====================================================
    // 9️⃣ RETURN UPDATED INVOICE
    // =====================================================

    const updatedInvoice = await InvoiceHeader.findByPk(invoiceId, {
      include: { model: InvoiceDetail, as: "InvoiceDetails" },
    });

    res.json(updatedInvoice);
  } catch (err) {
    await t.rollback();
    console.error("UPDATE INVOICE ERROR:", err);
    res.status(500).json({
      message: "Failed to update invoice",
      error: err.message,
    });
  }
};

// DELETE invoice by ID (force cascade delete if requested)
exports.deleteInvoice = async (req, res) => {
  const invoiceId = req.params.id;
  const forceDelete = req.query.force === "true"; // 🔹 read force flag

  try {
    const invoice = await InvoiceHeader.findOne({
      where: {
        InvoiceId: invoiceId,
        ...getCompanyFilter(req),
      },

      include: [{ model: InvoiceDetail, as: "InvoiceDetails" }],
    });

    if (!invoice) return res.status(404).json({ message: "Invoice not found" });

    // If invoice has details and force not set, return warning
    if (invoice.InvoiceDetails.length > 0 && !forceDelete) {
      return res.status(400).json({
        message: `Invoice has ${invoice.InvoiceDetails.length} detail item(s). Are you sure you want to delete it?`,
      });
    }

    // Delete header (cascade deletes details)
    await InvoiceHeader.destroy({
      where: {
        InvoiceId: invoiceId,
        companyId: req.user.companyId,
      },
    });

    res.json({ message: "Invoice deleted successfully." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Delete failed", error: err.message });
  }
};


// server/controllers/Invoice.controller.js

// ⭐ ADD THIS NEW FUNCTION - at the end of the file, before the module.exports
exports.getInvoiceByQuotationNumber = async (req, res) => {
  try {
    const { quotationNo } = req.params;
    
    const invoice = await InvoiceHeader.findOne({
      where: {
        QuotationNumber: quotationNo,
        ...getCompanyFilter(req),
      },
      include: [
        {
          model: InvoiceDetail,
          as: "InvoiceDetails",
          include: [
            {
              model: require("../models").Product,
              as: "ProductInfo",
            },
          ],
        },
      ],
      order: [
        [
          { model: InvoiceDetail, as: "InvoiceDetails" },
          "InvoiceLineId",
          "ASC",
        ],
      ],
    });

    if (!invoice) {
      return res.status(404).json({ 
        success: false,
        message: `No invoice found for quotation number: ${quotationNo}` 
      });
    }

    const invoiceData = invoice.toJSON();
    invoiceData.CreatedAt = invoiceData.CreatedDate;
    invoiceData.UpdatedAt = invoiceData.UpdatedDate;

    invoiceData.InvoiceDetails = invoiceData.InvoiceDetails.map((line) => ({
      ...line,
      ProductName: line.ProductInfo?.Name || "",
    }));

    res.json({
      success: true,
      data: invoiceData
    });
  } catch (err) {
    console.error("GET INVOICE BY QUOTATION ERROR:", err);
    res.status(500).json({ 
      success: false,
      message: err.message 
    });
  }
};