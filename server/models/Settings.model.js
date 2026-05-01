// server/models/Settings.model.js
const { DataTypes } = require("sequelize");
const sequelize = require("./db");

const Settings = sequelize.define(
  "Settings",
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },

    // ===== Company info (replaces Company table) =====

    companyName: { type: DataTypes.STRING, allowNull: false },

    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: { isEmail: true },
    },

    mobileNumber: { type: DataTypes.STRING, allowNull: false },

    logo: { type: DataTypes.TEXT("long"), allowNull: true },

    // ===== Address =====

    address: { type: DataTypes.STRING, allowNull: true }, // optional general field
    city: { type: DataTypes.STRING, allowNull: true },
    district: { type: DataTypes.STRING, allowNull: true },
    street: { type: DataTypes.STRING, allowNull: true },
    buildingNumber: { type: DataTypes.STRING, allowNull: true },
    additionalNumber: { type: DataTypes.STRING, allowNull: true },
    postalCode: { type: DataTypes.STRING, allowNull: true },

    // ===== Legal =====

    crNumber: { type: DataTypes.STRING, allowNull: true },
    vatNumber: { type: DataTypes.STRING, allowNull: true },
    ibanNumber: { type: DataTypes.STRING, allowNull: true },

    // ===== ZATCA Phase (choose ONE format) =====

    zatcaPhase: {
      type: DataTypes.ENUM("المرحلة الاولي", "المرحلة الثانية"),
      allowNull: true,
    },

    // ===== Business profile =====

    revenueRange: {
      type: DataTypes.ENUM(
        "من صفر الى 350 ألف",
        "من 350 ألف الى 1 مليون",
        "أكثر من 1 مليون"
      ),
      allowNull: true,
    },

    hasAccountingSystem: {
      type: DataTypes.BOOLEAN,
      allowNull: true,
    },

    // ===== Document serials =====

    invoicePrefix: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "INV-",
    },
    invoiceCounter: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
    },

    quotationPrefix: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "QTN-",
    },
    quotationCounter: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
    },

    returnInvoicePrefix: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "RET-",
    },
    returnInvoiceCounter: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
    },

    paymentPrefix: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "PAY-",
    },
    paymentCounter: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
    },

    // ===== Module configs =====

    enableInvoices: { type: DataTypes.BOOLEAN, defaultValue: true },
    enableQuotes: { type: DataTypes.BOOLEAN, defaultValue: true },
    enablePayments: { type: DataTypes.BOOLEAN, defaultValue: true },

    defaultCurrency: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "SAR",
    },
    defaultLanguage: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "ar",
    },
    defaultPaymentTermDays: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 30,
    },
    // ✅ AUDIT FIELDS Settings (Companies NULL/public safe) no need but keep it empty both fileds
    CreatedByUserId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: "Users", key: "id" },
    },
    UpdatedByUserId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: "Users", key: "id" },
    },

    // ===== Timestamps =====

    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: sequelize.literal("SYSDATETIMEOFFSET()"),
    },

    updatedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: sequelize.literal("SYSDATETIMEOFFSET()"),
    },
    enableAutoInvoice: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    enableAutoQuote: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    enableAutoPayment: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
  },
  {
    tableName: "settings",
    timestamps: false,
  }
);

module.exports = Settings;
