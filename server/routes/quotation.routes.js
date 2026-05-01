// server/routes/quotation.routes.js
const router = require("express").Router();
const controller = require("../controllers/Quotation.controller");
const auth = require("../middleware/auth");

router.post("/", auth, controller.createQuotation);
router.get("/", auth, controller.getAllQuotations);
router.post("/convert/:quotationNo", auth, controller.convertToInvoice);  // Make sure auth is included
router.get("/:id/details", auth, controller.getQuotationWithDetails);

module.exports = router;