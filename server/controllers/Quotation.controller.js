// server/controllers/Quotation.controller.js

const { sequelize, QuotationHeader, QuotationDetail } = require("../models");
const { getNextNumber } = require("../utils/numberGenerator");

exports.createQuotation = async (req, res) => {
  console.log("🔥 CREATE QUOTATION HIT");

  try {
    const data = req.body;

    console.log("Received data:", JSON.stringify(data, null, 2));

    // ✅ FIX: Generate quotation number using getNextNumber
    let quotationNo;
    try {
      // Start a transaction for number generation
      const transaction = await sequelize.transaction();

      try {
        // Get the next auto-generated numbe
        quotationNo = await getNextNumber(
          "quotation",
          req.user.companyId,
          transaction
        );

        // Commit the transaction to save the counter increment
        await transaction.commit();

        console.log("✅ Auto-generated quotation number:", quotationNo);
      } catch (genError) {
        await transaction.rollback();

        // If auto-numbering is disabled or fails, fallback to manual entry
        if (
          genError.message &&
          genError.message.includes("auto numbering is disabled")
        ) {
          console.log("Auto-numbering disabled, using manual number");
          if (!data.QuotationNo || data.QuotationNo === "") {
            throw new Error(
              "Quotation number is required when auto-numbering is disabled"
            );
          }
          quotationNo = data.QuotationNo;
        } else {
          throw genError;
        }
      }
    } catch (error) {
      console.error("❌ Number generation error:", error.message);
      return res.status(400).json({
        success: false,
        message: error.message,
        detail: "Please check settings configuration",
      });
    }

    // Get the date (already in YYYY-MM-DD from frontend)
    const quotationDate =
      data.QuotationDate || new Date().toISOString().split("T")[0];
    console.log("📅 Using date:", quotationDate);

    // Calculate totals
    let subTotal = 0;
    for (const item of data.details) {
      const qty = parseFloat(item.Qty) || 0;
      const price = parseFloat(item.UnitPrice) || 0;
      const discount = parseFloat(item.DiscountAmount) || 0;
      subTotal += qty * price - discount;
    }

    const taxAmount = subTotal * 0.15;
    const totalAmount = subTotal + taxAmount;

    // Start transaction for database operations
    const transaction = await sequelize.transaction();

    try {
      // Insert Header - Using simple string concatenation for maximum compatibility
      const headerSql = `
        INSERT INTO QuotationHeader (
          QuotationNo, QuotationDate, CustomerId, companyId, Status,
          CustName, CustAccount, VATNo, CRNo, City, Region, Street,
          PostalCode, BuildingNo, AdditionNo, Phone, ContactName,
          SubTotal, TaxAmount, TotalAmount, CreatedByUserId
        ) VALUES (
          N'${quotationNo.replace(/'/g, "''")}', 
          '${quotationDate}', 
          ${parseInt(data.CustomerId)}, 
          ${req.user.companyId}, 
          N'${(data.Status || "DRAFT").replace(/'/g, "''")}',
          ${data.CustName ? `N'${data.CustName.replace(/'/g, "''")}'` : "NULL"},
          ${
            data.CustAccount
              ? `N'${data.CustAccount.replace(/'/g, "''")}'`
              : "NULL"
          },
          ${data.VATNo ? `N'${data.VATNo.replace(/'/g, "''")}'` : "NULL"},
          ${data.CRNo ? `N'${data.CRNo.replace(/'/g, "''")}'` : "NULL"},
          ${data.City ? `N'${data.City.replace(/'/g, "''")}'` : "NULL"},
          ${data.Region ? `N'${data.Region.replace(/'/g, "''")}'` : "NULL"},
          ${data.Street ? `N'${data.Street.replace(/'/g, "''")}'` : "NULL"},
          ${
            data.PostalCode
              ? `N'${data.PostalCode.replace(/'/g, "''")}'`
              : "NULL"
          },
          ${
            data.BuildingNo
              ? `N'${data.BuildingNo.replace(/'/g, "''")}'`
              : "NULL"
          },
          ${
            data.AdditionNo
              ? `N'${data.AdditionNo.replace(/'/g, "''")}'`
              : "NULL"
          },
          ${data.Phone ? `N'${data.Phone.replace(/'/g, "''")}'` : "NULL"},
          ${
            data.ContactName
              ? `N'${data.ContactName.replace(/'/g, "''")}'`
              : "NULL"
          },
          ${subTotal}, ${taxAmount}, ${totalAmount}, 
          ${req.user.id}
        );
        SELECT SCOPE_IDENTITY() as QuotationId;
      `;

      console.log("Executing header insert...");
      const headerResult = await sequelize.query(headerSql, {
        transaction: transaction,
        type: sequelize.QueryTypes.SELECT,
      });

      const quotationId = headerResult[0].QuotationId;
      console.log("✅ Header created, ID:", quotationId);

      // Insert Details
      for (let i = 0; i < data.details.length; i++) {
        const item = data.details[i];

        const detailSql = `
          INSERT INTO QuotationDetail (
            QuotationId, ProductId, ProductName, Qty, UnitPrice, 
            DiscountAmount, Unit, Packing, DeliveryTime
          ) VALUES (
            ${quotationId},
            N'${String(item.ProductId).replace(/'/g, "''")}',
            ${
              item.ProductName
                ? `N'${item.ProductName.replace(/'/g, "''")}'`
                : "NULL"
            },
            ${parseFloat(item.Qty) || 0},
            ${parseFloat(item.UnitPrice) || 0},
            ${parseFloat(item.DiscountAmount) || 0},
            ${item.Unit ? `N'${item.Unit.replace(/'/g, "''")}'` : "NULL"},
            ${item.Packing ? `N'${item.Packing.replace(/'/g, "''")}'` : "NULL"},
            ${
              item.DeliveryTime
                ? `N'${item.DeliveryTime.replace(/'/g, "''")}'`
                : "NULL"
            }
          )
        `;

        await sequelize.query(detailSql, { transaction: transaction });
        console.log(`✅ Detail ${i + 1} created`);
      }

      // Commit transaction
      await transaction.commit();
      console.log("✅ Transaction committed successfully");

      res.status(200).json({
        success: true,
        message: "Quotation created successfully",
        data: { QuotationId: quotationId, QuotationNo: quotationNo },
      });
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  } catch (error) {
    console.error("❌ ERROR:", error.message);
    console.error("❌ Full error:", error);

    res.status(500).json({
      success: false,
      message: error.message,
      detail: error.original?.message || null,
    });
  }
};

// GET ALL QUOTATIONS
exports.getAllQuotations = async (req, res) => {
  try {
    const rows = await QuotationHeader.findAll({
      where: { companyId: req.user.companyId },
      order: [["QuotationId", "DESC"]],
    });
    res.json(rows);
  } catch (err) {
    console.error("GET QUOTATIONS ERROR:", err);
    res.status(500).json({ message: err.message });
  }
};

// server/controllers/Quotation.controller.js

exports.convertToInvoice = async (req, res) => {
  console.log("=== BACKEND CONVERT TO INVOICE ===");
  console.log("Request params:", req.params);
  console.log("Quotation ID from params:", req.params.quotationNo);
  console.log("User:", req.user);
  
  const t = await sequelize.transaction();
  try {
    const { InvoiceHeader, InvoiceDetail, CustomerInfo } = require("../models");
    
    // ✅ Use QuotationId from params (not quotationNo)
    const quotationId = req.params.quotationNo;
    
    console.log("Converting quotation ID:", quotationId);
    
    const quotation = await QuotationHeader.findByPk(quotationId, {
      include: [{ model: QuotationDetail, as: "QuotationDetails" }],
      transaction: t,
    });

    if (!quotation) {
      throw new Error(`Quotation with ID ${quotationId} not found`);
    }

    console.log("Found quotation:", quotation.QuotationNo);

    // ✅ Generate invoice number using settings
    const invoiceNo = await getNextNumber("invoice", req.user.companyId, t);

    console.log("Generated invoice number:", invoiceNo);

    // ✅ Create invoice with all required fields
    const invoice = await InvoiceHeader.create(
      {
        ReceiptId: invoiceNo,
        
        // ⭐ ADD THIS LINE - Store the quotation number in the invoice
        QuotationNumber: quotation.QuotationNo,   // ← ADD THIS LINE
        
        InvoiceDate: new Date().toISOString().split('T')[0],
        CustomerId: quotation.CustomerId,
        companyId: req.user.companyId,
        CreatedByUserId: req.user.id,
        UpdatedByUserId: req.user.id,
        CreatedDate: new Date(),
        
        // Copy customer snapshot from quotation
        CustName: quotation.CustName,
        CustAccount: quotation.CustAccount,
        VATNo: quotation.VATNo,
        CRNo: quotation.CRNo,
        City: quotation.City,
        Region: quotation.Region,
        Street: quotation.Street,
        PostalCode: quotation.PostalCode,
        BuildingNo: quotation.BuildingNo,
        AdditionNo: quotation.AdditionNo,
        Phone: quotation.Phone,
        ContactName: quotation.ContactName,
        
        // Set financial fields (will be updated after calculating)
        SubTotal: 0,
        TaxAmount: 0,
        TotalAmount: 0,
        PaidAmount: 0,
        BalanceAmount: 0,
        PaymentStatus: "Open",
      },
      { transaction: t }
    );

    console.log("Created invoice ID:", invoice.InvoiceId);

    // ⭐ ADD THIS SECTION - Update the Quotation with Invoice Number
    await quotation.update(
      {
        InvoiceNumber: invoiceNo   // ← Store the invoice number in the quotation
      },
      { transaction: t }
    );
    console.log("✅ Updated quotation with invoice number:", invoiceNo);

    // ✅ Create invoice details and calculate totals
    let subTotal = 0;
    for (let d of quotation.QuotationDetails) {
      const qty = parseFloat(d.Qty) || 0;
      const unitPrice = parseFloat(d.UnitPrice) || 0;
      const discount = parseFloat(d.DiscountAmount) || 0;
      const lineTotal = (qty * unitPrice) - discount;
      subTotal += lineTotal;
      
      await InvoiceDetail.create(
        {
          InvoiceId: invoice.InvoiceId,
          ProductId: d.ProductId,
          Qty: qty,
          UnitPrice: unitPrice,
          DiscountAmount: discount,
          Unit: d.Unit || "",
          Packing: d.Packing || "",
          DeliveryTime: d.DeliveryTime || "",
        },
        { transaction: t }
      );
    }

    // ✅ Calculate tax and total
    const VAT_RATE = 0.15;
    const taxAmount = subTotal * VAT_RATE;
    const totalAmount = subTotal + taxAmount;

    // ✅ Update invoice totals
    await invoice.update(
      {
        SubTotal: subTotal,
        TaxAmount: taxAmount,
        TotalAmount: totalAmount,
        BalanceAmount: totalAmount,
      },
      { transaction: t }
    );

    // ✅ Update customer type if it's a lead
    await CustomerInfo.update(
      { CustomerType: "CUSTOMER" },
      { where: { CustomerId: quotation.CustomerId }, transaction: t }
    );

    await t.commit();
    
    console.log("Conversion successful! Invoice:", invoice.ReceiptId);
    console.log("Quotation", quotation.QuotationNo, "now has invoice:", invoiceNo);
    
    res.json({ 
      success: true, 
      message: "Quotation converted to invoice successfully",
      invoiceId: invoice.InvoiceId,
      invoiceNo: invoice.ReceiptId,
      quotationNo: quotation.QuotationNo        // Add this to response
    });
  } catch (err) {
    await t.rollback();
    console.error("CONVERT TO INVOICE ERROR:", err);
    res.status(500).json({ 
      success: false,
      message: err.message,
      error: err.message 
    });
  }
};

// GET QUOTATION WITH DETAILS BY ID
exports.getQuotationWithDetails = async (req, res) => {
  try {
    const quotation = await QuotationHeader.findOne({
      where: {
        QuotationId: req.params.id,
        companyId: req.user.companyId,
      },
      include: [
        {
          model: QuotationDetail,
          as: "QuotationDetails",
        },
      ],
    });

    if (!quotation) {
      return res.status(404).json({ message: "Quotation not found" });
    }

    res.json({
      header: quotation,
      details: quotation.QuotationDetails || [],
    });
  } catch (err) {
    console.error("GET QUOTATION DETAILS ERROR:", err);
    res.status(500).json({ message: err.message });
  }
};
