// client/src/pages/ReportsPage.jsx - COMPLETELY FIXED - ONLY FETCHES ON APPLY FILTER CLICK

import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box, Typography, Paper, Grid, Card, CardContent, CircularProgress,
  Avatar, Stack, Divider, useTheme, alpha, Tabs, Tab, Button, IconButton,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Chip,
  FormControl, InputLabel, Select, MenuItem, TextField, Alert, Snackbar, Skeleton,
} from "@mui/material";
import {
  Download as DownloadIcon, PictureAsPdf as PdfIcon, TableChart as ExcelIcon,
  TrendingUp as RevenueIcon, ReceiptLong as InvoiceIcon, People as CustomersIcon,
  Inventory as ProductsIcon, RequestQuote as QuoteIcon, AssignmentReturn as ReturnIcon,
  AttachMoney as MoneyIcon, Refresh as RefreshIcon, BarChart as BarChartIcon,
  Pending as PendingIcon, CheckCircle as CheckCircleIcon, Cancel as CancelIcon,
} from "@mui/icons-material";
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area,
} from "recharts";
import axiosAuth from "../common/axiosAuth";
import SummaryApi from "../common/SummaryApi";
import { formatPrice } from "../utils/numberFormat";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const COLORS = ["#1976d2", "#2e7d32", "#ed6c02", "#9c27b0", "#d32f2f", "#0288d1", "#00796b", "#e65100"];

const DATE_RANGES = {
  ALL: "all",
  TODAY: "today",
  YESTERDAY: "yesterday",
  THIS_WEEK: "this_week",
  LAST_WEEK: "last_week",
  THIS_MONTH: "this_month",
  LAST_MONTH: "last_month",
  THIS_QUARTER: "this_quarter",
  THIS_YEAR: "this_year",
  CUSTOM: "custom",
};

const getDateRange = (range, customStart, customEnd) => {
  const now = new Date();
  const start = new Date();
  const end = new Date();
  
  switch (range) {
    case DATE_RANGES.ALL:
      return { start: null, end: null };
    case DATE_RANGES.TODAY:
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      break;
    case DATE_RANGES.YESTERDAY:
      start.setDate(now.getDate() - 1);
      start.setHours(0, 0, 0, 0);
      end.setDate(now.getDate() - 1);
      end.setHours(23, 59, 59, 999);
      break;
    case DATE_RANGES.THIS_WEEK:
      start.setDate(now.getDate() - now.getDay());
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      break;
    case DATE_RANGES.LAST_WEEK:
      start.setDate(now.getDate() - now.getDay() - 7);
      start.setHours(0, 0, 0, 0);
      end.setDate(now.getDate() - now.getDay() - 1);
      end.setHours(23, 59, 59, 999);
      break;
    case DATE_RANGES.THIS_MONTH:
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      break;
    case DATE_RANGES.LAST_MONTH:
      start.setMonth(now.getMonth() - 1);
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      end.setMonth(now.getMonth());
      end.setDate(0);
      end.setHours(23, 59, 59, 999);
      break;
    case DATE_RANGES.THIS_QUARTER:
      const currentQuarter = Math.floor(now.getMonth() / 3);
      start.setMonth(currentQuarter * 3, 1);
      start.setHours(0, 0, 0, 0);
      end.setMonth((currentQuarter + 1) * 3, 0);
      end.setHours(23, 59, 59, 999);
      break;
    case DATE_RANGES.THIS_YEAR:
      start.setMonth(0, 1);
      start.setHours(0, 0, 0, 0);
      end.setMonth(11, 31);
      end.setHours(23, 59, 59, 999);
      break;
    case DATE_RANGES.CUSTOM:
      return { 
        start: customStart ? new Date(customStart) : null, 
        end: customEnd ? new Date(customEnd) : null 
      };
    default:
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
  }
  return { start, end };
};

const formatDateForAPI = (date) => {
  if (!date) return null;
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Skeleton Card Component
const SkeletonStatCard = () => (
  <Card sx={{ borderRadius: 3, height: "100%" }}>
    <CardContent>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
        <Box sx={{ flex: 1 }}>
          <Skeleton variant="text" width={80} height={20} />
          <Skeleton variant="text" width={100} height={40} sx={{ mt: 1 }} />
          <Skeleton variant="text" width={120} height={16} sx={{ mt: 1 }} />
        </Box>
        <Skeleton variant="circular" width={48} height={48} />
      </Stack>
    </CardContent>
  </Card>
);

export default function ReportsPage() {
  const navigate = useNavigate();
  const theme = useTheme();
  const [tabValue, setTabValue] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dateRange, setDateRange] = useState(DATE_RANGES.ALL);
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });

  const [summary, setSummary] = useState({
    totalRevenue: 0,
    totalPaid: 0,
    totalInvoices: 0,
    totalCustomers: 0,
    totalProducts: 0,
    totalQuotations: 0,
    totalReturns: 0,
    fullyPaidCount: 0,
    fullyPaidAmount: 0,
    partiallyPaidCount: 0,
    partiallyPaidAmount: 0,
    partiallyPaidReceived: 0,
    openCount: 0,
    openAmount: 0,
  });
  const [monthlyRevenue, setMonthlyRevenue] = useState([]);
  const [topCustomers, setTopCustomers] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [invoiceStatus, setInvoiceStatus] = useState({ Open: { count: 0, amount: 0 }, Partial: { count: 0, amount: 0 }, Paid: { count: 0, amount: 0 } });
  const [quotationData, setQuotationData] = useState([]);
  const [returnsData, setReturnsData] = useState([
    { name: "Total Returns", value: 0, amount: 0 },
    { name: "Invoices with Returns", value: 0, amount: 0 },
    { name: "Return Rate", value: "0", amount: 0 },
  ]);

  const abortControllerRef = useRef(null);
  const tabs = [
    { label: "Sales Overview", icon: <RevenueIcon /> },
    { label: "Financial", icon: <MoneyIcon /> },
    { label: "Customers", icon: <CustomersIcon /> },
    { label: "Products", icon: <ProductsIcon /> },
    { label: "Quotations", icon: <QuoteIcon /> },
    { label: "Returns", icon: <ReturnIcon /> },
  ];

  const fetchReportData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    if (abortControllerRef.current) abortControllerRef.current.abort();
    abortControllerRef.current = new AbortController();
    const signal = abortControllerRef.current.signal;

    try {
      const { start, end } = getDateRange(dateRange, customStartDate, customEndDate);
      let dateParams = '';
      if (start && end && dateRange !== DATE_RANGES.ALL) {
        const startDate = formatDateForAPI(start);
        const endDate = formatDateForAPI(end);
        dateParams = `?startDate=${startDate}&endDate=${endDate}`;
      }

      // Fetch all reports - ALL endpoints get date parameters
      const [
        dashboardRes, monthlyRes, topCustomersRes, topProductsRes,
        paymentMethodsRes, invoiceStatusRes
      ] = await Promise.allSettled([
        axiosAuth.get(`${SummaryApi.reports.dashboardSummary.url}${dateParams}`, { signal }),
        axiosAuth.get(`${SummaryApi.reports.monthlyRevenue.url}${dateParams}`, { signal }),
        axiosAuth.get(`${SummaryApi.reports.topCustomers.url}?limit=10${dateParams ? `&${dateParams.substring(1)}` : ''}`, { signal }),
        axiosAuth.get(`${SummaryApi.reports.topProducts.url}?limit=10${dateParams ? `&${dateParams.substring(1)}` : ''}`, { signal }),
        axiosAuth.get(`${SummaryApi.reports.paymentMethods.url}${dateParams}`, { signal }),
        axiosAuth.get(`${SummaryApi.reports.invoiceStatus.url}${dateParams}`, { signal }),
      ]);

      if (dashboardRes.status === 'fulfilled' && dashboardRes.value.data) {
        setSummary(prev => ({ ...prev, ...dashboardRes.value.data }));
      }
      if (monthlyRes.status === 'fulfilled' && monthlyRes.value.data) {
        setMonthlyRevenue(monthlyRes.value.data);
      }
      if (topCustomersRes.status === 'fulfilled' && topCustomersRes.value.data) {
        setTopCustomers(topCustomersRes.value.data);
      }

      // Top Products with fallback
      if (topProductsRes.status === 'fulfilled' && topProductsRes.value.data && topProductsRes.value.data.length > 0) {
        setTopProducts(topProductsRes.value.data);
      } else {
        try {
          const allInvoicesRes = await axiosAuth.get(`${SummaryApi.invoices.getAll.url}${dateParams}`, { signal });
          const allInvoices = allInvoicesRes.data || [];
          const productSales = new Map();
          
          for (const invoice of allInvoices) {
            try {
              const detailsRes = await axiosAuth.get(SummaryApi.invoices.getById(invoice.InvoiceId).url, { signal });
              const details = detailsRes.data?.InvoiceDetails || [];
              for (const detail of details) {
                const productName = detail.ProductName || detail.ProductId;
                if (!productName || productName === 'fakeProd-01254') continue;
                const qty = parseFloat(detail.Qty) || 0;
                const revenue = qty * (parseFloat(detail.UnitPrice) || 0);
                if (productSales.has(productName)) {
                  const existing = productSales.get(productName);
                  existing.quantity += qty;
                  existing.revenue += revenue;
                } else {
                  productSales.set(productName, { name: productName, quantity: qty, revenue: revenue });
                }
              }
            } catch (err) {
              console.error("Error fetching details:", invoice.InvoiceId);
            }
          }
          const calculatedProducts = Array.from(productSales.values())
            .filter(p => p.quantity > 0 && p.revenue > 0)
            .sort((a, b) => b.revenue - a.revenue)
            .slice(0, 10);
          setTopProducts(calculatedProducts);
        } catch (err) {
          console.error("Failed to calculate top products:", err);
        }
      }

      if (paymentMethodsRes.status === 'fulfilled' && paymentMethodsRes.value.data) {
        setPaymentMethods(paymentMethodsRes.value.data);
      }
      
      // Process invoice status for financial breakdown
      if (invoiceStatusRes.status === 'fulfilled' && invoiceStatusRes.value.data) {
        const statusData = invoiceStatusRes.value.data;
        setInvoiceStatus(statusData);
        
        const fullyPaidCount = statusData.Paid?.count || 0;
        const fullyPaidAmount = statusData.Paid?.amount || 0;
        const partiallyPaidCount = statusData.Partial?.count || 0;
        const partiallyPaidAmount = statusData.Partial?.amount || 0;
        const openCount = statusData.Open?.count || 0;
        const openAmount = statusData.Open?.amount || 0;
        
        const totalPaymentsReceived = dashboardRes.status === 'fulfilled' && dashboardRes.value.data?.totalPaid 
          ? dashboardRes.value.data.totalPaid 
          : 0;
        
        let partiallyPaidReceived = Math.max(0, totalPaymentsReceived - fullyPaidAmount);
        
        try {
          const partialPaymentsRes = await axiosAuth.get(`/api/reports/partial-payments${dateParams}`, { signal });
          if (partialPaymentsRes.data && partialPaymentsRes.data.totalReceived !== undefined) {
            partiallyPaidReceived = partialPaymentsRes.data.totalReceived;
          }
        } catch (err) {
          console.log("Using calculated partial payments value");
        }
        
        setSummary(prev => ({
          ...prev,
          fullyPaidCount,
          fullyPaidAmount,
          partiallyPaidCount,
          partiallyPaidAmount,
          partiallyPaidReceived,
          openCount,
          openAmount,
          totalPaid: totalPaymentsReceived,
        }));
      }

      // Fetch quotations with date filter
      const quotationsRes = await axiosAuth.get(`${SummaryApi.quotations.getAll.url}${dateParams}`, { signal });
      const quotations = quotationsRes.data || [];
      const quoteStatusMap = new Map();
      quotations.forEach(quote => {
        const status = quote.Status || "DRAFT";
        quoteStatusMap.set(status, (quoteStatusMap.get(status) || 0) + 1);
      });
      setQuotationData(Array.from(quoteStatusMap.entries()).map(([name, count]) => ({ name, count })));

      // Fetch returns data with date filter
      try {
        const returnsRes = await axiosAuth.get(`/api/reports/returns-summary${dateParams}`, { signal });
        const returnsSummary = returnsRes.data || {};
        
        const totalReturns = returnsSummary.totalReturns || 0;
        const totalReturnAmount = returnsSummary.totalReturnAmount || 0;
        const invoicesWithReturnsCount = returnsSummary.invoicesWithReturns || 0;
        const returnRate = returnsSummary.returnRate || 0;
        
        setReturnsData([
          { name: "Total Returns", value: totalReturns, amount: totalReturnAmount },
          { name: "Invoices with Returns", value: invoicesWithReturnsCount, amount: 0 },
          { name: "Return Rate", value: returnRate.toString(), amount: 0 },
        ]);
      } catch (err) {
        console.error("Failed to fetch returns data:", err);
      }

    } catch (err) {
      if (err.name !== 'AbortError' && err.code !== 'ERR_CANCELED') {
        console.error("Report data error:", err);
        setSnackbar({ open: true, message: "Failed to load report data", severity: "error" });
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [dateRange, customStartDate, customEndDate]);

  // ONLY fetch on initial load
  useEffect(() => {
    fetchReportData(false);
    return () => {
      if (abortControllerRef.current) abortControllerRef.current.abort();
    };
  }, []); // Empty dependency array - ONLY RUNS ONCE on mount

  const handleRefresh = () => fetchReportData(true);
  const handleTabChange = (event, newValue) => setTabValue(newValue);
  
  // Handle Apply Filter button click
  const handleApplyFilter = () => {
    fetchReportData(true);
  };
  
  // Handle Clear Filters button click
  const handleClearFilters = () => {
    setDateRange(DATE_RANGES.ALL);
    setCustomStartDate("");
    setCustomEndDate("");
    fetchReportData(true);
  };

  const exportToExcel = () => {
    let exportData = [];
    switch (tabValue) {
      case 0:
        exportData = monthlyRevenue.map(m => ({ Month: m.month, Revenue: m.revenue, "Invoice Count": m.count }));
        break;
      case 1:
        exportData = [
          { "Metric": "Total Revenue", "Amount (SAR)": summary.totalRevenue, "Count": summary.totalInvoices },
          { "Metric": "Fully Paid (Closed) Invoices", "Amount (SAR)": summary.fullyPaidAmount, "Count": summary.fullyPaidCount },
          { "Metric": "Partially Paid Invoices", "Amount (SAR)": summary.partiallyPaidAmount, "Count": summary.partiallyPaidCount },
          { "Metric": "Partially Paid - Received", "Amount (SAR)": summary.partiallyPaidReceived, "Count": "-" },
          { "Metric": "Open (Unpaid) Invoices", "Amount (SAR)": summary.openAmount, "Count": summary.openCount },
          { "Metric": "Total Payments Received", "Amount (SAR)": summary.totalPaid, "Count": "-" },
          { "Metric": "Pending Amount", "Amount (SAR)": summary.openAmount + (summary.partiallyPaidAmount - summary.partiallyPaidReceived), "Count": "-" },
        ];
        break;
      case 2:
        exportData = topCustomers.map(c => ({ "Customer Name": c.name, "Total Spent": c.totalSpent, "Invoice Count": c.invoiceCount }));
        break;
      case 3:
        exportData = topProducts.map(p => ({ "Product Name": p.name, "Quantity Sold": p.quantity, Revenue: p.revenue }));
        break;
      case 4:
        exportData = quotationData.map(q => ({ Status: q.name, Count: q.count }));
        break;
      case 5:
        exportData = returnsData.map(r => ({ Metric: r.name, Value: r.value, "Amount (SAR)": r.amount }));
        break;
    }
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, tabs[tabValue].label);
    XLSX.writeFile(wb, `${tabs[tabValue].label}_Report.xlsx`);
    setSnackbar({ open: true, message: "Report exported to Excel", severity: "success" });
  };

  const exportToPDF = () => {
    const doc = new jsPDF({ orientation: "landscape" });
    doc.setFontSize(16);
    doc.text(`${tabs[tabValue].label} Report`, 14, 15);
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 25);
    doc.text(`Date Range: ${dateRange.replace(/_/g, " ")}`, 14, 32);

    let tableData = [], headers = [];
    switch (tabValue) {
      case 0:
        headers = ["Month", "Revenue (SAR)", "Invoice Count"];
        tableData = monthlyRevenue.map(m => [m.month, m.revenue?.toFixed(2) || '0', m.count]);
        break;
      case 1:
        headers = ["Metric", "Amount (SAR)", "Count"];
        tableData = [
          ["Total Revenue", summary.totalRevenue?.toFixed(2) || '0', summary.totalInvoices],
          ["Fully Paid (Closed) Invoices", summary.fullyPaidAmount?.toFixed(2) || '0', summary.fullyPaidCount],
          ["Partially Paid Invoices", summary.partiallyPaidAmount?.toFixed(2) || '0', summary.partiallyPaidCount],
          ["Partially Paid - Received", summary.partiallyPaidReceived?.toFixed(2) || '0', "-"],
          ["Open (Unpaid) Invoices", summary.openAmount?.toFixed(2) || '0', summary.openCount],
          ["Total Payments Received", summary.totalPaid?.toFixed(2) || '0', "-"],
          ["Pending Amount", (summary.openAmount + (summary.partiallyPaidAmount - summary.partiallyPaidReceived))?.toFixed(2) || '0', "-"],
        ];
        break;
      case 2:
        headers = ["Customer Name", "Total Spent (SAR)", "Invoice Count"];
        tableData = topCustomers.map(c => [c.name, c.totalSpent?.toFixed(2) || '0', c.invoiceCount]);
        break;
      case 3:
        headers = ["Product Name", "Quantity Sold", "Revenue (SAR)"];
        tableData = topProducts.map(p => [p.name, p.quantity, p.revenue?.toFixed(2) || '0']);
        break;
      case 4:
        headers = ["Status", "Count"];
        tableData = quotationData.map(q => [q.name, q.count]);
        break;
      case 5:
        headers = ["Metric", "Value", "Amount (SAR)"];
        tableData = returnsData.map(r => [r.name, r.value, r.amount?.toFixed(2) || '0']);
        break;
    }
    autoTable(doc, { head: [headers], body: tableData, startY: 40, styles: { fontSize: 8 } });
    doc.save(`${tabs[tabValue].label}_Report.pdf`);
    setSnackbar({ open: true, message: "Report exported to PDF", severity: "success" });
  };

  const StatCard = ({ title, value, icon, color, onClick, subValue, count, loading: cardLoading }) => (
    <Card sx={{ cursor: onClick ? "pointer" : "default", transition: "transform 0.2s", "&:hover": onClick ? { transform: "translateY(-4px)" } : {}, borderRadius: 3, height: "100%" }} onClick={onClick}>
      <CardContent>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
          <Box sx={{ flex: 1 }}>
            <Typography variant="body2" color="text.secondary" gutterBottom>{title}</Typography>
            {cardLoading ? (
              <>
                <Skeleton variant="text" width={100} height={40} />
                {subValue && <Skeleton variant="text" width={120} height={16} sx={{ mt: 0.5 }} />}
                {count !== undefined && <Skeleton variant="text" width={80} height={16} sx={{ mt: 0.5 }} />}
              </>
            ) : (
              <>
                <Typography variant="h4" fontWeight="bold">{typeof value === 'number' ? value.toLocaleString() : value}</Typography>
                {subValue && <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: "block" }}>{subValue}</Typography>}
                {count !== undefined && <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>{count} Invoices</Typography>}
              </>
            )}
          </Box>
          <Avatar sx={{ bgcolor: alpha(color, 0.1), color: color, width: 48, height: 48 }}>{icon}</Avatar>
        </Stack>
      </CardContent>
    </Card>
  );

  if (loading && !refreshing) {
    return (
      <Box sx={{ p: 3 }}>
        <Box sx={{ mb: 4 }}>
          <Skeleton variant="text" width={200} height={40} />
          <Skeleton variant="text" width={300} height={24} sx={{ mt: 1 }} />
        </Box>
        <Grid container spacing={3} sx={{ mb: 4 }}>
          {[1, 2, 3, 4, 5].map((i) => (
            <Grid size={{ xs: 12, sm: 6, md: 2.4 }} key={i}>
              <SkeletonStatCard />
            </Grid>
          ))}
        </Grid>
        <Paper sx={{ p: 3, borderRadius: 3 }}>
          <Skeleton variant="text" width={200} height={28} />
          <Divider sx={{ my: 2 }} />
          <Skeleton variant="rounded" height={350} />
        </Paper>
      </Box>
    );
  }

  // Calculate derived values
  const totalPaymentsReceived = summary.totalPaid || 0;
  const partiallyPaidRemaining = Math.max(0, summary.partiallyPaidAmount - summary.partiallyPaidReceived);
  const totalPendingAmount = summary.openAmount + partiallyPaidRemaining;
  const collectionRate = summary.totalRevenue ? ((totalPaymentsReceived / summary.totalRevenue) * 100).toFixed(1) : 0;
  const fullyPaidPercentage = summary.totalRevenue ? ((summary.fullyPaidAmount / summary.totalRevenue) * 100).toFixed(1) : 0;
  const partiallyPaidPercentage = summary.totalRevenue ? ((summary.partiallyPaidAmount / summary.totalRevenue) * 100).toFixed(1) : 0;
  const openPercentage = summary.totalRevenue ? ((summary.openAmount / summary.totalRevenue) * 100).toFixed(1) : 0;

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ mb: 4, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 2 }}>
        <Box>
          <Typography variant="h4" fontWeight="bold" gutterBottom sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <BarChartIcon sx={{ fontSize: 32, color: theme.palette.primary.main }} />
            Reports & Analytics
          </Typography>
          <Typography variant="body1" color="text.secondary">Comprehensive business insights and performance metrics</Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <IconButton onClick={handleRefresh} sx={{ color: refreshing ? theme.palette.primary.main : "text.secondary" }}>
            <RefreshIcon sx={{ animation: refreshing ? "spin 1s linear infinite" : "none" }} />
          </IconButton>
          <Button variant="outlined" startIcon={<ExcelIcon />} onClick={exportToExcel} size="small">Excel</Button>
          <Button variant="outlined" startIcon={<PdfIcon />} onClick={exportToPDF} size="small">PDF</Button>
        </Stack>
      </Box>

      {/* Date Range Selector */}
      <Paper sx={{ p: 2, mb: 3, borderRadius: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid size={{ xs: 12, sm: 3 }}>
            <FormControl fullWidth size="small">
              <InputLabel>Date Range</InputLabel>
              <Select 
                value={dateRange} 
                label="Date Range" 
                onChange={(e) => setDateRange(e.target.value)}
              >
                <MenuItem value={DATE_RANGES.ALL}>All Time</MenuItem>
                <MenuItem value={DATE_RANGES.TODAY}>Today</MenuItem>
                <MenuItem value={DATE_RANGES.YESTERDAY}>Yesterday</MenuItem>
                <MenuItem value={DATE_RANGES.THIS_WEEK}>This Week</MenuItem>
                <MenuItem value={DATE_RANGES.LAST_WEEK}>Last Week</MenuItem>
                <MenuItem value={DATE_RANGES.THIS_MONTH}>This Month</MenuItem>
                <MenuItem value={DATE_RANGES.LAST_MONTH}>Last Month</MenuItem>
                <MenuItem value={DATE_RANGES.THIS_QUARTER}>This Quarter</MenuItem>
                <MenuItem value={DATE_RANGES.THIS_YEAR}>This Year</MenuItem>
                <MenuItem value={DATE_RANGES.CUSTOM}>Custom Range</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          {dateRange === DATE_RANGES.CUSTOM && (
            <>
              <Grid size={{ xs: 12, sm: 3 }}>
                <TextField type="date" label="Start Date" size="small" fullWidth InputLabelProps={{ shrink: true }} value={customStartDate} onChange={(e) => setCustomStartDate(e.target.value)} />
              </Grid>
              <Grid size={{ xs: 12, sm: 3 }}>
                <TextField type="date" label="End Date" size="small" fullWidth InputLabelProps={{ shrink: true }} value={customEndDate} onChange={(e) => setCustomEndDate(e.target.value)} />
              </Grid>
            </>
          )}
          <Grid size={{ xs: 12, sm: dateRange === DATE_RANGES.CUSTOM ? 2 : 3 }}>
            <Button variant="outlined" fullWidth onClick={handleClearFilters}>Clear Filters</Button>
          </Grid>
          <Grid size={{ xs: 12, sm: dateRange === DATE_RANGES.CUSTOM ? 2 : 3 }}>
            <Button variant="contained" fullWidth onClick={handleApplyFilter}>Apply Filter</Button>
          </Grid>
        </Grid>
      </Paper>

      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
          <StatCard 
            title="Total Revenue" 
            value={formatPrice(summary.totalRevenue || 0)} 
            icon={<RevenueIcon />} 
            color="#1976d2" 
            subValue={`${summary.totalInvoices || 0} Invoices`}
            loading={refreshing}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
          <StatCard 
            title="Fully Paid (Closed)" 
            value={formatPrice(summary.fullyPaidAmount || 0)} 
            icon={<CheckCircleIcon />} 
            color="#2e7d32" 
            subValue={`${fullyPaidPercentage}% of Total`} 
            count={summary.fullyPaidCount || 0}
            loading={refreshing}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
          <StatCard 
            title="Partially Paid" 
            value={formatPrice(summary.partiallyPaidAmount || 0)} 
            icon={<MoneyIcon />} 
            color="#ed6c02" 
            subValue={`Received: ${formatPrice(summary.partiallyPaidReceived || 0)}`} 
            count={summary.partiallyPaidCount || 0}
            loading={refreshing}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
          <StatCard 
            title="Open (Unpaid)" 
            value={formatPrice(summary.openAmount || 0)} 
            icon={<PendingIcon />} 
            color="#d32f2f" 
            subValue={`${openPercentage}% of Total`} 
            count={summary.openCount || 0}
            loading={refreshing}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
          <StatCard 
            title="Collection Rate" 
            value={`${collectionRate}%`} 
            icon={<MoneyIcon />} 
            color="#4caf50" 
            subValue={`${formatPrice(totalPaymentsReceived)} Received`}
            loading={refreshing}
          />
        </Grid>
      </Grid>

      {/* Tabs */}
      <Paper sx={{ borderRadius: 3, overflow: "hidden" }}>
        <Tabs value={tabValue} onChange={handleTabChange} variant="scrollable" scrollButtons="auto" sx={{ borderBottom: 1, borderColor: "divider", bgcolor: "#f8fafc" }}>
          {tabs.map((tab, idx) => <Tab key={idx} icon={tab.icon} label={tab.label} iconPosition="start" />)}
        </Tabs>

        <Box sx={{ p: 3 }}>
          {/* Tab 0: Sales Overview */}
          {tabValue === 0 && (
            <Grid container spacing={3}>
              <Grid size={{ xs: 12 }}>
                <Typography variant="h6" fontWeight="bold" gutterBottom>Monthly Revenue Trend</Typography>
                <Paper sx={{ p: 2, borderRadius: 2 }}>
                  <ResponsiveContainer width="100%" height={350}>
                    <AreaChart data={monthlyRevenue}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis tickFormatter={(v) => `SAR ${v / 1000}k`} />
                      <Tooltip formatter={(v) => [`SAR ${v?.toLocaleString()}`, "Revenue"]} />
                      <Legend />
                      <Area type="monotone" dataKey="revenue" stroke="#1976d2" fill="#1976d2" fillOpacity={0.3} />
                    </AreaChart>
                  </ResponsiveContainer>
                </Paper>
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <Typography variant="h6" fontWeight="bold" gutterBottom>Payment Methods Distribution</Typography>
                <Paper sx={{ p: 2, borderRadius: 2 }}>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie data={paymentMethods} dataKey="amount" nameKey="method" cx="50%" cy="50%" outerRadius={100} label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}>
                        {paymentMethods.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(v) => formatPrice(v)} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </Paper>
              </Grid>
            </Grid>
          )}

          {/* Tab 1: Financial */}
          {tabValue === 1 && (
            <Grid container spacing={3}>
              <Grid size={{ xs: 12 }}>
                <Typography variant="h6" fontWeight="bold" gutterBottom>Financial Summary - Complete Breakdown</Typography>
                <TableContainer component={Paper} sx={{ borderRadius: 2 }}>
                  <Table>
                    <TableHead>
                      <TableRow sx={{ bgcolor: "#f8fafc" }}>
                        <TableCell><strong>Status</strong></TableCell>
                        <TableCell align="right"><strong>Invoice Amount (SAR)</strong></TableCell>
                        <TableCell align="center"><strong>Count</strong></TableCell>
                        <TableCell align="right"><strong>% of Total</strong></TableCell>
                        <TableCell align="right"><strong>Received (SAR)</strong></TableCell>
                        <TableCell align="right"><strong>Remaining (SAR)</strong></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      <TableRow sx={{ bgcolor: "#e8f5e9" }}>
                        <TableCell>
                          <Stack direction="row" spacing={1} alignItems="center">
                            <CheckCircleIcon sx={{ color: "#2e7d32" }} />
                            <strong>Fully Paid (Closed)</strong>
                          </Stack>
                        </TableCell>
                        <TableCell align="right"><strong>{formatPrice(summary.fullyPaidAmount)}</strong></TableCell>
                        <TableCell align="center"><strong>{summary.fullyPaidCount}</strong></TableCell>
                        <TableCell align="right"><strong>{fullyPaidPercentage}%</strong></TableCell>
                        <TableCell align="right">{formatPrice(summary.fullyPaidAmount)}</TableCell>
                        <TableCell align="right">0.00</TableCell>
                      </TableRow>
                      
                      <TableRow sx={{ bgcolor: "#fff3e0" }}>
                        <TableCell>
                          <Stack direction="row" spacing={1} alignItems="center">
                            <MoneyIcon sx={{ color: "#ed6c02" }} />
                            <strong>Partially Paid</strong>
                          </Stack>
                        </TableCell>
                        <TableCell align="right"><strong>{formatPrice(summary.partiallyPaidAmount)}</strong></TableCell>
                        <TableCell align="center"><strong>{summary.partiallyPaidCount}</strong></TableCell>
                        <TableCell align="right"><strong>{partiallyPaidPercentage}%</strong></TableCell>
                        <TableCell align="right">{formatPrice(summary.partiallyPaidReceived)}</TableCell>
                        <TableCell align="right" sx={{ color: "#ed6c02", fontWeight: "bold" }}>
                          {formatPrice(Math.max(0, summary.partiallyPaidAmount - summary.partiallyPaidReceived))}
                        </TableCell>
                      </TableRow>
                      
                      <TableRow sx={{ bgcolor: "#ffebee" }}>
                        <TableCell>
                          <Stack direction="row" spacing={1} alignItems="center">
                            <PendingIcon sx={{ color: "#d32f2f" }} />
                            <strong>Open (Unpaid)</strong>
                          </Stack>
                        </TableCell>
                        <TableCell align="right"><strong>{formatPrice(summary.openAmount)}</strong></TableCell>
                        <TableCell align="center"><strong>{summary.openCount}</strong></TableCell>
                        <TableCell align="right"><strong>{openPercentage}%</strong></TableCell>
                        <TableCell align="right">0.00</TableCell>
                        <TableCell align="right" sx={{ color: "#d32f2f" }}>{formatPrice(summary.openAmount)}</TableCell>
                      </TableRow>
                      
                      <TableRow sx={{ bgcolor: "#e3f2fd", borderTop: "2px solid #1976d2" }}>
                        <TableCell>
                          <Stack direction="row" spacing={1} alignItems="center">
                            <RevenueIcon sx={{ color: "#1976d2" }} />
                            <strong>TOTAL</strong>
                          </Stack>
                        </TableCell>
                        <TableCell align="right"><strong>{formatPrice(summary.totalRevenue)}</strong></TableCell>
                        <TableCell align="center"><strong>{summary.totalInvoices}</strong></TableCell>
                        <TableCell align="right"><strong>100%</strong></TableCell>
                        <TableCell align="right"><strong>{formatPrice(totalPaymentsReceived)}</strong></TableCell>
                        <TableCell align="right"><strong>{formatPrice(totalPendingAmount)}</strong></TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </TableContainer>
                
                <Box sx={{ mt: 3, p: 2, bgcolor: "#f5f5f5", borderRadius: 2 }}>
                  <Typography variant="subtitle2" gutterBottom>Financial Summary Notes:</Typography>
                  <Typography variant="caption" color="text.secondary" display="block">
                    • <strong>Fully Paid (Closed):</strong> Invoices that have been paid in full. Amount shown is the original invoice total.
                  </Typography>
                  <Typography variant="caption" color="text.secondary" display="block">
                    • <strong>Partially Paid:</strong> Invoices that have received partial payments. "Received" shows total payments made specifically for partially paid invoices.
                  </Typography>
                  <Typography variant="caption" color="text.secondary" display="block">
                    • <strong>Open (Unpaid):</strong> Invoices with no payments received yet.
                  </Typography>
                  <Typography variant="caption" color="text.secondary" display="block">
                    • <strong>Collection Rate:</strong> {collectionRate}% of total revenue has been collected.
                  </Typography>
                </Box>
              </Grid>
            </Grid>
          )}

          {/* Tab 2: Customers */}
          {tabValue === 2 && (
            <Grid container spacing={3}>
              <Grid size={{ xs: 12 }}>
                <Typography variant="h6" fontWeight="bold" gutterBottom>Top Customers by Revenue</Typography>
                <TableContainer component={Paper} sx={{ borderRadius: 2 }}>
                  <Table>
                    <TableHead><TableRow sx={{ bgcolor: "#f8fafc" }}><TableCell><strong>#</strong></TableCell><TableCell><strong>Customer Name</strong></TableCell><TableCell align="right"><strong>Total Spent (SAR)</strong></TableCell><TableCell align="center"><strong>Invoice Count</strong></TableCell></TableRow></TableHead>
                    <TableBody>
                      {topCustomers.map((customer, idx) => (
                        <TableRow key={idx} hover sx={{ cursor: "pointer" }} onClick={() => navigate(`/customer-statement/${customer.customerId}`)}>
                          <TableCell>{idx + 1}</TableCell>
                          <TableCell>{customer.name}</TableCell>
                          <TableCell align="right">{formatPrice(customer.totalSpent)}</TableCell>
                          <TableCell align="center"><Chip label={customer.invoiceCount} size="small" /></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Grid>
            </Grid>
          )}

          {/* Tab 3: Products */}
          {tabValue === 3 && (
            <Grid container spacing={3}>
              <Grid size={{ xs: 12 }}>
                <Typography variant="h6" fontWeight="bold" gutterBottom>Top Selling Products</Typography>
                <TableContainer component={Paper} sx={{ borderRadius: 2 }}>
                  <Table>
                    <TableHead><TableRow sx={{ bgcolor: "#f8fafc" }}><TableCell><strong>#</strong></TableCell><TableCell><strong>Product Name</strong></TableCell><TableCell align="center"><strong>Quantity Sold</strong></TableCell><TableCell align="right"><strong>Revenue (SAR)</strong></TableCell></TableRow></TableHead>
                    <TableBody>
                      {topProducts.length > 0 ? topProducts.map((product, idx) => (
                        <TableRow key={idx}>
                          <TableCell>{idx + 1}</TableCell>
                          <TableCell>{product.name}</TableCell>
                          <TableCell align="center"><Chip label={typeof product.quantity === 'number' ? product.quantity.toFixed(0) : product.quantity} size="small" color="primary" variant="outlined" /></TableCell>
                          <TableCell align="right">{formatPrice(product.revenue)}</TableCell>
                        </TableRow>
                      )) : (
                        <TableRow><TableCell colSpan={4} align="center" sx={{ py: 4 }}><Typography variant="body2" color="text.secondary">No products with sales data found</Typography></TableCell></TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Grid>
            </Grid>
          )}

          {/* Tab 4: Quotations */}
          {tabValue === 4 && (
            <Grid container spacing={3}>
              <Grid size={{ xs: 12, md: 6 }}>
                <Typography variant="h6" fontWeight="bold" gutterBottom>Quotation Status Distribution</Typography>
                <Paper sx={{ p: 2, borderRadius: 2 }}>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie data={quotationData} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
                        {quotationData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </Paper>
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <Typography variant="h6" fontWeight="bold" gutterBottom>Quotation Summary</Typography>
                <TableContainer component={Paper} sx={{ borderRadius: 2 }}>
                  <Table>
                    <TableHead><TableRow sx={{ bgcolor: "#f8fafc" }}><TableCell><strong>Status</strong></TableCell><TableCell align="center"><strong>Count</strong></TableCell></TableRow></TableHead>
                    <TableBody>
                      {quotationData.map((status, idx) => (
                        <TableRow key={idx}>
                          <TableCell><Chip label={status.name} size="small" color={status.name === "ACCEPTED" ? "success" : status.name === "REJECTED" ? "error" : "default"} /></TableCell>
                          <TableCell align="center">{status.count}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Grid>
            </Grid>
          )}

          {/* Tab 5: Returns */}
          {tabValue === 5 && (
            <Grid container spacing={3}>
              <Grid size={{ xs: 12, md: 6 }}>
                <Typography variant="h6" fontWeight="bold" gutterBottom>Returns Overview</Typography>
                <Paper sx={{ p: 2, borderRadius: 2 }}>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={[
                          { name: "Normal Invoices", value: Math.max(0, (summary.totalInvoices || 0) - (returnsData[0]?.value || 0)) },
                          { name: "Return Invoices", value: returnsData[0]?.value || 0 }
                        ]}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      >
                        <Cell key="normal" fill="#2e7d32" />
                        <Cell key="return" fill="#d32f2f" />
                      </Pie>
                      <Tooltip formatter={(v) => [`${v} Invoices`, "Count"]} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </Paper>
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <Typography variant="h6" fontWeight="bold" gutterBottom>Returns Summary</Typography>
                <TableContainer component={Paper} sx={{ borderRadius: 2 }}>
                  <Table>
                    <TableHead>
                      <TableRow sx={{ bgcolor: "#f8fafc" }}>
                        <TableCell><strong>Metric</strong></TableCell>
                        <TableCell align="center"><strong>Value</strong></TableCell>
                        <TableCell align="right"><strong>Amount (SAR)</strong></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      <TableRow>
                        <TableCell>Total Returns</TableCell>
                        <TableCell align="center"><Chip label={returnsData[0]?.value || 0} size="small" color="error" /></TableCell>
                        <TableCell align="right">{formatPrice(returnsData[0]?.amount || 0)}</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell>Invoices with Returns</TableCell>
                        <TableCell align="center"><Chip label={returnsData[1]?.value || 0} size="small" color="warning" /></TableCell>
                        <TableCell align="right">-</TableCell>
                      </TableRow>
                      <TableRow sx={{ bgcolor: "#fff3e0" }}>
                        <TableCell><strong>Return Rate</strong></TableCell>
                        <TableCell align="center">
                          <strong><Chip label={`${returnsData[2]?.value || 0}%`} size="small" color={parseFloat(returnsData[2]?.value) > 10 ? "error" : "success"} /></strong>
                        </TableCell>
                        <TableCell align="right"><strong>{formatPrice(returnsData[0]?.amount || 0)}</strong></TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </TableContainer>
                <Box sx={{ mt: 2, p: 2, bgcolor: "#f8fafc", borderRadius: 2 }}>
                  <Typography variant="body2" color="text.secondary"><strong>Total Invoices:</strong> {summary.totalInvoices || 0}</Typography>
                  <Typography variant="body2" color="error.main" sx={{ mt: 1 }}><strong>Total Return Amount:</strong> {formatPrice(returnsData[0]?.amount || 0)}</Typography>
                </Box>
              </Grid>
            </Grid>
          )}
        </Box>
      </Paper>

      <Snackbar open={snackbar.open} autoHideDuration={4000} onClose={() => setSnackbar({ ...snackbar, open: false })} anchorOrigin={{ vertical: "top", horizontal: "center" }}>
        <Alert onClose={() => setSnackbar({ ...snackbar, open: false })} severity={snackbar.severity} sx={{ borderRadius: 2 }}>{snackbar.message}</Alert>
      </Snackbar>

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </Box>
  );
}