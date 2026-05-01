//client/src/pages/InvoicePrintPage.jsx

import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import SummaryApi from "../common/SummaryApi";
import { formatPrice } from "../utils/numberFormat";
import axiosAuth from "../common/axiosAuth";

export default function InvoicePrintPage() {
  const { id } = useParams();

  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);

  function numberToWords(amount) {
    if (amount === null || amount === undefined || isNaN(amount)) return "";

    const ones = [
      "",
      "One",
      "Two",
      "Three",
      "Four",
      "Five",
      "Six",
      "Seven",
      "Eight",
      "Nine",
      "Ten",
      "Eleven",
      "Twelve",
      "Thirteen",
      "Fourteen",
      "Fifteen",
      "Sixteen",
      "Seventeen",
      "Eighteen",
      "Nineteen",
    ];

    const tens = [
      "",
      "",
      "Twenty",
      "Thirty",
      "Forty",
      "Fifty",
      "Sixty",
      "Seventy",
      "Eighty",
      "Ninety",
    ];

    const toWords = (num) => {
      if (num < 20) return ones[num];
      if (num < 100)
        return (
          tens[Math.floor(num / 10)] + (num % 10 ? " " + ones[num % 10] : "")
        );
      if (num < 1000)
        return (
          ones[Math.floor(num / 100)] +
          " Hundred" +
          (num % 100 ? " " + toWords(num % 100) : "")
        );
      if (num < 1000000)
        return (
          toWords(Math.floor(num / 1000)) +
          " Thousand" +
          (num % 1000 ? " " + toWords(num % 1000) : "")
        );
      return num;
    };

    const integerPart = Math.floor(amount);
    const decimalPart = Math.round((amount - integerPart) * 100);

    let words = toWords(integerPart) + " Rupees";
    if (decimalPart > 0) {
      words += " and " + toWords(decimalPart) + " Paise";
    }

    return words + " Only";
  }

  useEffect(() => {
    axiosAuth
      .get(SummaryApi.invoices.getById(id).url)
      .then((res) => setInvoice(res.data))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (invoice) {
      setTimeout(() => window.print(), 500);
    }
  }, [invoice]);

  if (loading) return null;
  if (!invoice) return <div>Invoice not found</div>;

  const subtotal = invoice.InvoiceDetails.reduce(
    (sum, l) => sum + l.Qty * l.UnitPrice,
    0
  );
  const discount = invoice.InvoiceDetails.reduce(
    (sum, l) => sum + Number(l.DiscountAmount),
    0
  );
  const netTotal = Number(subtotal) - Number(discount);

  return (
    <div style={{ padding: 40, fontFamily: "Arial" }}>
      {/* COMPANY HEADER */}
      <h1 style={{ textAlign: "center" }}>e-Invoice</h1>
      <hr />

      {/* INVOICE INFO */}
      <div style={{ marginBottom: 20 }}>
        <strong>Invoice #:</strong> {invoice.InvoiceId}
        <br />
        <strong>Receipt Id:</strong> {invoice.ReceiptId}
        <br />
        <strong>Created:</strong> {new Date(invoice.CreatedAt).toLocaleString()}
      </div>

      {/* CUSTOMER INFO */}
      <div style={{ marginBottom: 20 }}>
        <strong>Customer:</strong> {invoice.CustName}
        <br />
        <strong>Account:</strong> {invoice.CustAccount}
        <br />
        <strong>VAT No:</strong> {invoice.VATNo || "-"}
      </div>

      {/* DETAILS TABLE */}
      <table
        width="100%"
        border="1"
        cellPadding="6"
        style={{ borderCollapse: "collapse" }}
      >
        <thead>
          <tr>
            <th>#</th>
            <th>Product Id</th>
            <th>Product Name</th>
            <th>Qty</th>
            <th>Unit Price</th>
            <th>Discount</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {invoice.InvoiceDetails.map((l, i) => (
            <tr key={i}>
              <td align="center">{i + 1}</td>
              <td>{l.ProductId}</td>
              <td>{l.ProductName}</td>
              <td align="center">{l.Qty}</td>
              <td align="right">{formatPrice(l.UnitPrice)}</td>
              <td align="right">{formatPrice(l.DiscountAmount)}</td>
              <td align="right">
                {formatPrice(l.Qty * l.UnitPrice - l.DiscountAmount)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* TOTALS */}
    <div
  style={{
    display: "flex",
    alignItems: "center",
    fontSize: 16,
    fontWeight: "bold",
    marginTop: 20,
  }}
>
  <span
    style={{
      fontStyle: "italic",
      fontSize: 13,
      fontWeight: "normal",
      color: "#333",
      whiteSpace: "nowrap",
    }}
  >
    ({numberToWords(netTotal)})
  </span>

  <span
    style={{
      flexGrow: 1,
      borderBottom: "1px dotted #000",
      margin: "0 10px",
    }}
  ></span>

  <span>Net Total RS: {formatPrice(netTotal)}</span>
</div>


      <p style={{ marginTop: 40, textAlign: "center" }}>
        Thank you for your business
      </p>
    </div>
  );
}
