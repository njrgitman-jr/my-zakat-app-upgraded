//client/src/pages/payments/PaymentCreatePage.jsx
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  TextField,
  MenuItem,
  Paper,
  Grid,
  Button,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
} from "@mui/material";

import axiosAuth from "../../common/axiosAuth";
import SummaryApi from "../../common/SummaryApi";

export default function PaymentCreatePage() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [allocations, setAllocations] = useState({});

  //   CUSTOMER DIALOG STATE
  const [customerDialogOpen, setCustomerDialogOpen] = useState(false);
  const [customerSearch, setCustomerSearch] = useState("");
  const [highlightIndex, setHighlightIndex] = useState(0);
  const customerSearchRef = useRef(null);

  const [form, setForm] = useState({
    customer: "",
    paymentDate: new Date().toISOString().substring(0, 10),
    method: "Cash",
    amount: "",

    //   dynamic fields
    bankName: "",
    chequeNumber: "",
    reference: "",

    notes: "",
    attachments: [],
  });
  const [errors, setErrors] = useState({});
  // ================= LOAD CUSTOMERS =================
  useEffect(() => {
    const loadCustomers = async () => {
      try {
        const res = await axiosAuth.get(SummaryApi.customers.getAll.url);
        const mapped = res.data.map((c) => ({
          CustomerId: c.CustomerId ?? c.id ?? 0,
          CustomerName: c.CustName ?? "Unnamed Customer", //   fixed
        }));
        setCustomers(mapped);
      } catch (error) {
        console.error("Failed to load customers", error);
        setCustomers([]);
      }
    };
    loadCustomers();
  }, []);

  // ================= AUTO FOCUS SEARCH =================
  useEffect(() => {
    if (customerDialogOpen) {
      setTimeout(() => customerSearchRef.current?.focus(), 0);
    }
  }, [customerDialogOpen]);

  // ================= CUSTOMER SELECT =================
  const handleCustomerSelect = async (customerId) => {
    setForm({ ...form, customer: customerId });
    setCustomerDialogOpen(false);
    setAllocations({});
    setInvoices([]);

    if (customerId) {
      try {
        const res = await axiosAuth.get(
          `/api/payments/customer/${customerId}/unpaid`
        );
        setInvoices(res.data || []);
      } catch (error) {
        console.error("Failed to load invoices", error);
        setInvoices([]);
      }
    }
  };

  // ================= NORMAL CHANGE =================
  const handleChange = (field) => (e) => {
    const value = e.target.value;

    if (field === "method") {
      //   reset dynamic fields when method changes
      setForm({
        ...form,
        method: value,
        bankName: "",
        chequeNumber: "",
        reference: "",
      });
      return;
    }

    setForm({ ...form, [field]: value });
  };

  const handleFileUpload = (e) => {
    const files = Array.from(e.target.files);

    files.forEach((file) => {
      // 🔥 SIZE CHECK HERE
      if (file.size > 5 * 1024 * 1024) {
        alert("File too large (max 5MB)");
        return;
      }

      const reader = new FileReader();

      reader.onload = () => {
        setForm((prev) => ({
          ...prev,
          attachments: [
            ...prev.attachments,
            {
              name: file.name,
              type: file.type,
              base64: reader.result.split(",")[1], //   CLEAN BASE64
            },
          ],
        }));
      };

      reader.readAsDataURL(file);
    });
  };

  const handleRemoveAttachment = (index) => {
    setForm((prev) => ({
      ...prev,
      attachments: prev.attachments.filter((_, i) => i !== index),
    }));
  };

  // ================= AUTO ALLOCATION =================
  useEffect(() => {
    const payment = Number(form.amount) || 0;
    if (!payment || invoices.length === 0) {
      setAllocations({});
      return;
    }

    let remaining = payment;
    const auto = {};
    invoices.forEach((inv) => {
      if (remaining <= 0) return;
      const applied = Math.min(inv.Balance, remaining);
      auto[inv.InvoiceId] = applied;
      remaining -= applied;
    });
    setAllocations(auto);
  }, [form.amount, invoices]);

  // ================= MANUAL ALLOCATION =================
  const handleAllocation = (invoiceId, value) => {
    const amount = Math.max(0, Number(value) || 0);
    const inv = invoices.find((i) => i.InvoiceId === invoiceId);
    if (!inv) return;
    const safeAmount = Math.min(amount, inv.Balance);

    setAllocations({ ...allocations, [invoiceId]: safeAmount });
  };

  // ================= CALCULATIONS =================
  const totalAllocated = Object.values(allocations).reduce(
    (sum, v) => sum + v,
    0
  );
  const paymentAmount = Number(form.amount) || 0;
  const remainingAmount = paymentAmount - totalAllocated;

  const validateForm = () => {
    const e = {};

    if (!form.customer) e.customer = "Customer required";
    if (!form.amount || Number(form.amount) <= 0)
      e.amount = "Valid amount required";

    if (form.method === "Cheque") {
      if (!form.bankName) e.bankName = "Bank required";
      if (!form.chequeNumber) e.chequeNumber = "Cheque number required";
    }

    if (form.method === "Bank Transfer") {
      if (!form.bankName) e.bankName = "Bank required";
    }

    if (form.method === "Card") {
      if (!form.reference) e.reference = "Reference required";
    }

    if (remainingAmount !== 0) {
      e.allocation = "Payment must be fully allocated";
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  };
  // ================= SAVE =================
  const handleSave = async () => {
    if (!validateForm()) return;

    const allocationArray = Object.entries(allocations)
      .filter(([_, amt]) => amt > 0)
      .map(([InvoiceId, AppliedAmount]) => ({
        InvoiceId: Number(InvoiceId),
        AppliedAmount,
      }));

    const payload = {
      CustomerId: form.customer,
      PaymentDate: form.paymentDate,
      Amount: paymentAmount,
      PaymentMethod: form.method,
      attachments: form.attachments,

      //   send all (backend will decide)
      BankName: form.bankName,
      ChequeNumber: form.chequeNumber,
      ReferenceNo: form.reference,

      Notes: form.notes,
      allocations: allocationArray,
    };

    try {
      const res = await axiosAuth.post("/api/payments", payload);
      //   SHOW SUCCESS TOAST
      // ✅ Show backend message (Draft or Posted)
      toast.success(res.data.message);

      // 🔥 REDIRECT AFTER SHORT DELAY
      setTimeout(() => {
        navigate("/payments");
      }, 1200);

      // Optional: reset form

      setForm({
        customer: "",
        paymentDate: new Date().toISOString().substring(0, 10),
        method: "Cash",
        amount: "",

        bankName: "",
        chequeNumber: "",
        reference: "",

        notes: "",
        attachments: [],
      });

      setInvoices([]);
      setAllocations({});
    } catch (error) {
      console.error("Failed to save payment", error);

      toast.error(error.response?.data?.message || "Failed to post payment");
    }
  };

  // ================= UI =================
  return (
    <Box p={3}>
      <Typography
        variant="h5"
        fontWeight={700}
        mb={3}
      >
        Create Payment
      </Typography>

      <Paper
        sx={{ p: 3 }}
        elevation={2}
      >
        <Grid
          container
          spacing={2}
        >
          {/* CUSTOMER FIELD */}
          <Grid
            item
            xs={12}
            md={6}
          >
            <TextField
              fullWidth
              label="Customer"
              error={!!errors.customer}
              helperText={errors.customer}
              value={
                customers.find((c) => c.CustomerId === form.customer)
                  ?.CustomerName || ""
              }
              placeholder="Select Customer"
              InputProps={{ readOnly: true }}
              onClick={() => {
                setCustomerDialogOpen(true);
                setCustomerSearch("");
                setHighlightIndex(0);
              }}
            />
          </Grid>

          {/* PAYMENT DATE */}
          <Grid
            item
            xs={12}
            md={6}
          >
            <TextField
              fullWidth
              type="date"
              label="Payment Date"
              InputLabelProps={{ shrink: true }}
              value={form.paymentDate}
              onChange={handleChange("paymentDate")}
            />
          </Grid>

          {/* PAYMENT METHOD */}
          <Grid
            item
            xs={12}
            md={6}
          >
            <TextField
              select
              fullWidth
              label="Payment Method"
              value={form.method}
              onChange={handleChange("method")}
            >
              <MenuItem value="Cash">Cash</MenuItem>
              <MenuItem value="Bank Transfer">Bank Transfer</MenuItem>
              <MenuItem value="Cheque">Cheque</MenuItem>
              <MenuItem value="Card">Card</MenuItem>
            </TextField>
          </Grid>

          {/* PAYMENT AMOUNT */}
          <Grid
            item
            xs={12}
            md={6}
          >
            <TextField
              fullWidth
              label="Payment Amount"
              type="number"
              value={form.amount}
              onChange={handleChange("amount")}
            />
          </Grid>

          {/* ================= DYNAMIC PAYMENT FIELDS ================= */}

          {/* CHEQUE */}
          {form.method === "Cheque" && (
            <>
              <Grid
                item
                xs={12}
                md={6}
              >
                <TextField
                  fullWidth
                  label="Bank Name"
                  value={form.bankName}
                  onChange={handleChange("bankName")}
                  error={!!errors.bankName}
                  helperText={errors.bankName}
                />
              </Grid>

              <Grid
                item
                xs={12}
                md={6}
              >
                <TextField
                  fullWidth
                  label="Cheque Number"
                  value={form.chequeNumber}
                  onChange={handleChange("chequeNumber")}
                  error={!!errors.chequeNumber}
                  helperText={errors.chequeNumber}
                />
              </Grid>
            </>
          )}

          {/* BANK TRANSFER */}
          {form.method === "Bank Transfer" && (
            <Grid
              item
              xs={12}
            >
              <TextField
                fullWidth
                label="Bank Name"
                value={form.bankName}
                onChange={handleChange("bankName")}
                error={!!errors.bankName}
                helperText={errors.bankName}
              />
            </Grid>
          )}

          {/* CARD */}
          {form.method === "Card" && (
            <Grid
              item
              xs={12}
            >
              <TextField
                fullWidth
                label="Reference Number"
                value={form.reference}
                onChange={handleChange("reference")}
                error={!!errors.reference}
                helperText={errors.reference}
              />
            </Grid>
          )}

          {/* NOTES */}
          <Grid
            item
            xs={12}
          >
            <TextField
              fullWidth
              label="Notes"
              multiline
              rows={2}
              value={form.notes}
              onChange={handleChange("notes")}
            />
          </Grid>
          {/* ATTACHMENT */}
          <Grid
            item
            xs={12}
          >
            <Button
              variant="outlined"
              component="label"
            >
              Upload Attachment (PDF / Image)
              <input
                type="file"
                hidden
                multiple
                accept="application/pdf,image/*"
                onChange={handleFileUpload}
              />
            </Button>

            {form.attachments.length > 0 && (
              <Box mt={1}>
                {form.attachments.map((f, i) => (
                  <Box
                    key={i}
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      border: "1px solid #ddd",
                      borderRadius: 1,
                      p: 1,
                      mb: 1,
                    }}
                  >
                    <Typography variant="body2">{f.name}</Typography>

                    <Button
                      color="error"
                      size="small"
                      onClick={() => handleRemoveAttachment(i)}
                    >
                      Remove
                    </Button>
                  </Box>
                ))}
              </Box>
            )}
          </Grid>
        </Grid>
      </Paper>

      {/* ================= ALLOCATION GRID ================= */}
      {form.customer && (
        <Paper
          sx={{ p: 3, mt: 3 }}
          elevation={2}
        >
          <Typography
            variant="h6"
            mb={2}
          >
            {customers.find((c) => c.CustomerId === form.customer)
              ?.CustomerName || "Customer"}{" "}
            - Outstanding Invoices
          </Typography>

          {invoices.length === 0 ? (
            <Typography sx={{ p: 2 }}>
              No outstanding balance for this customer.
            </Typography>
          ) : (
            <>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Invoice #</TableCell>
                    <TableCell>Date</TableCell>
                    <TableCell align="right">Balance</TableCell>
                    <TableCell align="right">Allocated</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {invoices.map((inv) => (
                    <TableRow key={inv.InvoiceId}>
                      <TableCell>{inv.InvoiceNumber}</TableCell>
                      <TableCell>{inv.InvoiceDate}</TableCell>
                      <TableCell align="right">
                        {Number(inv.Balance).toFixed(2)}
                      </TableCell>
                      <TableCell align="right">
                        <TextField
                          type="number"
                          size="small"
                          value={allocations[inv.InvoiceId] || ""}
                          onChange={(e) =>
                            handleAllocation(inv.InvoiceId, e.target.value)
                          }
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <Divider sx={{ my: 2 }} />

              <>
                <Typography>
                  Payment: <b>{paymentAmount.toFixed(2)}</b> | Allocated:{" "}
                  <b>{totalAllocated.toFixed(2)}</b> | Remaining:{" "}
                  <b>{remainingAmount.toFixed(2)}</b>
                </Typography>

                {errors.allocation && (
                  <Typography
                    color="error"
                    mt={1}
                  >
                    {errors.allocation}
                  </Typography>
                )}
              </>
            </>
          )}
        </Paper>
      )}

      {/* SAVE BUTTON */}
      <Box
        mt={3}
        sx={{
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
        }}
      >
        <Button
          variant="contained"
          size="large"
          onClick={handleSave}
          disabled={!form.customer || !form.amount || remainingAmount !== 0}
        >
          Save Payment
        </Button>

        <Button
          variant="outlined"
          size="large"
          sx={{ ml: 2 }} // 🔥 spacing
          onClick={() => navigate("/payments")}
        >
          Cancel
        </Button>
      </Box>

      {/* CUSTOMER DIALOG */}
      <Dialog
        open={customerDialogOpen}
        onClose={() => setCustomerDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Select Customer</DialogTitle>
        <DialogContent>
          {(() => {
            const normalized = customers.map((c, i) => ({
              CustomerId: c.CustomerId ?? c.id ?? i,
              CustomerName: c.CustomerName ?? c.name ?? "Unnamed Customer",
            }));

            const filtered = normalized.filter((c) =>
              c.CustomerName.toLowerCase().includes(
                customerSearch.toLowerCase()
              )
            );

            return (
              <>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Search customer..."
                  value={customerSearch}
                  inputRef={customerSearchRef}
                  onChange={(e) => {
                    setCustomerSearch(e.target.value);
                    setHighlightIndex(0);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      setHighlightIndex((prev) =>
                        Math.min(prev + 1, filtered.length - 1)
                      );
                    }
                    if (e.key === "ArrowUp") {
                      e.preventDefault();
                      setHighlightIndex((prev) => Math.max(prev - 0, 0));
                    }
                    if (e.key === "Enter") {
                      e.preventDefault();
                      const selected = filtered[highlightIndex];
                      if (!selected) return;
                      handleCustomerSelect(selected.CustomerId);
                    }
                    if (e.key === "Escape") {
                      setCustomerDialogOpen(false);
                    }
                  }}
                  sx={{ mb: 2 }}
                />

                <Box sx={{ maxHeight: 300, overflowY: "auto" }}>
                  {filtered.length === 0 ? (
                    <Typography sx={{ p: 1 }}>No customers found</Typography>
                  ) : (
                    filtered.map((c, index) => (
                      <Box
                        key={c.CustomerId}
                        onClick={() => handleCustomerSelect(c.CustomerId)}
                        sx={{
                          p: 1,
                          borderBottom: "1px solid #eee",
                          cursor: "pointer",
                          backgroundColor:
                            index === highlightIndex
                              ? "#e3f2fd"
                              : "transparent",
                        }}
                      >
                        <Typography>{c.CustomerName}</Typography>
                      </Box>
                    ))
                  )}
                </Box>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>
    </Box>
  );
}
