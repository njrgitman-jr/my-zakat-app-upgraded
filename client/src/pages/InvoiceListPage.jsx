// client/src/pages/InvoiceListPage.jsx
import { useRef, useState } from "react";
import { Box, Typography, TextField, Button } from "@mui/material";
import { useNavigate } from "react-router-dom";
import InvoiceTable from "../components/Invoices/InvoiceTable";

export default function InvoiceListPage() {
  const navigate = useNavigate();
  const tableRef = useRef();
  const [searchText, setSearchText] = useState("");

  const handleAddInvoice = () => navigate("/invoice");

  const handleView = (invoice) => {
    navigate(`/invoice-view/${invoice.InvoiceId}`);
  };
  const handleEdit = (invoice) => navigate(`/invoice/${invoice.InvoiceId}`);

  return (
    <Box sx={{ p: 3 }}>
      {/* 🔹 TITLE + SEARCH + BUTTON (SAME LINE) */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          mb: 2,
          gap: 2,
        }}
      >
        <Typography variant="h5">Invoices</Typography>

        <Box sx={{ display: "flex", gap: 2, alignItems: "center" }}>
          <TextField
            label="Search"
            size="small"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            sx={{ width: 300 }}
          />

          <Button
            variant="contained"
            onClick={handleAddInvoice}
          >
            New Invoice
          </Button>
        </Box>
      </Box>

      <InvoiceTable
        ref={tableRef}
        searchText={searchText}
        onEdit={handleEdit}
        onView={handleView}
      />
    </Box>
  );
}
