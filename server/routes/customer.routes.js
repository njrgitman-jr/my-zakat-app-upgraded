//server/routs/customer.routes.js
//routes to use Sequelize models

const router = require("express").Router();
const controller = require("../controllers/CustomerInfo.controller");

router.post("/", controller.createCustomer);
router.get("/", controller.getAllCustomers);
router.get("/:id", controller.getCustomerById);
router.put("/:id", controller.updateCustomer);
router.delete("/:id", controller.deleteCustomer);

module.exports = router;
