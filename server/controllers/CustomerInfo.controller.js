//File: server/controllers/CustomerInfo.controller.js


const { CustomerInfo, InvoiceHeader, sequelize } = require("../models");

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
exports.createCustomer = async (req, res) => {
  try {
    const customer = await CustomerInfo.create({
      ...req.body,
      CustomerType: req.body.CustomerType || "LEAD",
      companyId: req.user.companyId,
      CreatedDate: new Date(),
      UpdatedDate: new Date(),
      CreatedByUserId: req.user.id,
      UpdatedByUserId: req.user.id,
    });

    res.status(201).json(customer);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Create failed" });
  }
};

/**
 * READ ALL
 */
exports.getAllCustomers = async (req, res) => {
  try {
    const customers = await CustomerInfo.findAll({
      where: getCompanyFilter(req),
      order: [["CustomerId", "DESC"]],
    });

    res.json(customers);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Fetch failed" });
  }
};

/**
 * READ ONE
 */
exports.getCustomerById = async (req, res) => {
  try {
    const customer = await CustomerInfo.findOne({
      where: {
        CustomerId: req.params.id,
        ...getCompanyFilter(req),
      },
    });

    if (!customer) {
      return res.status(404).json({ message: "Not found" });
    }
    res.json(customer);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Fetch failed" });
  }
};

/**
 * UPDATE - with cascade to InvoiceHeader
 */
exports.updateCustomer = async (req, res) => {
  const transaction = await sequelize.transaction();
  
  try {
    const customerId = req.params.id;
    
    // 1. Update CustomerInfo
    const [rowsUpdated] = await CustomerInfo.update(
      {
        ...req.body,
        UpdatedDate: new Date(),
        UpdatedByUserId: req.user.id,
      },
      {
        where: {
          CustomerId: customerId,
          ...getCompanyFilter(req),
        },
        transaction,
      }
    );
    
    if (rowsUpdated === 0) {
      await transaction.rollback();
      return res.status(404).json({ message: "Customer not found" });
    }
    
    // 2. Get updated customer data
    const updatedCustomer = await CustomerInfo.findOne({
      where: { CustomerId: customerId },
      transaction,
    });
    
    // 3. Cascade update to InvoiceHeader
    await InvoiceHeader.update(
      {
        CustName: updatedCustomer.CustName,
        CustAccount: updatedCustomer.CustAccount,
        VATNo: updatedCustomer.VATNo,
        CRNo: updatedCustomer.CRNo,
        City: updatedCustomer.City,
        Region: updatedCustomer.Region,
        Street: updatedCustomer.Street,
        PostalCode: updatedCustomer.PostalCode,
        BuildingNo: updatedCustomer.BuildingNo,
        AdditionNo: updatedCustomer.AdditionNo,
        Phone: updatedCustomer.Phone,
        ContactName: updatedCustomer.ContactName,
        UpdatedDate: new Date(),
      },
      {
        where: {
          CustomerId: customerId,
          ...getCompanyFilter(req),
        },
        transaction,
      }
    );
    
    await transaction.commit();
    res.json({ success: true });
    
  } catch (error) {
    await transaction.rollback();
    console.error(error);
    res.status(500).json({ message: "Update failed" });
  }
};

/**
 * DELETE
 */
exports.deleteCustomer = async (req, res) => {
  try {
    const deleted = await CustomerInfo.destroy({
      where: {
        CustomerId: req.params.id,
        ...getCompanyFilter(req),
      },
    });

    if (!deleted) {
      return res.status(404).json({ message: "Not found" });
    }

    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Delete failed" });
  }
};




// const { CustomerInfo } = require("../models");

// // Helper to build company filter based on role..ADMIN ignores companyId, USER still restricted.
// const getCompanyFilter = (req) => {
//   // Admin sees all companies
//   if (req.user.role === "ADMIN") {
//     return {}; // no restriction
//   }
//   // User sees only their own company
//   return { companyId: req.user.companyId };
// };

// /**
//  * CREATE
//  */
// exports.createCustomer = async (req, res) => {
//   try {
//     const customer = await CustomerInfo.create({
//       ...req.body,
//       // 🔥 FORCE SAFE DEFAULT
//       CustomerType: req.body.CustomerType || "LEAD",

//       companyId: req.user.companyId, // always assign companyId from token
//       CreatedDate: new Date(),
//       UpdatedDate: new Date(),
//       CreatedByUserId: req.user.id, // ✅ audit
//       UpdatedByUserId: req.user.id, // ✅ audit
//     });

//     res.status(201).json(customer);
//   } catch (error) {
//     console.error(error);
//     res.status(500).json({ message: "Create failed" });
//   }
// };

// /**
//  * READ ALL
//  */
// exports.getAllCustomers = async (req, res) => {
//   try {
//     const customers = await CustomerInfo.findAll({
//       where: getCompanyFilter(req), //  use helper
//       order: [["CustomerId", "DESC"]],
//     });

//     res.json(customers);
//   } catch (error) {
//     console.error(error);
//     res.status(500).json({ message: "Fetch failed" });
//   }
// };

// /**
//  * READ ONE
//  */
// exports.getCustomerById = async (req, res) => {
//   try {
//     const customer = await CustomerInfo.findOne({
//       where: {
//         CustomerId: req.params.id,
//         ...getCompanyFilter(req), //    admin sees all
//       },
//     });

//     if (!customer) {
//       return res.status(404).json({ message: "Not found" });
//     }
//     res.json(customer);
//   } catch (error) {
//     console.error(error);
//     res.status(500).json({ message: "Fetch failed" });
//   }
// };

// /**
//  * UPDATE
//  */
// exports.updateCustomer = async (req, res) => {
//   try {
//     const [rowsUpdated] = await CustomerInfo.update(
//       {
//         ...req.body,
//         UpdatedDate: new Date(),
//         UpdatedByUserId: req.user.id, // ✅ audit
//       },
//       {
//         where: {
//           CustomerId: req.params.id,
//           ...getCompanyFilter(req), //    ADMIN ignores companyId
//         },
//       }
//     );

//     if (rowsUpdated === 0) {
//       return res.status(404).json({ message: "Not found" });
//     }

//     res.json({ success: true });
//   } catch (error) {
//     console.error(error);
//     res.status(500).json({ message: "Update failed" });
//   }
// };

// /**
//  * DELETE
//  */
// exports.deleteCustomer = async (req, res) => {
//   try {
//     const deleted = await CustomerInfo.destroy({
//       where: {
//         CustomerId: req.params.id,
//         ...getCompanyFilter(req), //    ADMIN ignores companyId
//       },
//     });

//     if (!deleted) {
//       return res.status(404).json({ message: "Not found" });
//     }

//     res.json({ success: true });
//   } catch (error) {
//     console.error(error);
//     res.status(500).json({ message: "Delete failed" });
//   }
// };
