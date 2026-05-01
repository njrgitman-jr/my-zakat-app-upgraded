// client/src/pages/QuotationListPage.jsx

import { useState, useMemo } from "react";
import {
  Box,
  Typography,
  TextField,
  Button,
  Chip,
  InputAdornment,
  Paper,
  TablePagination,
  TableContainer,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  TableSortLabel,
  Toolbar,
  IconButton,
  Tooltip,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Select,
  FormControl,
  InputLabel,
  Grid,
  Card,
  CardContent,
  Stack,
  Divider,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import axiosAuth from "../common/axiosAuth";
import SummaryApi from "../common/SummaryApi";
import { useEffect } from "react";
import EditIcon from "@mui/icons-material/Edit";
import TransformIcon from "@mui/icons-material/Transform";
import SearchIcon from "@mui/icons-material/Search";
import ClearIcon from "@mui/icons-material/Clear";
import FilterListIcon from "@mui/icons-material/FilterList";
import DownloadIcon from "@mui/icons-material/Download";
import VisibilityIcon from "@mui/icons-material/Visibility";
import ReceiptIcon from "@mui/icons-material/Receipt";
import { formatPrice } from "../utils/numberFormat";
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

export default function QuotationListPage() {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [orderBy, setOrderBy] = useState("QuotationId");
  const [order, setOrder] = useState("desc");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [anchorEl, setAnchorEl] = useState(null);
  const [dateRange, setDateRange] = useState({ start: "", end: "" });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await axiosAuth.get(SummaryApi.quotations.getAll.url);
      setRows(res.data || []);
    } catch (err) {
      console.error("Failed to fetch quotations:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => navigate("/quote");
  const handleEdit = (row) => navigate(`/quote/${row.QuotationId}`);
  const handleView = (row) => navigate(`/quote/${row.QuotationId}`);

  const handleConvert = async (id) => {
    if (!window.confirm("Convert this quotation to invoice?")) return;
    try {
      await axiosAuth.post(SummaryApi.quotations.convert(id).url);
      alert("Converted successfully");
      fetchData();
    } catch (err) {
      alert("Conversion failed: " + (err.response?.data?.message || err.message));
    }
  };

  const handleExportToExcel = () => {
    const exportData = filteredAndSortedRows.map((row, index) => ({
      "#": index + 1,
      "Quotation No": row.QuotationNo,
      "Date": formatDate(row.QuotationDate),
      "Customer": row.CustName || `ID: ${row.CustomerId}`,
      "Customer Account": row.CustAccount || "-",
      "Status": row.Status,
      "Subtotal": row.SubTotal || 0,
      "Tax Amount": row.TaxAmount || 0,
      "Total Amount": row.TotalAmount || 0,
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Quotations");
    XLSX.writeFile(wb, `quotations_${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  const handleSort = (property) => {
    const isAsc = orderBy === property && order === "asc";
    setOrder(isAsc ? "desc" : "asc");
    setOrderBy(property);
  };

  const statusColor = (status) => {
    switch (status) {
      case "DRAFT": return "default";
      case "SENT": return "info";
      case "ACCEPTED": return "success";
      case "REJECTED": return "error";
      default: return "default";
    }
  };

  // Filter and search logic
  const filteredRows = useMemo(() => {
    let filtered = [...rows];

    // Search filter (QuotationNo, Customer Name, Account)
    if (searchText) {
      const searchLower = searchText.toLowerCase();
      filtered = filtered.filter(
        (row) =>
          (row.QuotationNo?.toLowerCase().includes(searchLower)) ||
          (row.CustName?.toLowerCase().includes(searchLower)) ||
          (row.CustAccount?.toLowerCase().includes(searchLower)) ||
          (row.CustomerId?.toString().includes(searchLower))
      );
    }

    // Status filter
    if (statusFilter !== "ALL") {
      filtered = filtered.filter((row) => row.Status === statusFilter);
    }

    // Date range filter
    if (dateRange.start) {
      filtered = filtered.filter((row) => row.QuotationDate >= dateRange.start);
    }
    if (dateRange.end) {
      filtered = filtered.filter((row) => row.QuotationDate <= dateRange.end);
    }

    return filtered;
  }, [rows, searchText, statusFilter, dateRange]);

  // Sorting logic
  const filteredAndSortedRows = useMemo(() => {
    const sorted = [...filteredRows];
    sorted.sort((a, b) => {
      let aValue = a[orderBy];
      let bValue = b[orderBy];

      // Handle dates
      if (orderBy === "QuotationDate") {
        aValue = new Date(aValue);
        bValue = new Date(bValue);
      }

      // Handle numeric values
      if (orderBy === "TotalAmount" || orderBy === "SubTotal" || orderBy === "TaxAmount") {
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
  const paginatedRows = useMemo(() => {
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
    setStatusFilter("ALL");
    setDateRange({ start: "", end: "" });
    setPage(0);
  };

  const getStatusCount = (status) => {
    return rows.filter((row) => row.Status === status).length;
  };

  const totalAmount = filteredAndSortedRows.reduce((sum, row) => sum + (parseFloat(row.TotalAmount) || 0), 0);

  return (
    <Box sx={{ p: 3 }}>
      {/* Header */}
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
        <Typography variant="h4" fontWeight="bold">
          Quotations
        </Typography>
        <Button variant="contained" onClick={handleAdd} size="large">
          New Quotation
        </Button>
      </Box>

      {/* Stats Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ bgcolor: "#1976d2", color: "white" }}>
            <CardContent>
              <Typography variant="h6">Total Quotations</Typography>
              <Typography variant="h3">{rows.length}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ bgcolor: "#ed6c02", color: "white" }}>
            <CardContent>
              <Typography variant="h6">Total Amount</Typography>
              <Typography variant="h5">{formatPrice(totalAmount)}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ bgcolor: "#2e7d32", color: "white" }}>
            <CardContent>
              <Typography variant="h6">Accepted</Typography>
              <Typography variant="h3">{getStatusCount("ACCEPTED")}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ bgcolor: "#d32f2f", color: "white" }}>
            <CardContent>
              <Typography variant="h6">Rejected</Typography>
              <Typography variant="h3">{getStatusCount("REJECTED")}</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Filters Toolbar */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              size="small"
              label="Search"
              placeholder="By No, Customer, Account..."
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
                    <IconButton size="small" onClick={() => setSearchText("")}>
                      <ClearIcon />
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
          </Grid>

          <Grid item xs={12} md={3}>
            <FormControl fullWidth size="small">
              <InputLabel>Status Filter</InputLabel>
              <Select
                value={statusFilter}
                label="Status Filter"
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(0);
                }}
              >
                <MenuItem value="ALL">All Statuses</MenuItem>
                <MenuItem value="DRAFT">Draft ({getStatusCount("DRAFT")})</MenuItem>
                <MenuItem value="SENT">Sent ({getStatusCount("SENT")})</MenuItem>
                <MenuItem value="ACCEPTED">Accepted ({getStatusCount("ACCEPTED")})</MenuItem>
                <MenuItem value="REJECTED">Rejected ({getStatusCount("REJECTED")})</MenuItem>
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={6} md={2}>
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

          <Grid item xs={6} md={2}>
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

          <Grid item xs={12} md={1}>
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

        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Typography variant="body2" color="text.secondary">
            Found {filteredAndSortedRows.length} quotation(s)
          </Typography>
          <Box>
            <Tooltip title="Export to Excel">
              <IconButton onClick={handleExportToExcel} color="primary">
                <DownloadIcon />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>
      </Paper>

      {/* Table */}
      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ backgroundColor: "#f5f5f5" }}>
              <TableCell>
                <TableSortLabel
                  active={orderBy === "QuotationNo"}
                  direction={orderBy === "QuotationNo" ? order : "asc"}
                  onClick={() => handleSort("QuotationNo")}
                >
                  Quotation No
                </TableSortLabel>
              </TableCell>
              <TableCell>
                <TableSortLabel
                  active={orderBy === "QuotationDate"}
                  direction={orderBy === "QuotationDate" ? order : "asc"}
                  onClick={() => handleSort("QuotationDate")}
                >
                  Date
                </TableSortLabel>
              </TableCell>
              <TableCell>
                <TableSortLabel
                  active={orderBy === "CustName"}
                  direction={orderBy === "CustName" ? order : "asc"}
                  onClick={() => handleSort("CustName")}
                >
                  Customer
                </TableSortLabel>
              </TableCell>
              <TableCell>Account</TableCell>
              <TableCell>
                <TableSortLabel
                  active={orderBy === "Status"}
                  direction={orderBy === "Status" ? order : "asc"}
                  onClick={() => handleSort("Status")}
                >
                  Status
                </TableSortLabel>
              </TableCell>
              <TableCell align="right">
                <TableSortLabel
                  active={orderBy === "SubTotal"}
                  direction={orderBy === "SubTotal" ? order : "asc"}
                  onClick={() => handleSort("SubTotal")}
                >
                  Subtotal
                </TableSortLabel>
              </TableCell>
              <TableCell align="right">
                <TableSortLabel
                  active={orderBy === "TotalAmount"}
                  direction={orderBy === "TotalAmount" ? order : "asc"}
                  onClick={() => handleSort("TotalAmount")}
                >
                  Total (VAT)
                </TableSortLabel>
              </TableCell>
              <TableCell align="center">Actions</TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={8} align="center">
                  <Typography sx={{ py: 4 }}>Loading...</Typography>
                </TableCell>
              </TableRow>
            ) : paginatedRows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} align="center">
                  <Typography sx={{ py: 4 }} color="text.secondary">
                    No quotations found
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              paginatedRows.map((row) => (
                <TableRow key={row.QuotationId} hover>
                  <TableCell>
                    <Typography variant="body2" fontWeight="medium">
                      {row.QuotationNo}
                    </Typography>
                  </TableCell>
                  <TableCell>{formatDate(row.QuotationDate)}</TableCell>
                  <TableCell>
                    <Typography variant="body2">
                      {row.CustName || `ID: ${row.CustomerId}`}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption" color="text.secondary">
                      {row.CustAccount || "-"}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={row.Status}
                      color={statusColor(row.Status)}
                      size="small"
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell align="right">
                    <Typography variant="body2">{formatPrice(row.SubTotal || 0)}</Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Typography variant="body2" fontWeight="bold" color="primary.main">
                      {formatPrice(row.TotalAmount || 0)}
                    </Typography>
                  </TableCell>
                  <TableCell align="center">
                    <Tooltip title="View/Edit">
                      <IconButton size="small" onClick={() => handleEdit(row)} color="primary">
                        <VisibilityIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Convert to Invoice">
                      <IconButton
                        size="small"
                        onClick={() => handleConvert(row.QuotationId)}
                        color="success"
                        disabled={row.Status === "REJECTED" || row.Status === "ACCEPTED"}
                      >
                        <ReceiptIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Pagination */}
      <TablePagination
        rowsPerPageOptions={[5, 10, 25, 50]}
        component="div"
        count={filteredAndSortedRows.length}
        rowsPerPage={rowsPerPage}
        page={page}
        onPageChange={handleChangePage}
        onRowsPerPageChange={handleChangeRowsPerPage}
        labelRowsPerPage="Rows per page:"
        labelDisplayedRows={({ from, to, count }) => `${from}-${to} of ${count}`}
      />
    </Box>
  );
}