//server/model/CustomerPaymentHeader.model.js

module.exports = (sequelize, DataTypes) => {
  const CustomerPaymentHeader = sequelize.define(
    "CustomerPaymentHeader",
    {
      PaymentId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },

      PaymentNumber: DataTypes.STRING,

      CustomerId: DataTypes.INTEGER,
      PaymentDate: DataTypes.DATEONLY,

      Amount: DataTypes.DECIMAL(18, 2),

      PaymentMethod: DataTypes.STRING,
      BankName: DataTypes.STRING,
      ChequeNumber: DataTypes.STRING,
      ReferenceNo: DataTypes.STRING,

      Notes: DataTypes.STRING,

      CompanyId: DataTypes.INTEGER, 

      // ✅ SINGLE STATUS FIELD (CLEAN)
      Status: {
        type: DataTypes.STRING,
        defaultValue: "Posted", // Draft | Posted | Reversed
      },

      // 🔁 LINK TO ORIGINAL PAYMENT
      ReversedPaymentId: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      // ✅ Audit fields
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
      tableName: "CustomerPaymentHeaders",
      timestamps: false, // 🔴 we manually defined createdAt/updatedAt
      freezeTableName: true,
    }
  );

  return CustomerPaymentHeader;
};
