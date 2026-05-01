//server/controllers/Report.controller.js

const { sequelize, InvoiceHeader, InvoiceDetail, CustomerPaymentHeader, QuotationHeader, CustomerInfo, Product } = require("../models");
const { QueryTypes, Op } = require("sequelize");

// Helper for company filter
const getCompanyFilter = (req) => {
  if (req.user.role === "ADMIN") return {};
  return { companyId: req.user.companyId };
};

// Helper for date filter
const getDateFilter = (startDate, endDate) => {
  if (startDate && endDate) {
    return { InvoiceDate: { [Op.between]: [startDate, endDate] } };
  }
  return {};
};

// ===================== DASHBOARD SUMMARY =====================
exports.getDashboardSummary = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const companyFilter = getCompanyFilter(req);
    const dateFilter = getDateFilter(startDate, endDate);
    
    // Create SEPARATE date filter for payments (uses PaymentDate field)
    let paymentDateFilter = {};
    if (startDate && endDate) {
      paymentDateFilter = { PaymentDate: { [Op.between]: [startDate, endDate] } };
    }
    
    // Run all queries in parallel using Promise.all
    const [revenueResult, paidResult, invoiceCount, customerCount, productCount, quotationCount, returnCount] = await Promise.all([
      // Total Revenue with date filter
      InvoiceHeader.sum('TotalAmount', { where: { ...companyFilter, ...dateFilter } }),
      // Total Paid from Payments with PAYMENT date filter (NOT invoice date filter)
      CustomerPaymentHeader.sum('Amount', { 
        where: { ...companyFilter, Status: 'Posted', Amount: { [Op.gt]: 0 }, ...paymentDateFilter }
      }),
      // Invoice Count with date filter
      InvoiceHeader.count({ where: { ...companyFilter, ...dateFilter } }),
      // Customer Count (no date filter - master data)
      CustomerInfo.count({ where: companyFilter }),
      // Product Count (no date filter - master data)
      Product.count({ where: companyFilter }),
      // Quotation Count with date filter
      QuotationHeader.count({ where: { ...companyFilter, ...dateFilter } }),
      // Return Count with date filter
      sequelize.models.InvoiceReturnHeader?.count({ where: { ...companyFilter, ...dateFilter } }) || Promise.resolve(0)
    ]);
    
    res.json({
      totalRevenue: revenueResult || 0,
      totalPaid: paidResult || 0,
      totalInvoices: invoiceCount || 0,
      totalCustomers: customerCount || 0,
      totalProducts: productCount || 0,
      totalQuotations: quotationCount || 0,
      totalReturns: returnCount || 0
    });
  } catch (err) {
    console.error("Dashboard summary error:", err);
    res.status(500).json({ error: err.message });
  }
};

// ===================== MONTHLY REVENUE TREND =====================
exports.getMonthlyRevenue = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const companyFilter = getCompanyFilter(req);
    
    let whereClause = { ...companyFilter };
    if (startDate && endDate) {
      whereClause.InvoiceDate = { [Op.between]: [startDate, endDate] };
    }
    
    const results = await InvoiceHeader.findAll({
      attributes: [
        [sequelize.fn('YEAR', sequelize.col('InvoiceDate')), 'year'],
        [sequelize.fn('MONTH', sequelize.col('InvoiceDate')), 'month'],
        [sequelize.fn('SUM', sequelize.col('TotalAmount')), 'revenue'],
        [sequelize.fn('COUNT', sequelize.col('InvoiceId')), 'invoiceCount']
      ],
      where: whereClause,
      group: [sequelize.fn('YEAR', sequelize.col('InvoiceDate')), sequelize.fn('MONTH', sequelize.col('InvoiceDate'))],
      order: [[sequelize.fn('YEAR', sequelize.col('InvoiceDate')), 'ASC'], [sequelize.fn('MONTH', sequelize.col('InvoiceDate')), 'ASC']],
      raw: true
    });
    
    const formatted = results.map(r => ({
      month: `${r.year}-${String(r.month).padStart(2, '0')}`,
      revenue: parseFloat(r.revenue) || 0,
      count: parseInt(r.invoiceCount) || 0
    }));
    
    res.json(formatted);
  } catch (err) {
    console.error("Monthly revenue error:", err);
    res.status(500).json({ error: err.message });
  }
};

// ===================== TOP CUSTOMERS =====================
exports.getTopCustomers = async (req, res) => {
  try {
    const { limit = 10, startDate, endDate } = req.query;
    const companyFilter = getCompanyFilter(req);
    
    let whereClause = { ...companyFilter, CustomerId: { [Op.not]: null } };
    if (startDate && endDate) {
      whereClause.InvoiceDate = { [Op.between]: [startDate, endDate] };
    }
    
    const results = await InvoiceHeader.findAll({
      attributes: [
        'CustomerId',
        'CustName',
        [sequelize.fn('SUM', sequelize.col('TotalAmount')), 'totalSpent'],
        [sequelize.fn('COUNT', sequelize.col('InvoiceId')), 'invoiceCount']
      ],
      where: whereClause,
      group: ['CustomerId', 'CustName'],
      order: [[sequelize.fn('SUM', sequelize.col('TotalAmount')), 'DESC']],
      limit: parseInt(limit),
      raw: true
    });
    
    res.json(results.map(r => ({
      customerId: r.CustomerId,
      name: r.CustName,
      totalSpent: parseFloat(r.totalSpent) || 0,
      invoiceCount: parseInt(r.invoiceCount) || 0
    })));
  } catch (err) {
    console.error("Top customers error:", err);
    res.status(500).json({ error: err.message });
  }
};

// ===================== TOP PRODUCTS =====================
exports.getTopProducts = async (req, res) => {
  try {
    const { limit = 10, startDate, endDate } = req.query;
    const companyFilter = getCompanyFilter(req);
    
    let invoiceWhere = { ...companyFilter };
    if (startDate && endDate) {
      invoiceWhere.InvoiceDate = { [Op.between]: [startDate, endDate] };
    }
    
    const results = await InvoiceDetail.findAll({
      attributes: [
        'ProductId',
        'ProductName',
        [sequelize.fn('SUM', sequelize.col('Qty')), 'totalQuantity'],
        [sequelize.fn('SUM', sequelize.literal('Qty * UnitPrice')), 'totalRevenue']
      ],
      include: [{
        model: InvoiceHeader,
        as: 'InvoiceHeader',
        attributes: [],
        where: invoiceWhere,
        required: true
      }],
      group: ['ProductId', 'ProductName'],
      order: [[sequelize.fn('SUM', sequelize.literal('Qty * UnitPrice')), 'DESC']],
      limit: parseInt(limit),
      raw: true
    });
    
    res.json(results.map(r => ({
      productId: r.ProductId,
      name: r.ProductName || r.ProductId,
      quantity: parseInt(r.totalQuantity) || 0,
      revenue: parseFloat(r.totalRevenue) || 0
    })));
  } catch (err) {
    console.error("Top products error:", err);
    res.status(500).json({ error: err.message });
  }
};

// ===================== PAYMENT METHODS SUMMARY =====================
exports.getPaymentMethodsSummary = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const companyFilter = getCompanyFilter(req);
    
    let whereClause = { ...companyFilter, Status: 'Posted', Amount: { [Op.gt]: 0 } };
    if (startDate && endDate) {
      whereClause.PaymentDate = { [Op.between]: [startDate, endDate] };
    }
    
    const results = await CustomerPaymentHeader.findAll({
      attributes: [
        'PaymentMethod',
        [sequelize.fn('SUM', sequelize.col('Amount')), 'totalAmount'],
        [sequelize.fn('COUNT', sequelize.col('PaymentId')), 'paymentCount']
      ],
      where: whereClause,
      group: ['PaymentMethod'],
      raw: true
    });
    
    res.json(results.map(r => ({
      method: r.PaymentMethod || 'Unknown',
      amount: parseFloat(r.totalAmount) || 0,
      count: parseInt(r.paymentCount) || 0
    })));
  } catch (err) {
    console.error("Payment methods error:", err);
    res.status(500).json({ error: err.message });
  }
};

// ===================== INVOICE STATUS SUMMARY =====================
exports.getInvoiceStatusSummary = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const companyFilter = getCompanyFilter(req);
    
    let whereClause = { ...companyFilter };
    if (startDate && endDate) {
      whereClause.InvoiceDate = { [Op.between]: [startDate, endDate] };
    }
    
    const results = await InvoiceHeader.findAll({
      attributes: [
        'PaymentStatus',
        [sequelize.fn('COUNT', sequelize.col('InvoiceId')), 'count'],
        [sequelize.fn('SUM', sequelize.col('TotalAmount')), 'totalAmount']
      ],
      where: whereClause,
      group: ['PaymentStatus'],
      raw: true
    });
    
    const statusMap = { Open: { count: 0, amount: 0 }, Partial: { count: 0, amount: 0 }, Paid: { count: 0, amount: 0 } };
    results.forEach(r => {
      if (statusMap[r.PaymentStatus]) {
        statusMap[r.PaymentStatus] = {
          count: parseInt(r.count) || 0,
          amount: parseFloat(r.totalAmount) || 0
        };
      }
    });
    
    // Also add a "Closed" status (same as Paid)
    statusMap.Closed = statusMap.Paid;
    
    res.json(statusMap);
  } catch (err) {
    console.error("Invoice status error:", err);
    res.status(500).json({ error: err.message });
  }
};

// ===================== RETURNS SUMMARY =====================
// ===================== RETURNS SUMMARY =====================
exports.getReturnsSummary = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const companyFilter = getCompanyFilter(req);
    
    // Build date filter for InvoiceReturnHeader
    let returnDateFilter = {};
    if (startDate && endDate) {
      returnDateFilter = { InvoiceDate: { [Op.between]: [startDate, endDate] } };
    }
    
    // Get returns from InvoiceReturnHeader table
    const returns = await sequelize.models.InvoiceReturnHeader.findAll({
      where: { ...companyFilter, ...returnDateFilter },
      attributes: ['InvoiceId', 'OrigInvoiceId', 'TotalAmount', 'ReceiptId', 'InvoiceDate', 'SubTotal', 'TaxAmount'],
      raw: true
    });
    
    console.log("Returns found:", returns.length);
    console.log("Returns data:", JSON.stringify(returns, null, 2));
    
    // Calculate total return amount from TotalAmount field
    let totalReturnAmount = 0;
    returns.forEach(ret => {
      const amount = parseFloat(ret.TotalAmount) || 0;
      totalReturnAmount += amount;
      console.log(`Return ${ret.InvoiceId}: TotalAmount = ${amount}`);
    });
    
    const totalReturns = returns.length;
    const invoicesWithReturns = [...new Set(returns.map(ret => ret.OrigInvoiceId).filter(id => id))];
    
    // Get total invoices count from InvoiceHeader with date filter
    let invoiceDateFilter = {};
    if (startDate && endDate) {
      invoiceDateFilter = { InvoiceDate: { [Op.between]: [startDate, endDate] } };
    }
    const totalInvoices = await InvoiceHeader.count({ where: { ...companyFilter, ...invoiceDateFilter } });
    
    // Calculate return rate
    const returnRate = totalInvoices > 0 ? (invoicesWithReturns.length / totalInvoices) * 100 : 0;
    
    res.json({
      totalReturns: totalReturns,
      totalReturnAmount: totalReturnAmount,
      invoicesWithReturns: invoicesWithReturns.length,
      returnRate: parseFloat(returnRate.toFixed(1)),
      returnsList: returns.slice(0, 50)
    });
    
  } catch (err) {
    console.error("Returns summary error:", err);
    res.status(500).json({ error: err.message });
  }
};

// ===================== PARTIAL PAYMENTS SUMMARY =====================
exports.getPartialPaymentsSummary = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const companyFilter = getCompanyFilter(req);
    
    let dateFilter = {};
    if (startDate && endDate) {
      dateFilter = { InvoiceDate: { [Op.between]: [startDate, endDate] } };
    }
    
    // Get all invoices with Partial status and date filter
    const partialInvoices = await InvoiceHeader.findAll({
      where: {
        ...companyFilter,
        ...dateFilter,
        PaymentStatus: 'Partial'
      },
      attributes: ['InvoiceId']
    });
    
    const invoiceIds = partialInvoices.map(inv => inv.InvoiceId);
    
    if (invoiceIds.length === 0) {
      return res.json({ totalReceived: 0, invoiceCount: 0 });
    }
    
    // Get all payments for these invoices
    const payments = await CustomerPaymentHeader.findAll({
      where: {
        ...companyFilter,
        InvoiceId: { [Op.in]: invoiceIds },
        Status: 'Posted',
        Amount: { [Op.gt]: 0 }
      },
      attributes: [
        [sequelize.fn('SUM', sequelize.col('Amount')), 'totalReceived']
      ],
      raw: true
    });
    
    const totalReceived = payments[0]?.totalReceived || 0;
    
    res.json({
      totalReceived: parseFloat(totalReceived),
      invoiceCount: invoiceIds.length
    });
    
  } catch (err) {
    console.error("Partial payments summary error:", err);
    res.status(500).json({ error: err.message });
  }
};
