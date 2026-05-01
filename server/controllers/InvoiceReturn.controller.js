//File: server/controllers/InvoiceReturn.controller.js
//with RETURN INVOICE LOCKDOWN
const {
  sequelize,
  InvoiceReturnHeader,
  InvoiceReturnDetail,
  InvoiceHeader,
} = require("../models");

// Helper to build company filter based on role
const getCompanyFilter = (req) => {
  if (req.user.role === "ADMIN") {
    return {};
  }
  return { companyId: req.user.companyId };
};

exports.createReturnInvoice = async (req, res) => {
  const t = await sequelize.transaction();

  try {
    const { header, details } = req.body;

    // DEBUG: See what data is coming from frontend
    console.log("=== CREATE RETURN DEBUG ===");
    console.log("Header:", JSON.stringify(header, null, 2));
    console.log("Details:", JSON.stringify(details, null, 2));

    // Load original invoice
    const originalInvoice = await InvoiceHeader.findByPk(header.InvoiceId, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });

    if (!originalInvoice) {
      throw new Error("Original invoice not found");
    }

    // Create return header
    const returnHeader = await InvoiceReturnHeader.create(
      {
        companyId: req.user.companyId,
        ReceiptId: `RET-${originalInvoice.ReceiptId}`,
        CustomerId: originalInvoice.CustomerId,
        OrigInvoiceId: originalInvoice.InvoiceId,
        CustName: originalInvoice.CustName,
        CustAccount: originalInvoice.CustAccount,
        VATNo: originalInvoice.VATNo,
        CRNo: originalInvoice.CRNo,
        City: originalInvoice.City,
        Region: originalInvoice.Region,
        Street: originalInvoice.Street,
        PostalCode: originalInvoice.PostalCode,
        BuildingNo: originalInvoice.BuildingNo,
        AdditionNo: originalInvoice.AdditionNo,
        Phone: originalInvoice.Phone,
        ContactName: originalInvoice.ContactName,
        InvoiceDate: new Date(),
        CreatedByUserId: req.user.id,
        UpdatedByUserId: req.user.id,
      },
      { transaction: t }
    );

    // Calculate totals from details
    let subTotal = 0;

    for (const line of details) {
      const qty = Number(line.Qty);
      const price = Number(line.UnitPrice);
      const discount = Number(line.DiscountAmount || 0);

      const lineTotal = (qty * price) - discount;
      subTotal += lineTotal;

      await InvoiceReturnDetail.create(
        {
          InvoiceId: returnHeader.InvoiceId,
          ProductId: line.ProductId,
          Qty: qty,
          Unit: line.Unit,
          Packing: line.Packing,
          DeliveryTime: line.DeliveryTime,
          UnitPrice: price,
          DiscountAmount: discount,
        },
        { transaction: t }
      );
    }

    // Calculate tax and total
    const VAT_RATE = 0.15;
    const taxAmount = subTotal * VAT_RATE;
    const returnTotal = subTotal + taxAmount;

    console.log("Calculated - SubTotal:", subTotal);
    console.log("Calculated - TaxAmount:", taxAmount);
    console.log("Calculated - TotalAmount:", returnTotal);

    // UPDATE return header with calculated totals
    await returnHeader.update(
      {
        SubTotal: subTotal,
        TaxAmount: taxAmount,
        TotalAmount: returnTotal,
        PaidAmount: 0,
        BalanceAmount: 0,
      },
      { transaction: t }
    );

    // Update original invoice
    const oldSubTotal = Number(originalInvoice.SubTotal || 0);
    const oldTax = Number(originalInvoice.TaxAmount || 0);
    const oldTotal = Number(originalInvoice.TotalAmount || 0);
    const paid = Number(originalInvoice.PaidAmount || 0);

    let newSubTotal = oldSubTotal - subTotal;
    let newTax = oldTax - taxAmount;
    let newTotal = oldTotal - returnTotal;

    if (newSubTotal < 0) newSubTotal = 0;
    if (newTax < 0) newTax = 0;
    if (newTotal < 0) newTotal = 0;

    let newBalance = newTotal - paid;
    if (newBalance < 0) newBalance = 0;

    let status = "Open";
    if (paid === 0 && newBalance > 0) status = "Open";
    else if (newBalance > 0) status = "Partial";
    else status = "Paid";

    await originalInvoice.update(
      {
        SubTotal: newSubTotal,
        TaxAmount: newTax,
        TotalAmount: newTotal,
        BalanceAmount: newBalance,
        PaymentStatus: status,
        UpdatedByUserId: req.user.id,
        UpdatedDate: new Date(),
      },
      { transaction: t }
    );

    await t.commit();

    res.status(201).json({
      success: true,
      InvoiceId: returnHeader.InvoiceId,
    });
  } catch (err) {
    await t.rollback();
    console.error("RETURN INVOICE ERROR:", err);
    res.status(500).json({
      message: "Failed to save return invoice",
      error: err.message,
    });
  }
};

exports.getReturnsByInvoiceId = async (req, res) => {
  try {
    const { invoiceId } = req.params;

    const returns = await InvoiceReturnHeader.findAll({
      where: {
        OrigInvoiceId: invoiceId,
        ...getCompanyFilter(req),
      },
      order: [["InvoiceId", "DESC"]],
    });

    res.json(returns);
  } catch (err) {
    console.error("GET RETURNS ERROR:", err);
    res.status(500).json({
      message: "Failed to load return invoices",
      error: err.message,
    });
  }
};

exports.getReturnInvoiceById = async (req, res) => {
  try {
    const returnInvoice = await InvoiceReturnHeader.findOne({
      where: {
        InvoiceId: req.params.id,
        ...getCompanyFilter(req),
      },
      include: [
        {
          model: InvoiceReturnDetail,
          as: "InvoiceDetails",
          include: [
            {
              model: require("../models").Product,
              as: "ProductInfo",
              attributes: ["Name"],
            },
          ],
        },
      ],
      order: [
        [
          { model: InvoiceReturnDetail, as: "InvoiceDetails" },
          "InvoiceLineId",
          "ASC",
        ],
      ],
    });

    if (!returnInvoice) {
      return res.status(404).json({ message: "Return invoice not found" });
    }

    // 🔹 FLATTEN PRODUCT NAME
    const data = returnInvoice.toJSON();

    data.InvoiceDetails = data.InvoiceDetails.map((item) => ({
      ...item,
      ProductName: item.ProductInfo?.Name || item.ProductId,
    }));

    res.json(data);
  } catch (err) {
    console.error("GET RETURN INVOICE ERROR:", err);
    res.status(500).json({
      message: "Failed to load return invoice",
      error: err.message,
    });
  }
};

// GET total return invoices for current company
exports.getReturnsCount = async (req, res) => {
  try {
    const count = await InvoiceReturnHeader.count({
      where: getCompanyFilter(req),
    });

    res.json({ count }); // return { count: X }
  } catch (err) {
    console.error("GET RETURNS COUNT ERROR:", err);
    res.status(500).json({ count: 0 });
  }
};
