// client/src/pages/InvoiceViewPage.jsx

import { useEffect, useState } from "react";
import {
  Box,
  Typography,
  Grid,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  Chip,
  Divider,
  Stack,
  Card,
  CardContent,
  CircularProgress,
  IconButton,
  Tooltip,
} from "@mui/material";
import { useParams, useNavigate } from "react-router-dom";
import PrintIcon from "@mui/icons-material/Print";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import DownloadIcon from "@mui/icons-material/Download";
import ReceiptIcon from "@mui/icons-material/Receipt";
import PersonIcon from "@mui/icons-material/Person";
import LocationCityIcon from "@mui/icons-material/LocationCity";
import PhoneIcon from "@mui/icons-material/Phone";
import BusinessIcon from "@mui/icons-material/Business";
import BadgeIcon from "@mui/icons-material/Badge";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import AttachMoneyIcon from "@mui/icons-material/AttachMoney";
import axiosAuth from "../common/axiosAuth";
import SummaryApi from "../common/SummaryApi";
import { formatPrice } from "../utils/numberFormat";
import { exportInvoiceFullLayout } from "../utils/exportInvoiceFullLayout";

const InvoiceViewPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInvoice();
  }, [id]);

  const fetchInvoice = async () => {
    setLoading(true);
    try {
      const res = await axiosAuth.get(SummaryApi.invoices.getById(id).url);
      setInvoice(res.data);
    } catch (err) {
      console.error("Failed to fetch invoice:", err);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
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

  if (loading) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "60vh",
        }}
      >
        <CircularProgress size={60} />
      </Box>
    );
  }

  if (!invoice) {
    return (
      <Box sx={{ p: 3, textAlign: "center" }}>
        <Typography
          variant="h5"
          color="error"
        >
          Invoice not found
        </Typography>
        <Button
          variant="contained"
          onClick={() => navigate("/invoices")}
          sx={{ mt: 2 }}
        >
          Back to Invoices
        </Button>
      </Box>
    );
  }

  const subtotal = invoice.SubTotal || 0;
  const taxAmount = invoice.TaxAmount || 0;
  const totalAmount = invoice.TotalAmount || 0;
  const paidAmount = invoice.PaidAmount || 0;
  const balanceAmount = invoice.BalanceAmount || 0;

  return (
    <Box sx={{ p: 3, maxWidth: 1200, margin: "0 auto" }}>
      {/* Header */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 3,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
          <IconButton
            onClick={() => navigate("/invoices")}
            color="primary"
          >
            <ArrowBackIcon />
          </IconButton>
          <Typography
            variant="h4"
            fontWeight="bold"
          >
            Invoice Details
          </Typography>
        </Box>
        <Box sx={{ display: "flex", gap: 1 }}>
          <Tooltip title="Print Invoice">
            <IconButton
              color="secondary"
              onClick={() =>
                window.open(`/#/invoice-print2/${invoice.InvoiceId}`, "_blank")
              }
            >
              <PrintIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="Export to Excel">
            <IconButton
              color="success"
              onClick={() => exportInvoiceFullLayout(invoice)}
            >
              <DownloadIcon />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* Invoice Header Card */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Grid
          container
          spacing={3}
        >
          <Grid
            item
            xs={12}
            md={6}
          >
            <Stack spacing={1}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <ReceiptIcon color="primary" />
                <Typography
                  variant="h6"
                  fontWeight="bold"
                >
                  Invoice #{invoice.ReceiptId}
                </Typography>
                <Chip
                  label={invoice.PaymentStatus || "Open"}
                  color={getPaymentStatusColor(invoice.PaymentStatus)}
                  size="small"
                />
              </Box>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <CalendarTodayIcon
                  fontSize="small"
                  color="action"
                />
                <Typography variant="body2">
                  <strong>Invoice Date:</strong>{" "}
                  {formatDate(invoice.InvoiceDate)}
                </Typography>
              </Box>
              {invoice.CreatedDate && (
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <CalendarTodayIcon
                    fontSize="small"
                    color="action"
                  />
                  <Typography variant="body2">
                    <strong>Created:</strong>{" "}
                    {new Date(invoice.CreatedDate).toLocaleString()}
                  </Typography>
                </Box>
              )}
              {invoice.QuotationNumber && (
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <ReceiptIcon
                    fontSize="small"
                    color="action"
                  />
                  <Typography variant="body2">
                    <strong>Source Quotation:</strong> {invoice.QuotationNumber}
                  </Typography>
                </Box>
              )}
            </Stack>
          </Grid>

          <Grid
            item
            xs={12}
            md={6}
          >
            <Card
              variant="outlined"
              sx={{ bgcolor: "#f5f5f5" }}
            >
              <CardContent>
                <Typography
                  variant="subtitle2"
                  color="primary"
                  gutterBottom
                >
                  <PersonIcon
                    fontSize="small"
                    sx={{ mr: 0.5, verticalAlign: "middle" }}
                  />
                  Customer Information
                </Typography>
                <Typography variant="body2">
                  <strong>Name:</strong> {invoice.CustName || "N/A"}
                </Typography>
                <Typography variant="body2">
                  <strong>Account:</strong> {invoice.CustAccount || "N/A"}
                </Typography>
                {invoice.VATNo && (
                  <Typography variant="body2">
                    <strong>VAT No:</strong> {invoice.VATNo}
                  </Typography>
                )}
                {invoice.CRNo && (
                  <Typography variant="body2">
                    <strong>CR No:</strong> {invoice.CRNo}
                  </Typography>
                )}
                {invoice.Phone && (
                  <Typography variant="body2">
                    <PhoneIcon
                      fontSize="small"
                      sx={{ mr: 0.5, verticalAlign: "middle", fontSize: 12 }}
                    />
                    {invoice.Phone}
                  </Typography>
                )}
                {(invoice.City || invoice.Region) && (
                  <Typography variant="body2">
                    <LocationCityIcon
                      fontSize="small"
                      sx={{ mr: 0.5, verticalAlign: "middle", fontSize: 12 }}
                    />
                    {[invoice.City, invoice.Region].filter(Boolean).join(", ")}
                  </Typography>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Paper>

      {/* Invoice Items Table */}
      <Typography
        variant="h6"
        sx={{ mb: 2 }}
      >
        Invoice Items
      </Typography>
      <TableContainer
        component={Paper}
        sx={{ mb: 3 }}
      >
        <Table>
          <TableHead>
            <TableRow sx={{ backgroundColor: "#1976d2" }}>
              <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                #
              </TableCell>
              <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                Product ID
              </TableCell>
              <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                Product Name
              </TableCell>
              <TableCell
                align="right"
                sx={{ color: "white", fontWeight: "bold" }}
              >
                Qty
              </TableCell>
              <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                Unit
              </TableCell>
              <TableCell sx={{ color: "white", fontWeight: "bold" }}>
                Packing
              </TableCell>
              <TableCell
                align="right"
                sx={{ color: "white", fontWeight: "bold" }}
              >
                Unit Price
              </TableCell>
              <TableCell
                align="right"
                sx={{ color: "white", fontWeight: "bold" }}
              >
                Discount
              </TableCell>
              <TableCell
                align="right"
                sx={{ color: "white", fontWeight: "bold" }}
              >
                Line Total
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {(invoice.InvoiceDetails || []).map((item, index) => {
              const lineTotal =
                item.Qty * item.UnitPrice - (item.DiscountAmount || 0);
              return (
                <TableRow
                  key={index}
                  hover
                >
                  <TableCell>{index + 1}</TableCell>
                  <TableCell>{item.ProductId}</TableCell>
                  <TableCell>{item.ProductName || item.ProductId}</TableCell>
                  <TableCell align="right">{item.Qty}</TableCell>
                  <TableCell>{item.Unit || "-"}</TableCell>
                  <TableCell>{item.Packing || "-"}</TableCell>
                  <TableCell align="right">
                    {formatPrice(item.UnitPrice)}
                  </TableCell>
                  <TableCell align="right">
                    {formatPrice(item.DiscountAmount || 0)}
                  </TableCell>
                  <TableCell align="right">
                    <Typography
                      fontWeight="bold"
                      color="primary.main"
                    >
                      {formatPrice(lineTotal)}
                    </Typography>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Totals Section */}
      <Paper sx={{ p: 3 }}>
        <Grid
          container
          spacing={3}
        >
          <Grid
            item
            xs={12}
            md={6}
          >
            {/* Additional info if needed */}
          </Grid>
          <Grid
            item
            xs={12}
            md={6}
          >
            <Box sx={{ maxWidth: 400, ml: "auto" }}>
              <Box
                sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}
              >
                <Typography
                  variant="body2"
                  color="text.secondary"
                >
                  Subtotal:
                </Typography>
                <Typography variant="body2">{formatPrice(subtotal)}</Typography>
              </Box>
              <Box
                sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}
              >
                <Typography
                  variant="body2"
                  color="text.secondary"
                >
                  VAT @ 15%:
                </Typography>
                <Typography variant="body2">
                  {formatPrice(taxAmount)}
                </Typography>
              </Box>
              <Divider sx={{ my: 1 }} />
              <Box
                sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}
              >
                <Typography
                  variant="h6"
                  fontWeight="bold"
                >
                  Total Amount:
                </Typography>
                <Typography
                  variant="h6"
                  fontWeight="bold"
                  color="primary.main"
                >
                  {formatPrice(totalAmount)}
                </Typography>
              </Box>
              <Divider sx={{ my: 1 }} />
              <Box
                sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}
              >
                <Typography variant="body2">Paid Amount:</Typography>
                <Typography
                  variant="body2"
                  color="success.main"
                >
                  {formatPrice(paidAmount)}
                </Typography>
              </Box>
              <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                <Typography
                  variant="body2"
                  fontWeight="bold"
                >
                  Balance Due:
                </Typography>
                <Typography
                  variant="body2"
                  fontWeight="bold"
                  color={balanceAmount > 0 ? "error.main" : "success.main"}
                >
                  {formatPrice(balanceAmount)}
                </Typography>
              </Box>
            </Box>
          </Grid>
        </Grid>
      </Paper>

      {/* Footer Buttons */}
      <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 2, mt: 3 }}>
        <Button
          variant="outlined"
          onClick={() => navigate("/invoices")}
        >
          Back to Invoices
        </Button>
        <Button
          variant="contained"
          color="secondary"
          onClick={() =>
            window.open(`/#/invoice-print2/${invoice.InvoiceId}`, "_blank")
          }
        >
          <PrintIcon sx={{ mr: 1 }} /> Print
        </Button>
      </Box>
    </Box>
  );
};

export default InvoiceViewPage;
