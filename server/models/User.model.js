//server/models/User.model.js

const { DataTypes } = require("sequelize");
const sequelize = require("./db");

const User = sequelize.define(
  "User",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING, allowNull: false },
    email: { type: DataTypes.STRING, allowNull: false, unique: true },
    password: { type: DataTypes.STRING, allowNull: false },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },

    companyId: {
      type: DataTypes.INTEGER, //
      allowNull: false,
      references: { model: "settings", key: "id" },
    },

    role: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "USER",
    },
    zatcaPhase: {
      type: DataTypes.STRING, //phase1 phase2
      allowNull: true, // optional
    },

    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: sequelize.literal("SYSDATETIMEOFFSET()"),
    },
    lastLoginAt: {
      type: DataTypes.DATE, // Sequelize DATE works for SQL Server DATETIME
      allowNull: true,
      get() {
        const raw = this.getDataValue("lastLoginAt");
        return raw ? new Date(raw) : null;
      },
    },
    updatedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: sequelize.literal("SYSDATETIMEOFFSET()"),
    },
    CreatedByUserId: {
      type: DataTypes.INTEGER,
      allowNull: true, // optional
      references: { model: "Users", key: "id" },
    },
    UpdatedByUserId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: "Users", key: "id" },
    },
  },
  {
    tableName: "Users",
    timestamps: false,
  }
);

module.exports = User;
