// client/src/components/customers/CustomerTable.jsx
// ENHANCED CUSTOMER CARD VIEW — WITH EXPORT FUNCTIONALITY

import PhoneIcon from "@mui/icons-material/Phone";
import PersonIcon from "@mui/icons-material/Person";
import LocationCityIcon from "@mui/icons-material/LocationCity";
import MapIcon from "@mui/icons-material/Map";
import BusinessIcon from "@mui/icons-material/Business";
import BadgeIcon from "@mui/icons-material/Badge";
import EmailIcon from "@mui/icons-material/Email";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import FilterListIcon from "@mui/icons-material/FilterList";
import ClearIcon from "@mui/icons-material/Clear";
import SearchIcon from "@mui/icons-material/Search";
import DownloadIcon from "@mui/icons-material/Download";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import PrintIcon from "@mui/icons-material/Print";

import {
  Paper,
  Typography,
  CircularProgress,
  Box,
  Grid,
  Card,
  CardContent,
  CardActions,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Divider,
  TablePagination,
  Chip,
  TextField,
  InputAdornment,
  FormControl,
  InputLabel,
  Select,
  Stack,
  Tooltip,
  alpha,
  Menu,
  MenuItem,
} from "@mui/material";

import { useEffect, useState, forwardRef, useImperativeHandle } from "react";
import axiosAuth from "../../common/axiosAuth";
import SummaryApi from "../../common/SummaryApi";
import { useTranslation } from "react-i18next";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const CustomerTable = forwardRef(({ onEdit, onView, searchText: externalSearchText = "" }, ref) => {
  const { t } = useTranslation();

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [hoveredCard, setHoveredCard] = useState(null);
  const [exportAnchorEl, setExportAnchorEl] = useState(null);

  // Pagination states
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(12);
  
  // Filter and sort states
  const [searchText, setSearchText] = useState("");
  const [customerTypeFilter, setCustomerTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("CustName");
  const [sortOrder, setSortOrder] = useState("asc");

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await axiosAuth.get(SummaryApi.customers.getAll.url);
      setRows(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Failed to fetch customers:", err);
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useImperativeHandle(ref, () => ({ loadData, rows }));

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
      await axiosAuth.delete(SummaryApi.customers.delete(deleteId).url);
      setConfirmOpen(false);
      setDeleteId(null);
      await loadData();
    } catch (err) {
      console.error("Delete failed:", err);
      alert("Failed to delete customer. They may have invoices or quotations.");
    } finally {
      setLoading(false);
    }
  };

  const clearFilters = () => {
    setSearchText("");
    setCustomerTypeFilter("ALL");
    setStatusFilter("ALL");
    setSortBy("CustName");
    setSortOrder("asc");
    setPage(0);
  };

  // Filter customers
  const filteredRows = rows.filter((row) => {
    // Search filter (using external or internal search)
    const searchLower = (searchText || externalSearchText).toLowerCase();
    if (searchLower) {
      const matchesSearch =
        (row.CustName?.toLowerCase().includes(searchLower)) ||
        (row.CustAccount?.toLowerCase().includes(searchLower)) ||
        (row.ContactName?.toLowerCase().includes(searchLower)) ||
        (row.Phone?.toLowerCase().includes(searchLower)) ||
        (row.City?.toLowerCase().includes(searchLower)) ||
        (row.Region?.toLowerCase().includes(searchLower)) ||
        (row.VATNo?.toLowerCase().includes(searchLower)) ||
        (row.CRNo?.toLowerCase().includes(searchLower));
      if (!matchesSearch) return false;
    }

    // Customer type filter
    if (customerTypeFilter !== "ALL" && row.CustomerType !== customerTypeFilter) {
      return false;
    }

    // Status filter (based on isActive)
    if (statusFilter === "ACTIVE" && !row.isActive) return false;
    if (statusFilter === "INACTIVE" && row.isActive) return false;

    return true;
  });

  // Sort customers
  const sortedRows = [...filteredRows].sort((a, b) => {
    let aValue = a[sortBy];
    let bValue = b[sortBy];

    if (sortBy === "CustomerId") {
      aValue = parseInt(aValue) || 0;
      bValue = parseInt(bValue) || 0;
    }

    if (sortBy === "CustName") {
      aValue = (aValue || "").toLowerCase();
      bValue = (bValue || "").toLowerCase();
    }

    if (aValue < bValue) return sortOrder === "asc" ? -1 : 1;
    if (aValue > bValue) return sortOrder === "asc" ? 1 : -1;
    return 0;
  });

  // Pagination
  const pagedRows = sortedRows.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  const handleChangePage = (event, newPage) => setPage(newPage);
  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  // ===============================
  // EXPORT FUNCTIONS
  // ===============================
  
  const handleExportClick = (event) => {
    setExportAnchorEl(event.currentTarget);
  };

  const handleExportClose = () => {
    setExportAnchorEl(null);
  };

  // Export to Excel
  const exportToExcel = () => {
    const exportData = sortedRows.map((row, index) => ({
      "#": index + 1,
      "Customer ID": row.CustomerId,
      "Customer Name": row.CustName || "",
      "Account": row.CustAccount || "",
      "Customer Type": row.CustomerType || "LEAD",
      "Status": row.isActive ? "Active" : "Inactive",
      "Contact Person": row.ContactName || "",
      "Phone": row.Phone || "",
      "City": row.City || "",
      "Region": row.Region || "",
      "Street": row.Street || "",
      "Building No": row.BuildingNo || "",
      "Postal Code": row.PostalCode || "",
      "VAT No": row.VATNo || "",
      "CR No": row.CRNo || "",
      "Created Date": row.CreatedDate ? new Date(row.CreatedDate).toLocaleDateString() : "",
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Customers");
    XLSX.writeFile(wb, `customers_${new Date().toISOString().split("T")[0]}.xlsx`);
    handleExportClose();
  };

  // Export to PDF
  const exportToPDF = () => {
    const doc = new jsPDF();
    const today = new Date().toLocaleDateString();

    // Header
    doc.setFontSize(18);
    doc.text("Customer List", 14, 15);
    doc.setFontSize(10);
    doc.text(`Generated on: ${today}`, 14, 22);
    doc.text(`Total Customers: ${sortedRows.length}`, 14, 28);
    doc.text(`Filters: Type=${customerTypeFilter}, Status=${statusFilter}`, 14, 34);

    // Table
    const columns = ["ID", "Name", "Account", "Type", "Contact", "Phone", "City"];
    const rows = sortedRows.map((row) => [
      row.CustomerId,
      row.CustName || "",
      row.CustAccount || "",
      row.CustomerType || "LEAD",
      row.ContactName || "",
      row.Phone || "",
      row.City || "",
    ]);

    autoTable(doc, {
      head: [columns],
      body: rows,
      startY: 40,
      styles: { fontSize: 8 },
      headStyles: { fillColor: [41, 128, 185] },
      columnStyles: {
        0: { cellWidth: 15 },
        1: { cellWidth: 40 },
        2: { cellWidth: 25 },
        3: { cellWidth: 20 },
        4: { cellWidth: 35 },
        5: { cellWidth: 25 },
        6: { cellWidth: 25 },
      },
    });

    doc.save(`customers_${new Date().toISOString().split("T")[0]}.pdf`);
    handleExportClose();
  };

  // Print
  const handlePrint = () => {
    const printWindow = window.open("", "_blank");
    const today = new Date().toLocaleDateString();
    
    const rowsHtml = sortedRows.map((row) => `
      <tr>
        <td>${row.CustomerId}</td>
        <td>${row.CustName || ""}</td>
        <td>${row.CustAccount || ""}</td>
        <td>${row.CustomerType || "LEAD"}</td>
        <td>${row.isActive ? "Active" : "Inactive"}</td>
        <td>${row.ContactName || ""}</td>
        <td>${row.Phone || ""}</td>
        <td>${row.City || ""}</td>
      </tr>
    `).join("");

    printWindow.document.write(`
      <html>
      <head>
        <title>Customer List</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 30px; }
          h1 { color: #1976d2; }
          .header { margin-bottom: 20px; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          th { background-color: #1976d2; color: white; font-weight: bold; }
          tr:nth-child(even) { background-color: #f9f9f9; }
          .footer { margin-top: 30px; text-align: center; font-size: 12px; color: #666; }
        </style>
      </head>
      <body>
        <h1>Customer List</h1>
        <div class="header">
          <p><strong>Generated on:</strong> ${today}</p>
          <p><strong>Total Customers:</strong> ${sortedRows.length}</p>
          <p><strong>Filters:</strong> Type=${customerTypeFilter}, Status=${statusFilter}</p>
        </div>
        <table>
          <thead>
            <tr>
              <th>ID</th><th>Name</th><th>Account</th><th>Type</th><th>Status</th><th>Contact</th><th>Phone</th><th>City</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        <div class="footer">
          <p>Generated by e-Invoice System</p>
        </div>
        <script>window.print();</script>
      </body>
      </html>
    `);
    printWindow.document.close();
    handleExportClose();
  };

  const getCustomerTypeColor = (type) => {
    return type === "CUSTOMER" ? "success" : "info";
  };

  const getInitials = (name) => {
    if (!name) return "?";
    return name.charAt(0).toUpperCase();
  };

  // Stats
  const totalCustomers = rows.length;
  const activeCustomers = rows.filter(c => c.isActive).length;
  const leadsCount = rows.filter(c => c.CustomerType === "LEAD").length;
  const customersCount = rows.filter(c => c.CustomerType === "CUSTOMER").length;

  return (
    <Box>
      {/* Stats Bar */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={6} sm={3}>
          <Card sx={{ bgcolor: "#1976d2", color: "white" }}>
            <CardContent sx={{ py: 1.5 }}>
              <Typography variant="caption">Total Customers</Typography>
              <Typography variant="h5">{totalCustomers}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} sm={3}>
          <Card sx={{ bgcolor: "#2e7d32", color: "white" }}>
            <CardContent sx={{ py: 1.5 }}>
              <Typography variant="caption">Active</Typography>
              <Typography variant="h5">{activeCustomers}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} sm={3}>
          <Card sx={{ bgcolor: "#ed6c02", color: "white" }}>
            <CardContent sx={{ py: 1.5 }}>
              <Typography variant="caption">Customers</Typography>
              <Typography variant="h5">{customersCount}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} sm={3}>
          <Card sx={{ bgcolor: "#9c27b0", color: "white" }}>
            <CardContent sx={{ py: 1.5 }}>
              <Typography variant="caption">Leads</Typography>
              <Typography variant="h5">{leadsCount}</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Filters Panel */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              size="small"
              placeholder="Search by name, account, phone, city..."
              value={searchText}
              onChange={(e) => {
                setSearchText(e.target.value);
                setPage(0);
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" />
                  </InputAdornment>
                ),
                endAdornment: searchText && (
                  <InputAdornment position="end">
                    <IconButton size="small" onClick={() => setSearchText("")}>
                      <ClearIcon fontSize="small" />
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
          </Grid>

          <Grid item xs={6} md={2}>
            <FormControl fullWidth size="small">
              <InputLabel>Type</InputLabel>
              <Select
                value={customerTypeFilter}
                label="Type"
                onChange={(e) => {
                  setCustomerTypeFilter(e.target.value);
                  setPage(0);
                }}
              >
                <MenuItem value="ALL">All Types</MenuItem>
                <MenuItem value="CUSTOMER">Customer</MenuItem>
                <MenuItem value="LEAD">Lead</MenuItem>
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={6} md={2}>
            <FormControl fullWidth size="small">
              <InputLabel>Status</InputLabel>
              <Select
                value={statusFilter}
                label="Status"
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(0);
                }}
              >
                <MenuItem value="ALL">All Status</MenuItem>
                <MenuItem value="ACTIVE">Active</MenuItem>
                <MenuItem value="INACTIVE">Inactive</MenuItem>
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={6} md={2}>
            <FormControl fullWidth size="small">
              <InputLabel>Sort By</InputLabel>
              <Select
                value={sortBy}
                label="Sort By"
                onChange={(e) => setSortBy(e.target.value)}
              >
                <MenuItem value="CustName">Name</MenuItem>
                <MenuItem value="CustomerId">ID</MenuItem>
                <MenuItem value="City">City</MenuItem>
                <MenuItem value="CustomerType">Type</MenuItem>
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={6} md={2}>
            <FormControl fullWidth size="small">
              <InputLabel>Order</InputLabel>
              <Select
                value={sortOrder}
                label="Order"
                onChange={(e) => setSortOrder(e.target.value)}
              >
                <MenuItem value="asc">Ascending</MenuItem>
                <MenuItem value="desc">Descending</MenuItem>
              </Select>
            </FormControl>
          </Grid>
        </Grid>

        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mt: 2 }}>
          <Stack direction="row" spacing={1}>
            {(searchText || customerTypeFilter !== "ALL" || statusFilter !== "ALL") && (
              <Chip
                label="Clear Filters"
                onDelete={clearFilters}
                size="small"
                color="primary"
                variant="outlined"
              />
            )}
            <Typography variant="body2" color="text.secondary">
              {filteredRows.length} customer(s) found
            </Typography>
          </Stack>
          
          {/* Export Button */}
          <Tooltip title="Export Data">
            <IconButton onClick={handleExportClick} color="primary">
              <DownloadIcon />
            </IconButton>
          </Tooltip>
        </Box>
      </Paper>

      {/* Export Menu */}
      <Menu
        anchorEl={exportAnchorEl}
        open={Boolean(exportAnchorEl)}
        onClose={handleExportClose}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
      >
        <MenuItem onClick={exportToExcel}>
          <DownloadIcon fontSize="small" sx={{ mr: 1, color: "#4caf50" }} />
          Export to Excel
        </MenuItem>
        <MenuItem onClick={exportToPDF}>
          <PictureAsPdfIcon fontSize="small" sx={{ mr: 1, color: "#f44336" }} />
          Export to PDF
        </MenuItem>
        <MenuItem onClick={handlePrint}>
          <PrintIcon fontSize="small" sx={{ mr: 1, color: "#2196f3" }} />
          Print
        </MenuItem>
      </Menu>

      {/* Cards Grid */}
      <Paper sx={{ width: "100%", minHeight: 500, p: 2 }}>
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
              {t("common.loading")}
            </Typography>
          </Box>
        ) : pagedRows.length === 0 ? (
          <Box sx={{ textAlign: "center", py: 8 }}>
            <Typography color="text.secondary">
              {searchText || customerTypeFilter !== "ALL" || statusFilter !== "ALL"
                ? "No customers match your filters"
                : "No customers found. Click 'Add Customer' to create one."}
            </Typography>
          </Box>
        ) : (
          <Grid container spacing={2}>
            {pagedRows.map((row) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={row.CustomerId}>
                <Card
                  onMouseEnter={() => setHoveredCard(row.CustomerId)}
                  onMouseLeave={() => setHoveredCard(null)}
                  sx={{
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    borderRadius: 3,
                    transition: "0.25s",
                    position: "relative",
                    "&:hover": {
                      boxShadow: 8,
                      transform: "translateY(-4px)",
                    },
                  }}
                >
                  {/* Header with Avatar and Status */}
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      p: 2,
                      pb: 1,
                      bgcolor: alpha("#1976d2", 0.05),
                    }}
                  >
                    <Box
                      sx={{
                        width: 48,
                        height: 48,
                        borderRadius: "50%",
                        bgcolor: "primary.main",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "white",
                        fontWeight: "bold",
                        fontSize: 20,
                      }}
                    >
                      {getInitials(row.CustName)}
                    </Box>
                    <Chip
                      label={row.CustomerType || "LEAD"}
                      size="small"
                      color={getCustomerTypeColor(row.CustomerType)}
                      variant="filled"
                      sx={{ fontSize: 11, height: 24 }}
                    />
                  </Box>

                  {/* Content */}
                  <CardContent sx={{ flexGrow: 1, p: 2 }}>
                    <Typography
                      variant="subtitle1"
                      sx={{
                        fontWeight: 700,
                        fontSize: 16,
                        mb: 1,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {row.CustName}
                    </Typography>

                    <Stack spacing={0.75}>
                      {row.CustAccount && (
                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                          <BadgeIcon sx={{ fontSize: 14, color: "text.secondary" }} />
                          <Typography variant="caption" color="text.secondary">
                            Account: {row.CustAccount}
                          </Typography>
                        </Box>
                      )}

                      {row.ContactName && (
                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                          <PersonIcon sx={{ fontSize: 14, color: "text.secondary" }} />
                          <Typography variant="body2" fontSize={13}>
                            {row.ContactName}
                          </Typography>
                        </Box>
                      )}

                      {row.Phone && (
                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                          <PhoneIcon sx={{ fontSize: 14, color: "primary.main" }} />
                          <Typography variant="body2" fontSize={13} color="primary.main">
                            {row.Phone}
                          </Typography>
                        </Box>
                      )}

                      {row.City && (
                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                          <LocationCityIcon sx={{ fontSize: 14, color: "text.secondary" }} />
                          <Typography variant="caption" color="text.secondary">
                            {row.City}
                            {row.Region && `, ${row.Region}`}
                          </Typography>
                        </Box>
                      )}

                      {(row.VATNo || row.CRNo) && (
                        <Box sx={{ display: "flex", gap: 1, mt: 0.5, flexWrap: "wrap" }}>
                          {row.VATNo && (
                            <Chip
                              label={`VAT: ${row.VATNo}`}
                              size="small"
                              variant="outlined"
                              sx={{ fontSize: 10, height: 20 }}
                            />
                          )}
                          {row.CRNo && (
                            <Chip
                              label={`CR: ${row.CRNo}`}
                              size="small"
                              variant="outlined"
                              sx={{ fontSize: 10, height: 20 }}
                            />
                          )}
                        </Box>
                      )}
                    </Stack>
                  </CardContent>

                  {/* Actions - Show on hover */}
                  <Box sx={{ height: 48 }}>
                    {hoveredCard === row.CustomerId && (
                      <>
                        <Divider />
                        <CardActions sx={{ justifyContent: "space-around", p: 0.5 }}>
                          <Tooltip title="View Details">
                            <IconButton 
                              size="small" 
                              color="info"
                              onClick={() => onView && onView(row)}
                            >
                              <VisibilityIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Edit Customer">
                            <IconButton 
                              size="small" 
                              color="primary" 
                              onClick={() => onEdit(row)}
                            >
                              <EditIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Delete Customer">
                            <IconButton
                              size="small"
                              color="error"
                              onClick={() => handleDeleteClick(row.CustomerId)}
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </CardActions>
                      </>
                    )}
                  </Box>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}

        {/* Pagination */}
        {filteredRows.length > 0 && (
          <TablePagination
            component="div"
            count={filteredRows.length}
            page={page}
            onPageChange={handleChangePage}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={handleChangeRowsPerPage}
            rowsPerPageOptions={[8, 12, 24, 48]}
            labelRowsPerPage="Customers per page:"
            labelDisplayedRows={({ from, to, count }) => `${from}-${to} of ${count}`}
            sx={{ mt: 2 }}
          />
        )}
      </Paper>

      {/* Delete Confirmation Dialog */}
      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)}>
        <DialogTitle>{t("common.confirmDelete")}</DialogTitle>
        <DialogContent>
          <Typography>{t("common.deleteWarning")}</Typography>
          <Typography variant="body2" color="error" sx={{ mt: 1 }}>
            Note: Customers with existing invoices or quotations cannot be deleted.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmOpen(false)}>{t("common.cancel")}</Button>
          <Button color="error" variant="contained" onClick={handleDeleteConfirm}>
            {t("common.delete")}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
});

export default CustomerTable;