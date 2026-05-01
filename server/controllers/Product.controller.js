// server/controllers/Product.controller.js

const { Product } = require("../models");

// Helper to build company filter based on role
const getCompanyFilter = (req) => {
  if (req.user.role === "ADMIN") {
    return {};
  }
  return { companyId: req.user.companyId };
};

/**
 * CREATE
 */
exports.createProduct = async (req, res) => {
  try {
    const { ProductId } = req.body;

    const exists = await Product.findByPk(ProductId);
    if (exists) {
      return res.status(400).json({
        message: "ProductId already exists",
      });
    }

    const product = await Product.create({
      ...req.body,
      companyId: req.user.companyId,
      CreatedDate: new Date(),

      // ✅ AUDIT
      CreatedByUserId: req.user.id,
      UpdatedByUserId: req.user.id,
    });

    res.status(201).json(product);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Create failed" });
  }
};

/**
 * READ ALL
 */
exports.getAllProducts = async (req, res) => {
  try {
    const rows = await Product.findAll({
      where: getCompanyFilter(req),
      order: [["CreatedDate", "DESC"]],
    });

    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: "Fetch failed" });
  }
};

/**
 * UPDATE
 */
exports.updateProduct = async (req, res) => {
  try {
    const id = req.params.id;

    const [updated] = await Product.update(
      {
        ...req.body,
        UpdatedDate: new Date(),

        // ✅ AUDIT
        UpdatedByUserId: req.user.id,
      },
      {
        where: {
          ProductId: id,
          ...getCompanyFilter(req),
        },
      }
    );

    if (!updated) {
      return res.status(404).json({ message: "Not found" });
    }

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: "Update failed" });
  }
};

/**
 * DELETE
 */
exports.deleteProduct = async (req, res) => {
  try {
    const deleted = await Product.destroy({
      where: {
        ProductId: req.params.id,
        ...getCompanyFilter(req),
      },
    });

    if (!deleted) {
      return res.status(404).json({ message: "Not found" });
    }

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: "Delete failed" });
  }
};
