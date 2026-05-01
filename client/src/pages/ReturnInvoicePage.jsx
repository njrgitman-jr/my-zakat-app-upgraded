//client/src/pages/ReturnInvoicePage.jsx

import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import SummaryApi from "../common/SummaryApi";
import { Box, Typography, Divider, CircularProgress } from "@mui/material";
import axiosAuth from "../common/axiosAuth";

const ReturnInvoicePage = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axiosAuth.get(SummaryApi.invoices.getReturnById(id).url);
        console.log("API RESPONSE:", res.data);
        setData(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  if (loading) return <CircularProgress />;

  if (!data || !data.InvoiceId) {
    return <Typography>No data</Typography>;
  }

  return (
    <Box p={3}>
      <Typography
        variant="h6"
        gutterBottom
      >
        Return Invoice #{data.ReceiptId}/{data.InvoiceId}
      </Typography>

      <Typography variant="body2">
        Date: {new Date(data.InvoiceDate).toLocaleDateString("en-GB")}
      </Typography>

      <Typography variant="body2">Customer: {data.CustName}</Typography>

      <Divider sx={{ my: 2 }} />

      <Typography
        variant="subtitle1"
        gutterBottom
      >
        Returned Items
      </Typography>

      {Array.isArray(data.InvoiceDetails) &&
        data.InvoiceDetails.map((line, i) => (
          <Box
            key={i}
            sx={{ mb: 1 }}
          >
            <Typography variant="body2">
              {line.ProductName} — Qty: {line.Qty} — Price: {line.UnitPrice}
            </Typography>
          </Box>
        ))}
    </Box>
  );
};

export default ReturnInvoicePage;
