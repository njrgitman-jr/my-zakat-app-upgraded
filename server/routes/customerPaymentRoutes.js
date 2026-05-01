
//server/routs/customerPaymentRoutes.js
const authMiddleware = require("../middleware/auth");
const express = require("express");
const router = express.Router();

const paymentController = require("../controllers/customerPaymentController");
const { postPayment } = require("../controllers/customerPaymentController");

// Create payment
router.post("/", authMiddleware, paymentController.createPayment);

router.get(
  "/customer/:customerId/unpaid",
  paymentController.getCustomerUnpaidInvoices
);

//   ADD THESE TWO
router.get("/", paymentController.getAllPayments);
router.post("/:id/reverse", paymentController.reversePayment);
router.get("/:id", paymentController.getPaymentById);

// Post a draft payment → mark as Posted
router.post("/:id/post", paymentController.postPayment);

// ⭐ Customer Statement with running balance
router.get(
  "/statement/:customerId",
  authMiddleware,
  paymentController.getCustomerStatement
);

module.exports = router;
