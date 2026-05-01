
//server/models/db.js

require("dotenv").config();
const { Sequelize } = require("sequelize");

// MSSQL connection using tedious (Linux + Render safe)
const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    port: 1433,
    dialect: "mssql",
    dialectModule: require("tedious"),
    dialectOptions: {
      encrypt: false,
      trustServerCertificate: true,
    },
    logging: false,
  }
);

module.exports = sequelize;
