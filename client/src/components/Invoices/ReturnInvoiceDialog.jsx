//client/src/components/invoices/ReturnInvoiceDialog.jsx

import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  CircularProgress,
  Box,
  Divider,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
} from "@mui/material";



import SummaryApi from "../../common/SummaryApi";
import axiosAuth from "../../common/axiosAuth";

const ReturnInvoiceDialog = ({ open, onClose, invoiceId }) => {
  const calculateTotals = () => {
    if (!Array.isArray(data?.InvoiceDetails)) {
      return {
        subtotal: 0,
        vat: 0,
        netTotal: 0,
      };
    }

    const subtotal = data.InvoiceDetails.reduce(
      (sum, item) => sum + Number(item.Qty) * Number(item.UnitPrice),
      0
    );

    const vat = subtotal * 0.15;
    const netTotal = subtotal + vat;

    return {
      subtotal,
      vat,
      netTotal,
    };
  };

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!invoiceId) return;

    const loadData = async () => {
      setLoading(true);
      try {
        const res = await axiosAuth.get(
          SummaryApi.invoices.getReturnById(invoiceId).url
        );

        setData(res.data);
      } catch (err) {
        console.error("Failed to load return invoice:", err);
        setData(null);
      } finally {
        setLoading(false);
      }
    };

    if (open) loadData();
  }, [invoiceId, open]);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
    >
      <DialogTitle>Return Invoice Details (Summary)</DialogTitle>
      <DialogContent dividers>
        {loading ? (
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              py: 4,
            }}
          >
            <CircularProgress />
            <Typography sx={{ mt: 2 }}>
              Contacting server...Loading data
            </Typography>
          </Box>
        ) : !data ? (
          <Typography>No data available</Typography>
        ) : (
          <>
            <Typography
              variant="subtitle1"
              fontWeight="bold"
            >
              #{data.ReceiptId}/{data.InvoiceId}
            </Typography>
            <Typography variant="body2">
              Invoice Date:{" "}
              {new Date(data.InvoiceDate).toLocaleDateString("en-GB")}
            </Typography>
            <Typography variant="body2">Customer: {data.CustName}</Typography>

            <Divider sx={{ my: 2 }} />

            <Typography
              variant="subtitle2"
              fontWeight="bold"
              gutterBottom
            >
              Returned Items
            </Typography>

            <Table size="small">
              <TableHead>
                <TableRow sx={{ backgroundColor: "#f5f5f5" }}>
                  <TableCell sx={{ fontWeight: "bold" }}>Product</TableCell>
                  <TableCell
                    align="right"
                    sx={{ fontWeight: "bold" }}
                  >
                    Qty
                  </TableCell>
                  <TableCell
                    align="right"
                    sx={{ fontWeight: "bold" }}
                  >
                    Unit Price
                  </TableCell>
                  <TableCell
                    align="right"
                    sx={{ fontWeight: "bold" }}
                  >
                    Line Total
                  </TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {Array.isArray(data.InvoiceDetails) &&
                data.InvoiceDetails.length > 0 ? (
                  data.InvoiceDetails.map((item, idx) => {
                    const total = Number(item.Qty) * Number(item.UnitPrice);

                    return (
                      <TableRow
                        key={idx}
                        hover
                      >
                        <TableCell>{item.ProductName}</TableCell>
                        <TableCell align="right">{item.Qty}</TableCell>
                        <TableCell align="right">
                          {Number(item.UnitPrice).toFixed(2)}
                        </TableCell>
                        <TableCell
                          align="right"
                          sx={{ fontWeight: "bold" }}
                        >
                          {total.toFixed(2)}
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      align="center"
                    >
                      No items returned
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
            <Divider sx={{ my: 2 }} />

            {(() => {
              const { subtotal, vat, netTotal } = calculateTotals();

              return (
                <Box
                  sx={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "flex-end",
                    gap: 0.5,
                  }}
                >
                  <Box
                    sx={{
                      display: "flex",
                      width: 250,
                      justifyContent: "space-between",
                    }}
                  >
                    <Typography variant="body2">Subtotal:</Typography>
                    <Typography variant="body2">
                      -{subtotal.toFixed(2)}
                    </Typography>
                  </Box>

                  <Box
                    sx={{
                      display: "flex",
                      width: 250,
                      justifyContent: "space-between",
                    }}
                  >
                    <Typography variant="body2">VAT @ 15%:</Typography>
                    <Typography variant="body2">-{vat.toFixed(2)}</Typography>
                  </Box>

                  <Divider sx={{ my: 0.5, width: 250 }} />

                  <Box
                    sx={{
                      display: "flex",
                      width: 250,
                      justifyContent: "space-between",
                    }}
                  >
                    <Typography fontWeight="bold">
                      Total RS (Return):
                    </Typography>
                    {/* ﷼ */}

                    <Typography fontWeight="bold">
                      -{netTotal.toFixed(2)}
                    </Typography>
                  </Box>
                </Box>
              );
            })()}
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button
          onClick={onClose}
          variant="contained"
          color="primary"
        >
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ReturnInvoiceDialog;
