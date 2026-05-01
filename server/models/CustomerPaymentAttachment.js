//server/model/CustomerPaymentAttachment.js

module.exports = (sequelize, DataTypes) => {
  const CustomerPaymentAttachment = sequelize.define(
    "CustomerPaymentAttachment",
    {
      AttachmentId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },

      PaymentId: DataTypes.INTEGER,

      FileName: DataTypes.STRING,
      FileType: DataTypes.STRING,
      FileData: DataTypes.TEXT("long"), //   BASE64 STORAGE

      CompanyId: DataTypes.INTEGER,
    }
  );

  return CustomerPaymentAttachment;
};
