//server/models/CustomerInfo.model.js

module.exports = (sequelize, DataTypes) => {
  return sequelize.define(
    "CustomerInfo",
    {
      CustomerId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      CustName: { type: DataTypes.STRING, allowNull: false },
      CustomerType: {
        type: DataTypes.ENUM("LEAD", "CUSTOMER"),
        allowNull: false,
        defaultValue: "LEAD",
      },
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
      CreatedDate: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
      UpdatedDate: { type: DataTypes.DATE, allowNull: true },
      companyId: {
        type: DataTypes.INTEGER,
        allowNull: false,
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
    },
    {
      tableName: "CustomerInfo",
      timestamps: false,
    }
  );
};
