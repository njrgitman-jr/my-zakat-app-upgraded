// client/src/components/invoices/InvoiceTable.jsx

import ReturnInvoiceDialog from "./ReturnInvoiceDialog";

import React, {
  useEffect,
  useState,
  forwardRef,
  useImperativeHandle,
} from "react";

import PrintIcon from "@mui/icons-material/Print";
import TableViewIcon from "@mui/icons-material/TableView";
import VisibilityIcon from "@mui/icons-material/Visibility";
import SearchIcon from "@mui/icons-material/Search";
import ClearIcon from "@mui/icons-material/Clear";
import FilterListIcon from "@mui/icons-material/FilterList";
import DownloadIcon from "@mui/icons-material/Download";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import UnfoldMoreIcon from "@mui/icons-material/UnfoldMore";
import UnfoldLessIcon from "@mui/icons-material/UnfoldLess";
import ReceiptIcon from "@mui/icons-material/Receipt";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import KeyboardArrowUpIcon from "@mui/icons-material/KeyboardArrowUp";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  IconButton,
  Paper,
  TableContainer,
  TablePagination,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  CircularProgress,
  Box,
  Tooltip,
  TextField,
  InputAdornment,
  Grid,
  Card,
  CardContent,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Chip,
  TableSortLabel,
  Stack,
  Divider,
  Badge,
} from "@mui/material";

import AssignmentReturnIcon from "@mui/icons-material/AssignmentReturn";
import DeleteIcon from "@mui/icons-material/Delete";

import SummaryApi from "../../common/SummaryApi";
import { exportInvoiceFullLayout } from "../../utils/exportInvoiceFullLayout";
import axiosAuth from "../../common/axiosAuth";
import { formatPrice } from "../../utils/numberFormat";
import * as XLSX from "xlsx";

// Helper function to format date
const formatDate = (dateString) => {
  if (!dateString) return "-";
  const date = new Date(dateString);
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const InvoiceTable = forwardRef(
  ({ onEdit, onView, searchText: externalSearchText = "" }, ref) => {
    const [returnDialogOpen, setReturnDialogOpen] = useState(false);
    const [selectedReturnId, setSelectedReturnId] = useState(null);
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [expandedInvoiceId, setExpandedInvoiceId] = useState(null);
    const [returnMap, setReturnMap] = useState({});
    const [loadingReturns, setLoadingReturns] = useState(false);
    const [hoveredReturnId, setHoveredReturnId] = useState(null);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [deleteId, setDeleteId] = useState(null);
    const [demoPrintOpen, setDemoPrintOpen] = useState(false);
    const [returnCounts, setReturnCounts] = useState({});

    // New state for enhanced features
    const [searchText, setSearchText] = useState("");
    const [orderBy, setOrderBy] = useState("InvoiceId");
    const [order, setOrder] = useState("desc");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [dateRange, setDateRange] = useState({ start: "", end: "" });
    const [paymentStatusFilter, setPaymentStatusFilter] = useState("ALL");

    const loadData = async () => {
      setLoading(true);
      try {
        const res = await axiosAuth.get(SummaryApi.invoices.getAll.url);
        setRows(Array.isArray(res.data) ? res.data : []);

        // Pre-load return counts for all invoices
        const counts = {};
        for (const invoice of res.data || []) {
          try {
            const returnsRes = await axiosAuth.get(
              SummaryApi.invoices.getReturns(invoice.InvoiceId).url
            );
            counts[invoice.InvoiceId] = Array.isArray(returnsRes.data)
              ? returnsRes.data.length
              : 0;
          } catch (err) {
            counts[invoice.InvoiceId] = 0;
          }
        }
        setReturnCounts(counts);
      } catch (err) {
        console.error("Failed to fetch invoices:", err);
        setRows([]);
      } finally {
        setLoading(false);
      }
    };

    const toggleReturns = async (invoiceId) => {
      if (expandedInvoiceId === invoiceId) {
        setExpandedInvoiceId(null);
        return;
      }

      setExpandedInvoiceId(invoiceId);

      if (!returnMap[invoiceId]) {
        setLoadingReturns(true);
        try {
          const res = await axiosAuth.get(
            SummaryApi.invoices.getReturns(invoiceId).url
          );
          setReturnMap((prev) => ({
            ...prev,
            [invoiceId]: Array.isArray(res.data) ? res.data : [],
          }));
        } catch (err) {
          console.error("Failed to load return invoices", err);
        } finally {
          setLoadingReturns(false);
        }
      }
    };

    useImperativeHandle(ref, () => ({ loadData }));

    useEffect(() => {
      loadData();
    }, []);

    const handleDeleteClick = (id) => {
      setDeleteId(id);
      setConfirmOpen(true);
    };

    const handleDeleteConfirm = async () => {
      if (!deleteId) return;
      setLoading(true);
      try {
        await axiosAuth.delete(`${SummaryApi.invoices.delete(deleteId).url}`);
        setConfirmOpen(false);
        setDeleteId(null);
        await loadData();
      } catch (err) {
        if (err.response?.status === 400) {
          const confirmed = window.confirm(
            err.response.data.message + "\nClick OK to force delete."
          );
          if (confirmed) {
            try {
              await axiosAuth.delete(
                `${SummaryApi.invoices.delete(deleteId).url}?force=true`
              );
              setConfirmOpen(false);
              setDeleteId(null);
              await loadData();
            } catch (err2) {
              console.error("Force delete failed:", err2);
            }
          } else {
            setConfirmOpen(false);
            setDeleteId(null);
          }
        } else {
          console.error("Delete failed:", err);
        }
      } finally {
        setLoading(false);
      }
    };

    const handleExportToExcel = () => {
      const exportData = filteredAndSortedRows.map((row, index) => ({
        "#": index + 1,
        "Invoice No": row.ReceiptId,
        "Invoice Date": formatDate(row.InvoiceDate),
        "Customer Name": row.CustName || `ID: ${row.CustomerId}`,
        "CR No": row.CRNo || "-",
        "VAT No": row.VATNo || "-",
        City: row.City || "-",
        Region: row.Region || "-",
        Subtotal: row.SubTotal || 0,
        "Tax Amount": row.TaxAmount || 0,
        "Total Amount": row.TotalAmount || 0,
        "Paid Amount": row.PaidAmount || 0,
        Balance: row.BalanceAmount || 0,
        "Payment Status": row.PaymentStatus || "Open",
      }));

      const ws = XLSX.utils.json_to_sheet(exportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Invoices");
      XLSX.writeFile(
        wb,
        `invoices_${new Date().toISOString().split("T")[0]}.xlsx`
      );
    };

    const handleSort = (property) => {
      const isAsc = orderBy === property && order === "asc";
      setOrder(isAsc ? "desc" : "asc");
      setOrderBy(property);
    };

    // Filter logic
    const filteredRows = React.useMemo(() => {
      let filtered = [...rows];

      // Search filter
      const searchLower = (searchText || externalSearchText).toLowerCase();
      if (searchLower) {
        filtered = filtered.filter(
          (row) =>
            row.ReceiptId?.toLowerCase().includes(searchLower) ||
            row.CustName?.toLowerCase().includes(searchLower) ||
            row.CustAccount?.toLowerCase().includes(searchLower) ||
            row.CRNo?.toLowerCase().includes(searchLower) ||
            row.City?.toLowerCase().includes(searchLower)
        );
      }

      // Status filter (based on PaymentStatus)
      if (paymentStatusFilter !== "ALL") {
        filtered = filtered.filter(
          (row) => row.PaymentStatus === paymentStatusFilter
        );
      }

      // Date range filter
      if (dateRange.start) {
        filtered = filtered.filter((row) => row.InvoiceDate >= dateRange.start);
      }
      if (dateRange.end) {
        filtered = filtered.filter((row) => row.InvoiceDate <= dateRange.end);
      }

      return filtered;
    }, [rows, searchText, externalSearchText, paymentStatusFilter, dateRange]);

    // Sorting logic
    const filteredAndSortedRows = React.useMemo(() => {
      const sorted = [...filteredRows];
      sorted.sort((a, b) => {
        let aValue = a[orderBy];
        let bValue = b[orderBy];

        if (orderBy === "InvoiceDate") {
          aValue = new Date(aValue);
          bValue = new Date(bValue);
        }

        if (
          orderBy === "SubTotal" ||
          orderBy === "TaxAmount" ||
          orderBy === "TotalAmount" ||
          orderBy === "PaidAmount" ||
          orderBy === "BalanceAmount"
        ) {
          aValue = parseFloat(aValue) || 0;
          bValue = parseFloat(bValue) || 0;
        }

        if (aValue < bValue) return order === "asc" ? -1 : 1;
        if (aValue > bValue) return order === "asc" ? 1 : -1;
        return 0;
      });
      return sorted;
    }, [filteredRows, orderBy, order]);

    // Pagination
    const paginatedRows = React.useMemo(() => {
      const start = page * rowsPerPage;
      return filteredAndSortedRows.slice(start, start + rowsPerPage);
    }, [filteredAndSortedRows, page, rowsPerPage]);

    const handleChangePage = (event, newPage) => setPage(newPage);
    const handleChangeRowsPerPage = (event) => {
      setRowsPerPage(parseInt(event.target.value, 10));
      setPage(0);
    };

    const clearFilters = () => {
      setSearchText("");
      setPaymentStatusFilter("ALL");
      setDateRange({ start: "", end: "" });
      setPage(0);
    };

    const getPaymentStatusColor = (status) => {
      switch (status) {
        case "Paid":
          return "success";
        case "Partial":
          return "warning";
        case "Open":
          return "error";
        default:
          return "default";
      }
    };

    const getPaymentStatusCount = (status) => {
      if (status === "ALL") return rows.length;
      return rows.filter((row) => row.PaymentStatus === status).length;
    };

    const totalAmount = filteredAndSortedRows.reduce(
      (sum, row) => sum + (parseFloat(row.TotalAmount) || 0),
      0
    );
    const totalPaid = filteredAndSortedRows.reduce(
      (sum, row) => sum + (parseFloat(row.PaidAmount) || 0),
      0
    );
    const totalBalance = filteredAndSortedRows.reduce(
      (sum, row) => sum + (parseFloat(row.BalanceAmount) || 0),
      0
    );

    return (
      <Box>
        {/* Stats Cards */}
        <Grid
          container
          spacing={2}
          sx={{ mb: 3 }}
        >
          <Grid
            item
            xs={12}
            sm={6}
            md={3}
          >
            <Card sx={{ bgcolor: "#1976d2", color: "white" }}>
              <CardContent>
                <Typography variant="h6">Total Invoices</Typography>
                <Typography variant="h3">{rows.length}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid
            item
            xs={12}
            sm={6}
            md={3}
          >
            <Card sx={{ bgcolor: "#2e7d32", color: "white" }}>
              <CardContent>
                <Typography variant="h6">Total Amount</Typography>
                <Typography variant="h5">{formatPrice(totalAmount)}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid
            item
            xs={12}
            sm={6}
            md={3}
          >
            <Card sx={{ bgcolor: "#ed6c02", color: "white" }}>
              <CardContent>
                <Typography variant="h6">Total Paid</Typography>
                <Typography variant="h5">{formatPrice(totalPaid)}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid
            item
            xs={12}
            sm={6}
            md={3}
          >
            <Card sx={{ bgcolor: "#d32f2f", color: "white" }}>
              <CardContent>
                <Typography variant="h6">Total Balance</Typography>
                <Typography variant="h5">
                  {formatPrice(totalBalance)}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Filters Toolbar */}
        <Paper sx={{ p: 2, mb: 2 }}>
          <Grid
            container
            spacing={2}
            alignItems="center"
          >
            <Grid
              item
              xs={12}
              md={4}
            >
              <TextField
                fullWidth
                size="small"
                label="Search"
                placeholder="By Invoice No, Customer, CR No, City..."
                value={searchText}
                onChange={(e) => {
                  setSearchText(e.target.value);
                  setPage(0);
                }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon />
                    </InputAdornment>
                  ),
                  endAdornment: searchText && (
                    <InputAdornment position="end">
                      <IconButton
                        size="small"
                        onClick={() => setSearchText("")}
                      >
                        <ClearIcon />
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>

            <Grid
              item
              xs={12}
              md={3}
            >
              <FormControl
                fullWidth
                size="small"
              >
                <InputLabel>Payment Status</InputLabel>
                <Select
                  value={paymentStatusFilter}
                  label="Payment Status"
                  onChange={(e) => {
                    setPaymentStatusFilter(e.target.value);
                    setPage(0);
                  }}
                >
                  <MenuItem value="ALL">
                    All Statuses ({getPaymentStatusCount("ALL")})
                  </MenuItem>
                  <MenuItem value="Paid">
                    Paid ({getPaymentStatusCount("Paid")})
                  </MenuItem>
                  <MenuItem value="Partial">
                    Partial ({getPaymentStatusCount("Partial")})
                  </MenuItem>
                  <MenuItem value="Open">
                    Open ({getPaymentStatusCount("Open")})
                  </MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid
              item
              xs={6}
              md={2}
            >
              <TextField
                fullWidth
                size="small"
                type="date"
                label="From Date"
                InputLabelProps={{ shrink: true }}
                value={dateRange.start}
                onChange={(e) => {
                  setDateRange({ ...dateRange, start: e.target.value });
                  setPage(0);
                }}
              />
            </Grid>

            <Grid
              item
              xs={6}
              md={2}
            >
              <TextField
                fullWidth
                size="small"
                type="date"
                label="To Date"
                InputLabelProps={{ shrink: true }}
                value={dateRange.end}
                onChange={(e) => {
                  setDateRange({ ...dateRange, end: e.target.value });
                  setPage(0);
                }}
              />
            </Grid>

            <Grid
              item
              xs={12}
              md={1}
            >
              <Button
                fullWidth
                variant="outlined"
                onClick={clearFilters}
                startIcon={<ClearIcon />}
              >
                Clear
              </Button>
            </Grid>
          </Grid>

          <Divider sx={{ my: 2 }} />

          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Typography
              variant="body2"
              color="text.secondary"
            >
              Found {filteredAndSortedRows.length} invoice(s)
            </Typography>
            <Box>
              <Tooltip title="Export to Excel">
                <IconButton
                  onClick={handleExportToExcel}
                  color="success"
                >
                  <DownloadIcon />
                </IconButton>
              </Tooltip>
            </Box>
          </Box>
        </Paper>

        <Paper sx={{ width: "100%", minHeight: 500 }}>
          {loading ? (
            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                minHeight: "60vh",
              }}
            >
              <CircularProgress size={60} />
              <Typography sx={{ mt: 2, fontWeight: "bold" }}>
                Contacting server...Loading data
              </Typography>
            </Box>
          ) : (
            <>
              <TableContainer sx={{ maxHeight: 600, overflowX: "auto" }}>
                <Table
                  stickyHeader
                  size="small"
                  sx={{ tableLayout: "fixed", minWidth: 1000 }}
                >
                  <TableHead>
                    <TableRow>
                      <TableCell
                        sx={{
                          width: 60,
                          backgroundColor: "#1976d2",
                          color: "white",
                        }}
                        align="center"
                      >
                        Returns
                      </TableCell>
                      <TableCell
                        sx={{
                          width: 100, // Fixed width for Invoice No
                          backgroundColor: "#1976d2",
                          color: "white",
                          fontWeight: "bold",
                        }}
                      >
                        <TableSortLabel
                          active={orderBy === "ReceiptId"}
                          direction={orderBy === "ReceiptId" ? order : "asc"}
                          onClick={() => handleSort("ReceiptId")}
                          sx={{ color: "white !important" }}
                        >
                          Invoice No
                        </TableSortLabel>
                      </TableCell>
                      <TableCell
                        sx={{
                          width: 100, // Fixed width for Date
                          backgroundColor: "#1976d2",
                          color: "white",
                          fontWeight: "bold",
                        }}
                      >
                        <TableSortLabel
                          active={orderBy === "InvoiceDate"}
                          direction={orderBy === "InvoiceDate" ? order : "asc"}
                          onClick={() => handleSort("InvoiceDate")}
                          sx={{ color: "white !important" }}
                        >
                          Invoice Date
                        </TableSortLabel>
                      </TableCell>
                      <TableCell
                        sx={{
                          width: "35%", // Make Customer column much wider (35% of table)
                          minWidth: 280, // Minimum width for smaller screens
                          backgroundColor: "#1976d2",
                          color: "white",
                          fontWeight: "bold",
                        }}
                      >
                        <TableSortLabel
                          active={orderBy === "CustName"}
                          direction={orderBy === "CustName" ? order : "asc"}
                          onClick={() => handleSort("CustName")}
                          sx={{ color: "white !important" }}
                        >
                          Customer Name
                        </TableSortLabel>
                      </TableCell>
                      <TableCell
                        sx={{
                          width: 120, // Fixed width for CR No
                          backgroundColor: "#1976d2",
                          color: "white",
                          fontWeight: "bold",
                        }}
                      >
                        CR No
                      </TableCell>
                      <TableCell
                        sx={{
                          width: "12%", // Percentage width for City
                          minWidth: 100,
                          backgroundColor: "#1976d2",
                          color: "white",
                          fontWeight: "bold",
                        }}
                      >
                        City
                      </TableCell>
                      <TableCell
                        sx={{
                          width: "12%", // Same width as City
                          minWidth: 100,
                          backgroundColor: "#1976d2",
                          color: "white",
                          fontWeight: "bold",
                        }}
                      >
                        Region
                      </TableCell>
                      <TableCell
                        sx={{
                          width: 100, // Fixed width for Total
                          backgroundColor: "#1976d2",
                          color: "white",
                          fontWeight: "bold",
                        }}
                        align="right"
                      >
                        <TableSortLabel
                          active={orderBy === "TotalAmount"}
                          direction={orderBy === "TotalAmount" ? order : "asc"}
                          onClick={() => handleSort("TotalAmount")}
                          sx={{ color: "white !important" }}
                        >
                          Total
                        </TableSortLabel>
                      </TableCell>
                      <TableCell
                        sx={{
                          width: 120, // Fixed width for Status
                          backgroundColor: "#1976d2",
                          color: "white",
                          fontWeight: "bold",
                        }}
                      >
                        <TableSortLabel
                          active={orderBy === "PaymentStatus"}
                          direction={
                            orderBy === "PaymentStatus" ? order : "asc"
                          }
                          onClick={() => handleSort("PaymentStatus")}
                          sx={{ color: "white !important" }}
                        >
                          Payment Status
                        </TableSortLabel>
                      </TableCell>
                      <TableCell
                        sx={{
                          width: 160, // Fixed width for Actions (slightly wider for buttons)
                          backgroundColor: "#1976d2",
                          color: "white",
                          fontWeight: "bold",
                        }}
                        align="center"
                      >
                        Actions
                      </TableCell>
                    </TableRow>
                  </TableHead>

                  <TableBody>
                    {paginatedRows.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={10}
                          align="center"
                        >
                          <Typography
                            sx={{ py: 4 }}
                            color="text.secondary"
                          >
                            No invoices found
                          </Typography>
                        </TableCell>
                      </TableRow>
                    ) : (
                      paginatedRows.map((row) => {
                        const returnCount = returnCounts[row.InvoiceId] || 0;
                        const hasReturns = returnCount > 0;

                        return (
                          <React.Fragment key={row.InvoiceId}>
                            <TableRow hover>
                              <TableCell align="center">
                                {hasReturns ? (
                                  <Tooltip
                                    title={
                                      expandedInvoiceId === row.InvoiceId
                                        ? "Hide returns"
                                        : `Show ${returnCount} return(s)`
                                    }
                                  >
                                    <IconButton
                                      size="small"
                                      onClick={() =>
                                        toggleReturns(row.InvoiceId)
                                      }
                                      color={
                                        expandedInvoiceId === row.InvoiceId
                                          ? "primary"
                                          : "default"
                                      }
                                    >
                                      {expandedInvoiceId === row.InvoiceId ? (
                                        <KeyboardArrowUpIcon />
                                      ) : (
                                        <Badge
                                          badgeContent={returnCount}
                                          color="error"
                                        >
                                          <ReceiptIcon />
                                        </Badge>
                                      )}
                                    </IconButton>
                                  </Tooltip>
                                ) : (
                                  <Tooltip title="No returns">
                                    <IconButton
                                      size="small"
                                      disabled
                                    >
                                      <ReceiptIcon sx={{ opacity: 0.3 }} />
                                    </IconButton>
                                  </Tooltip>
                                )}
                              </TableCell>
                              <TableCell>
                                <Tooltip
                                  title={row.ReceiptId}
                                  arrow
                                >
                                  <Typography
                                    variant="body2"
                                    fontWeight="medium"
                                  >
                                    {row.ReceiptId}
                                  </Typography>
                                </Tooltip>
                              </TableCell>
                              <TableCell>
                                {formatDate(row.InvoiceDate)}
                              </TableCell>
                              <TableCell
                                sx={{
                                  whiteSpace: "normal",
                                  wordBreak: "break-word",
                                }}
                              >
                                <Tooltip
                                  title={
                                    row.CustName || `ID: ${row.CustomerId}`
                                  }
                                  arrow
                                >
                                  <span style={{ display: "block" }}>
                                    {row.CustName || `ID: ${row.CustomerId}`}
                                  </span>
                                </Tooltip>
                              </TableCell>
                              <TableCell>{row.CRNo || "-"}</TableCell>
                              <TableCell>{row.City || "-"}</TableCell>
                              <TableCell>{row.Region || "-"}</TableCell>
                              <TableCell align="right">
                                <Typography
                                  fontWeight="bold"
                                  color="primary.main"
                                >
                                  {formatPrice(row.TotalAmount || 0)}
                                </Typography>
                              </TableCell>
                              <TableCell>
                                <Chip
                                  label={row.PaymentStatus}
                                  color={getPaymentStatusColor(
                                    row.PaymentStatus
                                  )}
                                  size="small"
                                  variant="outlined"
                                />
                              </TableCell>
                              <TableCell align="center">
                                <Stack
                                  direction="row"
                                  spacing={0.5}
                                  justifyContent="center"
                                >
                                  <Tooltip title="View Invoice">
                                    <IconButton
                                      size="small"
                                      color="info"
                                      onClick={() => onView && onView(row)}
                                    >
                                      <VisibilityIcon fontSize="small" />
                                    </IconButton>
                                  </Tooltip>
                                  <Tooltip title="Return Item">
                                    <IconButton
                                      size="small"
                                      onClick={() => onEdit(row)}
                                      color="warning"
                                    >
                                      <AssignmentReturnIcon fontSize="small" />
                                    </IconButton>
                                  </Tooltip>

                                  <Tooltip title="Print Invoice">
                                    <IconButton
                                      size="small"
                                      onClick={() =>
                                        window.open(
                                          `/#/invoice-print2/${row.InvoiceId}`,
                                          "_blank"
                                        )
                                      }
                                      color="secondary"
                                    >
                                      <PrintIcon fontSize="small" />
                                    </IconButton>
                                  </Tooltip>

                                  <Tooltip title="Export to Excel">
                                    <IconButton
                                      size="small"
                                      color="success"
                                      onClick={async () => {
                                        try {
                                          const res = await axiosAuth.get(
                                            SummaryApi.invoices.getById(
                                              row.InvoiceId
                                            ).url
                                          );
                                          exportInvoiceFullLayout({
                                            ...res.data,
                                            InvoiceDetails:
                                              res.data.InvoiceDetails || [],
                                          });
                                        } catch (err) {
                                          console.error(
                                            "Failed to export invoice",
                                            err
                                          );
                                          alert("Failed to export invoice");
                                        }
                                      }}
                                    >
                                      <TableViewIcon fontSize="small" />
                                    </IconButton>
                                  </Tooltip>
                                </Stack>
                              </TableCell>
                            </TableRow>

                            {/* Return Invoices Sub-row - Only shown when expanded */}
                            {expandedInvoiceId === row.InvoiceId &&
                              hasReturns && (
                                <TableRow>
                                  <TableCell colSpan={10}>
                                    <Box sx={{ ml: 4, py: 1 }}>
                                      {loadingReturns ? (
                                        <CircularProgress size={20} />
                                      ) : (
                                        (returnMap[row.InvoiceId] || []).map(
                                          (ret) => (
                                            <Box
                                              key={ret.InvoiceId}
                                              sx={{
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "space-between",
                                                py: 1,
                                                px: 2,
                                                mb: 1,
                                                bgcolor: "#f5f5f5",
                                                borderRadius: 1,
                                                borderLeft: "4px solid #f44336",
                                              }}
                                              onMouseEnter={() =>
                                                setHoveredReturnId(
                                                  ret.InvoiceId
                                                )
                                              }
                                              onMouseLeave={() =>
                                                setHoveredReturnId(null)
                                              }
                                            >
                                              <Box
                                                sx={{
                                                  display: "flex",
                                                  gap: 2,
                                                  alignItems: "center",
                                                }}
                                              >
                                                <AssignmentReturnIcon
                                                  fontSize="small"
                                                  color="error"
                                                />
                                                <Typography
                                                  variant="body2"
                                                  fontWeight="bold"
                                                >
                                                  Return: {ret.ReceiptId}
                                                </Typography>
                                                <Typography
                                                  variant="caption"
                                                  color="text.secondary"
                                                >
                                                  Date:{" "}
                                                  {formatDate(ret.InvoiceDate)}
                                                </Typography>
                                                <Chip
                                                  label={`-${formatPrice(
                                                    ret.TotalAmount || 0
                                                  )}`}
                                                  size="small"
                                                  color="error"
                                                  variant="outlined"
                                                />
                                              </Box>
                                              <Box>
                                                <Tooltip title="View Return Invoice">
                                                  <IconButton
                                                    size="small"
                                                    onClick={() => {
                                                      setSelectedReturnId(
                                                        ret.InvoiceId
                                                      );
                                                      setReturnDialogOpen(true);
                                                    }}
                                                  >
                                                    <VisibilityIcon fontSize="small" />
                                                  </IconButton>
                                                </Tooltip>
                                              </Box>
                                            </Box>
                                          )
                                        )
                                      )}
                                    </Box>
                                  </TableCell>
                                </TableRow>
                              )}
                          </React.Fragment>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </TableContainer>

              <TablePagination
                component="div"
                count={filteredAndSortedRows.length}
                page={page}
                onPageChange={handleChangePage}
                rowsPerPage={rowsPerPage}
                onRowsPerPageChange={handleChangeRowsPerPage}
                rowsPerPageOptions={[5, 10, 25, 50]}
                labelRowsPerPage="Rows per page:"
                labelDisplayedRows={({ from, to, count }) =>
                  `${from}-${to} of ${count}`
                }
              />
            </>
          )}
        </Paper>

        {/* Delete Confirmation Dialog */}
        <Dialog
          open={confirmOpen}
          onClose={() => setConfirmOpen(false)}
        >
          <DialogTitle>Confirm Delete</DialogTitle>
          <DialogContent>
            <Typography>
              Are you sure you want to delete this invoice?
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setConfirmOpen(false)}>Cancel</Button>
            <Button
              color="error"
              variant="contained"
              onClick={handleDeleteConfirm}
            >
              Delete
            </Button>
          </DialogActions>
        </Dialog>

        {/* Return Invoice Dialog */}
        <ReturnInvoiceDialog
          open={returnDialogOpen}
          invoiceId={selectedReturnId}
          onClose={() => setReturnDialogOpen(false)}
        />

        {/* Demo Print Dialog */}
        <Dialog
          open={demoPrintOpen}
          onClose={() => setDemoPrintOpen(false)}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle sx={{ fontWeight: "bold", textAlign: "center" }}>
            إشعار النسخة التجريبية | Demo Version Notice
          </DialogTitle>
          <DialogContent>
            <Typography
              sx={{ mt: 1 }}
              dir="rtl"
              textAlign="right"
            >
              هذه العملية غير متاحة في النسخة التسويقية التجريبية من النظام.
            </Typography>
            <Typography
              sx={{ mt: 1 }}
              dir="rtl"
              textAlign="right"
            >
              تتوفر الطباعة وإنشاء المستندات الرسمية ضمن النسخة الكاملة المرخصة.
            </Typography>
            <Typography
              sx={{ mt: 1, mb: 2 }}
              dir="rtl"
              textAlign="right"
            >
              يرجى التواصل مع فريق المبيعات لتفعيل النظام الكامل والاستفادة من
              جميع الميزات الاحترافية.
            </Typography>
            <Box sx={{ height: 8 }} />
            <Typography sx={{ mt: 1 }}>
              This action is not available in the marketing demonstration
              version of the system.
            </Typography>
            <Typography sx={{ mt: 1 }}>
              Printing and official document generation are enabled in the fully
              licensed version.
            </Typography>
            <Typography sx={{ mt: 1 }}>
              Please contact our sales team to activate the complete system and
              access all professional features.
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDemoPrintOpen(false)}>
              إغلاق | Close
            </Button>
            <Button
              variant="contained"
              onClick={() => setDemoPrintOpen(false)}
            >
              تواصل معنا | Contact Sales
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    );
  }
);

export default InvoiceTable;
