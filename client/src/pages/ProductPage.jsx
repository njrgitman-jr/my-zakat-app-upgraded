// client/src/pages/ProductPage.jsx
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import Layout from "../components/Layout";
import {
  Button,
  Box,
  TextField,
  InputAdornment,
  IconButton,
  Typography,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import ClearIcon from "@mui/icons-material/Clear";
import ProductTable from "../components/products/ProductTable";
import ProductFormDialog from "../components/products/ProductFormDialog";

export default function ProductPage() {
  const { t } = useTranslation();

  const [open, setOpen] = useState(false);
  const [editData, setEditData] = useState(null);
  const [searchText, setSearchText] = useState("");
  const tableRef = useRef();

  return (
    <Layout>
      {/* Outer padding to match InvoicePage spacing */}
      <Box sx={{ p: 3 }}>
        {/* 🔹 TITLE + SEARCH + BUTTON (SAME AS INVOICE PAGE) */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            mb: 2,
            gap: 2,
          }}
        >
          <Typography variant="h5">
            {t("product.title", "Products")}
          </Typography>

          <Box sx={{ display: "flex", gap: 2, alignItems: "center" }}>
            {/* <TextField
              size="small"
              placeholder={t("product.searchPlaceholder")}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              sx={{ width: 300 }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" />
                  </InputAdornment>
                ),
                endAdornment: searchText ? (
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      onClick={() => setSearchText("")}
                    >
                      <ClearIcon fontSize="small" />
                    </IconButton>
                  </InputAdornment>
                ) : null,
              }}
            /> */}

            <Button
              variant="contained"
              onClick={() => {
                setEditData(null);
                setOpen(true);
              }}
            >
              {t("product.addButton")}
            </Button>
          </Box>
        </Box>

        {/* TABLE */}
        <ProductTable
          ref={tableRef}
          searchText={searchText}
          onEdit={(row) => {
            setEditData(row);
            setOpen(true);
          }}
        />

        {/* DIALOG */}
        <ProductFormDialog
          open={open}
          editData={editData}
          onClose={() => setOpen(false)}
          onSaved={() => tableRef.current.loadData()}
        />
      </Box>
    </Layout>
  );
}
