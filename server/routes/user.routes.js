//server/routes/user.routes.js
const express = require("express");
const router = express.Router();
const userController = require("../controllers/user.controller");
const auth = require("../middleware/auth");

// 🔹 Login endpoint
router.post("/login", userController.login);

// ADMIN ONLY - create new user (fetches Settings for dropdown)
router.post("/myregister", auth, userController.myregister);


// NEW: register company route (Settings-based)
router.post("/registerCompany", userController.registerCompany);

// ADMIN ONLY - get all users
router.get("/all", auth, userController.getAllUsers);

// 🔹 Example protected route
router.get("/me", auth, (req, res) => {
  res.json({ user: req.user });
});

// GET all companies (Settings)
router.get(
  "/companies",
  require("../middleware/auth"),
  userController.getAllCompanies
);

router.get("/settings-list", auth, userController.getSettingsList);

module.exports = router;
