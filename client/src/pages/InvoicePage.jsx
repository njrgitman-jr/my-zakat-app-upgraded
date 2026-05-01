//client/src/pages/invoicePage.jsx
// Normal / Add	"New Invoice" or "Invoice #123"
// Return / Edit	"Return Sales Invoice" or "Return Sales Invoice #123"

import { exportInvoiceFullLayout } from "../utils/exportInvoiceFullLayout";

import { exportInvoiceLayout } from "../utils/exportInvoiceLayout";
import axios from "axios";

import { exportToExcel } from "../utils/exportExcel";

import { useEffect, useState, forwardRef, useRef } from "react";
import Draggable from "react-draggable";

import Layout from "../components/Layout";
import CircularProgress from "@mui/material/CircularProgress";
import Backdrop from "@mui/material/Backdrop";

import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  TextField,
  Button,
  Grid,
  Typography,
  Box,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Snackbar,
  Alert,
  Select,
} from "@mui/material";
import Autocomplete from "@mui/material/Autocomplete";
import DeleteIcon from "@mui/icons-material/Delete";

import { useParams, useNavigate } from "react-router-dom";
import SummaryApi from "../common/SummaryApi";
import { formatPrice } from "../utils/numberFormat";
import axiosAuth from "../common/axiosAuth";

// Small helper/error text
const smallHelper = {
  "& .MuiFormHelperText-root": {
    fontSize: "11px", // keep helper text smaller
    lineHeight: "1.2em", // tighter line height
    marginTop: 0, // small top spacing
    marginBottom: 0, // REMOVE extra space below helper text
  },
};

// Custom TextField with tooltip on overflow
const TooltipTextField = forwardRef(({ value, inputProps, ...props }, ref) => {
  const [overflow, setOverflow] = useState(false);

  return (
    <Tooltip
      title={overflow ? value : ""}
      arrow
    >
      <TextField
        {...props}
        value={value}
        inputRef={(node) => {
          if (node) setOverflow(node.scrollWidth > node.clientWidth);
          if (ref) ref(node);
        }}
        inputProps={{
          ...inputProps,
          style: {
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          },
        }}
      />
    </Tooltip>
  );
});

function DraggablePaper(props) {
  const nodeRef = useRef(null);

  return (
    <Draggable
      nodeRef={nodeRef}
      handle="#draggable-dialog-title"
      cancel={'[class*="MuiDialogContent-root"]'}
    >
      <Paper
        ref={nodeRef}
        {...props}
      />
    </Draggable>
  );
}

export default function InvoicePage() {
  const [productDialogOpen, setProductDialogOpen] = useState(false);
  const [activeLineIndex, setActiveLineIndex] = useState(null);
  const [productSearch, setProductSearch] = useState("");
  const [highlightIndex, setHighlightIndex] = useState(0);
  const productSearchRef = useRef(null);
  const [openCancelConfirm, setOpenCancelConfirm] = useState(false);
  //************** */

  const { id } = useParams();
  const isReturnMode = Boolean(id);
  const navigate = useNavigate();
  const [autoInvoiceEnabled, setAutoInvoiceEnabled] = useState(true);
  useEffect(() => {
    axiosAuth
      .get("/api/settings")
      .then((res) => {
        setAutoInvoiceEnabled(res.data.enableAutoInvoice);
      })
      .catch((err) => {
        console.error("Settings fetch failed:", err);
      });
  }, []);
  useEffect(() => {
    // 🔥 CLEAR MANUAL VALUE WHEN AUTO ENABLED
    if (autoInvoiceEnabled || isReturnMode) {
      setHeader((prev) => ({
        ...prev,
        ReceiptId: "",
      }));
    }
  }, [autoInvoiceEnabled, isReturnMode]);

  //***********  End*/

  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [header, setHeader] = useState({
    ReceiptId: "",
    InvoiceDate: new Date().toISOString().split("T")[0], // yyyy-mm-dd
  });

  //in details state
  const [details, setDetails] = useState([
    {
      ProductId: "",
      ProductName: "",
      Qty: 1,
      Unit: "",
      Packing: "",
      DeliveryTime: "",
      UnitPrice: 0,
      DiscountAmount: 0,
    },
  ]);

  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const [openModal, setOpenModal] = useState(false);
  const [savedInvoiceId, setSavedInvoiceId] = useState(null);
  const [savedReceiptId, setSavedReceiptId] = useState(null);

  const [openSnackbar, setOpenSnackbar] = useState(false);
  const formatDateTime = (date) =>
    date ? new Date(date).toLocaleString() : "";
  const [openConfirmSave, setOpenConfirmSave] = useState(false);

  useEffect(() => {
    if (productDialogOpen) {
      // allow dialog to finish opening
      setTimeout(() => {
        productSearchRef.current?.focus();
      }, 0);
    }
  }, [productDialogOpen]);

  // Load customers and products
  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        const [custRes, prodRes] = await Promise.all([
          axiosAuth.get(SummaryApi.customers.getAll.url),
          axiosAuth.get(SummaryApi.products.getAll.url),
        ]);

        if (!alive) return;
        setCustomers(custRes.data);
        setProducts(prodRes.data);
      } catch (err) {
        console.error(err);
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, []);

  // Load invoice for edit
  // Load invoice for edit
  useEffect(() => {
    if (!id) return;

    setLoading(true);

    axiosAuth
      .get(SummaryApi.invoices.getById(id).url)
      .then((res) => {
        setHeader({
          ...res.data,
          CreatedAt: res.data.CreatedAt,
          UpdatedAt: res.data.UpdatedAt,
        });

        setDetails(
          (res.data.InvoiceDetails || []).map((d) => ({
            ProductId: d.ProductId,
            ProductName: d.ProductName,
            Qty: d.Qty,
            Unit: d.Unit || "",
            Packing: d.Packing || "",
            DeliveryTime: d.DeliveryTime || "",
            UnitPrice: d.UnitPrice,
            DiscountAmount: d.DiscountAmount || 0,
          }))
        );
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  const addLine = () =>
    setDetails([
      ...details,
      {
        ProductId: "",
        ProductName: "",
        Qty: 1,
        Unit: "",
        Packing: "",
        DeliveryTime: "",
        UnitPrice: 0,
      },
    ]);

  // Validate invoice header and details
  const validate = () => {
    const newErrors = {};

    // 🔥 ONLY validate when manual mode
    if (!autoInvoiceEnabled && !isReturnMode) {
      if (!header.ReceiptId || header.ReceiptId.trim() === "") {
        newErrors.ReceiptId = "Invoice No is required";
      }
    }
    // Customer must be selected
    if (!header.CustomerId) newErrors.CustomerId = "Customer is required";

    // Each product line validation
    details.forEach((line, i) => {
      // Product required
      if (!line.ProductId || line.ProductId.trim() === "")
        newErrors[`ProductId_${i}`] = "Product is required";

      // Qty required and > 0
      if (line.Qty === "" || isNaN(line.Qty) || Number(line.Qty) <= 0)
        newErrors[`Qty_${i}`] = "Quantity must be greater than 0";

      if (
        line.UnitPrice === "" ||
        isNaN(line.UnitPrice) ||
        Number(line.UnitPrice) <= 0
      )
        newErrors[`UnitPrice_${i}`] = "Unit price is required";

      const qty = Number(line.Qty || 0);
      const unitPrice = Number(line.UnitPrice || 0);
      const discount = Number(line.DiscountAmount || 0);

      if (discount > qty * unitPrice) {
        newErrors[`DiscountAmount_${i}`] = "Discount cannot exceed line total";
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const saveInvoice = async () => {
    if (!validate()) return;
    setSaving(true);

    try {
      let filteredDetails = details;

      if (isReturnMode) {
        // Convert returnQty to number safely
        filteredDetails = details.filter((line) => {
          const qty = parseFloat(line.returnQty);
          return !isNaN(qty) && qty > 0;
        });

        // If no line has returnQty > 0, show professional message and stop
        if (filteredDetails.length === 0) {
          alert(
            "Please enter return quantity greater than 0 for at least one item."
          );
          setSaving(false);
          return;
        }
      }

      // Prepare payload
      let payload;

      if (isReturnMode) {
        // ===============================
        // RETURN INVOICE PAYLOAD (SAFE)
        // ===============================
        payload = {
          header: {
            InvoiceId: header.InvoiceId,
          },
          details: filteredDetails.map((line) => {
            const originalQty = Number(line.Qty || 0);
            const returnQty = Number(line.returnQty || 0);
            const totalDiscount = Number(line.DiscountAmount || 0);

            const discountPerUnit =
              originalQty > 0 ? totalDiscount / originalQty : 0;

            const returnDiscount = discountPerUnit * returnQty;

            return {
              ProductId: line.ProductId,
              Qty: returnQty,
              UnitPrice: Number(line.UnitPrice),
              DiscountAmount: Number(returnDiscount.toFixed(2)), //   IMPORTANT
              Unit: line.Unit,
              Packing: line.Packing,
              DeliveryTime: line.DeliveryTime,
            };
          }),
        };
      } else {
        // ===============================
        // NORMAL INVOICE PAYLOAD (FIX)
        // ===============================
        payload = {
          header: {
            InvoiceDate: header.InvoiceDate,
            // 🔥 AUTO / MANUAL SAFE SWITCH
            ...(autoInvoiceEnabled ? {} : { ReceiptId: header.ReceiptId }),
            CustomerId: header.CustomerId,

            CustName: header.CustName,
            CustAccount: header.CustAccount,
            VATNo: header.VATNo,
            CRNo: header.CRNo,
            City: header.City,
            Region: header.Region,
            Street: header.Street,
            PostalCode: header.PostalCode,
            BuildingNo: header.BuildingNo,
            AdditionNo: header.AdditionNo,
            Phone: header.Phone,
            ContactName: header.ContactName,
          },
          details: details.map((line) => ({
            ProductId: line.ProductId,
            Qty: parseFloat(line.Qty), //   CORRECT FIELD
            UnitPrice: parseFloat(line.UnitPrice),
            DiscountAmount: parseFloat(line.DiscountAmount || 0),

            Unit: line.Unit,
            Packing: line.Packing,
            DeliveryTime: line.DeliveryTime,
          })),
        };
      }

      let res;
      if (isReturnMode) {
        // Return invoice API
        res = await axiosAuth.post(
          SummaryApi.invoices.createReturn.url,
          payload
        );
      } else if (header.InvoiceId) {
        // Edit normal invoice
        res = await axiosAuth.put(
          SummaryApi.invoices.update(header.InvoiceId).url,
          payload
        );
      } else {
        // Create normal invoice
        res = await axiosAuth.post(SummaryApi.invoices.create.url, payload);
      }

      setSavedInvoiceId(res.data.InvoiceId);
      setSavedReceiptId(res.data.ReceiptId);

      setOpenModal(true);
      setOpenSnackbar(true);
    } catch (err) {
      console.error(err);
      alert(
        isReturnMode
          ? "Failed to save return invoice"
          : "Failed to save invoice"
      );
    } finally {
      setSaving(false);
    }
  };

  const newInvoice = () => {
    setHeader({
      ReceiptId: "",
      InvoiceDate: new Date().toISOString().split("T")[0],
    });
    setDetails([
      {
        ProductId: "",
        ProductName: "",
        Qty: 1,
        Unit: "",
        Packing: "",
        DeliveryTime: "",
        UnitPrice: 0,
      },
    ]);

    setErrors({});
    setOpenModal(false);
  };

  const subtotal = details.reduce((sum, line) => {
    const qty = Number(isReturnMode ? line.returnQty || 0 : line.Qty || 0);
    const originalQty = Number(line.Qty || 0);
    const unitPrice = Number(line.UnitPrice || 0);
    const totalDiscount = Number(line.DiscountAmount || 0);

    if (qty <= 0) return sum;

    const discountPerUnit = originalQty > 0 ? totalDiscount / originalQty : 0;

    const appliedDiscount = isReturnMode
      ? discountPerUnit * qty
      : totalDiscount;

    return sum + (qty * unitPrice - appliedDiscount);
  }, 0);

  const totalDiscount = details.reduce((sum, line) => {
    const originalQty = Number(line.Qty || 0);
    const qty = Number(isReturnMode ? line.returnQty || 0 : line.Qty || 0);
    const totalLineDiscount = Number(line.DiscountAmount || 0);

    if (qty <= 0) return sum;

    const discountPerUnit =
      originalQty > 0 ? totalLineDiscount / originalQty : 0;

    const appliedDiscount = isReturnMode
      ? discountPerUnit * qty
      : totalLineDiscount;

    return sum + appliedDiscount;
  }, 0);

  const vatAmount = subtotal * 0.15;
  const netTotal = subtotal + vatAmount;
  // =============================
  // Export Current Invoice to Excel
  // =============================
  const handleExportInvoice = () => {
    if (!header || !details || details.length === 0) {
      alert("Nothing to export");
      return;
    }

    const exportData = details.map((line, index) => {
      const qty = Number(isReturnMode ? line.returnQty || 0 : line.Qty || 0);
      const originalQty = Number(line.Qty || 0);
      const unitPrice = Number(line.UnitPrice || 0);
      const totalDiscount = Number(line.DiscountAmount || 0);

      const discountPerUnit = originalQty > 0 ? totalDiscount / originalQty : 0;

      const appliedDiscount = isReturnMode
        ? discountPerUnit * qty
        : totalDiscount;

      const lineTotal = qty * unitPrice - appliedDiscount;

      return {
        "Invoice No": header.ReceiptId || "",
        "Invoice Date": header.InvoiceDate || "",
        Customer: header.CustName || "",
        Product: line.ProductName || "",
        Qty: qty,
        Unit: line.Unit || "",
        "Unit Price": unitPrice,
        Discount: appliedDiscount.toFixed(2),
        "Line Total": lineTotal.toFixed(2),
      };
    });

    exportToExcel(exportData, `Invoice_${header.ReceiptId || "Draft"}`);
  };

  //********************************************************************* */

  return (
    <Layout>
      <Backdrop
        open={loading || saving}
        sx={{
          zIndex: (theme) => theme.zIndex.modal + 999,
          color: "#fff",
        }}
      >
        <CircularProgress size={64} />
      </Backdrop>

      <Box sx={{ p: 3 }}>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            mb: 3,
          }}
        >
          {/* switch title withLeft: Invoice Number */}
          <Typography
            variant="h5"
            fontWeight="bold"
          >
            {isReturnMode
              ? header.ReceiptId
                ? `Return Sales For Invoice #${header.ReceiptId}`
                : "Return Sales Invoice"
              : header.ReceiptId
              ? `Invoice #${header.ReceiptId}`
              : "New Invoice"}
          </Typography>

          {/* Right: Last Updated / Created */}
          <Box sx={{ textAlign: "right" }}>
            {header.UpdatedAt && (
              <Typography
                variant="body2"
                color="text.secondary"
              >
                {/* Last Updated: {formatDateTime(header.UpdatedAt)} */}
              </Typography>
            )}
            {header.CreatedAt && (
              <Typography
                variant="body2"
                color="text.secondary"
              >
                {/* Created: {formatDateTime(header.CreatedAt)} */}
              </Typography>
            )}
          </Box>
        </Box>

        {/* HEADER */}
        <Grid
          container
          spacing={2}
          sx={{ mb: 3 }}
        >
          <Grid
            item
            xs={12}
            sm={6}
          >
            <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
              {/* Invoice No */}
              {/* Invoice No */}
              <TooltipTextField
                label="Invoice No"
                size="small"
                fullWidth
                value={header.ReceiptId || ""}
                disabled={isReturnMode || autoInvoiceEnabled}
                placeholder={
                  isReturnMode
                    ? "System generated (Return Invoice)"
                    : autoInvoiceEnabled
                    ? "Auto-generated by system"
                    : "Enter invoice number"
                }
                onChange={(e) => {
                  // 🔥 HARD BLOCK (DOUBLE SAFETY)
                  if (autoInvoiceEnabled || isReturnMode) return;

                  let value = e.target.value;

                  // 🔴 HARD CLEAN (NO SPACES EVER)
                  value = value.replace(/\s/g, "");

                  // 🔴 ALLOW ONLY SAFE CHARS
                  if (!/^[A-Za-z0-9-]*$/.test(value)) {
                    setErrors((prev) => ({
                      ...prev,
                      ReceiptId: "Only letters, numbers and '-' are allowed",
                    }));
                    return;
                  }

                  // 🔴 OPTIONAL: LIMIT LENGTH (VERY IMPORTANT)
                  if (value.length > 20) {
                    setErrors((prev) => ({
                      ...prev,
                      ReceiptId: "Max 20 characters allowed",
                    }));
                    return;
                  }

                  setHeader((prev) => ({
                    ...prev,
                    ReceiptId: value,
                  }));

                  // ✅ CLEAR ERROR
                  if (errors.ReceiptId) {
                    setErrors((prev) => ({
                      ...prev,
                      ReceiptId: undefined,
                    }));
                  }
                }}
                error={!!errors.ReceiptId}
                helperText={
                  isReturnMode
                    ? "Return invoices are always auto-numbered"
                    : autoInvoiceEnabled
                    ? "Auto numbering is enabled in Settings → Documents"
                    : errors.ReceiptId ||
                      "You can enter a custom invoice number"
                }
                sx={smallHelper}
                InputProps={{
                  endAdornment: autoInvoiceEnabled ? (
                    <Typography
                      variant="caption"
                      color="primary"
                      sx={{ fontWeight: "bold", mr: 1 }}
                    >
                      AUTO
                    </Typography>
                  ) : null,
                }}
              />

              {/* Invoice Date directly under Invoice No */}
              <TextField
                label="Invoice Date"
                type="date"
                size="small"
                fullWidth
                value={header.InvoiceDate || ""}
                disabled={isReturnMode} // 🔹 ADD THIS LINE
                onChange={(e) =>
                  setHeader({ ...header, InvoiceDate: e.target.value })
                }
                InputLabelProps={{ shrink: true }}
                sx={{ mt: 0 }} // mt:0 because gap in Box handles spacing
              />
            </Box>
          </Grid>

          <Grid
            item
            xs={12}
            sm={6}
            sx={{ minWidth: 300 }}
          >
            <Autocomplete
              disabled={isReturnMode} // 🔹 ADD THIS LINE
              options={customers}
              getOptionLabel={(option) =>
                `${option.CustName} (${option.CustAccount || ""})`
              }
              value={
                customers.find((c) => c.CustomerId === header.CustomerId) ||
                null
              }
              onChange={(e, customer) => {
                const updHeader = { ...header };

                if (customer) {
                  updHeader.CustomerId = customer.CustomerId;

                  //  FULL CUSTOMER SNAPSHOT
                  updHeader.CustName = customer.CustName || "";
                  updHeader.CustAccount = customer.CustAccount || "";
                  updHeader.VATNo = customer.VATNo || "";
                  updHeader.CRNo = customer.CRNo || "";
                  updHeader.City = customer.City || "";
                  updHeader.Region = customer.Region || "";
                  updHeader.Street = customer.Street || "";
                  updHeader.PostalCode = customer.PostalCode || "";
                  updHeader.BuildingNo = customer.BuildingNo || "";
                  updHeader.AdditionNo = customer.AdditionNo || "";
                  updHeader.Phone = customer.Phone || "";
                  updHeader.ContactName = customer.ContactName || "";
                } else {
                  updHeader.CustomerId = "";

                  updHeader.CustName = "";
                  updHeader.CustAccount = "";
                  updHeader.VATNo = "";
                  updHeader.CRNo = "";
                  updHeader.City = "";
                  updHeader.Region = "";
                  updHeader.Street = "";
                  updHeader.PostalCode = "";
                  updHeader.BuildingNo = "";
                  updHeader.AdditionNo = "";
                  updHeader.Phone = "";
                  updHeader.ContactName = "";
                }

                setHeader(updHeader);

                // Clear error if CustomerId is valid
                if (updHeader.CustomerId && errors.CustomerId) {
                  setErrors((prev) => ({ ...prev, CustomerId: undefined }));
                }
              }}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Customer"
                  size="small"
                  fullWidth
                  error={!!errors.CustomerId} // show error
                  helperText={errors.CustomerId} // show error
                  sx={smallHelper}
                />
              )}
            />

            {/* Customer Information Snapshot */}
            {header.CustName && (
              <Box
                sx={{
                  mt: 1,
                  p: 1,
                  border: "1px solid #ddd",
                  borderRadius: 1,
                  backgroundColor: "#f9f9f9",
                }}
              >
                <Typography variant="body2">
                  <strong>Name:</strong> {header.CustName}
                </Typography>
                <Typography variant="body2">
                  <strong>Account:</strong> {header.CustAccount}
                </Typography>
                <Typography variant="body2">
                  <strong>VAT No:</strong> {header.VATNo || "-"}
                </Typography>
              </Box>
            )}
          </Grid>
        </Grid>

        {/* DETAILS TABLE */}
        <Typography
          variant="h6"
          sx={{ mt: 3, mb: 1 }}
        >
          Invoice Details
        </Typography>
        <TableContainer component={Paper}>
          <Table
            size="small"
            sx={{ tableLayout: "fixed" }}
          >
            <TableHead>
              <TableRow sx={{ backgroundColor: "#f1f5f9" }}>
                <TableCell
                  sx={{
                    width: 40,
                    textAlign: "right",
                    color: "text.secondary",
                    fontWeight: 600,
                  }}
                >
                  #
                </TableCell>

                <TableCell
                  sx={{
                    width: 300, // increase as needed
                    minWidth: 200, // ensures it doesn’t shrink too much
                    maxWidth: 400, // optional: prevents it from growing too much
                  }}
                >
                  Product
                </TableCell>

                {/* <TableCell>Product Name</TableCell> */}
                <TableCell>Qty</TableCell>
                {isReturnMode && <TableCell>Return Qty</TableCell>}
                <TableCell>Unit</TableCell>
                <TableCell>Packing</TableCell>
                <TableCell>Unit Price</TableCell>
                <TableCell>Discount Amount</TableCell>
                <TableCell>Delivery Time</TableCell>
                <TableCell>Line Total</TableCell>
                {!isReturnMode && <TableCell align="center">Action</TableCell>}
              </TableRow>
            </TableHead>
            <TableBody>
              {details.map((line, i) => (
                <TableRow key={i}>
                  {/* # */}
                  <TableCell>{i + 1}</TableCell>

                  {/* Product Id */}
                  <TableCell>
                    <TooltipTextField
                      disabled={isReturnMode} // 🔹 ADD THIS LINE
                      size="small"
                      fullWidth
                      value={
                        line.ProductId
                          ? `${line.ProductId} - ${line.ProductName}`
                          : ""
                      }
                      placeholder="Select Product"
                      onClick={() => {
                        setActiveLineIndex(i);
                        setProductSearch("");
                        setHighlightIndex(0);
                        setProductDialogOpen(true);
                      }}
                      InputProps={{ readOnly: true }}
                      error={!!errors[`ProductId_${i}`]}
                      helperText={errors[`ProductId_${i}`]}
                      sx={{ ...smallHelper, minWidth: 200 }} // ensures minimum width
                      onFocus={() => {
                        if (errors[`ProductId_${i}`]) {
                          setErrors((prev) => {
                            const copy = { ...prev };
                            delete copy[`ProductId_${i}`];
                            return copy;
                          });
                        }
                      }}
                    />
                  </TableCell>

                  {/* Qty */}
                  <TableCell>
                    <TooltipTextField
                      size="small"
                      value={line.Qty}
                      disabled={isReturnMode} // 🔹 ADD THIS LINE
                      inputProps={{
                        inputMode: "decimal",
                        pattern: "^\\d*(\\.\\d{0,2})?$",
                        style: { textAlign: "right" },
                      }}
                      onKeyDown={(e) => {
                        if (
                          ["e", "E", "+", "-", "ArrowUp", "ArrowDown"].includes(
                            e.key
                          )
                        )
                          e.preventDefault();
                      }}
                      onChange={(e) => {
                        const value = e.target.value;

                        // allow empty or valid positive number with max 2 decimals
                        if (!/^\d*(\.\d{0,2})?$/.test(value)) return;

                        const upd = [...details];
                        upd[i].Qty = value;
                        setDetails(upd);

                        // clear error if value entered
                        if (value && errors[`Qty_${i}`]) {
                          setErrors((prev) => {
                            const copy = { ...prev };
                            delete copy[`Qty_${i}`];
                            return copy;
                          });
                        }
                      }}
                      error={!!errors[`Qty_${i}`]}
                      helperText={errors[`Qty_${i}`]}
                      sx={smallHelper}
                    />
                  </TableCell>

                  {/* Return Qty only in return mode */}
                  {isReturnMode && (
                    <TableCell>
                      <Tooltip
                        title={
                          Number(line.returnQty) < 0
                            ? "Return quantity cannot be less than 0"
                            : Number(line.returnQty) > Number(line.Qty)
                            ? `Return quantity cannot exceed original Qty (${line.Qty})`
                            : ""
                        }
                        arrow
                      >
                        <TextField
                          size="small"
                          value={
                            line.returnQty !== undefined ? line.returnQty : ""
                          }
                          inputProps={{
                            inputMode: "decimal",
                            pattern: "^\\d*(\\.\\d{0,2})?$",
                            style: {
                              textAlign: "right",
                              backgroundColor: "#fff7e6", // light highlight to differ from other columns
                              fontWeight: 600,
                            },
                            min: 0,
                            max: line.Qty,
                          }}
                          onKeyDown={(e) => {
                            if (["e", "E", "+", "-"].includes(e.key))
                              e.preventDefault();
                          }}
                          onChange={(e) => {
                            const value = e.target.value;

                            if (!/^\d*\.?\d{0,2}$/.test(value)) return;

                            let val = value;
                            const numValue = Number(value);
                            if (!isNaN(numValue)) {
                              if (numValue < 0) val = "0";
                              else if (numValue > Number(line.Qty))
                                val = line.Qty.toString();
                            }

                            const upd = [...details];
                            upd[i].returnQty = val;
                            setDetails(upd);
                          }}
                          sx={{
                            "& .MuiInputBase-input": {
                              backgroundColor: "#fff7e6",
                              fontWeight: 600,
                            },
                          }}
                        />
                      </Tooltip>
                    </TableCell>
                  )}

                  {/* Unit */}
                  <TableCell>
                    <TooltipTextField
                      size="small"
                      value={line.Unit || ""}
                      disabled={true} //{isReturnMode} // 🔹 ADD THIS LINE  also as reat 26/01
                      onChange={(e) => {
                        const upd = [...details];
                        upd[i].Unit = e.target.value;
                        setDetails(upd);
                      }}
                    />
                  </TableCell>

                  {/* Packing */}
                  <TableCell>
                    <TooltipTextField
                      size="small"
                      value={line.Packing || ""}
                      disabled={true} //{isReturnMode} // 🔹 ADD THIS LINE ///also as reat 26/01
                      onChange={(e) => {
                        const upd = [...details];
                        upd[i].Packing = e.target.value;
                        setDetails(upd);
                      }}
                    />
                  </TableCell>

                  {/* Unit Price */}
                  <TableCell>
                    <TooltipTextField
                      size="small"
                      value={line.UnitPrice}
                      disabled={isReturnMode} // 🔹 ADD THIS LINE
                      inputProps={{
                        inputMode: "decimal",
                        pattern: "^\\d*(\\.\\d{0,2})?$",
                        style: { textAlign: "right" },
                      }}
                      onKeyDown={(e) => {
                        if (
                          ["e", "E", "+", "-", "ArrowUp", "ArrowDown"].includes(
                            e.key
                          )
                        )
                          e.preventDefault();
                      }}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (!/^\d*(\.\d{0,2})?$/.test(value)) return;

                        const upd = [...details];
                        upd[i].UnitPrice = value;
                        setDetails(upd);

                        if (value && errors[`UnitPrice_${i}`]) {
                          setErrors((prev) => {
                            const copy = { ...prev };
                            delete copy[`UnitPrice_${i}`];
                            return copy;
                          });
                        }
                      }}
                      error={!!errors[`UnitPrice_${i}`]}
                      helperText={errors[`UnitPrice_${i}`]}
                      sx={smallHelper}
                    />
                  </TableCell>

                  {/* discount amount hill */}
                  <TableCell>
                    <TooltipTextField
                      size="small"
                      value={
                        line.DiscountAmountInput ?? line.DiscountAmount ?? ""
                      }
                      disabled={isReturnMode}
                      inputProps={{
                        inputMode: "decimal",
                        style: { textAlign: "right" },
                      }}
                      onChange={(e) => {
                        let value = e.target.value;

                        // allow empty or numbers with up to 2 decimals
                        if (!/^\d*\.?\d{0,2}$/.test(value)) return;

                        const upd = [...details];

                        const qty = Number(upd[i].Qty || 0);
                        const unitPrice = Number(upd[i].UnitPrice || 0);
                        const lineTotal = qty * unitPrice;

                        // store raw input so user can type decimals freely
                        upd[i].DiscountAmountInput = value;

                        // compute numeric discount safely
                        let discount = value === "" ? 0 : parseFloat(value);

                        // ensure discount < line total
                        if (discount >= lineTotal)
                          discount = lineTotal > 0.01 ? lineTotal - 0.01 : 0;
                        if (discount < 0) discount = 0;

                        // store numeric discount separately
                        upd[i].DiscountAmount = discount;

                        setDetails(upd);

                        if (errors[`DiscountAmount_${i}`]) {
                          setErrors((prev) => {
                            const copy = { ...prev };
                            delete copy[`DiscountAmount_${i}`];
                            return copy;
                          });
                        }
                      }}
                      error={!!errors[`DiscountAmount_${i}`]}
                      helperText={errors[`DiscountAmount_${i}`]}
                      sx={smallHelper}
                    />
                  </TableCell>

                  {/* Delivery Time */}
                  <TableCell>
                    <Tooltip
                      arrow
                      placement="top"
                      title={
                        <>
                          <div>
                            <strong>
                              {line.DeliveryTime
                                ? `Current value: ${line.DeliveryTime}`
                                : "No value entered"}
                            </strong>
                          </div>
                          <div style={{ marginTop: 4 }}>
                            Use format: <b>hh:mm AM / PM</b>
                          </div>
                          <div>Example: 09:30 AM</div>
                        </>
                      }
                    >
                      <span>
                        <TooltipTextField
                          size="small"
                          placeholder="hh:mm AM"
                          value={line.DeliveryTime || ""}
                          disabled={isReturnMode} // 🔹 ADD THIS LINE
                          sx={{ minWidth: 110 }}
                          onChange={(e) => {
                            let value = e.target.value.toUpperCase();
                            value = value.replace(/[^0-9APM:\s]/g, "");

                            if (/^\d{2}$/.test(value)) value += ":";
                            if (/^\d{2}:\d{2}(A|P)$/.test(value)) {
                              value = value.slice(0, 5) + " " + value.slice(5);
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
                        />
                      </span>
                    </Tooltip>
                  </TableCell>

                  {/* Line Total */}
                  <TableCell align="right">
                    {(() => {
                      const qty = Number(
                        isReturnMode ? line.returnQty || 0 : line.Qty || 0
                      );
                      const originalQty = Number(line.Qty || 0);
                      const unitPrice = Number(line.UnitPrice || 0);
                      const totalDiscount = Number(line.DiscountAmount || 0);

                      if (qty <= 0) return "0.00";

                      // discount per unit
                      const discountPerUnit =
                        originalQty > 0 ? totalDiscount / originalQty : 0;

                      const returnDiscount = isReturnMode
                        ? discountPerUnit * qty
                        : totalDiscount;

                      const lineTotal = qty * unitPrice - returnDiscount;

                      return lineTotal.toFixed(2);
                    })()}
                  </TableCell>

                  {/* Action */}
                  {!isReturnMode && (
                    <TableCell align="center">
                      <IconButton
                        color="error"
                        onClick={() =>
                          setDetails(details.filter((_, idx) => idx !== i))
                        }
                      >
                        <DeleteIcon />
                      </IconButton>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Buttons */}
        {/* Buttons + Totals on same line */}
        <Box
          sx={{
            mt: 3,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start", // align totals top
            flexWrap: "wrap",
            gap: 2,
          }}
        >
          {/* LEFT: Add Line + Save Invoice */}
          <Box sx={{ display: "flex", gap: 2 }}>
            {!isReturnMode && (
              <Button
                variant="outlined"
                onClick={addLine}
              >
                Add Line
              </Button>
            )}

            <Button
              variant="contained"
              onClick={() => {
                //  Run general validation
                if (!validate()) return;

                //  Check ReturnQty > 0 in return mode
                if (isReturnMode) {
                  const hasReturnQty = details.some(
                    (line) => parseFloat(line.returnQty) > 0
                  );

                  if (!hasReturnQty) {
                    alert(
                      "Please enter return quantity greater than 0 for at least one item."
                    );
                    return; // STOP here, don't open confirm dialog
                  }
                }

                // 3️⃣ Open confirm save dialog if all checks pass
                setOpenConfirmSave(true);
              }}
              disabled={saving}
            >
              {saving
                ? "Saving..."
                : isReturnMode
                ? "Save Return Invoice"
                : "Save Invoice"}
            </Button>

            <Button
              variant="outlined"
              color="inherit"
              onClick={() => setOpenCancelConfirm(true)}
              disabled={saving}
            >
              Cancel
            </Button>
          </Box>

          {/* RIGHT: Totals */}
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-end",
              minWidth: 200,
            }}
          >
            {/* Subtotal */}
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                width: "100%",
              }}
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
              sx={{
                display: "flex",
                justifyContent: "space-between",
                width: "100%",
              }}
            >
              <Typography
                variant="body2"
                color="error"
              >
                Total Discount:
              </Typography>
              <Typography
                variant="body2"
                color="error"
              >
                {formatPrice(totalDiscount)}
              </Typography>
            </Box>

            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                width: "100%",
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  width: "100%",
                }}
              >
                <Typography variant="body2">VAT @ 15%:</Typography>
                <Typography variant="body2">
                  {formatPrice(vatAmount)}
                </Typography>
              </Box>
            </Box>

            {/* Separator line */}
            <Box
              sx={{ width: "100%", borderTop: "1px solid #e0e0e0", my: 0.5 }}
            />

            {/* Net Total */}
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                width: "100%",
              }}
            >
              <Typography
                variant="subtitle1"
                fontWeight="bold"
              >
                Net Total RS:
              </Typography>
              <Typography
                variant="subtitle1"
                fontWeight="bold"
                color="primary"
              >
                {formatPrice(netTotal)}
              </Typography>
            </Box>
          </Box>
        </Box>

        {/* Confirm Save Dialog */}
        <Dialog
          open={openConfirmSave}
          onClose={() => setOpenConfirmSave(false)}
        >
          <DialogTitle>Confirm Save</DialogTitle>
          <DialogContent>
            {isReturnMode
              ? `Are you sure you want to save return invoice #${header.ReceiptId}?`
              : `Are you sure you want to save invoice #${header.ReceiptId}?`}
          </DialogContent>

          <DialogActions>
            <Button
              variant="outlined"
              onClick={() => setOpenConfirmSave(false)}
            >
              No
            </Button>
            <Button
              variant="contained"
              onClick={() => {
                setOpenConfirmSave(false);
                saveInvoice();
              }}
            >
              Yes
            </Button>
          </DialogActions>
        </Dialog>
        <Dialog
          open={openCancelConfirm}
          onClose={() => setOpenCancelConfirm(false)}
        >
          <DialogTitle>Discard Changes?</DialogTitle>

          <DialogContent>
            <Typography>
              You have unsaved changes in this invoice.
              <br />
              If you leave now, all entered data will be lost.
            </Typography>
          </DialogContent>

          <DialogActions>
            <Button
              variant="outlined"
              onClick={() => setOpenCancelConfirm(false)}
            >
              Stay on Page
            </Button>

            <Button
              variant="contained"
              color="error"
              onClick={() => navigate("/invoices")}
            >
              Discard & Leave
            </Button>
          </DialogActions>
        </Dialog>
        
        <Dialog
          open={openModal}
          onClose={(event, reason) => {
            if (reason === "backdropClick" || reason === "escapeKeyDown")
              return;
            setOpenModal(false);
          }}
          disableEscapeKeyDown
        >
          <DialogTitle>Invoice Saved</DialogTitle>

          <DialogContent>
            Invoice #{savedReceiptId} has been saved successfully.
          </DialogContent>

          <DialogActions
            sx={{ justifyContent: "space-between", flexWrap: "wrap", gap: 1 }}
          >
            <Button
              variant="outlined"
              startIcon={<span style={{ fontSize: 18 }}>➕</span>}
              onClick={newInvoice}
            >
              Create New Invoice
            </Button>

            <Button
              variant="outlined"
              startIcon={<span style={{ fontSize: 18 }}>👁</span>}
              onClick={() => navigate(`/invoices/${savedInvoiceId}`)}
            >
              View Invoice
            </Button>

            {/* <Button
              variant="outlined"
              startIcon={<span style={{ fontSize: 18 }}>🖨</span>}
              onClick={() =>
                navigate(
                  `/invoice-print2/${header.InvoiceId || savedInvoiceId}`
                )
              }
            >
              Print Invoice
            </Button> */}

            <Button
              variant="outlined"
              startIcon={<span style={{ fontSize: 18 }}>🖨</span>}
              onClick={() =>
                window.open(
                  `/#/invoice-print2/${header.InvoiceId || savedInvoiceId}`, // 🔑 note the # for HashRouter
                  "_blank"
                )
              }
            >
              Print Invoice
            </Button>

            <Button
              variant="outlined"
              startIcon={<span style={{ fontSize: 18 }}>📊</span>}
              onClick={() =>
                exportInvoiceFullLayout({
                  ...header,
                  InvoiceDetails: details,
                })
              }
            >
              Export to Excel
            </Button>

            <Button
              variant="text"
              color="inherit"
              startIcon={<span style={{ fontSize: 18 }}>←</span>}
              sx={{ textTransform: "none", opacity: 0.85 }}
              onClick={() => navigate("/invoices")}
            >
              Back to Invoice List
            </Button>
          </DialogActions>
        </Dialog>

        {/* Snackbar */}
        <Snackbar
          open={openSnackbar}
          autoHideDuration={4000}
          onClose={() => setOpenSnackbar(false)}
        >
          <Alert
            onClose={() => setOpenSnackbar(false)}
            severity="success"
            sx={{ width: "100%" }}
          >
            Invoice #{savedReceiptId} saved successfully!
          </Alert>
        </Snackbar>
      </Box>

      <Dialog
        open={productDialogOpen}
        onClose={() => setProductDialogOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperComponent={DraggablePaper}
      >
        <DialogTitle
          id="draggable-dialog-title"
          sx={{ cursor: "move" }}
        >
          Select Product
        </DialogTitle>

        <DialogContent>
          {(() => {
            const filteredProducts = products.filter(
              (p) =>
                p.ProductId.toLowerCase().includes(
                  productSearch.toLowerCase()
                ) || p.Name.toLowerCase().includes(productSearch.toLowerCase())
            );

            return (
              <>
                {/* Search */}
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Search by ID or Name"
                  value={productSearch}
                  inputRef={productSearchRef}
                  onChange={(e) => {
                    setProductSearch(e.target.value);
                    setHighlightIndex(0);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      setHighlightIndex((prev) =>
                        Math.min(prev + 1, filteredProducts.length - 1)
                      );
                    }

                    if (e.key === "ArrowUp") {
                      e.preventDefault();
                      setHighlightIndex((prev) => Math.max(prev - 1, 0));
                    }

                    if (e.key === "Enter") {
                      e.preventDefault();
                      const p = filteredProducts[highlightIndex];
                      if (!p) return;

                      const upd = [...details];
                      upd[activeLineIndex] = {
                        ...upd[activeLineIndex],
                        ProductId: p.ProductId,
                        ProductName: p.Name,
                        UnitPrice: Number(p.Price || 0),
                        Unit: p.Unit || "", //   Auto-fill unit
                        Packing: p.Packing || "", //   Auto-fill packing
                      };

                      setDetails(upd);
                      setProductDialogOpen(false);
                    }

                    if (e.key === "Escape") {
                      setProductDialogOpen(false);
                    }
                  }}
                  sx={{ mb: 2 }}
                />

                {/* Product List */}
                <Box sx={{ maxHeight: 300, overflowY: "auto" }}>
                  {/* Header Row */}
                  <Box
                    sx={{
                      display: "flex",
                      width: "100%",
                      position: "sticky",
                      top: 0,
                      zIndex: 2,
                      borderTop: "1px solid #ddd",
                      borderBottom: "1px solid #ddd",
                      borderLeft: "1px solid #ddd",
                      backgroundColor: "#f5f5f5",
                    }}
                  >
                    <Box
                      sx={{
                        width: "25%",
                        px: 1,
                        borderRight: "1px solid #ddd",
                      }}
                    >
                      <Typography
                        variant="body2"
                        fontWeight="bold"
                      >
                        Product ID
                      </Typography>
                    </Box>

                    <Box
                      sx={{
                        width: "55%",
                        px: 1,
                        borderRight: "1px solid #ddd",
                      }}
                    >
                      <Typography
                        variant="body2"
                        fontWeight="bold"
                      >
                        Name
                      </Typography>
                    </Box>
                    <Box
                      sx={{
                        width: "20%",
                        px: 1,
                        borderRight: "1px solid #ddd",
                        textAlign: "center",
                      }}
                    >
                      <Typography
                        variant="body2"
                        fontWeight="bold"
                      >
                        Unit
                      </Typography>
                    </Box>

                    <Box
                      sx={{
                        width: "20%",
                        px: 1,
                        textAlign: "right",
                      }}
                    >
                      <Typography
                        variant="body2"
                        fontWeight="bold"
                      >
                        Price
                      </Typography>
                    </Box>
                  </Box>

                  {filteredProducts.map((p, index) => (
                    <Box
                      key={p.ProductId}
                      onClick={() => {
                        const upd = [...details];
                        upd[activeLineIndex] = {
                          ...upd[activeLineIndex],
                          ProductId: p.ProductId,
                          ProductName: p.Name,
                          UnitPrice: Number(p.Price || 0),
                          Unit: p.Unit || "", //   Auto-fill unit
                          Packing: p.Packing || "", //   Auto-fill packing
                        };

                        setDetails(upd);
                        setProductDialogOpen(false);
                      }}
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        p: 1,
                        borderBottom: "1px solid #eee",
                        cursor: "pointer",
                        backgroundColor:
                          index === highlightIndex ? "#e3f2fd" : "transparent",
                      }}
                    >
                      <Box
                        sx={{
                          display: "flex",
                          width: "100%",
                          borderLeft: "1px solid #ddd",
                        }}
                      >
                        <Box
                          sx={{
                            width: "25%",
                            px: 1,
                            borderRight: "1px solid #ddd",
                          }}
                        >
                          <Typography variant="body2">{p.ProductId}</Typography>
                        </Box>

                        <Box
                          sx={{
                            width: "55%",
                            px: 1,
                            borderRight: "1px solid #ddd",
                            overflow: "hidden",
                          }}
                        >
                          <Tooltip
                            title={p.Name}
                            placement="top"
                            arrow
                          >
                            <Typography
                              variant="body2"
                              sx={{
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                maxWidth: "100%",
                              }}
                            >
                              {p.Name}
                            </Typography>
                          </Tooltip>
                        </Box>
                        <Box
                          sx={{
                            width: "20%",
                            px: 1,
                            borderRight: "1px solid #ddd",
                            textAlign: "center",
                          }}
                        >
                          <Typography variant="body2">{p.Unit}</Typography>
                        </Box>

                        <Box
                          sx={{
                            width: "20%",
                            px: 1,
                            textAlign: "right",
                          }}
                        >
                          <Typography variant="body2">
                            {p.Price?.toFixed(2)}
                          </Typography>
                        </Box>
                      </Box>
                    </Box>
                  ))}
                </Box>
              </>
            );
          })()}
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setProductDialogOpen(false)}>Cancel</Button>
        </DialogActions>
      </Dialog>
    </Layout>
  );
}
