// client/src/pages/payments/PaymentListPage.jsx
import InputAdornment from "@mui/material/InputAdornment";
import IconButton from "@mui/material/IconButton";
import ClearIcon from "@mui/icons-material/Clear";
import { GridActionsCellItem } from "@mui/x-data-grid";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import React, { useEffect, useState } from "react";
import {
  Box,
  Typography,
  Paper,
  Grid,
  Button,
  Chip,
  CircularProgress,
  TextField,
} from "@mui/material";
import { DataGrid } from "@mui/x-data-grid";
import { useNavigate } from "react-router-dom";
import axiosAuth from "../../common/axiosAuth";

export default function PaymentListPage() {
  const navigate = useNavigate();

  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");

  // ================= FETCH (FIXED  ) =================
  const fetchPayments = async () => {
    try {
      setLoading(true);

      const res = await axiosAuth.get("/api/payments");

      //   FLATTEN DATA (VERY IMPORTANT)
      const formatted = (res.data || []).map((p) => ({
        ...p,
        CustomerName: p?.Customer?.CustName || "", //  FIX
      }));

      setPayments(formatted);
    } catch (err) {
      console.error("Error loading payments", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, []);

  // ================= SEARCH =================
  const filteredPayments = payments.filter((p) => {
    const text = (search || "").toLowerCase();
    const searchNumber = parseFloat(search);

    // Check if search is a valid number
    const matchAmount = !isNaN(searchNumber)
      ? Number(p?.Amount || 0) === searchNumber
      : false;

    return (
      (p?.PaymentNumber || "").toLowerCase().includes(text) ||
      (p?.Customer?.CustName || "").toLowerCase().includes(text) ||
      (p?.Status || "").toLowerCase().includes(text) ||
      matchAmount // numeric search
    );
  });

  // ================= TOTAL =================
  const totalAmount = filteredPayments.reduce(
    (sum, p) => sum + Number(p?.Amount || 0),
    0
  );

  // ================= COLUMNS =================
  const columns = [
    {
      field: "PaymentNumber",
      headerName: "Payment No",
      flex: 1,
      renderCell: (params) =>
        params?.row?.PaymentNumber || `PAY-${params?.row?.PaymentId}`,
    },
    {
      field: "CustomerName", //   NOW EXISTS
      headerName: "Customer",
      flex: 1.5,
    },
    {
      field: "PaymentDate",
      headerName: "Date",
      flex: 1,
      renderCell: (params) => {
        if (!params?.row?.PaymentDate) return "";

        const date = new Date(params.row.PaymentDate);
        return date.toLocaleDateString("en-GB"); //   FIX DATE
      },
    },
    {
      field: "Amount",
      headerName: "Amount",
      flex: 1,
      type: "number",
      renderCell: (params) => Number(params?.row?.Amount || 0).toFixed(2),
    },
    {
      field: "PaymentMethod",
      headerName: "Method",
      flex: 1,
      renderCell: (params) => {
        const method = params?.row?.PaymentMethod || "";

        const color =
          method === "Cash"
            ? "success"
            : method === "Bank Transfer"
            ? "primary"
            : method === "Cheque"
            ? "warning"
            : method === "Card"
            ? "secondary"
            : "default";

        return (
          <Chip
            label={method}
            color={color}
            size="small"
          />
        );
      },
    },
    {
      field: "Status",
      headerName: "Status",
      flex: 1,
      renderCell: (params) => (
        <Chip
          label={params?.row?.Status || ""}
          color={
            params?.row?.Status === "Posted"
              ? "success"
              : params?.row?.Status === "Draft"
              ? "warning"
              : params?.row?.Status === "Reversed"
              ? "error"
              : "default"
          }
          size="small"
        />
      ),
    },
    // ADD THIS AT THE END
    {
      field: "actions",
      type: "actions",
      headerName: "",
      width: 60,
      cellClassName: "actions-cell", //   ensures hover works
      getActions: (params) => [
        <GridActionsCellItem
          label="View"
          onClick={() => navigate(`/payments/${params.row.PaymentId}`)}
          showInMenu
        />,
      ],
    },
  ];

  return (
    <Box p={3}>
      {/* HEADER */}
      <Grid
        container
        justifyContent="space-between"
        mb={2}
      >
        <Typography
          variant="h5"
          fontWeight={600}
        >
          Payments
        </Typography>

        <Button
          variant="contained"
          onClick={() => navigate("/payments/create")}
        >
          + New Payment
        </Button>
      </Grid>

      {/* SEARCH */}
      {/* SEARCH */}
      <TextField
        fullWidth
        placeholder="Search Payment / Customer / Status..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        sx={{ mb: 2 }}
        InputProps={{
          endAdornment: search && (
            <InputAdornment position="end">
              <IconButton onClick={() => setSearch("")}>
                <ClearIcon />
              </IconButton>
            </InputAdornment>
          ),
        }}
      />

      {/* SUMMARY */}
      <Grid
        container
        spacing={2}
        mb={2}
      >
        <Grid size={3}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="body2">Total Payments</Typography>
            <Typography variant="h6">{filteredPayments.length}</Typography>
          </Paper>
        </Grid>

        <Grid size={3}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="body2">Total Amount</Typography>
            <Typography variant="h6">{totalAmount.toFixed(2)}</Typography>
          </Paper>
        </Grid>
      </Grid>

      {/* GRID */}
      <Paper sx={{ height: 500 }}>
        {loading ? (
          <Box
            textAlign="center"
            p={3}
          >
            <CircularProgress />
          </Box>
        ) : (
          <DataGrid
            rows={filteredPayments}
            columns={columns}
            getRowId={(row) => row?.PaymentId}
            initialState={{
              pagination: { paginationModel: { pageSize: 10 } },
            }}
            pageSizeOptions={[10, 20, 50]}
            disableRowSelectionOnClick
            onRowClick={(params) =>
              navigate(`/payments/${params?.row?.PaymentId}`)
            }
            sx={{
              cursor: "pointer",

              "& .MuiDataGrid-row.reversed-row": {
                backgroundColor: "#fdecea", // light red
              },

              "& .actions-cell": {
                opacity: 0,
                transition: "opacity 0.2s",
              },
              "& .MuiDataGrid-row:hover .actions-cell": {
                opacity: 1,
              },
            }}
            getRowClassName={(params) =>
              params?.row?.Status === "Reversed" ? "reversed-row" : ""
            }
          />
        )}
      </Paper>
    </Box>
  );
}
