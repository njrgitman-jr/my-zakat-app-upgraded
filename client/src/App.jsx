// routes are defined here
// client/src/App.jsx
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import LandingLogin from "./pages/LandingLogin";
import AdminUsersPage from "./pages/AdminUsersPage";
import InvoiceViewPage from "./pages/InvoiceViewPage";

import {
  HashRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import DashboardPage from "./pages/DashboardPage";
import CustomerPage from "./pages/CustomerPage";
import ProductPage from "./pages/ProductPage";
import InvoiceListPage from "./pages/InvoiceListPage";
import InvoicePage from "./pages/InvoicePage";
import Layout from "./components/Layout";
import PrivateRoute from "./components/PrivateRoute";
import InvoicePrintPage from "./pages/InvoicePrintPage";
import InvoicePrintPage2 from "./pages/InvoicePrintPage2";
import ReturnInvoicePage from "./pages/ReturnInvoicePage";
import RegisterPage from "./pages/RegisterPage"; // ← make sure imported
import AdminCompaniesPage from "./pages/AdminCompaniesPage";

import PaymentListPage from "./pages/payments/PaymentListPage";
import PaymentCreatePage from "./pages/payments/PaymentCreatePage";
import PaymentViewPage from "./pages/payments/PaymentViewPage";
import CustomerStatementPage from "./pages/CustomerStatementPage";
import SettingsPage from "./pages/SettingsPage";
import QuotationListPage from "./pages/QuotationListPage";
import QuotationPage from "./pages/QuotationPage";
import ReportsPage from "./pages/ReportsPage";

function App() {
  return (
    <Router>
      {/*   GLOBAL TOAST CONTAINER (MUST BE HERE) */}
      <ToastContainer
        position="top-right"
        autoClose={3000}
      />
      <Routes>
        {/* Redirect / based on login */}
        <Route
          path="/"
          element={
            localStorage.getItem("loggedIn") === "true" ? (
              <Navigate
                to="/dashboard"
                replace
              />
            ) : (
              <Navigate
                to="/login"
                replace
              />
            )
          }
        />
        {/* Protected routes wrapped in Layout */}
        <Route
          path="/dashboard"
          element={
            <PrivateRoute>
              <Layout>
                <DashboardPage />
              </Layout>
            </PrivateRoute>
          }
        />
        <Route
          path="/customers"
          element={
            <PrivateRoute>
              <Layout>
                <CustomerPage />
              </Layout>
            </PrivateRoute>
          }
        />
        <Route
          path="/products"
          element={
            <PrivateRoute>
              <Layout>
                <ProductPage />
              </Layout>
            </PrivateRoute>
          }
        />
        <Route
          path="/invoices"
          element={
            <PrivateRoute>
              <Layout>
                <InvoiceListPage />
              </Layout>
            </PrivateRoute>
          }
        />
        <Route
          path="/invoice/:id?"
          element={
            <PrivateRoute>
              <Layout>
                <InvoicePage />
              </Layout>
            </PrivateRoute>
          }
        />
        <Route
          path="/invoice-print/:id"
          element={
            <PrivateRoute>
              <InvoicePrintPage />
            </PrivateRoute>
          }
        />
        <Route
          path="/invoice-print2/:id"
          element={
            <PrivateRoute>
              <InvoicePrintPage2 />
            </PrivateRoute>
          }
        />
        //to be delete it open new tab and i made new page dialog instead
        <Route
          path="/return-invoice/:id"
          element={
            <PrivateRoute>
              <ReturnInvoicePage />
            </PrivateRoute>
          }
        />
        <Route
          path="/invoice-view/:id"
          element={
            <PrivateRoute>
              <Layout>
                <InvoiceViewPage />
              </Layout>
            </PrivateRoute>
          }
        />
        {/* 💰 PAYMENTS MODULE */}
        <Route
          path="/payments"
          element={
            <PrivateRoute>
              <Layout>
                <PaymentListPage />
              </Layout>
            </PrivateRoute>
          }
        />
        <Route
          path="/payments/create"
          element={
            <PrivateRoute>
              <Layout>
                <PaymentCreatePage />
              </Layout>
            </PrivateRoute>
          }
        />
        <Route
          path="/payments/:id"
          element={
            <PrivateRoute>
              <Layout>
                <PaymentViewPage />
              </Layout>
            </PrivateRoute>
          }
        />
        <Route
          path="/login"
          element={<LandingLogin />}
        />
        <Route
          path="/admin/companies"
          element={
            <PrivateRoute adminOnly>
              <Layout>
                <AdminCompaniesPage />
              </Layout>
            </PrivateRoute>
          }
        />
        <Route
          path="/myregister"
          element={
            <PrivateRoute adminOnly>
              <Layout>
                <RegisterPage />
              </Layout>
            </PrivateRoute>
          }
        />
        <Route
          path="/admin/users"
          element={
            <PrivateRoute adminOnly>
              <Layout>
                <AdminUsersPage />
              </Layout>
            </PrivateRoute>
          }
        />
        <Route
          path="/customer-statement/:customerId"
          element={
            <PrivateRoute>
              <Layout>
                <CustomerStatementPage />
              </Layout>
            </PrivateRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <PrivateRoute>
              <Layout>
                <SettingsPage />
              </Layout>
            </PrivateRoute>
          }
        />
        <Route
          path="/quotes"
          element={
            <PrivateRoute>
              <Layout>
                <QuotationListPage />
              </Layout>
            </PrivateRoute>
          }
        />
        <Route
          path="/quote/:id?"
          element={
            <PrivateRoute>
              <Layout>
                <QuotationPage />
              </Layout>
            </PrivateRoute>
          }
        />
        <Route
          path="/reports"
          element={
            <PrivateRoute>
              <Layout>
                <ReportsPage />
              </Layout>
            </PrivateRoute>
          }
        />
      </Routes>
    </Router>
  );
}

export default App;
