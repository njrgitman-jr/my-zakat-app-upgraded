// server/models/InvoiceHeader.model.js

module.exports = (sequelize, DataTypes) => {
  return sequelize.define(
    "InvoiceHeader",
    {
      InvoiceId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },

      InvoiceDate: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },

      ReceiptId: {
        type: DataTypes.STRING,
        allowNull: false,
      },

      QuotationNumber: {
        type: DataTypes.STRING(50),
        allowNull: true,
        field: "QuotationNumber",
      },

      CustomerId: DataTypes.INTEGER,

      companyId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: "settings", key: "id" },
      },

      // =============================
      // 🧾 CUSTOMER SNAPSHOT
      // =============================

      CustName: DataTypes.STRING,
      CustAccount: DataTypes.STRING,
      VATNo: DataTypes.STRING,
      CRNo: DataTypes.STRING,
      City: DataTypes.STRING,
      Region: DataTypes.STRING,
      Street: DataTypes.STRING,
      PostalCode: DataTypes.STRING,
      BuildingNo: DataTypes.STRING,
      AdditionNo: DataTypes.STRING,
      Phone: DataTypes.STRING,
      ContactName: DataTypes.STRING,

      // =============================
      // 🔐 ZATCA FIELDS
      // =============================

      zactaStatus: {
        type: DataTypes.STRING,
        allowNull: true,
      },

      qr: {
        type: DataTypes.STRING,
        allowNull: true,
      },

      CreatedDate: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },

      UpdatedDate: DataTypes.DATE,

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
      // =============================
      // 💰 FINANCIAL TOTAL FIELDS
      // =============================

      SubTotal: {
        type: DataTypes.DECIMAL(18, 2),
        allowNull: false,
        defaultValue: 0,
      },

      TaxAmount: {
        type: DataTypes.DECIMAL(18, 2),
        allowNull: false,
        defaultValue: 0,
      },

      TotalAmount: {
        type: DataTypes.DECIMAL(18, 2),
        allowNull: false,
        defaultValue: 0,
      },

      PaidAmount: {
        type: DataTypes.DECIMAL(18, 2),
        allowNull: false,
        defaultValue: 0,
      },

      BalanceAmount: {
        type: DataTypes.DECIMAL(18, 2),
        allowNull: false,
        defaultValue: 0,
      },

      PaymentStatus: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "Open", //"Paid","Partial"
      },
    },
    {
      tableName: "InvoiceHeader",
      timestamps: false,
    }
  );
};
