//server/models.index.js

// =======================================================
// Models Registration
// =======================================================

const sequelize = require("./db");
const { DataTypes } = require("sequelize");

// ================= CORE MODELS =================

const User = require("./User.model");
const UserSession = require("./UserSession.model");  // ← ADD THIS LINE

// Settings ↔ User
const Settings = require("./Settings.model");
Settings.hasMany(User, { foreignKey: "companyId" });
User.belongsTo(Settings, { foreignKey: "companyId", as: "Company" });

// ================= MASTER DATA =================

const CustomerInfo = require("./CustomerInfo.model")(sequelize, DataTypes);
const Product = require("./Product.model")(sequelize, DataTypes);

// ================= INVOICE MODELS =================

const InvoiceHeader = require("./InvoiceHeader.model")(sequelize, DataTypes);
const InvoiceDetail = require("./InvoiceDetail.model")(sequelize, DataTypes);

const InvoiceReturnHeader = require("./InvoiceReturnHeader.model")(
  sequelize,
  DataTypes
);

const InvoiceReturnDetail = require("./InvoiceReturnDetail.model")(
  sequelize,
  DataTypes
);

// InvoiceHeader → InvoiceDetail
InvoiceHeader.hasMany(InvoiceDetail, {
  foreignKey: "InvoiceId",
  as: "InvoiceDetails",
  onDelete: "CASCADE",
  hooks: true,
});

InvoiceDetail.belongsTo(InvoiceHeader, {
  foreignKey: "InvoiceId",
  as: "InvoiceHeader",
});

// Return Header → Return Detail
InvoiceReturnHeader.hasMany(InvoiceReturnDetail, {
  foreignKey: "InvoiceId",
  as: "InvoiceDetails",
});

InvoiceReturnDetail.belongsTo(InvoiceReturnHeader, {
  foreignKey: "InvoiceId",
  as: "InvoiceHeader",
});

// Invoice Detail → Product
InvoiceDetail.belongsTo(Product, {
  foreignKey: "ProductId",
  targetKey: "ProductId",
  as: "ProductInfo",
});

// Return Detail → Product
InvoiceReturnDetail.belongsTo(Product, {
  foreignKey: "ProductId",
  targetKey: "ProductId",
  as: "ProductInfo",
});

// ================= QUOTATION MODELS =================
const QuotationHeader = require("./QuotationHeader.model")(
  sequelize,
  DataTypes
);
const QuotationDetail = require("./QuotationDetail.model")(
  sequelize,
  DataTypes
);

QuotationHeader.hasMany(QuotationDetail, {
  foreignKey: "QuotationId",
  as: "QuotationDetails",
  onDelete: "CASCADE",
  hooks: true,
});

QuotationDetail.belongsTo(QuotationHeader, {
  foreignKey: "QuotationId",
  as: "QuotationHeader",
});

// ================= PAYMENT MODELS =================

const CustomerPaymentHeader = require("./CustomerPaymentHeader.model")(
  sequelize,
  DataTypes
);

const CustomerPaymentDetail = require("./CustomerPaymentDetail.model")(
  sequelize,
  DataTypes
);

const CustomerPaymentAttachment = require("./CustomerPaymentAttachment")(
  sequelize,
  DataTypes
);

const JournalEntry = require("./JournalEntry.model")(sequelize, DataTypes);
// ================= PAYMENT RELATIONS =================

// Header → Details
CustomerPaymentHeader.hasMany(CustomerPaymentDetail, {
  foreignKey: "PaymentId",
  as: "PaymentDetails",
  onDelete: "CASCADE",
  hooks: true,
});

// Detail → Header
CustomerPaymentDetail.belongsTo(CustomerPaymentHeader, {
  foreignKey: "PaymentId",
  as: "PaymentHeader",
});
CustomerPaymentDetail.belongsTo(InvoiceHeader, {
  foreignKey: "InvoiceId",
  targetKey: "InvoiceId",
  as: "InvoiceHeader",
});

// ADD CUSTOMER RELATION HERE (AFTER MODEL DEFINITION)
CustomerPaymentHeader.belongsTo(CustomerInfo, {
  foreignKey: "CustomerId",
  as: "Customer",
});

// Header → Attachments
CustomerPaymentHeader.hasMany(CustomerPaymentAttachment, {
  foreignKey: "PaymentId",
  as: "Attachments",
  onDelete: "CASCADE",
});

// Attachment → Header
CustomerPaymentAttachment.belongsTo(CustomerPaymentHeader, {
  foreignKey: "PaymentId",
  as: "PaymentHeader",
});

// =======================================================
// EXPORT ALL MODELS
// =======================================================

module.exports = {
  sequelize,

  // Core

  User,
  UserSession, // ← ADD THIS LINE (right after User)

  // Master Data
  CustomerInfo,
  Product,

  // Invoices
  InvoiceHeader,
  InvoiceDetail,
  InvoiceReturnHeader,
  InvoiceReturnDetail,

  // Payments
  CustomerPaymentHeader,
  CustomerPaymentDetail,
  CustomerPaymentAttachment,
  JournalEntry,
  QuotationHeader,
  QuotationDetail,
};
