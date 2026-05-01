// /server/models/ZakatAccess.model.js

const mongoose = require("mongoose");

const zakatAccessSchema = new mongoose.Schema(
  {
    allow_access: {
      type: Boolean,
      required: true,
    },
  },
  { collection: "zakat_access" }
);

module.exports = mongoose.model("ZakatAccess", zakatAccessSchema);