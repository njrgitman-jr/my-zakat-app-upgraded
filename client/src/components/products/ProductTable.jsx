// client/src/components/products/ProductTable.jsx

import React, {
  useEffect,
  useState,
  forwardRef,
  useImperativeHandle,
} from "react";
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
  TableSortLabel,
  Box,
  Typography,
  CircularProgress,
  Tooltip,
  Chip,
  TextField,
  InputAdornment,
  Grid,
  Card,
  CardContent,
  Stack,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
  Button,
  Menu,
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import SearchIcon from "@mui/icons-material/Search";
import ClearIcon from "@mui/icons-material/Clear";
import DownloadIcon from "@mui/icons-material/Download";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import PrintIcon from "@mui/icons-material/Print";
import VisibilityIcon from "@mui/icons-material/Visibility";
import axiosAuth from "../../common/axiosAuth";
import SummaryApi from "../../common/SummaryApi";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const ProductTable = forwardRef(({ onEdit, searchText: externalSearchText = "" }, ref) => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [orderBy, setOrderBy] = useState("ProductId");
  const [order, setOrder] = useState("asc");
  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [exportAnchorEl, setExportAnchorEl] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await axiosAuth.get(SummaryApi.products.getAll.url);
      setRows(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Failed to fetch products:", err);
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useImperativeHandle(ref, () => ({ loadData }));

  useEffect(() => {
    loadData();
  }, []);

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this product?")) {
      try {
        await axiosAuth.delete(SummaryApi.products.delete(id).url);
        await loadData();
      } catch (err) {
        console.error("Delete failed:", err);
        alert("Failed to delete product. It may be referenced in invoices.");
      }
    }
  };

  const handleSort = (property) => {
    const isAsc = orderBy === property && order === "asc";
    setOrder(isAsc ? "desc" : "asc");
    setOrderBy(property);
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
    const exportData = filteredAndSortedRows.map((row, index) => ({
      "#": index + 1,
      "Product ID": row.ProductId,
      "Name": row.Name,
      "Description": row.Description || "-",
      "Unit": row.Unit || "-",
      "Packing": row.Packing || "-",
      "Price": parseFloat(row.Price || 0).toFixed(2),
      "Status": row.IsActive ? "Active" : "Inactive",
      "Created Date": row.CreatedDate ? new Date(row.CreatedDate).toLocaleDateString() : "",
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Products");
    XLSX.writeFile(wb, `products_${new Date().toISOString().split("T")[0]}.xlsx`);
    handleExportClose();
  };

  // Export to PDF
  const exportToPDF = () => {
    const doc = new jsPDF();
    const today = new Date().toLocaleDateString();

    // Header
    doc.setFontSize(18);
    doc.text("Product List", 14, 15);
    doc.setFontSize(10);
    doc.text(`Generated on: ${today}`, 14, 22);
    doc.text(`Total Products: ${filteredAndSortedRows.length}`, 14, 28);
    doc.text(`Filters: Status=${statusFilter}`, 14, 34);

    // Table
    const columns = ["ID", "Name", "Unit", "Packing", "Price", "Status"];
    const rows = filteredAndSortedRows.map((product) => [
      product.ProductId || "",
      product.Name || "",
      product.Unit || "",
      product.Packing || "",
      parseFloat(product.Price || 0).toFixed(2),
      product.IsActive ? "Active" : "Inactive",
    ]);

    autoTable(doc, {
      head: [columns],
      body: rows,
      startY: 40,
      styles: { fontSize: 8 },
      headStyles: { fillColor: [41, 128, 185] },
      columnStyles: {
        0: { cellWidth: 25 },
        1: { cellWidth: 50 },
        2: { cellWidth: 20 },
        3: { cellWidth: 25 },
        4: { cellWidth: 20 },
        5: { cellWidth: 20 },
      },
    });

    doc.save(`products_${new Date().toISOString().split("T")[0]}.pdf`);
    handleExportClose();
  };

  // Print
  const handlePrint = () => {
    const printWindow = window.open("", "_blank");
    const today = new Date().toLocaleDateString();
    
    const rowsHtml = filteredAndSortedRows.map((product) => `
      <tr>
        <td>${product.ProductId || ""}</td>
        <td>${product.Name || ""}</td>
        <td>${product.Description || "-"}</td>
        <td>${product.Unit || "-"}</td>
        <td>${product.Packing || "-"}</td>
        <td>${parseFloat(product.Price || 0).toFixed(2)}</td>
        <td>${product.IsActive ? "Active" : "Inactive"}</td>
      </tr>
    `).join("");

    printWindow.document.write(`
      <html>
      <head>
        <title>Product List</title>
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
        <h1>Product List</h1>
        <div class="header">
          <p><strong>Generated on:</strong> ${today}</p>
          <p><strong>Total Products:</strong> ${filteredAndSortedRows.length}</p>
          <p><strong>Filters:</strong> Status=${statusFilter}</p>
        </div>
        <table>
          <thead>
            <tr>
              <th>ID</th><th>Name</th><th>Description</th><th>Unit</th><th>Packing</th><th>Price</th><th>Status</th>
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

  // Filter logic
  const filteredRows = React.useMemo(() => {
    let filtered = [...rows];

    const searchLower = (searchText || externalSearchText).toLowerCase();
    if (searchLower) {
      filtered = filtered.filter(
        (row) =>
          row.ProductId?.toLowerCase().includes(searchLower) ||
          row.Name?.toLowerCase().includes(searchLower) ||
          row.Description?.toLowerCase().includes(searchLower) ||
          row.Unit?.toLowerCase().includes(searchLower)
      );
    }

    if (statusFilter !== "ALL") {
      filtered = filtered.filter((row) => 
        statusFilter === "Active" ? row.IsActive : !row.IsActive
      );
    }

    return filtered;
  }, [rows, searchText, externalSearchText, statusFilter]);

  // Sorting logic
  const filteredAndSortedRows = React.useMemo(() => {
    const sorted = [...filteredRows];
    sorted.sort((a, b) => {
      let aValue = a[orderBy];
      let bValue = b[orderBy];

      if (orderBy === "Price") {
        aValue = parseFloat(aValue || 0);
        bValue = parseFloat(bValue || 0);
      }
      if (orderBy === "Name") {
        aValue = (aValue || "").toLowerCase();
        bValue = (bValue || "").toLowerCase();
      }
      if (orderBy === "ProductId") {
        aValue = (aValue || "").toLowerCase();
        bValue = (bValue || "").toLowerCase();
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
    setStatusFilter("ALL");
    setPage(0);
  };

  const totalValue = filteredAndSortedRows.reduce((sum, row) => sum + (parseFloat(row.Price) || 0), 0);
  const activeCount = rows.filter(row => row.IsActive).length;
  const inactiveCount = rows.filter(row => !row.IsActive).length;

  return (
    <Box>
      {/* Stats Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ bgcolor: "#1976d2", color: "white" }}>
            <CardContent>
              <Typography variant="body2">Total Products</Typography>
              <Typography variant="h4">{rows.length}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ bgcolor: "#2e7d32", color: "white" }}>
            <CardContent>
              <Typography variant="body2">Active Products</Typography>
              <Typography variant="h4">{activeCount}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ bgcolor: "#d32f2f", color: "white" }}>
            <CardContent>
              <Typography variant="body2">Inactive Products</Typography>
              <Typography variant="h4">{inactiveCount}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ bgcolor: "#ed6c02", color: "white" }}>
            <CardContent>
              <Typography variant="body2">Total Inventory Value</Typography>
              <Typography variant="h5">{totalValue.toFixed(2)}</Typography>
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
              placeholder="By ID, Name, Description, Unit..."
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
              <InputLabel>Status</InputLabel>
              <Select
                value={statusFilter}
                label="Status"
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(0);
                }}
              >
                <MenuItem value="ALL">All Statuses</MenuItem>
                <MenuItem value="Active">Active</MenuItem>
                <MenuItem value="Inactive">Inactive</MenuItem>
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} md={5}>
            <Stack direction="row" spacing={1} justifyContent="flex-end">
              <Button
                variant="outlined"
                onClick={clearFilters}
                startIcon={<ClearIcon />}
                size="small"
              >
                Clear Filters
              </Button>
              <Tooltip title="Export Data">
                <IconButton onClick={handleExportClick} color="primary">
                  <DownloadIcon />
                </IconButton>
              </Tooltip>
            </Stack>
          </Grid>
        </Grid>

        <Box sx={{ mt: 2, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Typography variant="body2" color="text.secondary">
            Found {filteredAndSortedRows.length} product(s)
          </Typography>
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

      {/* Product Table */}
      <Paper sx={{ width: "100%", minHeight: 400 }}>
        {loading ? (
          <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "60vh" }}>
            <CircularProgress size={60} />
            <Typography sx={{ mt: 2, fontWeight: "bold" }}>Loading products...</Typography>
          </Box>
        ) : (
          <>
            <TableContainer sx={{ maxHeight: 600, overflowX: "auto" }}>
              <Table stickyHeader size="small">
                <TableHead>
                  <TableRow sx={{ backgroundColor: "#1976d2" }}>
                    <TableCell sx={{ backgroundColor: "#1976d2", color: "white", fontWeight: "bold", minWidth: 120 }}>
                      <TableSortLabel
                        active={orderBy === "ProductId"}
                        direction={orderBy === "ProductId" ? order : "asc"}
                        onClick={() => handleSort("ProductId")}
                        sx={{ color: "white !important" }}
                      >
                        Product ID
                      </TableSortLabel>
                    </TableCell>
                    <TableCell sx={{ backgroundColor: "#1976d2", color: "white", fontWeight: "bold", minWidth: 200 }}>
                      <TableSortLabel
                        active={orderBy === "Name"}
                        direction={orderBy === "Name" ? order : "asc"}
                        onClick={() => handleSort("Name")}
                        sx={{ color: "white !important" }}
                      >
                        Name
                      </TableSortLabel>
                    </TableCell>
                    <TableCell sx={{ backgroundColor: "#1976d2", color: "white", fontWeight: "bold", minWidth: 250 }}>
                      Description
                    </TableCell>
                    <TableCell sx={{ backgroundColor: "#1976d2", color: "white", fontWeight: "bold", minWidth: 100 }}>
                      Unit
                    </TableCell>
                    <TableCell sx={{ backgroundColor: "#1976d2", color: "white", fontWeight: "bold", minWidth: 100 }}>
                      Packing
                    </TableCell>
                    <TableCell align="right" sx={{ backgroundColor: "#1976d2", color: "white", fontWeight: "bold", minWidth: 120 }}>
                      <TableSortLabel
                        active={orderBy === "Price"}
                        direction={orderBy === "Price" ? order : "asc"}
                        onClick={() => handleSort("Price")}
                        sx={{ color: "white !important" }}
                      >
                        Price
                      </TableSortLabel>
                    </TableCell>
                    <TableCell sx={{ backgroundColor: "#1976d2", color: "white", fontWeight: "bold", minWidth: 100 }}>
                      Status
                    </TableCell>
                    <TableCell align="center" sx={{ backgroundColor: "#1976d2", color: "white", fontWeight: "bold", minWidth: 100 }}>
                      Actions
                    </TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {paginatedRows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                        <Typography color="text.secondary">
                          No products found
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedRows.map((row) => (
                      <TableRow key={row.ProductId} hover>
                        <TableCell>
                          <Typography variant="body2" fontWeight="medium">
                            {row.ProductId}
                          </Typography>
                        </TableCell>
                        <TableCell>{row.Name}</TableCell>
                        <TableCell>
                          <Tooltip title={row.Description || "-"} arrow>
                            <Typography variant="body2" sx={{
                              maxWidth: 250,
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap"
                            }}>
                              {row.Description || "-"}
                            </Typography>
                          </Tooltip>
                        </TableCell>
                        <TableCell>{row.Unit || "-"}</TableCell>
                        <TableCell>{row.Packing || "-"}</TableCell>
                        <TableCell align="right">
                          <Typography fontWeight="bold" color="primary.main">
                            {parseFloat(row.Price || 0).toFixed(2)}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={row.IsActive ? "Active" : "Inactive"}
                            color={row.IsActive ? "success" : "default"}
                            size="small"
                            variant="outlined"
                          />
                        </TableCell>
                        <TableCell align="center">
                          <Stack direction="row" spacing={0.5} justifyContent="center">
                            <Tooltip title="Edit Product">
                              <IconButton
                                size="small"
                                onClick={() => onEdit(row)}
                                color="primary"
                              >
                                <EditIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Delete Product">
                              <IconButton
                                size="small"
                                onClick={() => handleDelete(row.ProductId)}
                                color="error"
                              >
                                <DeleteIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    ))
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
              rowsPerPageOptions={[5, 10, 25, 50, 100]}
              labelRowsPerPage="Rows per page:"
              labelDisplayedRows={({ from, to, count }) => `${from}-${to} of ${count}`}
            />
          </>
        )}
      </Paper>
    </Box>
  );
});

export default ProductTable;