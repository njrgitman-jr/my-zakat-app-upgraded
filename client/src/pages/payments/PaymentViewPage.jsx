//client/src/pages/payments/PaymentViewPage.jsx

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import React, { useEffect, useState, useRef } from "react";
import {
  Box,
  Typography,
  Paper,
  Grid,
  Chip,
  Divider,
  CircularProgress,
  Button,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
} from "@mui/material";
import { useParams, useNavigate } from "react-router-dom";
import axiosAuth from "../../common/axiosAuth";

export default function PaymentViewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const printRef = useRef();

  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(false);

  // Fetch payment
  const fetchPayment = async () => {
    try {
      setLoading(true);
      const res = await axiosAuth.get(`/api/payments/${id}`);
      setPayment(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayment();
  }, [id]);

  // Print receipt handler
  const handlePrint = () => {
    if (!printRef.current) return;
    const printContents = printRef.current.innerHTML;
    const newWin = window.open("", "_blank");
    newWin.document.write(`
      <html>
        <head>
          <title>Payment Receipt</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; color: #333; }
            h2 { text-align: center; margin-bottom: 20px; }
            .header { display: flex; justify-content: space-between; margin-bottom: 20px; }
            .info-grid { display: flex; flex-wrap: wrap; margin-bottom: 20px; }
            .info-item { width: 50%; margin-bottom: 10px; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            th, td { border: 1px solid #000; padding: 8px; text-align: left; }
            th { background-color: #f0f0f0; }
            .section-title { margin-top: 20px; margin-bottom: 10px; font-weight: bold; font-size: 1.1rem; }
            .attachments a { display: block; margin-bottom: 5px; color: blue; text-decoration: underline; }
          </style>
        </head>
        <body>${printContents}</body>
      </html>
    `);
    newWin.document.close();
    newWin.focus();
    newWin.print();
    newWin.close();
  };

  if (loading)
    return (
      <Box
        p={3}
        textAlign="center"
      >
        <CircularProgress />
      </Box>
    );
  if (!payment)
    return (
      <Box p={3}>
        <Typography>Payment not found</Typography>
      </Box>
    );

  return (
    <Box p={3}>
      {/* Header Buttons */}
      <Box
        mb={2}
        sx={{ display: "flex", justifyContent: "flex-end", gap: 1 }}
      >
        {/* Back */}
        <Button
          variant="outlined"
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate("/payments")}
        >
          Back
        </Button>

        {/* 🔴 POST PAYMENT (DRAFT → POSTED) */}
        {payment?.Status === "Draft" && (
          <Button
            variant="contained"
            color="success"
            onClick={async () => {
              const confirmPost = window.confirm(
                "Are you sure you want to post this payment?"
              );
              if (!confirmPost) return;

              try {
                await axiosAuth.post(`/api/payments/${payment.PaymentId}/post`);
                alert("Payment posted successfully");

                // Refresh payment
                fetchPayment();
              } catch (err) {
                console.error(err);
                alert("Failed to post payment");
              }
            }}
          >
            Post Payment
          </Button>
        )}

        {/* 🔁 Reverse Button */}
        {payment?.Status === "Posted" && !payment?.ReversedPaymentId && (
          <Button
            variant="contained"
            color="error"
            onClick={async () => {
              const confirmReverse = window.confirm(
                "Are you sure you want to reverse this payment?"
              );
              if (!confirmReverse) return;

              try {
                await axiosAuth.post(
                  `/api/payments/${payment.PaymentId}/reverse`
                );

                alert("Payment reversed successfully");

                // 🔄 reload payment
                fetchPayment();
              } catch (err) {
                console.error(err);
                alert("Failed to reverse payment");
              }
            }}
          >
            Reverse Payment
          </Button>
        )}

        {/* Print */}
        <Button
          variant="contained"
          onClick={handlePrint}
        >
          Print Receipt
        </Button>
      </Box>

      {/* ===== NORMAL PAYMENT VIEW ===== */}
      <Grid
        container
        justifyContent="space-between"
        mb={2}
      >
        <Typography
          variant="h5"
          fontWeight={600}
        >
          Payment Details
        </Typography>
      </Grid>

      <Paper sx={{ p: 3, mb: 2 }}>
        <Grid
          container
          spacing={3}
        >
          {/* LEFT SIDE */}
          <Grid
            item
            xs={12}
            md={6}
          >
            <Typography variant="subtitle2">Payment Info</Typography>
            <Divider sx={{ mb: 1 }} />

            {payment?.ReversedPaymentId && (
              <Chip
                label="Reversal Entry"
                color="error"
                size="small"
                sx={{ mt: 1 }}
              />
            )}
            <Typography>
              <strong>Payment No:</strong>{" "}
              {payment.PaymentNumber || `PAY-${payment.PaymentId}`}
            </Typography>

            <Typography>
              <strong>Date:</strong>{" "}
              {new Date(payment.PaymentDate).toLocaleDateString("en-GB")}
            </Typography>

            <Typography>
              <strong>Status:</strong>{" "}
              <Chip
                label={payment.Status}
                size="small"
                color={payment.Status === "Posted" ? "success" : "default"}
              />
            </Typography>

            <Typography>
              <strong>Method:</strong> {payment.PaymentMethod}
            </Typography>
          </Grid>

          {/* RIGHT SIDE */}
          <Grid
            item
            xs={12}
            md={6}
          >
            <Typography variant="subtitle2">Customer Info</Typography>
            <Divider sx={{ mb: 1 }} />

            <Typography>
              <strong>Customer:</strong> {payment?.Customer?.CustName}
            </Typography>

            <Typography>
              <strong>Total Amount:</strong> {Number(payment.Amount).toFixed(2)}
            </Typography>

            {payment.BankName && (
              <Typography>
                <strong>Bank:</strong> {payment.BankName}
              </Typography>
            )}

            {payment.ChequeNumber && (
              <Typography>
                <strong>Cheque No:</strong> {payment.ChequeNumber}
              </Typography>
            )}

            {payment.ReferenceNo && (
              <Typography>
                <strong>Reference:</strong> {payment.ReferenceNo}
              </Typography>
            )}

            {payment.Notes && (
              <Typography>
                <strong>Notes:</strong> {payment.Notes}
              </Typography>
            )}
          </Grid>
        </Grid>
      </Paper>

      {/* Allocations */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography
          variant="h6"
          mb={1}
        >
          Allocations
        </Typography>
        <Divider sx={{ mb: 2 }} />

        {payment.PaymentDetails?.length === 0 ? (
          <Typography>No allocations</Typography>
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Receipt #</TableCell>
                <TableCell>Date</TableCell>
                <TableCell>Total</TableCell>
                <TableCell>Paid</TableCell>
                <TableCell>Balance</TableCell>
                <TableCell>Applied</TableCell>
                <TableCell>Status</TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {payment.PaymentDetails.map((d, i) => (
                <TableRow key={i}>
                  <TableCell>{d?.InvoiceHeader?.ReceiptId || "-"}</TableCell>

                  <TableCell>
                    {d?.InvoiceHeader?.InvoiceDate
                      ? new Date(
                          d.InvoiceHeader.InvoiceDate
                        ).toLocaleDateString("en-GB")
                      : "-"}
                  </TableCell>

                  <TableCell>
                    {Number(d?.InvoiceHeader?.TotalAmount || 0).toFixed(2)}
                  </TableCell>

                  <TableCell>
                    {Number(d?.InvoiceHeader?.PaidAmount || 0).toFixed(2)}
                  </TableCell>

                  <TableCell>
                    {Number(d?.InvoiceHeader?.BalanceAmount || 0).toFixed(2)}
                  </TableCell>

                  <TableCell>
                    <strong>{Number(d.AppliedAmount).toFixed(2)}</strong>
                  </TableCell>

                  <TableCell>
                    <Chip
                      label={d?.InvoiceHeader?.PaymentStatus || "-"}
                      size="small"
                      color={
                        d?.InvoiceHeader?.PaymentStatus === "Paid"
                          ? "success"
                          : d?.InvoiceHeader?.PaymentStatus === "Partial"
                          ? "warning"
                          : "default"
                      }
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Paper>

      {/* Attachments */}
      <Paper sx={{ p: 2 }}>
        <Typography
          variant="h6"
          mb={1}
        >
          Attachments
        </Typography>
        <Divider sx={{ mb: 2 }} />
        {payment.Attachments?.length === 0 ? (
          <Typography>No attachments</Typography>
        ) : (
          payment.Attachments.map((file, i) => (
            <Box
              key={i}
              mb={1}
            >
              <a
                href={file.FileData}
                download={file.FileName}
                target="_blank"
                rel="noreferrer"
              >
                {file.FileName}
              </a>
            </Box>
          ))
        )}
      </Paper>

      {/* ===== HIDDEN PRINT RECEIPT CONTENT ===== */}
      <Box
        ref={printRef}
        sx={{ display: "none" }}
      >
        <Typography
          variant="h2"
          align="center"
          mb={2}
        >
          Payment Receipt
        </Typography>
        <Box className="header">
          <Box>
            <Typography>
              <strong>Payment No:</strong>{" "}
              {payment.PaymentNumber || `PAY-${payment.PaymentId}`}
            </Typography>
            <Typography>
              <strong>Date:</strong>{" "}
              {new Date(payment.PaymentDate).toLocaleDateString("en-GB")}
            </Typography>
          </Box>
          <Box>
            <Typography>
              <strong>Customer:</strong> {payment?.Customer?.CustName}
            </Typography>
            <Typography>
              <strong>Method:</strong> {payment.PaymentMethod}
            </Typography>
            <Typography>
              <strong>Status:</strong> {payment.Status}
            </Typography>
          </Box>
        </Box>
        <Divider />
        {payment.BankName && (
          <Typography>
            <strong>Bank:</strong> {payment.BankName}
          </Typography>
        )}
        {payment.ChequeNumber && (
          <Typography>
            <strong>Cheque No:</strong> {payment.ChequeNumber}
          </Typography>
        )}
        {payment.ReferenceNo && (
          <Typography>
            <strong>Reference:</strong> {payment.ReferenceNo}
          </Typography>
        )}
        <Typography>
          <strong>Amount:</strong> {Number(payment.Amount).toFixed(2)}
        </Typography>
        <Typography className="section-title">Allocations</Typography>
        <Table>
          <TableHead>
            <TableRow>
              <th>Receipt #</th>
              <th>Date</th>
              <th>Total</th>
              <th>Paid</th>
              <th>Balance</th>
              <th>Applied</th>
              <th>Status</th>
            </TableRow>
          </TableHead>

          <TableBody>
            {payment.PaymentDetails?.map((d, i) => (
              <TableRow key={i}>
                <td>{d?.InvoiceHeader?.ReceiptId || "-"}</td>

                <td>
                  {d?.InvoiceHeader?.InvoiceDate
                    ? new Date(d.InvoiceHeader.InvoiceDate).toLocaleDateString(
                        "en-GB"
                      )
                    : "-"}
                </td>

                <td>{Number(d?.InvoiceHeader?.TotalAmount || 0).toFixed(2)}</td>
                <td>{Number(d?.InvoiceHeader?.PaidAmount || 0).toFixed(2)}</td>
                <td>
                  {Number(d?.InvoiceHeader?.BalanceAmount || 0).toFixed(2)}
                </td>

                <td>{Number(d.AppliedAmount).toFixed(2)}</td>

                <td>{d?.InvoiceHeader?.PaymentStatus || "-"}</td>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {/* {payment.Attachments?.length > 0 && (
          <>
            <Typography className="section-title">Attachments</Typography>
            {payment.Attachments.map((file, i) => (
              <Typography key={i}><a href={file.FileData} target="_blank" rel="noreferrer">{file.FileName}</a></Typography>
            ))}
          </>
        )} */}
        <Divider sx={{ mt: 2 }} />
        <Typography
          align="center"
          sx={{ mt: 2 }}
        >
          Thank you for your payment.
        </Typography>
      </Box>
    </Box>
  );
}
