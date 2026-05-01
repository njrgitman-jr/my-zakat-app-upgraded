// client/src/pages/CustomerPage.jsx
import { exportToExcel } from "../utils/exportExcel";
import { exportToCsv } from "../utils/exportCsv";

import { useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import Layout from "../components/Layout";
import {
  Button,
  Box,
  TextField,
  InputAdornment,
  IconButton,
  Typography,
  Menu,
  MenuItem,
  Checkbox,
  FormControlLabel,
} from "@mui/material";

import SearchIcon from "@mui/icons-material/Search";
import ClearIcon from "@mui/icons-material/Clear";
import CustomerTable from "../components/customers/CustomerTable";
import CustomerFormDialog from "../components/customers/CustomerFormDialog";

export default function CustomerPage() {
  const tableRef = useRef();
  const { t } = useTranslation();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editData, setEditData] = useState(null);
  const [searchText, setSearchText] = useState("");

  const [visibleColumns, setVisibleColumns] = useState([]);
  const [exportAnchorEl, setExportAnchorEl] = useState(null);
  const [columnsAnchorEl, setColumnsAnchorEl] = useState(null);

  const columnsOpen = Boolean(columnsAnchorEl);
  const exportOpen = Boolean(exportAnchorEl);

  const handleAdd = () => {
    setEditData(null);
    setDialogOpen(true);
  };

  const handleEdit = (row) => {
    setEditData(row);
    setDialogOpen(true);
  };

  const handleSaved = () => {
    if (tableRef.current) tableRef.current.loadData();
  };

  const getExportData = () => {
    if (!tableRef.current) return [];
    const { rows, visibleColumns } = tableRef.current;
    return rows.map((row) => {
      const filteredRow = {};
      visibleColumns.forEach((col) => (filteredRow[col] = row[col]));
      return filteredRow;
    });
  };

  return (
    <Layout>
      <Box sx={{ p: 3 }}>
        {/* TITLE + SEARCH + BUTTONS (CRM style like ProductPage) */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            mb: 2,
            gap: 2,
          }}
        >
          {/* Page Title */}
          <Typography variant="h5">{t("customer.title", "Customers")}</Typography>

          {/* Toolbar: Search + Add + Export + Columns */}
          <Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>
            {/* <TextField
              size="small"
              placeholder={t("customer.searchPlaceholder")}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              sx={{ width: 280, "& .MuiInputBase-root": { fontSize: 13 } }}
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
            /> */}

            {/* Add Customer */}
            <Button
              variant="contained"
              color="primary"
              size="medium"
              onClick={handleAdd}
              sx={{ textTransform: "none", fontWeight: 500 }}
            >
              {t("customer.addButton")}
            </Button>

            {/* Export */}
            {/* <Button
              variant="outlined"
              size="small"
              onClick={(e) => setExportAnchorEl(e.currentTarget)}
              sx={{ textTransform: "none", fontSize: 13 }}
            >
              Export
            </Button> */}

            {/* Columns  suspended cuz changed view to cards*/}
            {/* <Button
              variant="outlined"
              size="small"
              onClick={(e) => {
                setColumnsAnchorEl(e.currentTarget);
                if (tableRef.current) {
                  setVisibleColumns([...tableRef.current.visibleColumns]);
                }
              }}
              sx={{ textTransform: "none", fontSize: 13 }}
            >
              ⚙ Columns
            </Button> */}

            {/* Export Menu */}
            <Menu
              anchorEl={exportAnchorEl}
              open={exportOpen}
              onClose={() => setExportAnchorEl(null)}
            >
              <MenuItem
                onClick={() => {
                  exportToCsv(getExportData(), "customers");
                  setExportAnchorEl(null);
                }}
              >
                Export CSV
              </MenuItem>
              <MenuItem
                onClick={() => {
                  exportToExcel(getExportData(), "customers");
                  setExportAnchorEl(null);
                }}
              >
                Export Excel
              </MenuItem>
            </Menu>

            {/* Columns Menu */}
            <Menu
              anchorEl={columnsAnchorEl}
              open={columnsOpen}
              onClose={() => setColumnsAnchorEl(null)}
            >
              {tableRef.current?.ALL_COLUMNS?.map((col) => (
                <MenuItem key={col}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={visibleColumns.includes(col)}
                        onChange={(e) => {
                          const next = e.target.checked
                            ? [...visibleColumns, col]
                            : visibleColumns.filter((v) => v !== col);

                          setVisibleColumns(next);
                          tableRef.current.setVisibleColumns(next);
                        }}
                      />
                    }
                    label={col}
                  />
                </MenuItem>
              ))}
            </Menu>
          </Box>
        </Box>

        {/* Customer Table */}
        <CustomerTable
          ref={tableRef}
          onEdit={handleEdit}
          searchText={searchText}
        />

        {/* Customer Form Dialog */}
        <CustomerFormDialog
          open={dialogOpen}
          editData={editData}
          onClose={() => setDialogOpen(false)}
          onSaved={handleSaved}
        />
      </Box>
    </Layout>
  );
}