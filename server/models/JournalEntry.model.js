// server/models/JournalEntry.model.js

module.exports = (sequelize, DataTypes) => {
  return sequelize.define(
    "JournalEntry",
    {
      JournalId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },

      PaymentId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },

      CompanyId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: "settings",
          key: "id",
        },
      },

      EntryDate: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },

      Account: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },

      Debit: {
        type: DataTypes.DECIMAL(18, 2),
        allowNull: false,
        defaultValue: 0,
      },

      Credit: {
        type: DataTypes.DECIMAL(18, 2),
        allowNull: false,
        defaultValue: 0,
      },

      Notes: {
        type: DataTypes.STRING(255),
        allowNull: true,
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
      tableName: "JournalEntry", // 🔴 MUST match SQL table name EXACTLY
      timestamps: false, // 🔴 No createdAt/updatedAt
      freezeTableName: true, // 🔴 Prevent pluralization
    }
  );
};
