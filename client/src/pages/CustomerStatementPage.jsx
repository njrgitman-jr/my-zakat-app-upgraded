// client/src/pages/CustomerStatementPage.jsx

import React, { useState, useEffect, useMemo } from "react";
import axiosAuth from "../common/axiosAuth";
import {
  Box,
  Typography,
  TextField,
  MenuItem,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TableContainer,
  TablePagination,
  TableSortLabel,
  Paper,
  Dialog,
  DialogTitle,
  DialogContent,
  Card,
  CardContent,
  Grid,
  InputAdornment,
  IconButton,
  Tooltip,
  Chip,
  FormControl,
  InputLabel,
  Select,
  Divider,
  Stack,
  CircularProgress,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import ClearIcon from "@mui/icons-material/Clear";
import DownloadIcon from "@mui/icons-material/Download";
import PrintIcon from "@mui/icons-material/Print";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import PersonIcon from "@mui/icons-material/Person";
import ReceiptIcon from "@mui/icons-material/Receipt";
import PaymentIcon from "@mui/icons-material/Payment";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";

const CustomerStatementPage = () => {
  // ===============================
  // STATES
  // ===============================
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [customers, setCustomers] = useState([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [statement, setStatement] = useState([]);
  const [filterType, setFilterType] = useState("All");
  const [loading, setLoading] = useState(false);
  const [customerDialogOpen, setCustomerDialogOpen] = useState(false);
  const [customerSearch, setCustomerSearch] = useState("");
  
  // Pagination and sorting states
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [orderBy, setOrderBy] = useState("Date");
  const [order, setOrder] = useState("asc");
  const [searchText, setSearchText] = useState("");

  const selectedCustomer = customers.find(
    (c) => c.CustomerId === selectedCustomerId
  );

  // ===============================
  // LOAD CUSTOMERS
  // ===============================
  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const res = await axiosAuth.get("/api/customers");
        console.log("Customers from API:", res.data);
        const mapped = (res.data || []).map((c) => ({
          CustomerId: c.CustomerId ?? c.id,
          CustomerName: c.CustName || c.CustomerName || c.Name || "Unnamed Customer",
          CustAccount: c.CustAccount || "",
          City: c.City || "",
          Phone: c.Phone || "",
        }));
        setCustomers(mapped);
      } catch (err) {
        console.error("Error loading customers:", err);
      }
    };
    fetchCustomers();
  }, []);

  // ===============================
  // FETCH STATEMENT
  // ===============================
  const fetchStatement = async (customerId) => {
    if (!customerId) return;
    setLoading(true);
    try {
      const res = await axiosAuth.get(`/api/payments/statement/${customerId}`);
      setStatement(res.data.Statement || []);
      setPage(0);
    } catch (err) {
      console.error("Statement load error:", err);
      setStatement([]);
    } finally {
      setLoading(false);
    }
  };

  // ===============================
  // FILTERED STATEMENT
  // ===============================
  const filteredStatement = useMemo(() => {
    let filtered = [...statement];

    // Filter by type
    if (filterType !== "All") {
      filtered = filtered.filter((row) => row.Type === filterType);
    }

    // Filter by from date
    if (fromDate) {
      filtered = filtered.filter((row) => new Date(row.Date) >= new Date(fromDate));
    }

    // Filter by to date
    if (toDate) {
      filtered = filtered.filter((row) => new Date(row.Date) <= new Date(toDate));
    }

    // Search filter
    if (searchText) {
      const searchLower = searchText.toLowerCase();
      filtered = filtered.filter(
        (row) =>
          row.RefNo?.toLowerCase().includes(searchLower) ||
          row.Type?.toLowerCase().includes(searchLower)
      );
    }

    return filtered;
  }, [statement, filterType, fromDate, toDate, searchText]);

  // ===============================
  // SORTING
  // ===============================
  const sortedStatement = useMemo(() => {
    const sorted = [...filteredStatement];
    sorted.sort((a, b) => {
      let aValue = a[orderBy];
      let bValue = b[orderBy];

      if (orderBy === "Date") {
        aValue = new Date(aValue);
        bValue = new Date(bValue);
      }

      if (orderBy === "Debit" || orderBy === "Credit" || orderBy === "Balance") {
        aValue = parseFloat(aValue || 0);
        bValue = parseFloat(bValue || 0);
      }

      if (aValue < bValue) return order === "asc" ? -1 : 1;
      if (aValue > bValue) return order === "asc" ? 1 : -1;
      return 0;
    });
    return sorted;
  }, [filteredStatement, orderBy, order]);

  // ===============================
  // PAGINATION
  // ===============================
  const paginatedStatement = useMemo(() => {
    const start = page * rowsPerPage;
    return sortedStatement.slice(start, start + rowsPerPage);
  }, [sortedStatement, page, rowsPerPage]);

  const handleChangePage = (event, newPage) => setPage(newPage);
  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleSort = (property) => {
    const isAsc = orderBy === property && order === "asc";
    setOrder(isAsc ? "desc" : "asc");
    setOrderBy(property);
  };

  const clearFilters = () => {
    setFilterType("All");
    setFromDate("");
    setToDate("");
    setSearchText("");
    setPage(0);
  };

  // ===============================
  // CALCULATE TOTALS
  // ===============================
  const totals = useMemo(() => {
    const totalDebit = filteredStatement.reduce((sum, row) => sum + (parseFloat(row.Debit) || 0), 0);
    const totalCredit = filteredStatement.reduce((sum, row) => sum + (parseFloat(row.Credit) || 0), 0);
    const openingBalance = filteredStatement.length > 0 
      ? filteredStatement[0].Balance - (parseFloat(filteredStatement[0].Debit || 0) - parseFloat(filteredStatement[0].Credit || 0))
      : 0;
    const closingBalance = filteredStatement.length > 0 
      ? filteredStatement[filteredStatement.length - 1].Balance 
      : 0;
    
    return { totalDebit, totalCredit, openingBalance, closingBalance };
  }, [filteredStatement]);

  // ===============================
  // EXPORT TO EXCEL
  // ===============================
  const exportToExcel = () => {
    const exportData = paginatedStatement.map((row, index) => ({
      "#": index + 1,
      "Date": new Date(row.Date).toLocaleDateString(),
      "Type": row.Type,
      "Reference No": row.RefNo,
      "Debit": parseFloat(row.Debit || 0).toFixed(2),
      "Credit": parseFloat(row.Credit || 0).toFixed(2),
      "Balance": parseFloat(row.Balance || 0).toFixed(2),
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `Statement_${selectedCustomer?.CustomerName || "Customer"}`);
    XLSX.writeFile(wb, `statement_${selectedCustomer?.CustomerName || "Customer"}_${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  // ===============================
  // PDF EXPORT
  // ===============================
  const exportPDF = () => {
    const doc = new jsPDF();
    const customerName = selectedCustomer?.CustomerName || "Unknown Customer";
    const today = new Date().toLocaleDateString();

    doc.setFontSize(18);
    doc.text("e-Invoice System", 14, 15);
    doc.setFontSize(12);
    doc.text("Customer Statement", 14, 22);
    doc.setFontSize(11);
    doc.text(`Customer: ${customerName}`, 14, 32);
    doc.text(`Statement Date: ${today}`, 14, 38);
    doc.text(`Period: ${fromDate || "Beginning"} — ${toDate || "Today"}`, 14, 44);
    doc.text(`Opening Balance: ${totals.openingBalance.toFixed(2)}`, 14, 50);

    const columns = ["Date", "Type", "Reference", "Debit", "Credit", "Balance"];
    const rows = paginatedStatement.map((row) => [
      new Date(row.Date).toLocaleDateString(),
      row.Type,
      row.RefNo,
      Number(row.Debit || 0).toFixed(2),
      Number(row.Credit || 0).toFixed(2),
      Number(row.Balance || 0).toFixed(2),
    ]);

    autoTable(doc, {
      head: [columns],
      body: rows,
      startY: 60,
      styles: { fontSize: 10 },
      headStyles: { fillColor: [41, 128, 185] },
    });

    const finalY = doc.lastAutoTable.finalY + 10;
    doc.setFontSize(12);
    doc.text(`Closing Balance: ${totals.closingBalance.toFixed(2)}`, 14, finalY);
    doc.save(`Statement_${customerName}.pdf`);
  };

  // ===============================
  // PRINT OFFICIAL ARABIC STATEMENT
  // ===============================
  const printA4Statement = () => {
    const customerName = selectedCustomer?.CustomerName || "غير محدد";
    const today = new Date().toLocaleDateString("ar-SA");

    const rowsHtml = paginatedStatement
      .map(
        (row) => `
      <tr>
        <td>${Number(row.Balance || 0).toFixed(2)}</td>
        <td>${Number(row.Credit || 0).toFixed(2)}</td>
        <td>${Number(row.Debit || 0).toFixed(2)}</td>
        <td>${row.RefNo}</td>
        <td>${row.Type}</td>
        <td>${new Date(row.Date).toLocaleDateString("ar-SA")}</td>
       </tr>`
      )
      .join("");

    const printWindow = window.open("", "_blank");
    printWindow.document.write(`
      <html dir="rtl" lang="ar">
      <head>
        <title>كشف حساب عميل</title>
        <style>
          body { font-family: Tahoma, Arial; margin: 30px; direction: rtl; }
          .letterhead { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 15px; }
          .logo { width: 120px; }
          .company-info { text-align: right; }
          .title { text-align: center; font-size: 24px; font-weight: bold; margin: 15px 0; }
          .info { margin-bottom: 10px; line-height: 1.8; }
          table { width: 100%; border-collapse: collapse; margin-top: 15px; }
          th, td { border: 1px solid #000; padding: 8px; font-size: 12px; text-align: center; }
          th { background: #f0f0f0; font-weight: bold; }
          .balance { margin-top: 15px; font-size: 16px; font-weight: bold; text-align: right; }
          .footer { margin-top: 60px; display: flex; justify-content: space-between; }
          .signature { text-align: center; width: 220px; }
          .stamp { border: 2px dashed #000; width: 180px; height: 120px; text-align: center; padding-top: 45px; font-weight: bold; }
          @media print { body { margin: 20px; } }
        </style>
      </head>
      <body>
        <div class="letterhead">
          <div class="company-info">
            <strong>شركة السعودية للصناعات الكيماوية</strong><br/>
            SA Saudia Chemicals Industry<br/>
            الرياض — المملكة العربية السعودية
          </div>
          <img class="logo" src="${window.location.origin}/logo.png" />
        </div>
        <div class="title">كشف حساب عميل</div>
        <div class="info">
          <strong>اسم العميل:</strong> ${customerName}<br/>
          <strong>تاريخ الكشف:</strong> ${today}<br/>
          <strong>الفترة:</strong> ${fromDate || "من البداية"} — ${toDate || "حتى اليوم"}<br/>
          <strong>الرصيد الافتتاحي:</strong> ${totals.openingBalance.toFixed(2)}
        </div>
        <table>
          <thead>
            <tr>
              <th>الرصيد</th><th>دائن</th><th>مدين</th><th>المرجع</th><th>النوع</th><th>التاريخ</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        <div class="balance">الرصيد النهائي: ${totals.closingBalance.toFixed(2)}</div>
        <div class="footer">
          <div class="signature">___________________<br/>المحاسب</div>
          <div class="stamp">ختم الشركة</div>
          <div class="signature">___________________<br/>المدير المالي</div>
        </div>
        <script>window.print();</script>
      </body>
      </html>
    `);
    printWindow.document.close();
  };

  const getTypeColor = (type) => {
    switch (type) {
      case "Invoice": return "primary";
      case "Payment": return "success";
      case "Payment Reversal": return "warning";
      case "Return": return "error";
      default: return "default";
    }
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case "Invoice": return <ReceiptIcon fontSize="small" />;
      case "Payment": return <PaymentIcon fontSize="small" />;
      case "Return": return <TrendingDownIcon fontSize="small" />;
      default: return <TrendingUpIcon fontSize="small" />;
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" fontWeight="bold" mb={3}>
        Customer Statement
      </Typography>

      {/* Stats Cards */}
      {selectedCustomerId && (
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ bgcolor: "#1976d2", color: "white" }}>
              <CardContent>
                <Typography variant="body2">Total Debit</Typography>
                <Typography variant="h5">{totals.totalDebit.toFixed(2)}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ bgcolor: "#2e7d32", color: "white" }}>
              <CardContent>
                <Typography variant="body2">Total Credit</Typography>
                <Typography variant="h5">{totals.totalCredit.toFixed(2)}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ bgcolor: "#ed6c02", color: "white" }}>
              <CardContent>
                <Typography variant="body2">Opening Balance</Typography>
                <Typography variant="h5">{totals.openingBalance.toFixed(2)}</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ bgcolor: "#9c27b0", color: "white" }}>
              <CardContent>
                <Typography variant="body2">Closing Balance</Typography>
                <Typography variant="h5">{totals.closingBalance.toFixed(2)}</Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* Filters Panel */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={3}>
            <TextField
              fullWidth
              size="small"
              label="Select Customer"
              value={selectedCustomer?.CustomerName || ""}
              placeholder="Click to choose customer"
              InputProps={{
                readOnly: true,
                startAdornment: (
                  <InputAdornment position="start">
                    <PersonIcon />
                  </InputAdornment>
                ),
              }}
              onClick={() => {
                setCustomerDialogOpen(true);
                setCustomerSearch("");
              }}
            />
          </Grid>

          <Grid item xs={6} md={2}>
            <TextField
              fullWidth
              size="small"
              type="date"
              label="From Date"
              InputLabelProps={{ shrink: true }}
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </Grid>

          <Grid item xs={6} md={2}>
            <TextField
              fullWidth
              size="small"
              type="date"
              label="To Date"
              InputLabelProps={{ shrink: true }}
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </Grid>

          <Grid item xs={12} md={2}>
            <FormControl fullWidth size="small">
              <InputLabel>Transaction Type</InputLabel>
              <Select
                value={filterType}
                label="Transaction Type"
                onChange={(e) => setFilterType(e.target.value)}
              >
                <MenuItem value="All">All Types</MenuItem>
                <MenuItem value="Invoice">Invoice</MenuItem>
                <MenuItem value="Payment">Payment</MenuItem>
                <MenuItem value="Payment Reversal">Payment Reversal</MenuItem>
                <MenuItem value="Return">Return</MenuItem>
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} md={3}>
            <TextField
              fullWidth
              size="small"
              label="Search"
              placeholder="By Ref No, Type..."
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
        </Grid>

        <Divider sx={{ my: 2 }} />

        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Typography variant="body2" color="text.secondary">
            Found {filteredStatement.length} transaction(s)
          </Typography>
          <Stack direction="row" spacing={1}>
            <Button
              variant="outlined"
              onClick={clearFilters}
              startIcon={<ClearIcon />}
              size="small"
            >
              Clear Filters
            </Button>
            <Button
              variant="contained"
              onClick={() => fetchStatement(selectedCustomerId)}
              disabled={!selectedCustomerId}
              size="small"
            >
              Load Statement
            </Button>
            <Tooltip title="Export to Excel">
              <IconButton onClick={exportToExcel} color="success" disabled={statement.length === 0}>
                <DownloadIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Export PDF">
              <IconButton onClick={exportPDF} color="primary" disabled={statement.length === 0}>
                <PictureAsPdfIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Print A4">
              <IconButton onClick={printA4Statement} color="secondary" disabled={statement.length === 0}>
                <PrintIcon />
              </IconButton>
            </Tooltip>
          </Stack>
        </Box>
      </Paper>

      {/* Statement Table */}
      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ backgroundColor: "#1976d2" }}>
              <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                <TableSortLabel
                  active={orderBy === "Date"}
                  direction={orderBy === "Date" ? order : "asc"}
                  onClick={() => handleSort("Date")}
                  sx={{ color: "white !important" }}
                >
                  Date
                </TableSortLabel>
              </TableCell>
              <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                <TableSortLabel
                  active={orderBy === "Type"}
                  direction={orderBy === "Type" ? order : "asc"}
                  onClick={() => handleSort("Type")}
                  sx={{ color: "white !important" }}
                >
                  Type
                </TableSortLabel>
              </TableCell>
              <TableCell sx={{ color: "white", fontWeight: "bold" }}>Reference No</TableCell>
              <TableCell align="right" sx={{ color: "white", fontWeight: "bold" }}>
                <TableSortLabel
                  active={orderBy === "Debit"}
                  direction={orderBy === "Debit" ? order : "asc"}
                  onClick={() => handleSort("Debit")}
                  sx={{ color: "white !important" }}
                >
                  Debit
                </TableSortLabel>
              </TableCell>
              <TableCell align="right" sx={{ color: "white", fontWeight: "bold" }}>
                <TableSortLabel
                  active={orderBy === "Credit"}
                  direction={orderBy === "Credit" ? order : "asc"}
                  onClick={() => handleSort("Credit")}
                  sx={{ color: "white !important" }}
                >
                  Credit
                </TableSortLabel>
              </TableCell>
              <TableCell align="right" sx={{ color: "white", fontWeight: "bold" }}>
                <TableSortLabel
                  active={orderBy === "Balance"}
                  direction={orderBy === "Balance" ? order : "asc"}
                  onClick={() => handleSort("Balance")}
                  sx={{ color: "white !important" }}
                >
                  Balance
                </TableSortLabel>
              </TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                  <CircularProgress />
                  <Typography sx={{ mt: 1 }}>Loading statement...</Typography>
                </TableCell>
              </TableRow>
            ) : paginatedStatement.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                  <Typography color="text.secondary">
                    {selectedCustomerId ? "No transactions found" : "Please select a customer"}
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              paginatedStatement.map((row, idx) => (
                <TableRow key={idx} hover>
                  <TableCell>{new Date(row.Date).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <Chip
                      icon={getTypeIcon(row.Type)}
                      label={row.Type}
                      color={getTypeColor(row.Type)}
                      size="small"
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" fontWeight="medium">
                      {row.RefNo}
                    </Typography>
                  </TableCell>
                  <TableCell align="right" sx={{ color: row.Debit > 0 ? "#d32f2f" : "inherit" }}>
                    {row.Debit > 0 ? (row.Debit).toFixed(2) : "-"}
                  </TableCell>
                  <TableCell align="right" sx={{ color: row.Credit > 0 ? "#2e7d32" : "inherit" }}>
                    {row.Credit > 0 ? (row.Credit).toFixed(2) : "-"}
                  </TableCell>
                  <TableCell align="right" fontWeight="bold">
                    {(row.Balance || 0).toFixed(2)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Pagination */}
      {filteredStatement.length > 0 && (
        <TablePagination
          component="div"
          count={filteredStatement.length}
          page={page}
          onPageChange={handleChangePage}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          rowsPerPageOptions={[5, 10, 25, 50, 100]}
          labelRowsPerPage="Rows per page:"
          labelDisplayedRows={({ from, to, count }) => `${from}-${to} of ${count}`}
        />
      )}

      {/* Customer Selection Dialog */}
      <Dialog open={customerDialogOpen} onClose={() => setCustomerDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Select Customer</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            size="small"
            placeholder="Search by name, account, city..."
            value={customerSearch}
            onChange={(e) => setCustomerSearch(e.target.value)}
            sx={{ mb: 2, mt: 1 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              ),
            }}
          />
          <Box sx={{ maxHeight: 400, overflowY: "auto" }}>
            {customers
              .filter((c) =>
                (c.CustomerName + " " + c.CustAccount + " " + c.City)
                  .toLowerCase()
                  .includes(customerSearch.toLowerCase())
              )
              .map((c) => (
                <Box
                  key={c.CustomerId}
                  onClick={() => {
                    setSelectedCustomerId(c.CustomerId);
                    setCustomerDialogOpen(false);
                    setStatement([]);
                  }}
                  sx={{
                    p: 2,
                    borderBottom: "1px solid #e0e0e0",
                    cursor: "pointer",
                    "&:hover": { bgcolor: "#f5f5f5" },
                    transition: "background-color 0.2s",
                  }}
                >
                  <Typography variant="body1" fontWeight="bold">
                    {c.CustomerName}
                  </Typography>
                  <Stack direction="row" spacing={2} mt={0.5}>
                    <Typography variant="caption" color="text.secondary">
                      Account: {c.CustAccount || "-"}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      City: {c.City || "-"}
                    </Typography>
                  </Stack>
                </Box>
              ))}
          </Box>
        </DialogContent>
      </Dialog>
    </Box>
  );
};

export default CustomerStatementPage;