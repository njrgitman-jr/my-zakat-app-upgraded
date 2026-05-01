//server/routes/report.routes.js

const router = require("express").Router();
const auth = require("../middleware/auth");
const reportController = require("../controllers/Report.controller");

// All report endpoints require authentication
router.get("/dashboard-summary", auth, reportController.getDashboardSummary);
router.get("/monthly-revenue", auth, reportController.getMonthlyRevenue);
router.get("/top-customers", auth, reportController.getTopCustomers);
router.get("/top-products", auth, reportController.getTopProducts);
router.get("/payment-methods", auth, reportController.getPaymentMethodsSummary);
router.get("/invoice-status", auth, reportController.getInvoiceStatusSummary);
router.get("/returns-summary", auth, reportController.getReturnsSummary); // ADD THIS LINE
router.get(
  "/reports/partial-payments",
  auth,
  reportController.getPartialPaymentsSummary
);

module.exports = router;
