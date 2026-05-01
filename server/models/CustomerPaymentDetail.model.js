//server/model/CustomerPaymentDetail.model.js

module.exports = (sequelize, DataTypes) => {
  const CustomerPaymentDetail = sequelize.define(
    "CustomerPaymentDetail",
    {
      PaymentDetailId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },

      PaymentId: DataTypes.INTEGER,
      InvoiceId: DataTypes.INTEGER,

      AppliedAmount: DataTypes.DECIMAL(18, 2),

      CompanyId: DataTypes.INTEGER,

      CreatedByUserId: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },

      UpdatedByUserId: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },

      createdAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },

      updatedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      tableName: "CustomerPaymentDetails",
      timestamps: false,
      freezeTableName: true,
    }
  );

  return CustomerPaymentDetail;
};
