// server/routes/invoice.routes.js

const express = require("express");
const router = express.Router();
const { getReturnsCount } = require("../controllers/InvoiceReturn.controller");
const {
  getAllInvoices,
  getInvoiceById,
  createInvoice,
  updateInvoice,
  getInvoiceByQuotationNumber,   // ← ADD THIS
} = require("../controllers/Invoice.controller");

const {
  createReturnInvoice,
  getReturnsByInvoiceId,
  getReturnInvoiceById,
} = require("../controllers/InvoiceReturn.controller");

// ORDER MATTERS
router.get("/", getAllInvoices);
router.post("/", createInvoice);
router.put("/:id", updateInvoice);

// ⭐ ADD THIS NEW ROUTE - Get invoice by quotation number
router.get("/by-quotation/:quotationNo", getInvoiceByQuotationNumber);  // ← ADD THIS

// RETURNS
router.post("/return", createReturnInvoice);
router.get("/returns/:invoiceId", getReturnsByInvoiceId);
router.get("/return/:id", getReturnInvoiceById);
router.get("/returns-count", getReturnsCount);

// SINGLE INVOICE
router.get("/:id", getInvoiceById);

module.exports = router;