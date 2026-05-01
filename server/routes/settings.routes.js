//FILE: server/routes/settings.routes.js

const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");

const settingsController = require("../controllers/settings.controller");

// ================= ROUTES =================
router.get("/", auth, settingsController.getSettings);
router.put("/", auth, settingsController.updateSettings);

module.exports = router;