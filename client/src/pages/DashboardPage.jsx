// client/src/pages/DashboardPage.jsx

import {
  Box,
  Typography,
  Paper,
  Grid,
  Card,
  CardContent,
  CircularProgress,
  Avatar,
  Stack,
  Divider,
  useTheme,
  alpha,
  Skeleton,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import { useEffect, useState, useCallback, useRef } from "react";
import SummaryApi from "../common/SummaryApi";
import axiosAuth from "../common/axiosAuth";
import {
  People as CustomersIcon,
  Inventory as ProductsIcon,
  ReceiptLong as InvoicesIcon,
  AssignmentReturn as ReturnsIcon,
  TrendingUp as RevenueIcon,
  CheckCircle as PaidIcon,
  Pending as PendingIcon,
  ShoppingCart as QuoteIcon,
  AttachMoney as MoneyIcon,
  Dashboard as DashboardIcon,
  Refresh as RefreshIcon,
} from "@mui/icons-material";
import { formatPrice } from "../utils/numberFormat";

// Skeleton Card Component
const SkeletonCard = () => (
  <Card sx={{ borderRadius: 3, height: "100%" }}>
    <CardContent>
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="flex-start"
      >
        <Box sx={{ flex: 1 }}>
          <Skeleton
            variant="text"
            width={80}
            height={20}
          />
          <Skeleton
            variant="text"
            width={100}
            height={40}
          />
          <Skeleton
            variant="text"
            width={120}
            height={16}
          />
        </Box>
        <Skeleton
          variant="circular"
          width={48}
          height={48}
        />
      </Stack>
    </CardContent>
  </Card>
);

// Spinning Card Component for loading state
const SpinningCard = ({ title, icon, color }) => (
  <Card sx={{ borderRadius: 3, height: "100%" }}>
    <CardContent>
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="flex-start"
      >
        <Box>
          <Typography
            variant="body2"
            color="text.secondary"
            gutterBottom
          >
            {title}
          </Typography>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 1 }}>
            <CircularProgress
              size={24}
              thickness={4}
              sx={{ color: color }}
            />
            <Typography
              variant="body2"
              color="text.secondary"
            >
              Loading...
            </Typography>
          </Box>
        </Box>
        <Avatar
          sx={{
            bgcolor: alpha(color, 0.1),
            color: color,
            width: 48,
            height: 48,
          }}
        >
          {icon}
        </Avatar>
      </Stack>
    </CardContent>
  </Card>
);

export default function DashboardPage() {
  const navigate = useNavigate();
  const theme = useTheme();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [totals, setTotals] = useState({
    customers: 0,
    products: 0,
    invoices: 0,
    returns: 0,
    quotations: 0,
    totalRevenue: 0,
    totalPaidAmount: 0,
    paidInvoices: 0,
    pendingInvoices: 0,
  });

  const loadedRef = useRef(false);
  const abortControllerRef = useRef(null);

  const loadTotals = useCallback(async (isRefresh = false) => {
    if (!isRefresh && loadedRef.current) return;

    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    abortControllerRef.current = new AbortController();

    try {
      // Fetch all data in parallel
      const results = await Promise.allSettled([
        axiosAuth.get(SummaryApi.customers.getAll.url, {
          signal: abortControllerRef.current.signal,
        }),
        axiosAuth.get(SummaryApi.products.getAll.url, {
          signal: abortControllerRef.current.signal,
        }),
        axiosAuth.get(SummaryApi.invoices.getAll.url, {
          signal: abortControllerRef.current.signal,
        }),
        axiosAuth.get(SummaryApi.invoices.getReturnsCount.url, {
          signal: abortControllerRef.current.signal,
        }),
        axiosAuth.get(SummaryApi.quotations.getAll.url, {
          signal: abortControllerRef.current.signal,
        }),
        axiosAuth.get(SummaryApi.payments.getAll.url, {
          signal: abortControllerRef.current.signal,
        }),
      ]);

      const customersData =
        results[0].status === "fulfilled" ? results[0].value.data : [];
      const productsData =
        results[1].status === "fulfilled" ? results[1].value.data : [];
      const invoicesData =
        results[2].status === "fulfilled" ? results[2].value.data : [];
      const returnsData =
        results[3].status === "fulfilled"
          ? results[3].value.data
          : { count: 0 };
      const quotationsData =
        results[4].status === "fulfilled" ? results[4].value.data : [];
      const paymentsData =
        results[5].status === "fulfilled" ? results[5].value.data : [];

      const invoices = invoicesData || [];
      const totalRevenue = invoices.reduce(
        (sum, inv) => sum + (parseFloat(inv.TotalAmount) || 0),
        0
      );

      // Calculate total paid amount from payments table (positive amounts only, not reversed)
      const postedPayments = paymentsData.filter(
        (p) => p.Status === "Posted" && p.Amount > 0
      );
      const totalPaidAmount = postedPayments.reduce(
        (sum, p) => sum + (parseFloat(p.Amount) || 0),
        0
      );

      // DEBUG: Log payments and invoices
      console.log("===== DASHBOARD DEBUG =====");
      console.log(
        "Posted Payments:",
        postedPayments.map((p) => ({
          PaymentId: p.PaymentId,
          CustomerId: p.CustomerId,
          Amount: p.Amount,
          Status: p.Status,
        }))
      );
      console.log(
        "Invoices:",
        invoices.map((i) => ({
          InvoiceId: i.InvoiceId,
          CustomerId: i.CustomerId,
          TotalAmount: i.TotalAmount,
          CustName: i.CustName,
        }))
      );

      // Create a map of customer to total paid amount
      const customerPaymentMap = new Map();
      for (const payment of postedPayments) {
        const customerId = payment.CustomerId;
        const amount = parseFloat(payment.Amount) || 0;
        customerPaymentMap.set(
          customerId,
          (customerPaymentMap.get(customerId) || 0) + amount
        );
      }

      console.log(
        "Customer Payment Map:",
        Array.from(customerPaymentMap.entries())
      );

      // Group invoices by customer and sort by InvoiceId (oldest first)
      const customerInvoicesMap = new Map();
      for (const inv of invoices) {
        const customerId = inv.CustomerId;
        if (!customerInvoicesMap.has(customerId)) {
          customerInvoicesMap.set(customerId, []);
        }
        customerInvoicesMap.get(customerId).push({
          invoiceId: inv.InvoiceId,
          totalAmount: parseFloat(inv.TotalAmount) || 0,
          isPaid: false,
          customerId: customerId,
        });
      }

      // Sort invoices by InvoiceId (oldest first) for each customer
      for (const [customerId, customerInvoices] of customerInvoicesMap) {
        customerInvoices.sort((a, b) => a.invoiceId - b.invoiceId);
      }

      console.log(
        "Customer Invoices Map:",
        Array.from(customerInvoicesMap.entries()).map(([cid, invs]) => ({
          customerId: cid,
          invoices: invs.map((i) => ({
            invoiceId: i.invoiceId,
            totalAmount: i.totalAmount,
          })),
        }))
      );

      // Apply payments to invoices (oldest first)
      let totalPaidAmountCalculated = 0;
      for (const [customerId, customerInvoices] of customerInvoicesMap) {
        let remainingPayment = customerPaymentMap.get(customerId) || 0;
        console.log(
          `Customer ${customerId}: Remaining Payment = ${remainingPayment}`
        );

        for (const inv of customerInvoices) {
          if (remainingPayment <= 0) break;

          console.log(
            `  Invoice ${inv.invoiceId}: Total = ${inv.totalAmount}, Remaining = ${remainingPayment}`
          );

          if (remainingPayment >= inv.totalAmount) {
            inv.isPaid = true;
            remainingPayment -= inv.totalAmount;
            totalPaidAmountCalculated += inv.totalAmount;
            console.log(`    -> FULLY PAID! Remaining: ${remainingPayment}`);
          } else if (
            remainingPayment > 0 &&
            remainingPayment < inv.totalAmount
          ) {
            // Partial payment - invoice has some payment but not fully paid
            inv.isPaid = true; // CHANGE THIS TO true if you want to count partial payments
            inv.isPartial = true;
            totalPaidAmountCalculated += remainingPayment;
            remainingPayment = 0;
            console.log(
              `    -> PARTIAL PAYMENT: Invoice has payment of ${remainingPayment}`
            );
          } else {
            console.log(`    -> NO PAYMENT`);
          }
        }
      }

      // Count paid invoices
      let paidInvoicesCount = 0;
      for (const invoices of customerInvoicesMap.values()) {
        for (const inv of invoices) {
          if (inv.isPaid) {
            paidInvoicesCount++;
          }
        }
      }

      const pendingInvoicesCount = invoices.length - paidInvoicesCount;

      console.log("FINAL RESULTS:", {
        totalRevenue,
        totalPaidAmountFromPayments: totalPaidAmount,
        totalPaidAmountCalculated,
        paidInvoicesCount,
        pendingInvoicesCount,
        invoicesCount: invoices.length,
      });
      console.log("==========================");

      setTotals({
        customers: customersData?.length || 0,
        products: productsData?.length || 0,
        invoices: invoices.length,
        returns: returnsData?.count || 0,
        quotations: quotationsData?.length || 0,
        totalRevenue: totalRevenue,
        totalPaidAmount: totalPaidAmount,
        paidInvoices: paidInvoicesCount,
        pendingInvoices: pendingInvoicesCount,
      });

      loadedRef.current = true;
    } catch (err) {
      if (err.name !== "AbortError" && err.code !== "ERR_CANCELED") {
        console.error("Dashboard totals error:", err);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
      abortControllerRef.current = null;
    }
  }, []);

  useEffect(() => {
    loadTotals(false);

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [loadTotals]);

  const handleRefresh = async () => {
    await loadTotals(true);
  };

  const StatCard = ({
    title,
    value,
    icon,
    color,
    onClick,
    subValue,
    loading: cardLoading,
  }) => (
    <Card
      sx={{
        cursor: onClick ? "pointer" : "default",
        transition: "transform 0.2s, box-shadow 0.2s",
        "&:hover": onClick
          ? {
              transform: "translateY(-4px)",
              boxShadow: theme.shadows[8],
            }
          : {},
        borderRadius: 3,
        height: "100%",
      }}
      onClick={onClick}
    >
      <CardContent>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="flex-start"
        >
          <Box>
            <Typography
              variant="body2"
              color="text.secondary"
              gutterBottom
            >
              {title}
            </Typography>
            {cardLoading ? (
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 1 }}>
                <CircularProgress
                  size={24}
                  thickness={4}
                  sx={{ color: color }}
                />
                <Typography
                  variant="body2"
                  color="text.secondary"
                >
                  Loading...
                </Typography>
              </Box>
            ) : (
              <>
                <Typography
                  variant="h4"
                  fontWeight="bold"
                >
                  {typeof value === "number" ? value.toLocaleString() : value}
                </Typography>
                {subValue && (
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ mt: 0.5, display: "block" }}
                  >
                    {subValue}
                  </Typography>
                )}
              </>
            )}
          </Box>
          <Avatar
            sx={{
              bgcolor: alpha(color, 0.1),
              color: color,
              width: 48,
              height: 48,
            }}
          >
            {icon}
          </Avatar>
        </Stack>
      </CardContent>
    </Card>
  );

  if (loading && !loadedRef.current) {
    return (
      <Box sx={{ p: 3 }}>
        <Box sx={{ mb: 4 }}>
          <Skeleton
            variant="text"
            width={200}
            height={40}
          />
          <Skeleton
            variant="text"
            width={300}
            height={24}
          />
        </Box>
        <Grid
          container
          spacing={3}
          sx={{ mb: 4 }}
        >
          {[1, 2, 3, 4].map((i) => (
            <Grid
              size={{ xs: 12, sm: 6, md: 3 }}
              key={i}
            >
              <SkeletonCard />
            </Grid>
          ))}
        </Grid>
        <Grid
          container
          spacing={3}
          sx={{ mb: 4 }}
        >
          {[1, 2, 3, 4].map((i) => (
            <Grid
              size={{ xs: 12, sm: 6, md: 3 }}
              key={i}
            >
              <SkeletonCard />
            </Grid>
          ))}
        </Grid>
        <Paper sx={{ p: 3, borderRadius: 3 }}>
          <Skeleton
            variant="text"
            width={150}
            height={28}
          />
          <Divider sx={{ my: 2 }} />
          <Grid
            container
            spacing={2}
          >
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Grid
                size={{ xs: 6, sm: 4, md: 2 }}
                key={i}
              >
                <Skeleton
                  variant="rounded"
                  height={100}
                />
              </Grid>
            ))}
          </Grid>
        </Paper>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      {/* Header Section */}
      <Box
        sx={{
          mb: 4,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 2,
        }}
      >
        <Box>
          <Typography
            variant="h4"
            fontWeight="bold"
            gutterBottom
            sx={{ display: "flex", alignItems: "center", gap: 1 }}
          >
            <DashboardIcon
              sx={{ fontSize: 32, color: theme.palette.primary.main }}
            />
            Dashboard
          </Typography>
          <Typography
            variant="body1"
            color="text.secondary"
          >
            Welcome back! Here's an overview of your business performance.
          </Typography>
        </Box>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            cursor: "pointer",
            p: 1,
            borderRadius: 2,
            "&:hover": { bgcolor: alpha(theme.palette.primary.main, 0.05) },
          }}
          onClick={handleRefresh}
        >
          <RefreshIcon
            sx={{
              fontSize: 20,
              color: refreshing ? theme.palette.primary.main : "text.secondary",
              animation: refreshing ? "spin 1s linear infinite" : "none",
            }}
          />
          <Typography
            variant="body2"
            color="text.secondary"
          >
            {refreshing ? "Refreshing..." : "Refresh"}
          </Typography>
        </Box>
      </Box>

      {/* Key Metrics Row 1 */}
      <Grid
        container
        spacing={3}
        sx={{ mb: 4 }}
      >
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            title="Total Revenue"
            value={formatPrice(totals.totalRevenue)}
            icon={<RevenueIcon />}
            color="#4caf50"
            subValue="All time sales"
            loading={refreshing}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            title="Invoices"
            value={totals.invoices}
            icon={<InvoicesIcon />}
            color="#1976d2"
            onClick={() => navigate("/invoices")}
            subValue={`${totals.paidInvoices} Paid · ${totals.pendingInvoices} Pending`}
            loading={refreshing}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            title="Paid Invoices"
            value={totals.paidInvoices}
            icon={<PaidIcon />}
            color="#2e7d32"
            onClick={() => navigate("/invoices")}
            subValue={`Amount: ${formatPrice(totals.totalPaidAmount)}`}
            loading={refreshing}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            title="Pending Invoices"
            value={totals.pendingInvoices}
            icon={<PendingIcon />}
            color="#ed6c02"
            onClick={() => navigate("/invoices")}
            loading={refreshing}
          />
        </Grid>
      </Grid>

      {/* Key Metrics Row 2 */}
      <Grid
        container
        spacing={3}
        sx={{ mb: 4 }}
      >
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            title="Customers"
            value={totals.customers}
            icon={<CustomersIcon />}
            color="#00796b"
            onClick={() => navigate("/customers")}
            subValue="Total clients"
            loading={refreshing}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            title="Products"
            value={totals.products}
            icon={<ProductsIcon />}
            color="#e65100"
            onClick={() => navigate("/products")}
            subValue="Inventory items"
            loading={refreshing}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            title="Quotations"
            value={totals.quotations}
            icon={<QuoteIcon />}
            color="#0288d1"
            onClick={() => navigate("/quotes")}
            subValue="Pending approvals"
            loading={refreshing}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            title="Returns"
            value={totals.returns}
            icon={<ReturnsIcon />}
            color="#c62828"
            subValue="Credit notes"
            loading={refreshing}
          />
        </Grid>
      </Grid>

      {/* Quick Actions Section */}
      <Paper sx={{ p: 3, borderRadius: 3 }}>
        <Typography
          variant="h6"
          fontWeight="bold"
          gutterBottom
        >
          Quick Actions
        </Typography>
        <Divider sx={{ mb: 2 }} />
        <Grid
          container
          spacing={2}
        >
          {[
            {
              title: "New Invoice",
              icon: <InvoicesIcon />,
              path: "/invoice",
              color: "#1976d2",
            },
            {
              title: "New Quotation",
              icon: <QuoteIcon />,
              path: "/quote",
              color: "#0288d1",
            },
            {
              title: "Add Customer",
              icon: <CustomersIcon />,
              path: "/customers",
              color: "#00796b",
            },
            {
              title: "Add Product",
              icon: <ProductsIcon />,
              path: "/products",
              color: "#e65100",
            },
            {
              title: "Record Payment",
              icon: <MoneyIcon />,
              path: "/payments/create",
              color: "#9c27b0",
            },
            {
              title: "View Reports",
              icon: <RevenueIcon />,
              path: "/reports",
              color: "#ed6c02",
            },
          ].map((action) => (
            <Grid
              size={{ xs: 6, sm: 4, md: 2 }}
              key={action.title}
            >
              <Card
                sx={{
                  textAlign: "center",
                  py: 2,
                  cursor: "pointer",
                  transition: "all 0.2s",
                  "&:hover": {
                    bgcolor: alpha(action.color, 0.05),
                    transform: "translateY(-2px)",
                  },
                }}
                onClick={() => navigate(action.path)}
              >
                <Avatar
                  sx={{
                    bgcolor: alpha(action.color, 0.1),
                    color: action.color,
                    width: 48,
                    height: 48,
                    mx: "auto",
                    mb: 1,
                  }}
                >
                  {action.icon}
                </Avatar>
                <Typography
                  variant="body2"
                  fontWeight="500"
                >
                  {action.title}
                </Typography>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Paper>

      <style>
        {`
          @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
        `}
      </style>
    </Box>
  );
}