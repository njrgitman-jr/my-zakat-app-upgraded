//client/src/common/SummaryApi.js
// FRONTEND API CONNECTION
// baseURL comes from .env
export const baseURL = import.meta.env.VITE_API_URL || "http://localhost:5000";

/**
 * SummaryApi holds all endpoints for easy centralized access
 */
const SummaryApi = {
  users: {
    register: { url: `${baseURL}/api/users/register`, method: "post" },
    login: { url: `${baseURL}/api/users/login`, method: "post" },
    me: { url: `${baseURL}/api/users/me`, method: "get" },

    // New API for myregister button
    myregister: { url: `${baseURL}/api/users/myregister`, method: "post" },
    //   NEW: register company endpoint
    registerCompany: {
      url: `${baseURL}/api/users/registerCompany`,
      method: "post",
    },

    //   ADD THIS
    all: { url: `${baseURL}/api/users/all`, method: "get" },
  },

  customers: {
    /**
     * Get all customers
     */
    getAll: {
      url: `${baseURL}/api/customers`,
      method: "get",
    },

    /**
     * Create new customer
     */
    create: {
      url: `${baseURL}/api/customers`,
      method: "post",
    },

    /**
     * Update existing customer by ID
     * @param {number|string} id
     */
    update: (id) => ({
      url: `${baseURL}/api/customers/${id}`,
      method: "put",
    }),

    /**
     * Delete customer by ID
     * @param {number|string} id
     */
    delete: (id) => ({
      url: `${baseURL}/api/customers/${id}`,
      method: "delete",
    }),
  },
  products: {
    getAll: {
      url: `${baseURL}/api/products`,
      method: "get",
    },
    create: {
      url: `${baseURL}/api/products`,
      method: "post",
    },
    update: (id) => ({
      url: `${baseURL}/api/products/${id}`,
      method: "put",
    }),
    delete: (id) => ({
      url: `${baseURL}/api/products/${id}`,
      method: "delete",
    }),
  },
  invoices: {
    getAll: { url: `${baseURL}/api/invoices`, method: "get" },
    getById: (id) => ({ url: `${baseURL}/api/invoices/${id}`, method: "get" }),
    // ⭐ ADD THIS NEW ENDPOINT
    getByQuotationNumber: (quotationNo) => ({
      url: `${baseURL}/api/invoices/by-quotation/${quotationNo}`,
      method: "get",
    }),

    create: { url: `${baseURL}/api/invoices`, method: "post" },
    update: (id) => ({ url: `${baseURL}/api/invoices/${id}`, method: "put" }),
    delete: (id) => ({
      url: `${baseURL}/api/invoices/${id}`,
      method: "delete",
      warningIfNested: true, // optional flag, frontend can read
    }),
    getReturnsCount: {
      url: `${baseURL}/api/invoices/returns-count`,
      method: "get",
    },

    createReturn: {
      url: `${baseURL}/api/invoices/return`,
      method: "post",
    },
    getReturns: (invoiceId) => ({
      url: `${baseURL}/api/invoices/returns/${invoiceId}`,
      method: "get",
    }),
    getReturnById: (id) => ({
      url: `${baseURL}/api/invoices/return/${id}`,
      method: "get",
    }),
  },

  // ================= PAYMENTS API =================
  payments: {
    getAll: {
      url: `${baseURL}/api/payments`,
      method: "get",
    },
    getById: (id) => ({
      url: `${baseURL}/api/payments/${id}`,
      method: "get",
    }),
    create: {
      url: `${baseURL}/api/payments`,
      method: "post",
    },
    post: (id) => ({
      url: `${baseURL}/api/payments/${id}/post`,
      method: "post",
    }),
    reverse: (id) => ({
      url: `${baseURL}/api/payments/${id}/reverse`,
      method: "post",
    }),
    getCustomerUnpaid: (customerId) => ({
      url: `${baseURL}/api/payments/customer/${customerId}/unpaid`,
      method: "get",
    }),
    getCustomerStatement: (customerId) => ({
      url: `${baseURL}/api/payments/statement/${customerId}`,
      method: "get",
    }),
  },

  settings: {
    get: {
      url: `${baseURL}/api/settings`,
      method: "get",
    },
    update: {
      url: `${baseURL}/api/settings`,
      method: "put",
    },
  },
  quotations: {
    getAll: { url: `${baseURL}/api/quotations`, method: "get" },
    create: { url: `${baseURL}/api/quotations`, method: "post" },
    convert: (id) => ({
      url: `${baseURL}/api/quotations/convert/${id}`,
      method: "post",
    }),
    getDetails: (id) => ({
      url: `${baseURL}/api/quotations/${id}/details`,
      method: "get",
    }),
  },
  reports: {
    dashboardSummary: {
      url: `${baseURL}/api/reports/dashboard-summary`,
      method: "get",
    },
    monthlyRevenue: {
      url: `${baseURL}/api/reports/monthly-revenue`,
      method: "get",
    },
    topCustomers: {
      url: `${baseURL}/api/reports/top-customers`,
      method: "get",
    },
    topProducts: { url: `${baseURL}/api/reports/top-products`, method: "get" },
    paymentMethods: {
      url: `${baseURL}/api/reports/payment-methods`,
      method: "get",
    },
    invoiceStatus: {
      url: `${baseURL}/api/reports/invoice-status`,
      method: "get",
    },
    quotationStatus: {
      url: `${baseURL}/api/reports/quotation-status`,
      method: "get",
    },
  },
};

export default SummaryApi;
