//file: server/index.js

require("dotenv").config();
const path = require("path");
const express = require("express");
const cors = require("cors");

const { sequelize } = require("./models");
const auth = require("./middleware/auth");

// const connectMongo = require("./mongo");   // ******PAUSED mongo****

const app = express();

app.use(cors());
app.use(express.json({ limit: "10mb" })); // 🔥 increase limit
app.use(express.urlencoded({ limit: "10mb", extended: true }));

// API ROUTES (PROTECTED WITH JWT)
app.use("/api/customers", auth, require("./routes/customer.routes"));
app.use("/api/products", auth, require("./routes/product.routes"));
app.use("/api/invoices", auth, require("./routes/invoice.routes"));
const customerPaymentRoutes = require("./routes/customerPaymentRoutes");

// 🔹 User auth routes (NO AUTH REQUIRED)
app.use("/api/users", require("./routes/user.routes"));

app.use("/api/payments", auth, customerPaymentRoutes);
app.use("/api/settings", auth, require("./routes/settings.routes"));
app.use("/api/quotations", auth, require("./routes/quotation.routes"));

// Add this line with other route registrations
app.use("/api/reports", auth, require("./routes/report.routes"));


// // SERVE REACT STATIC FILES
// app.use(express.static(path.join(__dirname, "../client/dist")));

// // SPA FALLBACK (EXPRESS 5 SAFE)
// app.use((req, res) => {
//   res.sendFile(path.join(__dirname, "../client/dist/index.html"));
// });

// DB INIT
(async () => {
  try {
    // await connectMongo();     // ******PAUSED mongo****
    await sequelize.authenticate();
    await sequelize.sync({ force: false, alter: false });
    // await sequelize.sync({ alter: true });

    console.log("  DB Connected & Ready");
  } catch (err) {
    console.error("❌ DB ERROR:", err);
  }
})();

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`  Server running on http://localhost:${PORT}`);
});

