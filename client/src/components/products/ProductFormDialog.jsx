//client/src/components/products/ProductFormDialog.jsx
import {
  Dialog,
  DialogTitle,
  DialogContent,
  TextField,
  Stack,
  Button,
  DialogActions,
  Typography,
  CircularProgress,
  FormControlLabel,
  Switch,
} from "@mui/material";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import SummaryApi from "../../common/SummaryApi";
import { formatPrice, parsePrice } from "../../utils/numberFormat";
import axiosAuth from "../../common/axiosAuth";

const readOnlyFields = ["CreatedDate", "UpdatedDate"];

const fieldOrder = [
  "ProductId",
  "Name",
  "Description",
  "Unit",
  "Packing", //   added, right after Unit
  "Price",
  "IsActive",
  "CreatedDate",
  "UpdatedDate",
];

export default function ProductFormDialog({
  open,
  onClose,
  editData,
  onSaved,
}) {
  const { t } = useTranslation();

  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  // Initialize form (same pattern as CustomerFormDialog)
  useEffect(() => {
    if (editData) {
      setForm({
        ...editData,
        Packing: editData.Packing ?? "", // added 25/01
        Unit: editData.Unit ?? "", // added 25/1
        Price: formatPrice(editData.Price),
      });
    } else {
      setForm({
        ProductId: "",
        Name: "",
        Description: "",
        Unit: "", // <-- added 25/01
        Packing: "", //added 25/01
        Price: "",
        IsActive: true,
      });
    }
    setErrors({});
  }, [editData, open]);

  // Handle input change + live validation
  const handleChange = (e) => {
    const { name, value } = e.target;

    // PRICE — handled alone
    if (name === "Price") {
      let numericValue = value.replace(/[^0-9.]/g, "");

      const parts = numericValue.split(".");
      if (parts.length > 2) return;
      if (parts[1]?.length > 2) return;

      setForm((prev) => ({ ...prev, Price: numericValue }));

      setErrors((prev) => ({
        ...prev,
        Price: numericValue ? null : t("validation.required"),
      }));

      return;
    }

    // ALL OTHER FIELDS (same behavior, but with validation)
    setForm((prev) => ({ ...prev, [name]: value }));

    if (name === "Name") {
      setErrors((prev) => ({
        ...prev,
        Name: value.trim() ? null : t("validation.required"),
      }));
    }

    if (name === "Unit") {
      setErrors((prev) => ({
        ...prev,
        Unit: value.trim() ? null : t("validation.required"),
      }));
    }

    if (name === "ProductId") {
      setErrors((prev) => ({
        ...prev,
        ProductId: value.trim() ? null : t("validation.required"),
      }));
    }

    if (name === "Packing") {
      setErrors((prev) => ({
        ...prev,
        Packing: value.trim() ? null : t("validation.required"),
      }));
    }
  };

  const handlePriceBlur = () => {
    setForm((prev) => ({
      ...prev,
      Price: prev.Price ? parseFloat(parsePrice(prev.Price)).toFixed(2) : "",
    }));
  };

  // Validation check (same structure as customer)
  const isValid = () => {
    const newErrors = {};

    if (!form.Name || !form.Name.trim()) {
      newErrors.Name = t("validation.required");
    }
    if (!form.Unit || !form.Unit.trim()) {
      newErrors.Unit = t("validation.required");
    }
    if (!form.Packing || !form.Packing.trim()) {
      newErrors.Packing = t("validation.required");
    }

    if (!form.ProductId || !form.ProductId.trim()) {
      newErrors.ProductId = t("validation.required");
    }

    if (!form.Price) {
      newErrors.Price = t("validation.required");
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (saving) return;
    if (!isValid()) return;

    setSaving(true);
    try {
      const payload = {
        ...form,
        Price: parsePrice(form.Price),
      };

      if (editData) {
        await axiosAuth.put(
          SummaryApi.products.update(editData.ProductId).url,
          payload
        );
      } else {
        await axiosAuth.post(SummaryApi.products.create.url, payload);
      }

      onClose();
      onSaved?.();
    } finally {
      setSaving(false);
    }
  };

  // Disable save exactly like CustomerFormDialog
  const isSaveDisabled =
    saving ||
    !form.ProductId?.trim() || // <-- fixed 25/01 added
    !form.Name?.trim() ||
    !form.Unit?.trim() || // <-- 25/01 added
    !form.Packing?.trim() || //  SAME RULE AS UNIT
    !form.Price;

  return (
    <Dialog
      open={open}
      onClose={saving ? undefined : onClose}
      maxWidth="sm"
      fullWidth
    >
      <DialogTitle>
        <Typography variant="h6">
          {editData
            ? t("productForm.editTitle", { id: editData.ProductId })
            : t("productForm.addTitle")}
        </Typography>
      </DialogTitle>

      <DialogContent>
        <Stack
          spacing={2}
          mt={1}
        >
          {fieldOrder.map((key) => {
            if (!(key in form)) return null;

            if (key === "IsActive") {
              return (
                <FormControlLabel
                  key={key}
                  control={
                    <Switch
                      checked={Boolean(form.IsActive)}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          IsActive: e.target.checked,
                        }))
                      }
                      disabled={saving}
                    />
                  }
                  label={t("productForm.fields.IsActive")}
                />
              );
            }

            return (
              <TextField
                key={key}
                label={t(`productForm.fields.${key}`, key)}
                name={key}
                value={form[key] ?? ""}
                onChange={handleChange}
                onBlur={key === "Price" ? handlePriceBlur : undefined}
                size="small"
                fullWidth
                disabled={saving || (key === "ProductId" && !!editData)}
                required={[
                  "ProductId",
                  "Name",
                  "Unit",
                  "Packing",
                  "Price",
                ].includes(key)}
                error={Boolean(errors[key])}
                helperText={errors[key] || ""}
                InputProps={{
                  readOnly: readOnlyFields.includes(key),
                }}
                sx={{
                  backgroundColor: readOnlyFields.includes(key)
                    ? "#f5f5f5"
                    : "inherit",
                }}
              />
            );
          })}
        </Stack>
      </DialogContent>

      <DialogActions>
        <Button
          onClick={onClose}
          disabled={saving}
        >
          {t("common.cancel")}
        </Button>

        <Button
          variant="contained"
          onClick={handleSubmit}
          disabled={isSaveDisabled}
          startIcon={
            saving ? (
              <CircularProgress
                size={18}
                color="inherit"
              />
            ) : null
          }
        >
          {saving ? t("common.loading") : t("common.save")}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
