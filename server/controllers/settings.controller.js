//FILE: server/controllers/settings.controller.js

const Settings = require("../models/Settings.model");

// ================= GET SETTINGS =================
exports.getSettings = async (req, res) => {
  try {
    const settings = await Settings.findOne({
      where: { id: req.user.companyId },
    });

    if (!settings) {
      return res.status(404).json({ message: "Settings not found" });
    }

    res.json(settings);
  } catch (err) {
    console.error("GET SETTINGS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ================= UPDATE SETTINGS =================
exports.updateSettings = async (req, res) => {
  try {
    const settings = await Settings.findByPk(req.user.companyId);

    if (!settings) {
      return res.status(404).json({ message: "Settings not found" });
    }

    // 🔥 SAFE UPDATE (SQL SERVER SAFE + TYPES FIX)
    await settings.update({
      ...req.body,

      // ✅ FORCE INTEGER (CRITICAL)
      invoiceCounter: parseInt(req.body.invoiceCounter) || 1,
      quotationCounter: parseInt(req.body.quotationCounter) || 1,
      returnInvoiceCounter: parseInt(req.body.returnInvoiceCounter) || 1,
      paymentCounter: parseInt(req.body.paymentCounter) || 1,

      // 🔹 AUTO/MANUAL FLAGS
      enableAutoInvoice: !!req.body.enableAutoInvoice,
      enableAutoQuote: !!req.body.enableAutoQuote,
      enableAutoPayment: !!req.body.enableAutoPayment,
      
      // ✅ AUDIT
      UpdatedByUserId: req.user.id,
    });

    res.json({ message: "Settings updated successfully" });
  } catch (err) {
    console.error("UPDATE SETTINGS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};
