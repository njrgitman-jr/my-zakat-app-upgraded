//server/models/QuotationHeader.model.js
module.exports = (sequelize, DataTypes) => {
  return sequelize.define(
    "QuotationHeader",
    {
      QuotationId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      QuotationNo: {
        type: DataTypes.STRING,
        allowNull: false,
      },

      InvoiceNumber: {
        // ← ADD THIS ENTIRE BLOCK
        type: DataTypes.STRING(50),
        allowNull: true,
        field: "InvoiceNumber",
      },

      QuotationDate: {
        type: DataTypes.DATEONLY, // MUST be DATEONLY, not DATE
        allowNull: false,
      },
      CustomerId: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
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
      Status: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "DRAFT",
      },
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
      CreatedDate: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
      UpdatedDate: {
        type: DataTypes.DATE,
      },
      CreatedByUserId: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      UpdatedByUserId: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
    },
    {
      tableName: "QuotationHeader",
      timestamps: false,
    }
  );
};
