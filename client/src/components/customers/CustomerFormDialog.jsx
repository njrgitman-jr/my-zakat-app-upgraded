//client/src/components/customers/CustomerFormDialog.jsx


import {
  Dialog,
  DialogTitle,
  DialogContent,
  TextField,
  Stack,
  Button,
  DialogActions,
  Typography,
  CircularProgress
} from "@mui/material";
import { useEffect, useState } from "react";
import axiosAuth from "../../common/axiosAuth"; // adjust path relative to file

import { useTranslation } from "react-i18next";
import SummaryApi from "../../common/SummaryApi";

// Fields that should be read-only
const readOnlyFields = ["CreatedDate", "UpdatedDate"];

// Fixed field order
const fieldOrder = [
  "CustName",
  "CustAccount",
  "VATNo",
  "CRNo",
  "City",
  "Region",
  "Street",
  "PostalCode",
  "BuildingNo",
  "AdditionNo",
  "Phone",
  "ContactName",
  "CreatedDate",
  "UpdatedDate"
];

export default function CustomerFormDialog({
  open,
  onClose,
  editData,
  onSaved
}) {
  const { t } = useTranslation();

  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  // Initialize form
  useEffect(() => {
    if (editData) {
      setForm({ ...editData });
    } else {
      setForm({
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
        ContactName: ""
      });
    }
    setErrors({});
  }, [editData, open]);

  // Handle input change
const handleChange = (e) => {
  const { name, value } = e.target;

  // Only allow digits for VATNo
  const newValue = name === "VATNo" ? value.replace(/\D/g, "") : value;

  setForm((prev) => ({ ...prev, [name]: newValue }));

  // live validation for required fields
  if (["CustName", "CustAccount", "VATNo", "CRNo"].includes(name)) {
    let error = null;

    if (!newValue.trim()) {
      error = t("validation.required");
    } else if (name === "VATNo" && newValue.length !== 15) {
      error = "VAT number must be exactly 15 digits";
    }

    setErrors((prev) => ({
      ...prev,
      [name]: error
    }));
  }
};



  // Validation check
 const isValid = () => {
  const newErrors = {};
  ["CustName", "CustAccount", "VATNo", "CRNo"].forEach((field) => {
    if (!form[field] || !form[field].trim()) {
      newErrors[field] = t("validation.required");
    }
  });

  setErrors(newErrors);
  return Object.keys(newErrors).length === 0;
};


  const handleSubmit = async () => {
    if (saving) return;
    if (!isValid()) return;

    setSaving(true);
    try {
      if (editData) {
        await axiosAuth.put(
          SummaryApi.customers.update(editData.CustomerId).url,
          form
        );
      } else {
        await axiosAuth.post(
          SummaryApi.customers.create.url,
          form
        );
      }

      onClose();
      if (onSaved) onSaved();
    } catch (err) {
      console.error("Save failed:", err);
    } finally {
      setSaving(false);
    }
  };

  // disable save if invalid or saving
const isSaveDisabled =
  saving ||
  !form.CustName?.trim() ||
  !form.CustAccount?.trim() ||
  !form.VATNo?.trim() ||
  !form.CRNo?.trim();


  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Typography variant="h6">
          {editData
            ? `${t("customerForm.editTitle")} (ID: ${editData.CustomerId})`
            : t("customerForm.addTitle")}
        </Typography>
      </DialogTitle>

      <DialogContent>
        <Stack spacing={2} mt={1}>
          {fieldOrder.map((key) => {
            if (!(key in form)) return null;

            return (
              <TextField
                key={key}
                label={t(`customerForm.fields.${key}`)}
                name={key}
                value={form[key] || ""}
                onChange={handleChange}
                size="small"
                fullWidth
                disabled={saving}
                required={["CustName", "CustAccount", "VATNo", "CRNo"].includes(key)}

                error={Boolean(errors[key])}
                helperText={errors[key] || ""}
                InputProps={{
                  readOnly: readOnlyFields.includes(key)
                }}
                sx={{
                  backgroundColor: readOnlyFields.includes(key)
                    ? "#f5f5f5"
                    : "inherit"
                }}
              />
            );
          })}
        </Stack>
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          {t("customerForm.cancel")}
        </Button>

        <Button
          variant="contained"
          onClick={handleSubmit}
          disabled={isSaveDisabled}
          startIcon={
            saving ? <CircularProgress size={18} color="inherit" /> : null
          }
        >
          {saving ? t("common.loading") : t("customerForm.save")}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

