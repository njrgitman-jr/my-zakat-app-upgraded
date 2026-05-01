// server/models/InvoiceReturnHeader.model.js

module.exports = (sequelize, DataTypes) => {
  return sequelize.define(
    "InvoiceReturnHeader",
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

      CustomerId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },

      companyId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },

      OrigInvoiceId: {
        type: DataTypes.INTEGER,
        allowNull: false,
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

      CreatedDate: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },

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
    },
    {
      tableName: "InvoiceReturnHeader",
      timestamps: false,
    }
  );
};
