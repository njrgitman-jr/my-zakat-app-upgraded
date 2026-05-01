//server/models/Product.model.js

module.exports = (sequelize, DataTypes) => {
  return sequelize.define(
    "Product",
    {
      ProductId: {
        type: DataTypes.STRING,
        primaryKey: true,
        allowNull: false,
      },
      Name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      Description: DataTypes.STRING,

      Unit: DataTypes.STRING,
      Packing: DataTypes.STRING,
      Price: {
        type: DataTypes.DECIMAL(18, 2),
        allowNull: false,
        defaultValue: 0,
      },
      IsActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      CreatedDate: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },

      UpdatedDate: {
        type: DataTypes.DATE,
        allowNull: true,
      },

      companyId: {
        type: DataTypes.INTEGER,
        allowNull: false,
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
      tableName: "Products",
      timestamps: false,
    }
  );
};
