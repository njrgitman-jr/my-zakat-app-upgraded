//server/models/QuotationDetail.model.js

module.exports = (sequelize, DataTypes) => {
  return sequelize.define("QuotationDetail", {
    QuotationLineId: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },

    QuotationId: { type: DataTypes.INTEGER, allowNull: false },

    ProductId:   { type: DataTypes.STRING, allowNull: false },
    ProductName: { type: DataTypes.STRING, allowNull: true },

    Qty:          { type: DataTypes.DECIMAL(18, 2), allowNull: false },
    UnitPrice:    { type: DataTypes.DECIMAL(18, 2), allowNull: false },
    DiscountAmount: { type: DataTypes.DECIMAL(18, 2), allowNull: false, defaultValue: 0 },

    Unit:         DataTypes.STRING,
    Packing:      DataTypes.STRING,
    DeliveryTime: DataTypes.STRING,

    TransDateTime: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },

  }, {
    tableName: "QuotationDetail",
    timestamps: false,
  });
};