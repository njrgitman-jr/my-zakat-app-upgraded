// client/src/pages/SettingsPage.jsx

import CircularProgress from "@mui/material/CircularProgress";
import React, { useEffect, useState } from "react";
import {
  Box,
  Typography,
  TextField,
  Grid,
  Button,
  Paper,
  MenuItem,
  Tabs,
  Tab,
  Divider,
  Switch,
  FormControlLabel,
  Avatar,
  Card,
  CardContent,
  Stack,
  Alert,
  Chip,
  Tooltip,
  IconButton,
} from "@mui/material";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import DeleteIcon from "@mui/icons-material/Delete";
import BusinessIcon from "@mui/icons-material/Business";
import EmailIcon from "@mui/icons-material/Email";
import PhoneIcon from "@mui/icons-material/Phone";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import GavelIcon from "@mui/icons-material/Gavel";
import ReceiptIcon from "@mui/icons-material/Receipt";
import SettingsIcon from "@mui/icons-material/Settings";
import VerifiedIcon from "@mui/icons-material/Verified";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import WarningIcon from "@mui/icons-material/Warning";

import axiosAuth from "../common/axiosAuth";
import SummaryApi from "../common/SummaryApi";
import { toast } from "react-toastify";

export default function SettingsPage() {
  const [form, setForm] = useState({
    enableAutoInvoice: true,
    enableAutoQuote: true,
    enableAutoPayment: true,
     ibanNumber: "",
  });

  const [tab, setTab] = useState(0);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [logoPreview, setLogoPreview] = useState(null);
  const [logoFile, setLogoFile] = useState(null);

  // ================= LOAD =================
  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await axiosAuth({
        url: SummaryApi.settings.get.url,
        method: SummaryApi.settings.get.method,
      });

      setForm(res.data || {});
      
      if (res.data?.logo) {
        setLogoPreview(res.data.logo);
      }
    } catch (err) {
      console.error("Failed to fetch settings:", err);
      toast.error("Failed to load settings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  // ================= CHANGE =================
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    let finalValue;

    if (type === "checkbox") {
      finalValue = checked;
    }
    else if (
      [
        "invoiceCounter",
        "quotationCounter",
        "paymentCounter",
        "returnInvoiceCounter",
      ].includes(name)
    ) {
      let num = parseInt(value);
      if (isNaN(num) || num < 1) num = 1;
      finalValue = num;
    }
    else {
      finalValue = value;
    }

    setForm({
      ...form,
      [name]: finalValue,
    });
  };

  // ================= LOGO UPLOAD =================
  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    
    if (!file) return;
    
    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Please upload a valid image file (JPEG, PNG, GIF, WEBP)');
      return;
    }
    
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Logo file size should be less than 2MB');
      return;
    }
    
    setLogoFile(file);
    
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result;
      setLogoPreview(base64String);
      setForm({ ...form, logo: base64String });
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveLogo = () => {
    setLogoPreview(null);
    setLogoFile(null);
    setForm({ ...form, logo: null });
  };

  // ================= SAVE =================
  const handleSave = async () => {
    if (saving) return;

    try {
      setSaving(true);

      await axiosAuth({
        url: SummaryApi.settings.update.url,
        method: SummaryApi.settings.update.method,
        data: form,
      });

      toast.success("Settings saved successfully");
    } catch (err) {
      console.error("SAVE ERROR:", err);
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "60vh" }}>
        <CircularProgress size={60} />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" fontWeight="bold" mb={3}>
        Company Settings
      </Typography>

      <Paper sx={{ p: 3 }}>
        <Tabs value={tab} onChange={(e, v) => setTab(v)} sx={{ mb: 2 }} variant="scrollable" scrollButtons="auto">
          <Tab icon={<BusinessIcon />} label="Company" />
          <Tab icon={<LocationOnIcon />} label="Address" />
          <Tab icon={<GavelIcon />} label="Legal" />
          <Tab icon={<VerifiedIcon />} label="ZATCA" />
          <Tab icon={<ReceiptIcon />} label="Documents" />
          <Tab icon={<SettingsIcon />} label="System" />
        </Tabs>

        <Divider sx={{ my: 2 }} />

        {/* ================= COMPANY SECTION ================= */}
        {tab === 0 && (
          <Box>
            {/* Header */}
            <Box sx={{ mb: 3 }}>
              <Typography variant="h6" fontWeight="bold" gutterBottom>
                Company Information
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Basic information about your company that appears on documents
              </Typography>
            </Box>

            <Grid container spacing={3}>
              {/* Logo Section */}
              <Grid item xs={12}>
                <Card sx={{ bgcolor: "#f5f5f5", mb: 2 }}>
                  <CardContent>
                    <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
                      Company Logo
                    </Typography>
                    <Stack direction="row" spacing={3} alignItems="center" flexWrap="wrap">
                      <Box sx={{ textAlign: "center" }}>
                        {logoPreview ? (
                          <Avatar
                            src={logoPreview}
                            sx={{ width: 120, height: 120, mb: 1, border: "2px solid #1976d2" }}
                            variant="rounded"
                          />
                        ) : (
                          <Avatar
                            sx={{ width: 120, height: 120, mb: 1, bgcolor: "#1976d2", fontSize: 48 }}
                            variant="rounded"
                          >
                            {form.companyName?.charAt(0) || "C"}
                          </Avatar>
                        )}
                        <Stack direction="row" spacing={1} justifyContent="center">
                          <Button variant="outlined" component="label" size="small" startIcon={<CloudUploadIcon />}>
                            Upload
                            <input hidden type="file" accept="image/*" onChange={handleLogoUpload} />
                          </Button>
                          {logoPreview && (
                            <Button variant="outlined" color="error" size="small" startIcon={<DeleteIcon />} onClick={handleRemoveLogo}>
                              Remove
                            </Button>
                          )}
                        </Stack>
                        <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: "block" }}>
                          Max size: 2MB. Formats: JPG, PNG, GIF
                        </Typography>
                      </Box>
                      <Box sx={{ flex: 1 }}>
                        <Alert severity="info" sx={{ mb: 1 }}>
                          This logo will appear on all your invoices, quotations, and official documents.
                        </Alert>
                        {logoPreview && (
                          <Chip icon={<CheckCircleIcon />} label="Logo uploaded" color="success" size="small" />
                        )}
                      </Box>
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Company Name"
                  name="companyName"
                  value={form.companyName || ""}
                  onChange={handleChange}
                  required
                  InputProps={{ startAdornment: <BusinessIcon sx={{ mr: 1, color: "action.active" }} /> }}
                />
              </Grid>

              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Email Address"
                  name="email"
                  type="email"
                  value={form.email || ""}
                  onChange={handleChange}
                  required
                  InputProps={{ startAdornment: <EmailIcon sx={{ mr: 1, color: "action.active" }} /> }}
                />
              </Grid>

              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Mobile Number"
                  name="mobileNumber"
                  value={form.mobileNumber || ""}
                  onChange={handleChange}
                  required
                  InputProps={{ startAdornment: <PhoneIcon sx={{ mr: 1, color: "action.active" }} /> }}
                />
              </Grid>
            </Grid>

            {/* Preview Section */}
            <Box sx={{ mt: 3, p: 2, bgcolor: "#f5f5f5", borderRadius: 1 }}>
              <Typography variant="subtitle2" fontWeight="bold" gutterBottom>
                Company Details Preview
              </Typography>
              <Stack direction="row" spacing={2} flexWrap="wrap">
                <Chip icon={<BusinessIcon />} label={form.companyName || "Company Name"} variant="outlined" />
                <Chip icon={<EmailIcon />} label={form.email || "email@example.com"} variant="outlined" />
                <Chip icon={<PhoneIcon />} label={form.mobileNumber || "+966XXXXXXXXX"} variant="outlined" />
              </Stack>
            </Box>
          </Box>
        )}

        {/* ================= ADDRESS SECTION ================= */}
        {tab === 1 && (
          <Box>
            <Box sx={{ mb: 3 }}>
              <Typography variant="h6" fontWeight="bold" gutterBottom>
                Address Information
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Your company's physical and postal address details
              </Typography>
            </Box>

            <Grid container spacing={2}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Full Address"
                  name="address"
                  value={form.address || ""}
                  onChange={handleChange}
                  multiline
                  rows={2}
                  InputProps={{ startAdornment: <LocationOnIcon sx={{ mr: 1, color: "action.active", mt: 1 }} /> }}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField fullWidth label="City" name="city" value={form.city || ""} onChange={handleChange} />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField fullWidth label="District" name="district" value={form.district || ""} onChange={handleChange} />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField fullWidth label="Street" name="street" value={form.street || ""} onChange={handleChange} />
              </Grid>
              <Grid item xs={6} md={3}>
                <TextField fullWidth label="Building Number" name="buildingNumber" value={form.buildingNumber || ""} onChange={handleChange} />
              </Grid>
              <Grid item xs={6} md={3}>
                <TextField fullWidth label="Additional Number" name="additionalNumber" value={form.additionalNumber || ""} onChange={handleChange} />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField fullWidth label="Postal Code" name="postalCode" value={form.postalCode || ""} onChange={handleChange} />
              </Grid>
            </Grid>

            {/* Preview Section */}
            <Box sx={{ mt: 3, p: 2, bgcolor: "#f5f5f5", borderRadius: 1 }}>
              <Typography variant="subtitle2" fontWeight="bold" gutterBottom>
                Address Preview
              </Typography>
              <Typography variant="body2">
                {form.address && `${form.address}, `}
                {form.buildingNumber && `Bldg ${form.buildingNumber}, `}
                {form.street && `${form.street}, `}
                {form.city && `${form.city}, `}
                {form.district && `${form.district}, `}
                {form.postalCode && `${form.postalCode}`}
                {!form.address && !form.city && "No address configured"}
              </Typography>
            </Box>
          </Box>
        )}

        {/* ================= LEGAL SECTION ================= */}
        {tab === 2 && (
          <Box>
            <Box sx={{ mb: 3 }}>
              <Typography variant="h6" fontWeight="bold" gutterBottom>
                Legal Information
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Official registration and tax identification numbers
              </Typography>
            </Box>

            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Commercial Registration (CR) Number"
                  name="crNumber"
                  value={form.crNumber || ""}
                  onChange={handleChange}
                  InputProps={{ startAdornment: <GavelIcon sx={{ mr: 1, color: "action.active" }} /> }}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Tax/VAT Number"
                  name="vatNumber"
                  value={form.vatNumber || ""}
                  onChange={handleChange}
                  InputProps={{ startAdornment: <VerifiedIcon sx={{ mr: 1, color: "action.active" }} /> }}
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="IBAN Number"
                  name="ibanNumber"
                  value={form.ibanNumber || ""}
                  onChange={handleChange}
                  placeholder="SA1234567890123456789012"
                  InputProps={{ startAdornment: <BusinessIcon sx={{ mr: 1, color: "action.active" }} /> }}
                  helperText="International Bank Account Number (20-24 characters)"
                />
              </Grid>
            </Grid>

            {/* Preview Section */}
                     <Box sx={{ mt: 3, p: 2, bgcolor: "#f5f5f5", borderRadius: 1 }}>
              <Typography variant="subtitle2" fontWeight="bold" gutterBottom>
                Legal Details Preview
              </Typography>
              <Stack direction="row" spacing={2} flexWrap="wrap">
                {form.crNumber && <Chip label={`CR: ${form.crNumber}`} variant="outlined" />}
                {form.vatNumber && <Chip label={`VAT: ${form.vatNumber}`} variant="outlined" />}
                {form.ibanNumber && <Chip label={`IBAN: ${form.ibanNumber}`} variant="outlined" color="primary" />}
                {!form.crNumber && !form.vatNumber && !form.ibanNumber && <Typography variant="body2" color="text.secondary">No legal information configured</Typography>}
              </Stack>
            </Box>
          </Box>
        )}

        {/* ================= ZATCA SECTION ================= */}
        {tab === 3 && (
          <Box>
            <Box sx={{ mb: 3 }}>
              <Typography variant="h6" fontWeight="bold" gutterBottom>
                ZATCA Compliance
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Zakat, Tax and Customs Authority (ZATCA) e-invoicing requirements
              </Typography>
            </Box>

            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <TextField
                  select
                  fullWidth
                  label="ZATCA Phase"
                  name="zatcaPhase"
                  value={form.zatcaPhase || ""}
                  onChange={handleChange}
                  InputProps={{ startAdornment: <VerifiedIcon sx={{ mr: 1, color: "action.active" }} /> }}
                >
                  <MenuItem value="المرحلة الاولي">
                    <Box display="flex" alignItems="center" gap={1}>
                      <span>Phase 1 (Simplified)</span>
                      <Chip label="Basic" size="small" variant="outlined" />
                    </Box>
                  </MenuItem>
                  <MenuItem value="المرحلة الثانية">
                    <Box display="flex" alignItems="center" gap={1}>
                      <span>Phase 2 (Standard)</span>
                      <Chip label="Full" size="small" color="primary" variant="outlined" />
                    </Box>
                  </MenuItem>
                </TextField>
              </Grid>

              <Grid item xs={12} md={6}>
                <TextField
                  select
                  fullWidth
                  label="Annual Revenue Range"
                  name="revenueRange"
                  value={form.revenueRange || ""}
                  onChange={handleChange}
                >
                  <MenuItem value="من صفر الى 350 ألف">0 - 350,000 SAR (Small Business)</MenuItem>
                  <MenuItem value="من 350 ألف الى 1 مليون">350,000 - 1,000,000 SAR (Medium Business)</MenuItem>
                  <MenuItem value="أكثر من 1 مليون">1,000,000+ SAR (Large Enterprise)</MenuItem>
                </TextField>
              </Grid>

              <Grid item xs={12}>
                <Card sx={{ bgcolor: "#f5f5f5" }}>
                  <CardContent>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={form.hasAccountingSystem || false}
                          onChange={handleChange}
                          name="hasAccountingSystem"
                        />
                      }
                      label="Integrated Accounting System"
                    />
                    <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>
                      Required for Phase 2 compliance. Indicates if you have an integrated electronic accounting system.
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>

            {/* Preview Section */}
            <Box sx={{ mt: 3, p: 2, bgcolor: "#f5f5f5", borderRadius: 1 }}>
              <Typography variant="subtitle2" fontWeight="bold" gutterBottom>
                ZATCA Compliance Status
              </Typography>
              <Stack direction="row" spacing={2} flexWrap="wrap" alignItems="center">
                <Chip 
                  icon={form.zatcaPhase ? <CheckCircleIcon /> : <WarningIcon />}
                  label={form.zatcaPhase || "Not Configured"} 
                  color={form.zatcaPhase ? "success" : "warning"}
                  variant="outlined"
                />
                {form.revenueRange && <Chip label={form.revenueRange} variant="outlined" />}
                {form.hasAccountingSystem && (
                  <Chip icon={<CheckCircleIcon />} label="Accounting System Integrated" color="info" variant="outlined" />
                )}
              </Stack>
            </Box>
          </Box>
        )}

        {/* ================= DOCUMENTS SECTION ================= */}
        {tab === 4 && (
          <Box>
            <Box sx={{ mb: 3 }}>
              <Typography variant="h6" fontWeight="bold" gutterBottom>
                Document Numbering Settings
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Configure how document numbers are generated for different transaction types
              </Typography>
            </Box>

            <Grid container spacing={2}>
              {[
                { title: "Invoice", enable: "enableAutoInvoice", prefix: "invoicePrefix", counter: "invoiceCounter", description: "Sales invoices and billing documents", icon: <ReceiptIcon /> },
                { title: "Quotation", enable: "enableAutoQuote", prefix: "quotationPrefix", counter: "quotationCounter", description: "Quotations and estimates", icon: <ReceiptIcon /> },
                { title: "Payment", enable: "enableAutoPayment", prefix: "paymentPrefix", counter: "paymentCounter", description: "Payment receipts and transactions", icon: <ReceiptIcon /> },
                { title: "Return Invoice", enable: null, prefix: "returnInvoicePrefix", counter: "returnInvoiceCounter", description: "Credit notes and return documents", icon: <ReceiptIcon /> },
              ].map((item) => (
                <Grid item xs={12} sm={6} md={3} key={item.title}>
                  <Paper sx={{ p: 2, height: "100%", display: "flex", flexDirection: "column" }}>
                    <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                      <Box display="flex" alignItems="center" gap={1}>
                        {item.icon}
                        <Typography variant="subtitle1" fontWeight="bold">{item.title}</Typography>
                      </Box>
                      {item.enable && (
                        <FormControlLabel
                          control={
                            <Switch
                              size="small"
                              checked={form[item.enable] || false}
                              name={item.enable}
                              onChange={handleChange}
                            />
                          }
                          label={form[item.enable] ? "Auto" : "Manual"}
                          sx={{ mr: 0 }}
                        />
                      )}
                    </Box>

                    <Typography variant="caption" color="text.secondary" sx={{ mb: 2 }}>
                      {item.description}
                    </Typography>

                    <Grid container spacing={1}>
                      <Grid item xs={7}>
                        <TextField
                          size="small"
                          fullWidth
                          label="Prefix"
                          name={item.prefix}
                          value={form[item.prefix] || ""}
                          onChange={handleChange}
                          disabled={item.enable ? !form[item.enable] : false}
                        />
                      </Grid>
                      <Grid item xs={5}>
                        <TextField
                          size="small"
                          type="number"
                          fullWidth
                          label="Next No"
                          name={item.counter}
                          value={form[item.counter] || 1}
                          onChange={handleChange}
                          disabled={item.enable && !form[item.enable]}
                          inputProps={{ min: 1 }}
                        />
                      </Grid>
                    </Grid>

                    <Box sx={{ mt: 2, pt: 1, borderTop: "1px solid #e0e0e0" }}>
                      <Typography variant="caption" color="textSecondary">
                        {item.title === "Return Invoice"
                          ? "✓ Return numbering is always automatic"
                          : form[item.enable]
                          ? "✓ Auto-numbering enabled"
                          : "✗ Manual numbering mode"}
                      </Typography>
                    </Box>
                  </Paper>
                </Grid>
              ))}
            </Grid>

            {/* Preview Section */}
            <Box sx={{ mt: 3, p: 2, bgcolor: "#f5f5f5", borderRadius: 1 }}>
              <Typography variant="subtitle2" fontWeight="bold" gutterBottom>
                Next Document Numbers Preview
              </Typography>
              <Stack direction="row" spacing={3} flexWrap="wrap">
                {form.enableAutoInvoice !== false && (
                  <Typography variant="body2">
                    Invoice: <strong>{form.invoicePrefix || "INV-"}{String(form.invoiceCounter || 1).padStart(5, '0')}</strong>
                  </Typography>
                )}
                {form.enableAutoQuote !== false && (
                  <Typography variant="body2">
                    Quotation: <strong>{form.quotationPrefix || "QUO-"}{String(form.quotationCounter || 1).padStart(5, '0')}</strong>
                  </Typography>
                )}
                {form.enableAutoPayment !== false && (
                  <Typography variant="body2">
                    Payment: <strong>{form.paymentPrefix || "PAY-"}{String(form.paymentCounter || 1).padStart(5, '0')}</strong>
                  </Typography>
                )}
                <Typography variant="body2">
                  Return: <strong>{form.returnInvoicePrefix || "RET-"}{String(form.returnInvoiceCounter || 1).padStart(5, '0')}</strong>
                </Typography>
              </Stack>
            </Box>
          </Box>
        )}

        {/* ================= SYSTEM SECTION ================= */}
        {tab === 5 && (
          <Box>
            <Box sx={{ mb: 3 }}>
              <Typography variant="h6" fontWeight="bold" gutterBottom>
                System Configuration
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Global system settings and module preferences
              </Typography>
            </Box>

            {/* Module Settings */}
            <Typography variant="subtitle1" fontWeight="bold" gutterBottom sx={{ mt: 2 }}>
              Module Settings
            </Typography>
            <Grid container spacing={2} sx={{ mb: 3 }}>
              <Grid item xs={12} md={4}>
                <Card>
                  <CardContent>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={form.enableInvoices || false}
                          name="enableInvoices"
                          onChange={handleChange}
                        />
                      }
                      label="Invoices Module"
                    />
                    <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>
                      Enable/disable invoice creation and management
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} md={4}>
                <Card>
                  <CardContent>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={form.enableQuotes || false}
                          name="enableQuotes"
                          onChange={handleChange}
                        />
                      }
                      label="Quotations Module"
                    />
                    <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>
                      Enable/disable quotation creation and management
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} md={4}>
                <Card>
                  <CardContent>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={form.enablePayments || false}
                          name="enablePayments"
                          onChange={handleChange}
                        />
                      }
                      label="Payments Module"
                    />
                    <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>
                      Enable/disable payment processing and tracking
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>

            <Divider sx={{ my: 2 }} />

            {/* General Settings */}
            <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
              General Settings
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="Default Currency"
                  name="defaultCurrency"
                  value={form.defaultCurrency || "SAR"}
                  onChange={handleChange}
                  InputProps={{ startAdornment: <span style={{ marginRight: 8 }}>﷼</span> }}
                />
              </Grid>

              <Grid item xs={12} md={4}>
                <TextField
                  select
                  fullWidth
                  label="Default Language"
                  name="defaultLanguage"
                  value={form.defaultLanguage || "en"}
                  onChange={handleChange}
                >
                  <MenuItem value="en">English (EN)</MenuItem>
                  <MenuItem value="ar">Arabic (AR)</MenuItem>
                </TextField>
              </Grid>

              <Grid item xs={12} md={4}>
                <TextField
                  type="number"
                  fullWidth
                  label="Payment Terms (days)"
                  name="defaultPaymentTermDays"
                  value={form.defaultPaymentTermDays || 30}
                  onChange={handleChange}
                  inputProps={{ min: 0 }}
                  helperText="Default payment due days for invoices"
                />
              </Grid>
            </Grid>

            {/* Preview Section */}
            <Box sx={{ mt: 3, p: 2, bgcolor: "#f5f5f5", borderRadius: 1 }}>
              <Typography variant="subtitle2" fontWeight="bold" gutterBottom>
                System Configuration Summary
              </Typography>
              <Stack direction="row" spacing={2} flexWrap="wrap">
                <Chip icon={form.enableInvoices ? <CheckCircleIcon /> : <WarningIcon />} 
                  label={`Invoices: ${form.enableInvoices ? "Enabled" : "Disabled"}`}
                  color={form.enableInvoices ? "success" : "default"} variant="outlined" />
                <Chip icon={form.enableQuotes ? <CheckCircleIcon /> : <WarningIcon />}
                  label={`Quotations: ${form.enableQuotes ? "Enabled" : "Disabled"}`}
                  color={form.enableQuotes ? "success" : "default"} variant="outlined" />
                <Chip icon={form.enablePayments ? <CheckCircleIcon /> : <WarningIcon />}
                  label={`Payments: ${form.enablePayments ? "Enabled" : "Disabled"}`}
                  color={form.enablePayments ? "success" : "default"} variant="outlined" />
                <Chip label={`Currency: ${form.defaultCurrency || "SAR"}`} variant="outlined" />
                <Chip label={`Language: ${form.defaultLanguage === "en" ? "English" : "Arabic"}`} variant="outlined" />
              </Stack>
            </Box>
          </Box>
        )}

        {/* Save Button */}
        <Box mt={4} display="flex" justifyContent="flex-end">
          <Button
            variant="contained"
            onClick={handleSave}
            disabled={saving}
            size="large"
            startIcon={saving ? <CircularProgress size={20} /> : null}
          >
            {saving ? "Saving..." : "Save All Settings"}
          </Button>
        </Box>
      </Paper>
    </Box>
  );
}
