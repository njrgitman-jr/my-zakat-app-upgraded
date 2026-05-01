// server/utils/numberGenerator.js

const Settings = require("../models/Settings.model");

/**
 * 🔥 UNIVERSAL NUMBER GENERATOR (TRANSACTION SAFE)
 * Supports:
 * - invoice
 * - quotation
 * - payment
 * - returnInvoice
 */
async function getNextNumber(type, companyId, transaction) {
  // 🔒 LOCK SETTINGS ROW (CRITICAL FOR NO DUPLICATES)
  const settings = await Settings.findOne({
    where: { id: companyId },
    transaction,
    lock: transaction.LOCK.UPDATE,
  });

  if (!settings) {
    throw new Error("Settings not found for company");
  }

  let prefix = "";
  let counterField = "";
  let autoEnabledField = null;

  // ===============================
  // 🔹 TYPE SWITCH (EXACT MAPPING)
  // ===============================
  switch (type) {
    case "invoice":
      prefix = settings.invoicePrefix || "INV-";
      counterField = "invoiceCounter";
      autoEnabledField = "enableAutoInvoice";
      break;

    case "quotation":
      prefix = settings.quotationPrefix || "QUO-";
      counterField = "quotationCounter";
      autoEnabledField = "enableAutoQuote";
      break;

    case "payment":
      prefix = settings.paymentPrefix || "PAY-";
      counterField = "paymentCounter";
      autoEnabledField = "enableAutoPayment";
      break;

    case "returnInvoice":
      prefix = settings.returnInvoicePrefix || "RET-";
      counterField = "returnInvoiceCounter";
      autoEnabledField = null; // ALWAYS AUTO
      break;

    default:
      throw new Error("Invalid number type");
  }

  // ===============================
  // 🔒 CHECK IF AUTO NUMBERING IS ENABLED
  // ===============================
  if (autoEnabledField && settings[autoEnabledField] === false) {
    throw new Error(`${type} auto numbering is disabled in settings`);
  }

  // ===============================
  // 🔹 GET CURRENT COUNTER
  // ===============================
  let currentCounter = settings[counterField] || 1;

  // ===============================
  // 🔹 FORMAT NUMBER (ZERO PAD)
  // ===============================
  const formattedNumber = String(currentCounter).padStart(5, "0");

  const finalNumber = `${prefix}${formattedNumber}`;

  // ===============================
  // 🔹 INCREMENT COUNTER
  // ===============================
  await settings.update(
    {
      [counterField]: currentCounter + 1,
    },
    { transaction }
  );

  return finalNumber;
}

module.exports = { getNextNumber };