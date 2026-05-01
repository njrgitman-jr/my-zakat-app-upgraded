// client/src/pages/QuotationPage.jsx - ENHANCED WITH PROFESSIONAL PRINT DESIGN

import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TableContainer,
  Paper,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  CircularProgress,
  Tooltip,
  Divider,
  Card,
  CardContent,
  Chip,
} from "@mui/material";

import { useEffect, useState, useRef } from "react";
import {
  Box,
  Typography,
  TextField,
  Button,
  Grid,
  Select,
  MenuItem,
  Alert,
  Snackbar,
  Stack,
} from "@mui/material";
import IconButton from "@mui/material/IconButton";
import DeleteIcon from "@mui/icons-material/Delete";
import Autocomplete from "@mui/material/Autocomplete";
import { formatPrice } from "../utils/numberFormat";
import { useNavigate, useParams } from "react-router-dom";
import axiosAuth from "../common/axiosAuth";
import SummaryApi from "../common/SummaryApi";
import PrintIcon from "@mui/icons-material/Print";
import DownloadIcon from "@mui/icons-material/Download";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import EditIcon from "@mui/icons-material/Edit";
import ReceiptIcon from "@mui/icons-material/Receipt";
import LocalShippingIcon from "@mui/icons-material/LocalShipping";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import PersonIcon from "@mui/icons-material/Person";
import BusinessIcon from "@mui/icons-material/Business";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const smallHelper = {
  "& .MuiFormHelperText-root": {
    fontSize: "11px",
    lineHeight: "1.2em",
    marginTop: 0,
    marginBottom: 0,
  },
};

const formatDateToDisplay = (dateString) => {
  if (!dateString) return "";
  if (dateString.match(/^\d{2}\/\d{2}\/\d{4}$/)) return dateString;
  const parts = dateString.split("-");
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateString;
};

const formatDateForPrint = (dateString) => {
  if (!dateString) return "N/A";
  const formatted = formatDateToDisplay(dateString);
  const parts = formatted.split("/");
  if (parts.length === 3) {
    const monthNames = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    return `${parts[0]} ${monthNames[parseInt(parts[1]) - 1]} ${parts[2]}`;
  }
  return formatted;
};

const DatePickerDDMMYYYY = ({ value, onChange, label, disabled = false }) => {
  const [displayValue, setDisplayValue] = useState(formatDateToDisplay(value));

  const handleChange = (e) => {
    if (disabled) return;
    let rawValue = e.target.value;
    rawValue = rawValue.replace(/[^\d/]/g, "");
    if (rawValue.length === 2 && !rawValue.includes("/")) {
      rawValue = rawValue + "/";
    } else if (
      rawValue.length === 5 &&
      rawValue.split("/").length === 2 &&
      !rawValue.endsWith("/")
    ) {
      rawValue = rawValue + "/";
    }
    if (rawValue.length > 10) rawValue = rawValue.slice(0, 10);
    setDisplayValue(rawValue);

    if (rawValue.length === 10) {
      const parts = rawValue.split("/");
      if (parts.length === 3) {
        const day = parseInt(parts[0]);
        const month = parseInt(parts[1]);
        const year = parseInt(parts[2]);
        if (
          day >= 1 &&
          day <= 31 &&
          month >= 1 &&
          month <= 12 &&
          year >= 1900 &&
          year <= 2100
        ) {
          const backendDate = `${year}-${String(month).padStart(
            2,
            "0"
          )}-${String(day).padStart(2, "0")}`;
          onChange(backendDate);
        }
      }
    }
  };

  return (
    <TextField
      label={label}
      size="small"
      fullWidth
      value={displayValue}
      onChange={handleChange}
      placeholder="DD/MM/YYYY"
      disabled={disabled}
      InputLabelProps={{ shrink: true }}
      sx={smallHelper}
      InputProps={{
        startAdornment: (
          <CalendarTodayIcon sx={{ mr: 1, color: "#9e9e9e", fontSize: 18 }} />
        ),
      }}
    />
  );
};

export default function QuotationPage() {
  const [productDialogOpen, setProductDialogOpen] = useState(false);
  const [activeLineIndex, setActiveLineIndex] = useState(null);
  const [productSearch, setProductSearch] = useState("");
  const [openCancelConfirm, setOpenCancelConfirm] = useState(false);
  const [openSaveConfirm, setOpenSaveConfirm] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success",
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isViewMode, setIsViewMode] = useState(false);
  const { id } = useParams();
  const navigate = useNavigate();
  const [settings, setSettings] = useState({ enableAutoQuote: true });
  const [companySettings, setCompanySettings] = useState({
    companyName: "Your Company Name",
    address: "Your Address",
    phone: "+966 XX XXX XXXX",
    email: "info@yourcompany.com",
    crNo: "",
    vatNo: "",
    logoUrl: "", // ADD THIS LINE
  });
  const [convertedInvoice, setConvertedInvoice] = useState(null);
  const [showInvoiceDialog, setShowInvoiceDialog] = useState(false);

  const printRef = useRef();

  const [header, setHeader] = useState({
    QuotationNo: "",
    QuotationDate: new Date().toISOString().split("T")[0],
    CustomerId: null,
    Status: "DRAFT",
    CustName: "",
    CustAccount: "",
    VATNo: "",
    CRNo: "",
    City: "",
    Region: "",
    Street: "",
    PostalCode: "",
    BuildingNo: "",
    AdditionNo: "",
    Phone: "",
    ContactName: "",
  });

  const [customers, setCustomers] = useState([]);
  const [validationErrors, setValidationErrors] = useState({});
  const [details, setDetails] = useState([
    {
      ProductId: "",
      ProductName: "",
      Qty: 1,
      UnitPrice: 0,
      Unit: "",
      Packing: "",
      DeliveryTime: "",
      DiscountAmount: 0,
    },
  ]);
  const [errors, setErrors] = useState({});
  const [products, setProducts] = useState([]);

  const fetchQuotation = async (quotationId) => {
    setLoading(true);
    try {
      const res = await axiosAuth.get(`/api/quotations/${quotationId}/details`);
      const quotation = res.data.header;
      const detailsData = res.data.details;
      if (!quotation) {
        setSnackbar({
          open: true,
          message: "Quotation not found",
          severity: "error",
        });
        navigate("/quotes");
        return;
      }
      setHeader({
        QuotationNo: quotation.QuotationNo || "",
        QuotationDate:
          quotation.QuotationDate || new Date().toISOString().split("T")[0],
        CustomerId: quotation.CustomerId,
        Status: quotation.Status || "DRAFT",
        InvoiceNumber: quotation.InvoiceNumber || "",  // ← ADD THIS LINE
        CustName: quotation.CustName || "",
        CustAccount: quotation.CustAccount || "",
        VATNo: quotation.VATNo || "",
        CRNo: quotation.CRNo || "",
        City: quotation.City || "",
        Region: quotation.Region || "",
        Street: quotation.Street || "",
        PostalCode: quotation.PostalCode || "",
        BuildingNo: quotation.BuildingNo || "",
        AdditionNo: quotation.AdditionNo || "",
        Phone: quotation.Phone || "",
        ContactName: quotation.ContactName || "",
      });
      if (detailsData && detailsData.length > 0) {
        setDetails(
          detailsData.map((d) => ({
            ProductId: d.ProductId,
            ProductName: d.ProductName || "",
            Qty: d.Qty,
            UnitPrice: d.UnitPrice,
            Unit: d.Unit || "",
            Packing: d.Packing || "",
            DeliveryTime: d.DeliveryTime || "",
            DiscountAmount: d.DiscountAmount || 0,
          }))
        );
      }
    } catch (err) {
      console.error("Failed to fetch quotation:", err);
      setSnackbar({
        open: true,
        message: "Failed to load quotation",
        severity: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const res = await axiosAuth(SummaryApi.customers.getAll);
        setCustomers(res.data);
      } catch (err) {
        console.error(err);
      }
    };
    const fetchProducts = async () => {
      try {
        const res = await axiosAuth.get(SummaryApi.products.getAll.url);
        setProducts(res.data || []);
      } catch (err) {
        console.error(err);
      }
    };
    const fetchSettings = async () => {
      try {
        const res = await axiosAuth.get("/api/settings");
        setSettings({ enableAutoQuote: !!res.data.enableAutoQuote });
      } catch (err) {
        console.error(err);
      }
    };
    const fetchCompanySettings = async () => {
      try {
        // Use the same settings endpoint - it returns the company's settings
        const res = await axiosAuth.get("/api/settings");
        if (res.data) {
          setCompanySettings({
            companyName: res.data.companyName || "Your Company Name",
            address: res.data.address || "Your Address",
            phone:
              res.data.mobileNumber || res.data.phone || "+966 XX XXX XXXX",
            email: res.data.email || "info@yourcompany.com",
            crNo: res.data.crNumber || "",
            vatNo: res.data.vatNumber || "",
            logoUrl: res.data.logo || res.data.logoUrl || "", // ADD THIS LINE
          });
        }
      } catch (err) {
        console.error("Failed to fetch company settings:", err);
      }
    };
    fetchCustomers();
    fetchProducts();
    fetchSettings();
    fetchCompanySettings(); // ADD THIS LINE
  }, []);

  useEffect(() => {
    if (id) {
      fetchQuotation(id);
      setIsViewMode(true);
    }
  }, [id]);

  const addLine = () => {
    setDetails([
      ...details,
      {
        ProductId: "",
        ProductName: "",
        Qty: 1,
        UnitPrice: 0,
        Unit: "",
        Packing: "",
        DeliveryTime: "",
        DiscountAmount: 0,
      },
    ]);
  };

  const validateQuotation = () => {
    const newErrors = {};
    const newValidationErrors = {};

    if (
      !header.CustomerId ||
      header.CustomerId === null ||
      header.CustomerId === ""
    ) {
      newValidationErrors.customer = "Please select a customer";
    }
    if (!header.QuotationDate) {
      newValidationErrors.quotationDate = "Quotation date is required";
    }
    details.forEach((line, i) => {
      if (!line.ProductId || line.ProductId === "") {
        newErrors[`Product_${i}`] = "Please select a product";
      }
      if (line.Qty === "" || isNaN(line.Qty) || Number(line.Qty) <= 0) {
        newErrors[`Quantity_${i}`] = "Quantity must be greater than 0";
      }
      if (
        line.UnitPrice === "" ||
        isNaN(line.UnitPrice) ||
        Number(line.UnitPrice) <= 0
      ) {
        newErrors[`Price_${i}`] = "Unit Price must be greater than 0";
      }
      const qty = Number(line.Qty || 0);
      const price = Number(line.UnitPrice || 0);
      const discount = Number(line.DiscountAmount || 0);
      if (discount > qty * price) {
        newErrors[`DiscountAmount_${i}`] = "Discount cannot exceed line total";
      }
    });
    setErrors(newErrors);
    setValidationErrors(newValidationErrors);
    return (
      Object.keys(newErrors).length === 0 &&
      Object.keys(newValidationErrors).length === 0
    );
  };

  const performSave = async () => {
    if (!validateQuotation()) {
      setSnackbar({
        open: true,
        message: "Please fix validation errors",
        severity: "error",
      });
      return;
    }
    setSaving(true);
    try {
      const customerId = header.CustomerId ? parseInt(header.CustomerId) : null;
      if (!customerId) {
        setSnackbar({
          open: true,
          message: "Please select a customer",
          severity: "error",
        });
        setSaving(false);
        return;
      }
      const postData = {
        QuotationNo: header.QuotationNo || "",
        QuotationDate: header.QuotationDate,
        CustomerId: customerId,
        Status: header.Status,
        CustName: header.CustName || "",
        CustAccount: header.CustAccount || "",
        VATNo: header.VATNo || "",
        CRNo: header.CRNo || "",
        City: header.City || "",
        Region: header.Region || "",
        Street: header.Street || "",
        PostalCode: header.PostalCode || "",
        BuildingNo: header.BuildingNo || "",
        AdditionNo: header.AdditionNo || "",
        Phone: header.Phone || "",
        ContactName: header.ContactName || "",
        details: details.map((d) => ({
          ProductId: String(d.ProductId),
          ProductName: d.ProductName || "",
          Qty: parseFloat(d.Qty) || 0,
          UnitPrice: parseFloat(d.UnitPrice) || 0,
          Unit: d.Unit || "",
          Packing: d.Packing || "",
          DeliveryTime: d.DeliveryTime || "",
          DiscountAmount: parseFloat(d.DiscountAmount) || 0,
        })),
      };
      console.log("Saving quotation:", postData);
      const response = await axiosAuth.post(
        SummaryApi.quotations.create.url,
        postData
      );
      if (response.data.success) {
        setSnackbar({
          open: true,
          message: `Quotation ${
            response.data.data?.QuotationNo || ""
          } saved successfully!`,
          severity: "success",
        });
        setTimeout(() => navigate("/quotes"), 1500);
      } else {
        setSnackbar({
          open: true,
          message: "Save failed: " + (response.data.message || "Unknown error"),
          severity: "error",
        });
      }
    } catch (err) {
      console.error("Save error:", err);
      const errorMsg =
        err.response?.data?.message ||
        err.response?.data?.detail ||
        err.message ||
        "Save failed";
      setSnackbar({
        open: true,
        message: "Error: " + errorMsg,
        severity: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const fetchInvoiceFromQuotation = async (quotationNo) => {
    if (!quotationNo) return;

    try {
      const response = await axiosAuth.get(
        SummaryApi.invoices.getByQuotationNumber(quotationNo).url
      );
      if (response.data.success) {
        setConvertedInvoice(response.data.data);
        setShowInvoiceDialog(true);
      }
    } catch (err) {
      console.error("Failed to fetch invoice:", err);
      setSnackbar({
        open: true,
        message:
          err.response?.data?.message || "Failed to fetch invoice details",
        severity: "warning",
      });
    }
  };

  const convertToInvoice = async () => {
    const quotationId = id;
    if (!quotationId) {
      setSnackbar({
        open: true,
        message: "Cannot convert: Quotation ID not found.",
        severity: "warning",
      });
      return;
    }
    if (!window.confirm(`Convert quotation ${header.QuotationNo} to invoice?`))
      return;
    setLoading(true);
    try {
      console.log("Converting quotation ID:", quotationId);
      const response = await axiosAuth.post(
        `/api/quotations/convert/${quotationId}`
      );
      if (response.data.success) {
        // Update header state with the invoice number
        setHeader((prev) => ({
          ...prev,
          InvoiceNumber: response.data.invoiceNo,
        }));

        setSnackbar({
          open: true,
          message: `Successfully converted to invoice ${
            response.data.invoiceNo || ""
          }!`,
          severity: "success",
        });

        setTimeout(() => navigate("/invoices"), 2000);
      } else {
        setSnackbar({
          open: true,
          message:
            "Conversion failed: " + (response.data.message || "Unknown error"),
          severity: "error",
        });
      }
    } catch (err) {
      console.error("Conversion error:", err);
      setSnackbar({
        open: true,
        message: "Error: " + (err.response?.data?.message || err.message),
        severity: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const exportToExcel = () => {
    const exportData = details.map((line, index) => ({
      "#": index + 1,
      "Product ID": line.ProductId,
      "Product Name": line.ProductName || "",
      Quantity: line.Qty,
      Unit: line.Unit || "",
      Packing: line.Packing || "",
      "Unit Price": line.UnitPrice,
      Discount: line.DiscountAmount || 0,
      "Line Total": (
        line.Qty * line.UnitPrice -
        (line.DiscountAmount || 0)
      ).toFixed(2),
    }));
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Quotation");
    XLSX.writeFile(wb, `Quotation_${header.QuotationNo || "Draft"}.xlsx`);
  };

  const exportToPDF = () => {
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 14;

    // Company Header with Logo placeholder
    doc.setFillColor(41, 128, 185);
    doc.rect(0, 0, pageWidth, 35, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.setFont("helvetica", "bold");
    doc.text("QUOTATION", pageWidth / 2, 20, { align: "center" });
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text("Your Company Name", pageWidth / 2, 30, { align: "center" });

    doc.setTextColor(0, 0, 0);

    // Quotation Info Box
    doc.setDrawColor(200, 200, 200);
    doc.setFillColor(248, 249, 250);
    doc.roundedRect(margin, 42, pageWidth - margin * 2, 35, 3, 3, "F");

    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text(`Quotation No: ${header.QuotationNo || "N/A"}`, margin + 5, 55);
    doc.text(
      `Date: ${formatDateForPrint(header.QuotationDate)}`,
      margin + 5,
      63
    );
    doc.text(`Status: ${header.Status}`, margin + 5, 71);

    // Status badge styling
    if (header.Status === "ACCEPTED") {
      doc.setFillColor(40, 167, 69);
    } else if (header.Status === "REJECTED") {
      doc.setFillColor(220, 53, 69);
    } else if (header.Status === "SENT") {
      doc.setFillColor(255, 193, 7);
    } else {
      doc.setFillColor(108, 117, 125);
    }
    doc.setTextColor(255, 255, 255);
    doc.roundedRect(pageWidth - 45, 55, 35, 8, 2, 2, "F");
    doc.text(header.Status, pageWidth - 27.5, 62, { align: "center" });
    doc.setTextColor(0, 0, 0);

    // Customer Information Box
    doc.setDrawColor(200, 200, 200);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(margin, 84, pageWidth - margin * 2, 40, 3, 3, "F");
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text("Customer Information", margin + 5, 96);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(`Name: ${header.CustName || "N/A"}`, margin + 5, 106);
    doc.text(`Account: ${header.CustAccount || "N/A"}`, margin + 5, 114);
    doc.text(`VAT No: ${header.VATNo || "N/A"}`, margin + 80, 106);
    doc.text(`CR No: ${header.CRNo || "N/A"}`, margin + 80, 114);

    // Items Table
    const columns = [
      "#",
      "Product ID",
      "Product Name",
      "Qty",
      "Unit",
      "Unit Price",
      "Discount",
      "Total",
    ];
    const rows = details.map((line, index) => [
      index + 1,
      line.ProductId,
      line.ProductName || "",
      line.Qty,
      line.Unit || "-",
      `${line.UnitPrice.toFixed(2)}`,
      (line.DiscountAmount || 0).toFixed(2),
      (line.Qty * line.UnitPrice - (line.DiscountAmount || 0)).toFixed(2),
    ]);

    autoTable(doc, {
      head: [columns],
      body: rows,
      startY: 132,
      margin: { left: margin, right: margin },
      styles: { fontSize: 8, cellPadding: 3 },
      headStyles: {
        fillColor: [41, 128, 185],
        textColor: [255, 255, 255],
        fontStyle: "bold",
      },
      alternateRowStyles: { fillColor: [245, 245, 245] },
    });

    const finalY = doc.lastAutoTable.finalY + 10;
    const subtotal = details.reduce(
      (sum, line) =>
        sum +
        (Number(line.Qty || 0) * Number(line.UnitPrice || 0) -
          Number(line.DiscountAmount || 0)),
      0
    );
    const totalDiscount = details.reduce(
      (sum, line) => sum + Number(line.DiscountAmount || 0),
      0
    );
    const vatAmount = subtotal * 0.15;
    const netTotal = subtotal + vatAmount;

    // Totals Box
    const totalsX = pageWidth - 65;
    doc.setDrawColor(200, 200, 200);
    doc.setFillColor(248, 249, 250);
    doc.roundedRect(totalsX - 3, finalY, 68, 38, 3, 3, "F");

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(`Subtotal:`, totalsX, finalY + 7);
    doc.text(`${formatPrice(subtotal)}`, totalsX + 45, finalY + 7, {
      align: "right",
    });
    doc.text(`Discount:`, totalsX, finalY + 15);
    doc.text(`${formatPrice(totalDiscount)}`, totalsX + 45, finalY + 15, {
      align: "right",
    });
    doc.text(`VAT (15%):`, totalsX, finalY + 23);
    doc.text(`${formatPrice(vatAmount)}`, totalsX + 45, finalY + 23, {
      align: "right",
    });
    doc.setFont("helvetica", "bold");
    doc.text(`TOTAL:`, totalsX, finalY + 33);
    doc.text(`${formatPrice(netTotal)}`, totalsX + 45, finalY + 33, {
      align: "right",
    });

    // Footer
    doc.setDrawColor(200, 200, 200);
    doc.line(
      margin,
      doc.internal.pageSize.getHeight() - 15,
      pageWidth - margin,
      doc.internal.pageSize.getHeight() - 15
    );
    doc.setFontSize(8);
    doc.setFont("helvetica", "italic");
    doc.text(
      "Thank you for your business!",
      pageWidth / 2,
      doc.internal.pageSize.getHeight() - 8,
      { align: "center" }
    );

    doc.save(`Quotation_${header.QuotationNo || "Draft"}.pdf`);
  };

  const handlePrint = () => {
    const subtotal = details.reduce(
      (sum, line) =>
        sum +
        (Number(line.Qty || 0) * Number(line.UnitPrice || 0) -
          Number(line.DiscountAmount || 0)),
      0
    );
    const totalDiscount = details.reduce(
      (sum, line) => sum + Number(line.DiscountAmount || 0),
      0
    );
    const vatAmount = subtotal * 0.15;
    const netTotal = subtotal + vatAmount;

    const rowsHtml = details
      .map(
        (line, index) => `
  <tr style="border-bottom: 1px solid #e0e0e0;">
    <td style="padding: 10px 6px; text-align: center;">${index + 1}</td>
    <td style="padding: 10px 6px;">${line.ProductId}</td>
    <td style="padding: 10px 6px;"><strong>${
      line.ProductName || ""
    }</strong></td>
    <td style="padding: 10px 6px; text-align: center;">${line.Qty}</td>
    <td style="padding: 10px 6px; text-align: center;">${line.Unit || "-"}</td>
    <td style="padding: 10px 6px; text-align: center;">${
      line.Packing || "-"
    }</td>
    <td style="padding: 10px 6px; text-align: right;">${line.UnitPrice.toFixed(
      2
    )}</td>
    <td style="padding: 10px 6px; text-align: center;">${
      line.DeliveryTime || "-"
    }</td>
    <td style="padding: 10px 6px; text-align: right;">${(
      line.DiscountAmount || 0
    ).toFixed(2)}</td>
    <td style="padding: 10px 6px; text-align: right; font-weight: 500;">${(
      line.Qty * line.UnitPrice -
      (line.DiscountAmount || 0)
    ).toFixed(2)}</td>
  </tr>
`
      )
      .join("");

    // Create a new iframe for printing to ensure images load
    const iframe = document.createElement("iframe");
    iframe.style.position = "absolute";
    iframe.style.width = "0px";
    iframe.style.height = "0px";
    iframe.style.border = "none";
    document.body.appendChild(iframe);

    const printDocument = iframe.contentWindow.document;

    printDocument.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Quotation ${header.QuotationNo || ""}</title>
        <style>
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          body {
            font-family: 'Segoe UI', 'Roboto', 'Helvetica Neue', Arial, sans-serif;
            background: white;
            margin: 0;
            padding: 20px;
          }
          .print-container {
            max-width: 1200px;
            margin: 0 auto;
            background: white;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.08);
            overflow: hidden;
          }
          .header {
            background: white;
            color: #1a237e;
            padding: 15px 30px;
            text-align: center;
            border-bottom: 2px solid #1976d2;
          }
          .header h1 {
            font-size: 24px;
            margin-bottom: 4px;
            letter-spacing: 1px;
            color: #1a237e;
          }
          .header p {
            font-size: 12px;
            color: #555;
            margin: 2px 0;
          }
          .logo-container {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 20px;
          }
          .logo-img {
            max-height: 60px;
            max-width: 120px;
            object-fit: contain;
          }
          .logo-placeholder {
            width: 120px;
            height: 60px;
          }
          .company-info {
            flex: 1;
            text-align: center;
          }
          .company-details {
            margin-top: 10px;
          }
          .content {
            padding: 20px 30px;
          }
          .info-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 20px;
            margin-bottom: 20px;
          }
          .info-card {
            background: #f8f9fa;
            border-radius: 6px;
            padding: 12px 16px;
            border-left: 3px solid #1976d2;
          }
          .info-card h3 {
            font-size: 12px;
            color: #666;
            margin-bottom: 8px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }
          .info-card .title {
            font-size: 11px;
            color: #888;
            margin-top: 6px;
          }
          .info-card .value {
            font-size: 14px;
            font-weight: 500;
            color: #333;
          }
          .status-badge {
            display: inline-block;
            padding: 2px 10px;
            border-radius: 20px;
            font-size: 11px;
            font-weight: 600;
            text-transform: uppercase;
          }
          .status-DRAFT { background: #e0e0e0; color: #616161; }
          .status-SENT { background: #fff3e0; color: #ef6c00; }
          .status-ACCEPTED { background: #e8f5e9; color: #2e7d32; }
          .status-REJECTED { background: #ffebee; color: #c62828; }
          table {
            width: 100%;
            border-collapse: collapse;
            margin: 15px 0;
          }
          th {
            background: #f1f5f9;
            padding: 10px 6px;
            text-align: left;
            font-weight: 600;
            font-size: 11px;
            color: #1e293b;
            border-bottom: 1px solid #e2e8f0;
          }
          th:first-child { text-align: center; }
          th:nth-child(4), th:nth-child(5), th:nth-child(6), th:nth-child(8) { text-align: center; }
          th:nth-child(7), th:nth-child(9), th:nth-child(10) { text-align: right; }
          td {
            padding: 8px 6px;
            font-size: 11px;
            color: #334155;
          }
          .totals-section {
            margin-top: 20px;
            display: flex;
            justify-content: flex-end;
          }
          .totals-box {
            width: 280px;
            background: #f8f9fa;
            border-radius: 6px;
            padding: 12px 16px;
          }
          .total-row {
            display: flex;
            justify-content: space-between;
            padding: 5px 0;
            font-size: 12px;
          }
          .total-row.final {
            border-top: 1px solid #dee2e6;
            margin-top: 5px;
            padding-top: 8px;
            font-weight: bold;
            font-size: 14px;
            color: #1976d2;
          }
          .footer {
            background: #f8f9fa;
            padding: 12px 30px;
            text-align: center;
            font-size: 10px;
            color: #6c757d;
            border-top: 1px solid #dee2e6;
          }
          @media print {
            body {
              background: white;
              padding: 0;
            }
            .print-container {
              box-shadow: none;
              border-radius: 0;
            }
            .status-badge {
              print-color-adjust: exact;
              -webkit-print-color-adjust: exact;
            }
          }
        </style>
      </head>
      <body>
        <div class="print-container">
          <div class="header">
            <div class="logo-container">
              ${
                companySettings.logoUrl
                  ? `
                <div>
                  <img class="logo-img" src="${companySettings.logoUrl}" alt="Logo" onload="this.style.display='block'" />
                </div>
              `
                  : '<div class="logo-placeholder"></div>'
              }
              <div class="company-info">
                <h1>QUOTATION</h1>
                <p><strong>${companySettings.companyName}</strong></p>
              </div>
              ${
                companySettings.logoUrl
                  ? '<div class="logo-placeholder"></div>'
                  : '<div class="logo-placeholder"></div>'
              }
            </div>
            <div class="company-details">
              <p>${companySettings.address}</p>
              <p>Tel: ${companySettings.phone} | Email: ${
      companySettings.email
    }</p>
              ${
                companySettings.crNo
                  ? `<p>CR No: ${companySettings.crNo} | VAT No: ${companySettings.vatNo}</p>`
                  : ""
              }
            </div>
          </div>
          <div class="content">
            <div class="info-grid">
              <div class="info-card">
                <h3>Quotation Details</h3>
                <div><span class="title">Quotation No</span><br><span class="value">${
                  header.QuotationNo || "N/A"
                }</span></div>
                <div style="margin-top: 8px;"><span class="title">Date</span><br><span class="value">${formatDateForPrint(
                  header.QuotationDate
                )}</span></div>
                <div style="margin-top: 8px;"><span class="title">Status</span><br><span class="status-badge status-${
                  header.Status
                }">${header.Status}</span></div>
              </div>
              <div class="info-card">
                <h3>Customer Information</h3>
                <div><span class="title">Name</span><br><span class="value">${
                  header.CustName || "N/A"
                }</span></div>
                <div style="margin-top: 8px;"><span class="title">Account</span><br><span class="value">${
                  header.CustAccount || "N/A"
                }</span></div>
                <div style="margin-top: 8px;"><span class="title">VAT / CR No</span><br><span class="value">${
                  header.VATNo || "N/A"
                } / ${header.CRNo || "N/A"}</span></div>
              </div>
            </div>
            
            <table>
              <thead>
                <tr>
                  <th style="width: 35px;">#</th>
                  <th style="width: 90px;">Product ID</th>
                  <th>Product Name</th>
                  <th style="width: 50px;">Qty</th>
                  <th style="width: 50px;">Unit</th>
                  <th style="width: 60px;">Packing</th>
                  <th style="width: 80px;">Unit Price</th>
                  <th style="width: 80px;">Delivery</th>
                  <th style="width: 80px;">Discount</th>
                  <th style="width: 90px;">Total</th>
                </tr>
              </thead>
              <tbody>
                ${rowsHtml}
              </tbody>
            </table>
            
            <div class="totals-section">
              <div class="totals-box">
                <div class="total-row">
                  <span>Subtotal</span>
                  <span>${formatPrice(subtotal)}</span>
                </div>
                <div class="total-row">
                  <span>Discount</span>
                  <span style="color: #dc3545;">-${formatPrice(
                    totalDiscount
                  )}</span>
                </div>
                <div class="total-row">
                  <span>VAT (15%)</span>
                  <span>${formatPrice(vatAmount)}</span>
                </div>
                <div class="total-row final">
                  <span>Total Amount</span>
                  <span>${formatPrice(netTotal)}</span>
                </div>
              </div>
            </div>
          </div>
          <div class="footer">
            <p>Thank you for choosing ${companySettings.companyName}</p>
            <p>For any queries, please contact us at ${
              companySettings.email
            }</p>
          </div>
        </div>
      </body>
      </html>
    `);

    printDocument.close();

    // Wait for all images to load before printing
    const images = printDocument.querySelectorAll("img");
    let imagesLoaded = 0;

    if (images.length === 0) {
      // No images, print immediately
      iframe.contentWindow.print();
      setTimeout(() => {
        document.body.removeChild(iframe);
      }, 1000);
    } else {
      images.forEach((img) => {
        if (img.complete) {
          imagesLoaded++;
          if (imagesLoaded === images.length) {
            iframe.contentWindow.print();
            setTimeout(() => {
              document.body.removeChild(iframe);
            }, 1000);
          }
        } else {
          img.addEventListener("load", () => {
            imagesLoaded++;
            if (imagesLoaded === images.length) {
              iframe.contentWindow.print();
              setTimeout(() => {
                document.body.removeChild(iframe);
              }, 1000);
            }
          });
          img.addEventListener("error", () => {
            imagesLoaded++;
            if (imagesLoaded === images.length) {
              iframe.contentWindow.print();
              setTimeout(() => {
                document.body.removeChild(iframe);
              }, 1000);
            }
          });
        }
      });
    }
  };

  const subtotal = details.reduce(
    (sum, line) =>
      sum +
      (Number(line.Qty || 0) * Number(line.UnitPrice || 0) -
        Number(line.DiscountAmount || 0)),
    0
  );
  const totalDiscount = details.reduce(
    (sum, line) => sum + Number(line.DiscountAmount || 0),
    0
  );
  const vatAmount = subtotal * 0.15;
  const netTotal = subtotal + vatAmount;

  const selectProduct = (product) => {
    if (activeLineIndex === null) return;
    const upd = [...details];
    upd[activeLineIndex] = {
      ...upd[activeLineIndex],
      ProductId: product.ProductId,
      ProductName: product.Name || "",
      Unit: product.Unit || "",
      Packing: product.Packing || "",
      UnitPrice: product.SalePrice || product.Price || 0,
    };
    setDetails(upd);
    setProductDialogOpen(false);
  };

  const handleEdit = () => setIsViewMode(false);
  const handleCloseSnackbar = () => setSnackbar({ ...snackbar, open: false });

  if (loading)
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

  return (
    <Box sx={{ p: 3, bgcolor: "#f8fafc", minHeight: "100vh" }}>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 3,
          flexWrap: "wrap",
          gap: 2,
        }}
      >
        <Typography
          variant="h5"
          sx={{ fontWeight: 600, color: "#1e293b" }}
        >
          {isViewMode
            ? "View Quotation"
            : id
            ? "Edit Quotation"
            : "New Quotation"}
        </Typography>

        {isViewMode && (
          <Stack
            direction="row"
            spacing={1.5}
          >
            <Tooltip title="Edit Quotation">
              <Button
                variant="outlined"
                startIcon={<EditIcon />}
                onClick={handleEdit}
                sx={{ height: 40, textTransform: "none", borderRadius: 2 }}
              >
                Edit
              </Button>
            </Tooltip>
            <Tooltip title="Convert to Invoice">
              <Button
                variant="contained"
                color="success"
                startIcon={<ReceiptIcon />}
                onClick={convertToInvoice}
                disabled={
                  header.Status === "REJECTED" ||
                  header.Status === "ACCEPTED" ||
                  loading
                }
                sx={{ height: 40, textTransform: "none", borderRadius: 2 }}
              >
                {loading ? "Converting..." : "Convert to Invoice"}
              </Button>
            </Tooltip>
            <Tooltip title="Print">
              <IconButton
                onClick={handlePrint}
                sx={{
                  bgcolor: "#6c757d",
                  color: "white",
                  "&:hover": { bgcolor: "#5a6268" },
                  height: 40,
                  width: 40,
                  borderRadius: 2,
                }}
              >
                <PrintIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Export PDF">
              <IconButton
                onClick={exportToPDF}
                sx={{
                  bgcolor: "#dc3545",
                  color: "white",
                  "&:hover": { bgcolor: "#c82333" },
                  height: 40,
                  width: 40,
                  borderRadius: 2,
                }}
              >
                <PictureAsPdfIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Export Excel">
              <IconButton
                onClick={exportToExcel}
                sx={{
                  bgcolor: "#28a745",
                  color: "white",
                  "&:hover": { bgcolor: "#218838" },
                  height: 40,
                  width: 40,
                  borderRadius: 2,
                }}
              >
                <DownloadIcon />
              </IconButton>
            </Tooltip>
          </Stack>
        )}
      </Box>

      {/* HEADER SECTION - Professional Card Design */}
      <Card
        sx={{ mb: 3, borderRadius: 3, boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}
      >
        <CardContent>
          <Grid
            container
            spacing={3}
          >
            {/* Left side - Quotation Info */}
            <Grid
              item
              xs={12}
              md={4}
            >
              <Typography
                variant="subtitle2"
                sx={{
                  mb: 2,
                  color: "#64748b",
                  fontWeight: 600,
                  letterSpacing: "0.5px",
                }}
              >
                QUOTATION DETAILS
              </Typography>
              <Stack spacing={2}>
                <TextField
                  label="Quotation No"
                  size="small"
                  fullWidth
                  value={header.QuotationNo || ""}
                  disabled={isViewMode || settings.enableAutoQuote}
                  placeholder={
                    settings.enableAutoQuote
                      ? "Auto generated"
                      : "Enter quotation number"
                  }
                  helperText={
                    isViewMode
                      ? "Read-only"
                      : settings.enableAutoQuote
                      ? "Auto number will be generated by system (manual entry disabled)"
                      : "Manual entry allowed - enter quotation number"
                  }
                  onChange={(e) =>
                    setHeader({ ...header, QuotationNo: e.target.value })
                  }
                  sx={smallHelper}
                />
                <DatePickerDDMMYYYY
                  label="Quotation Date"
                  value={header.QuotationDate}
                  onChange={(date) =>
                    setHeader({ ...header, QuotationDate: date })
                  }
                  disabled={isViewMode}
                />
                <Select
                  size="small"
                  fullWidth
                  value={header.Status}
                  onChange={(e) =>
                    setHeader({ ...header, Status: e.target.value })
                  }
                  disabled={isViewMode}
                  sx={{ bgcolor: "#ffffff" }}
                >
                  <MenuItem value="DRAFT">Draft</MenuItem>
                  <MenuItem value="SENT">Sent</MenuItem>
                  <MenuItem value="ACCEPTED">Accepted</MenuItem>
                  <MenuItem value="REJECTED">Rejected</MenuItem>
                </Select>
                <TextField
                  label="Linked Invoice"
                  size="small"
                  fullWidth
                  value={header.InvoiceNumber || "Not converted yet"}
                  disabled={true}
                  InputProps={{
                    readOnly: true,
                    style: {
                      backgroundColor: header.InvoiceNumber
                        ? "#e8f5e9"
                        : "#fafafa",
                      color: header.InvoiceNumber ? "#2e7d32" : "#666",
                    },
                  }}
                  helperText={
                    header.InvoiceNumber
                      ? "This quotation has been converted to an invoice"
                      : "Convert to invoice to link"
                  }
                  sx={smallHelper}
                />
              </Stack>
            </Grid>

            {/* Right side - Customer Section */}
            {/* RIGHT SIDE - CUSTOMER SECTION - Takes 8 columns (wider) */}
            <Grid
              item
              xs={12}
              md={8}
            >
              <Autocomplete
                disabled={isViewMode}
                options={customers}
                getOptionLabel={(option) =>
                  `${option.CustName} (${option.CustAccount || ""})`
                }
                value={
                  customers.find((c) => c.CustomerId === header.CustomerId) ||
                  null
                }
                onChange={(e, customer) => {
                  if (customer) {
                    setHeader({
                      ...header,
                      CustomerId: customer.CustomerId,
                      CustName: customer.CustName || "",
                      CustAccount: customer.CustAccount || "",
                      VATNo: customer.VATNo || "",
                      CRNo: customer.CRNo || "",
                      City: customer.City || "",
                      Region: customer.Region || "",
                      Street: customer.Street || "",
                      PostalCode: customer.PostalCode || "",
                      BuildingNo: customer.BuildingNo || "",
                      AdditionNo: customer.AdditionNo || "",
                      Phone: customer.Phone || "",
                      ContactName: customer.ContactName || "",
                    });
                  } else {
                    setHeader({
                      ...header,
                      CustomerId: null,
                      CustName: "",
                      CustAccount: "",
                    });
                  }
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Select Customer"
                    size="small"
                    fullWidth
                    error={!!validationErrors.customer}
                    helperText={
                      validationErrors.customer ||
                      "Start typing to search customers"
                    }
                  />
                )}
              />

              {/* Customer Info Box */}
              <Box
                sx={{
                  mt: 2,
                  p: 2,
                  border: "1px solid #e0e0e0",
                  borderRadius: 2,
                  bgcolor: "#fafafa",
                }}
              >
                {header.CustName ? (
                  <Stack
                    direction="row"
                    spacing={3}
                    flexWrap="wrap"
                  >
                    <Box>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                      >
                        Customer Name
                      </Typography>
                      <Typography
                        variant="body2"
                        fontWeight="bold"
                      >
                        {header.CustName}
                      </Typography>
                    </Box>
                    <Box>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                      >
                        Account
                      </Typography>
                      <Typography variant="body2">
                        {header.CustAccount || "-"}
                      </Typography>
                    </Box>
                    <Box>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                      >
                        VAT Number
                      </Typography>
                      <Typography variant="body2">
                        {header.VATNo || "-"}
                      </Typography>
                    </Box>
                    <Box>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                      >
                        CR Number
                      </Typography>
                      <Typography variant="body2">
                        {header.CRNo || "-"}
                      </Typography>
                    </Box>
                  </Stack>
                ) : (
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ textAlign: "center" }}
                  >
                    No customer selected
                  </Typography>
                )}
              </Box>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* DETAILS TABLE SECTION */}
      <Card
        sx={{
          borderRadius: 3,
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          overflow: "visible",
        }}
      >
        <CardContent>
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              mb: 2,
            }}
          >
            <Typography
              variant="subtitle2"
              sx={{ color: "#64748b", fontWeight: 600, letterSpacing: "0.5px" }}
            >
              QUOTATION LINE ITEMS
            </Typography>
            {!isViewMode && (
              <Button
                variant="contained"
                size="small"
                onClick={addLine}
                sx={{
                  textTransform: "none",
                  borderRadius: 2,
                  boxShadow: "none",
                }}
              >
                + Add Line Item
              </Button>
            )}
          </Box>

          <TableContainer
            component={Paper}
            sx={{
              borderRadius: 2,
              boxShadow: "none",
              border: "1px solid #e2e8f0",
            }}
          >
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: "#f8fafc" }}>
                  <TableCell sx={{ fontWeight: 600, color: "#475569" }}>
                    #
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, color: "#475569" }}>
                    Product *
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, color: "#475569" }}>
                    Qty *
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, color: "#475569" }}>
                    Unit
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, color: "#475569" }}>
                    Packing
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, color: "#475569" }}>
                    Unit Price *
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, color: "#475569" }}>
                    Discount
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, color: "#475569" }}>
                    Delivery Time
                  </TableCell>
                  <TableCell
                    sx={{ fontWeight: 600, color: "#475569" }}
                    align="right"
                  >
                    Line Total
                  </TableCell>
                  {!isViewMode && (
                    <TableCell sx={{ fontWeight: 600, color: "#475569" }}>
                      Action
                    </TableCell>
                  )}
                </TableRow>
              </TableHead>
              <TableBody>
                {details.map((line, i) => {
                  const lineTotal =
                    Number(line.Qty || 0) * Number(line.UnitPrice || 0) -
                    Number(line.DiscountAmount || 0);
                  return (
                    <TableRow
                      key={i}
                      sx={{ "&:hover": { bgcolor: "#f8fafc" } }}
                    >
                      <TableCell>{i + 1}</TableCell>
                      <TableCell>
                        <TextField
                          size="small"
                          fullWidth
                          value={
                            line.ProductId
                              ? `${line.ProductId} - ${line.ProductName}`
                              : ""
                          }
                          placeholder="Click to select product"
                          error={!!errors[`Product_${i}`]}
                          helperText={errors[`Product_${i}`] || ""}
                          onClick={() => {
                            if (!isViewMode) {
                              setActiveLineIndex(i);
                              setProductDialogOpen(true);
                            }
                          }}
                          InputProps={{ readOnly: true }}
                          sx={{
                            ...smallHelper,
                            bgcolor: "#ffffff",
                            cursor: isViewMode ? "default" : "pointer",
                          }}
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          size="small"
                          value={line.Qty}
                          disabled={isViewMode}
                          error={!!errors[`Quantity_${i}`]}
                          helperText={errors[`Quantity_${i}`] || ""}
                          onChange={(e) => {
                            const upd = [...details];
                            upd[i].Qty = e.target.value;
                            setDetails(upd);
                          }}
                          sx={{ width: 80 }}
                          type="number"
                          inputProps={{ min: 0, step: 1 }}
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          size="small"
                          value={line.Unit}
                          InputProps={{ readOnly: true }}
                          sx={{ width: 70 }}
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          size="small"
                          value={line.Packing}
                          InputProps={{ readOnly: true }}
                          sx={{ width: 80 }}
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          size="small"
                          value={line.UnitPrice}
                          disabled={isViewMode}
                          error={!!errors[`Price_${i}`]}
                          helperText={errors[`Price_${i}`] || ""}
                          onChange={(e) => {
                            const upd = [...details];
                            upd[i].UnitPrice = e.target.value;
                            setDetails(upd);
                          }}
                          sx={{ width: 100 }}
                          type="number"
                          inputProps={{ min: 0, step: 0.01 }}
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          size="small"
                          value={line.DiscountAmount}
                          disabled={isViewMode}
                          onChange={(e) => {
                            const upd = [...details];
                            upd[i].DiscountAmount = e.target.value;
                            setDetails(upd);
                          }}
                          sx={{ width: 90 }}
                          type="number"
                          inputProps={{ min: 0, step: 0.01 }}
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          size="small"
                          placeholder="hh:mm AM"
                          value={line.DeliveryTime || ""}
                          disabled={isViewMode}
                          onChange={(e) => {
                            let value = e.target.value.toUpperCase();
                            value = value.replace(/[^0-9APM:\s]/g, "");
                            if (/^\d{2}$/.test(value) && !value.includes(":")) {
                              value = value + ":";
                            }
                            if (/^\d{2}:\d{2}(A|P)$/.test(value)) {
                              value = value.slice(0, 5) + " " + value.slice(5);
                            }
                            if (/^\d{2}:\d{2}\sA$/.test(value)) {
                              value = value + "M";
                            }
                            if (/^\d{2}:\d{2}\sP$/.test(value)) {
                              value = value + "M";
                            }
                            if (value.length > 8) {
                              value = value.slice(0, 8);
                            }
                            const upd = [...details];
                            upd[i].DeliveryTime = value;
                            setDetails(upd);
                          }}
                          onBlur={() => {
                            const value = line.DeliveryTime || "";
                            if (
                              value &&
                              !/^(0[1-9]|1[0-2]):[0-5][0-9]\s(AM|PM)$/.test(
                                value
                              )
                            ) {
                              const upd = [...details];
                              upd[i].DeliveryTime = "";
                              setDetails(upd);
                            }
                          }}
                          inputProps={{
                            maxLength: 8,
                            style: { fontFamily: "monospace" },
                          }}
                          sx={{ width: 100 }}
                        />
                      </TableCell>
                      <TableCell
                        align="right"
                        sx={{ fontWeight: 500, color: "#1e293b" }}
                      >
                        {lineTotal.toFixed(2)}
                      </TableCell>
                      {!isViewMode && (
                        <TableCell>
                          <IconButton
                            color="error"
                            size="small"
                            onClick={() =>
                              setDetails(details.filter((_, idx) => idx !== i))
                            }
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      {/* BUTTONS AND TOTALS SECTION */}
      <Box
        sx={{
          mt: 3,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: 3,
        }}
      >
        {/* Action Buttons */}
        <Box sx={{ display: "flex", gap: 2 }}>
          {!isViewMode && (
            <>
              <Button
                variant="contained"
                onClick={() => setOpenSaveConfirm(true)}
                disabled={saving}
                sx={{
                  height: 44,
                  px: 4,
                  textTransform: "none",
                  fontWeight: 600,
                  borderRadius: 2,
                  boxShadow: "none",
                  "&:hover": { boxShadow: "none" },
                }}
              >
                {saving ? "Saving..." : "Save Quotation"}
              </Button>
            </>
          )}
          <Button
            variant="outlined"
            color="inherit"
            onClick={() => setOpenCancelConfirm(true)}
            sx={{
              height: 44,
              px: 4,
              textTransform: "none",
              fontWeight: 500,
              borderRadius: 2,
              borderColor: "#cbd5e1",
              color: "#64748b",
            }}
          >
            Cancel
          </Button>
        </Box>

        {/* Totals Summary Card */}
        <Card
          sx={{
            width: 320,
            borderRadius: 3,
            boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
            bgcolor: "#f8fafc",
          }}
        >
          <CardContent sx={{ p: 2.5 }}>
            <Typography
              variant="subtitle2"
              sx={{ mb: 2, color: "#64748b", fontWeight: 600 }}
            >
              SUMMARY
            </Typography>
            <Stack spacing={1.5}>
              <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                <Typography
                  variant="body2"
                  color="text.secondary"
                >
                  Subtotal:
                </Typography>
                <Typography
                  variant="body2"
                  fontWeight={500}
                >
                  {formatPrice(subtotal)}
                </Typography>
              </Box>
              <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                <Typography
                  variant="body2"
                  color="error.main"
                >
                  Total Discount:
                </Typography>
                <Typography
                  variant="body2"
                  color="error.main"
                  fontWeight={500}
                >
                  -{formatPrice(totalDiscount)}
                </Typography>
              </Box>
              <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                <Typography
                  variant="body2"
                  color="text.secondary"
                >
                  VAT @ 15%:
                </Typography>
                <Typography
                  variant="body2"
                  fontWeight={500}
                >
                  {formatPrice(vatAmount)}
                </Typography>
              </Box>
              <Divider sx={{ my: 1 }} />
              <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                <Typography
                  variant="subtitle1"
                  fontWeight="bold"
                  color="primary.main"
                >
                  Net Total:
                </Typography>
                <Typography
                  variant="h6"
                  fontWeight="bold"
                  color="primary.main"
                >
                  {formatPrice(netTotal)}
                </Typography>
              </Box>
            </Stack>
          </CardContent>
        </Card>
      </Box>

      {/* Save Confirmation Dialog */}
      <Dialog
        open={openSaveConfirm}
        onClose={() => setOpenSaveConfirm(false)}
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ fontWeight: 600 }}>Confirm Save</DialogTitle>
        <DialogContent>
          <Typography>Are you sure you want to save this quotation?</Typography>
          <Box sx={{ mt: 2, p: 2, bgcolor: "#f8fafc", borderRadius: 2 }}>
            <Typography
              variant="body2"
              sx={{ mb: 1 }}
            >
              <strong>Customer:</strong> {header.CustName || "Not selected"}
            </Typography>
            <Typography
              variant="body2"
              sx={{ mb: 1 }}
            >
              <strong>Date:</strong> {formatDateToDisplay(header.QuotationDate)}
            </Typography>
            <Typography
              variant="body2"
              sx={{ mb: 1 }}
            >
              <strong>Items:</strong> {details.length}
            </Typography>
            <Typography variant="body2">
              <strong>Total Amount:</strong> {formatPrice(netTotal)}
            </Typography>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2, pt: 0 }}>
          <Button
            onClick={() => setOpenSaveConfirm(false)}
            sx={{ textTransform: "none" }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={() => {
              setOpenSaveConfirm(false);
              performSave();
            }}
            sx={{ textTransform: "none", borderRadius: 2 }}
          >
            Confirm Save
          </Button>
        </DialogActions>
      </Dialog>

      {/* Cancel Confirmation Dialog */}
      <Dialog
        open={openCancelConfirm}
        onClose={() => setOpenCancelConfirm(false)}
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ fontWeight: 600 }}>Discard Changes?</DialogTitle>
        <DialogContent>
          <Typography>
            You have unsaved changes. If you leave now, all entered data will be
            lost.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2, pt: 0 }}>
          <Button
            onClick={() => setOpenCancelConfirm(false)}
            sx={{ textTransform: "none" }}
          >
            Stay on Page
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={() => navigate("/quotes")}
            sx={{ textTransform: "none", borderRadius: 2 }}
          >
            Discard & Leave
          </Button>
        </DialogActions>
      </Dialog>

      {/* Product Selection Dialog */}
      <Dialog
        open={productDialogOpen}
        onClose={() => setProductDialogOpen(false)}
        fullWidth
        maxWidth="md"
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ fontWeight: 600 }}>Select Product</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            size="small"
            placeholder="Search product by name or ID..."
            value={productSearch}
            onChange={(e) => setProductSearch(e.target.value)}
            sx={{ mb: 2 }}
            autoFocus
          />
          <TableContainer
            component={Paper}
            sx={{ borderRadius: 2, maxHeight: 400 }}
          >
            <Table
              size="small"
              stickyHeader
            >
              <TableHead>
                <TableRow sx={{ bgcolor: "#f8fafc" }}>
                  <TableCell sx={{ fontWeight: 600 }}>ID</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Name</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Unit</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Packing</TableCell>
                  <TableCell
                    align="right"
                    sx={{ fontWeight: 600 }}
                  >
                    Price
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(products || [])
                  .filter(
                    (p) =>
                      (p.Name || "")
                        .toLowerCase()
                        .includes(productSearch.toLowerCase()) ||
                      (p.ProductId || "")
                        .toLowerCase()
                        .includes(productSearch.toLowerCase())
                  )
                  .map((p) => (
                    <TableRow
                      key={p.ProductId}
                      hover
                      sx={{ cursor: "pointer" }}
                      onClick={() => selectProduct(p)}
                    >
                      <TableCell>{p.ProductId}</TableCell>
                      <TableCell>
                        <strong>{p.Name}</strong>
                      </TableCell>
                      <TableCell>{p.Unit}</TableCell>
                      <TableCell>{p.Packing}</TableCell>
                      <TableCell align="right">
                        {formatPrice(p.SalePrice || p.Price || 0)}
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </TableContainer>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setProductDialogOpen(false)}
            sx={{ textTransform: "none" }}
          >
            Cancel
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={5000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
      >
        <Alert
          onClose={handleCloseSnackbar}
          severity={snackbar.severity}
          sx={{ borderRadius: 2 }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
