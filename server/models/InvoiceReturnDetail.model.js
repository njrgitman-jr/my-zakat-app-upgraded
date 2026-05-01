// server/models/InvoiceReturnDetail.model.js
module.exports = (sequelize, DataTypes) => {
  return sequelize.define(
    "InvoiceReturnDetail",
    {
      InvoiceLineId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      InvoiceId: {
        type: DataTypes.INTEGER,
        allowNull: false, // Foreign key to InvoiceReturnHeader
      },
      ProductId: DataTypes.STRING,
      Qty: DataTypes.INTEGER,
      Unit: DataTypes.STRING,
      Packing: DataTypes.STRING,
      DeliveryTime: DataTypes.STRING,
      UnitPrice: DataTypes.DECIMAL(18, 2),
      DiscountAmount: {
        type: DataTypes.DECIMAL(18, 2),
        allowNull: true,
        defaultValue: 0,
      },
    },
    {
      tableName: "InvoiceReturnDetail", // This should match your SQL Server table
      timestamps: false, // Set to false if no createdAt/updatedAt columns
    }
  );
};
