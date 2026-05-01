//client/src/pages/InvoicePrintPage2.jsx

import { QRCodeCanvas } from "qrcode.react";

import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import SummaryApi from "../common/SummaryApi";
import { formatPrice } from "../utils/numberFormat";
import axiosAuth from "../common/axiosAuth";

export default function InvoicePrintPage2() {
  const { id } = useParams();
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  // ADD COMPANY SETTINGS STATE HERE
  const [companySettings, setCompanySettings] = useState({
    companyName: "",
    address: "",
    mobileNumber: "",
    email: "",
    logo: "",
    crNumber: "",
    vatNumber: "",
     ibanNumber: ""
  });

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
  // ADD FETCH COMPANY SETTINGS FUNCTION HERE
  const fetchCompanySettings = async () => {
    try {
      const res = await axiosAuth.get("/api/settings");
      if (res.data) {
        setCompanySettings({
          companyName: res.data.companyName || "",
          address: res.data.address || "",
          mobileNumber: res.data.mobileNumber || "",
          email: res.data.email || "",
          logo: res.data.logo || "",
          crNumber: res.data.crNumber || "",
          vatNumber: res.data.vatNumber || "",
           ibanNumber: res.data.ibanNumber || ""
        });
      }
    } catch (err) {
      console.error("Failed to fetch company settings:", err);
    }
  };
  useEffect(() => {
    axiosAuth
      .get(SummaryApi.invoices.getById(id).url)
      .then((res) => setInvoice(res.data))
      .finally(() => setLoading(false));
    // ADD THIS LINE TO FETCH COMPANY SETTINGS
    fetchCompanySettings();
  }, [id]);

  useEffect(() => {
    if (invoice) {
      setTimeout(() => window.print(), 500);
    }
  }, [invoice]);

  if (loading)
    return (
      <div
        style={{
          height: "100vh",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          flexDirection: "column",
          fontFamily: "Arial",
        }}
      >
        <div
          style={{
            width: 60,
            height: 60,
            border: "6px solid #eee",
            borderTop: "6px solid #000",
            borderRadius: "50%",
            animation: "spin 1s linear infinite",
          }}
        />
        <div style={{ marginTop: 15 }}>Loading Invoice...</div>

        <style>
          {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}
        </style>
      </div>
    );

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

  const th = {
    border: "1px solid #000",
    padding: 6,
    background: "#f2f2f2",
    textAlign: "center",
  };

  const td = {
    border: "1px solid #000",
    padding: 6,
  };

  const tdCenter = {
    border: "1px solid #000",
    padding: 6,
    textAlign: "center",
  };

  const tdRight = {
    border: "1px solid #000",
    padding: 6,
    textAlign: "right",
  };
  const formatNumber = (value) =>
    Number(value || 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  // ==============================
  // ZATCA PHASE 1 QR GENERATOR
  // ==============================

  const toTLV = (tag, value) => {
    const encoder = new TextEncoder();
    const valueBytes = encoder.encode(value);
    const length = valueBytes.length;

    const tlv = new Uint8Array(2 + length);
    tlv[0] = tag;
    tlv[1] = length;
    tlv.set(valueBytes, 2);

    return tlv;
  };

  const generateZatcaQR = (
    sellerName,
    vatNumber,
    invoiceDate,
    totalAmount,
    vatAmount
  ) => {
    const tlvArray = [
      ...toTLV(1, sellerName),
      ...toTLV(2, vatNumber),
      ...toTLV(3, invoiceDate),
      ...toTLV(4, totalAmount),
      ...toTLV(5, vatAmount),
    ];

    const bytes = new Uint8Array(tlvArray);

    let binary = "";
    bytes.forEach((b) => (binary += String.fromCharCode(b)));

    return btoa(binary);
  };

  // ==============================
  // QR VALUES (MUST MATCH TOTALS)
  // ==============================

  const details = invoice?.InvoiceDetails || [];

  const grossSubtotal = details.reduce(
    (sum, item) => sum + Number(item.Qty || 0) * Number(item.UnitPrice || 0),
    0
  );

  const totalDiscount = details.reduce(
    (sum, item) => sum + Number(item.DiscountAmount || 0),
    0
  );

  const totalDiscountSubtotal = grossSubtotal - totalDiscount;

  const vatAmount = totalDiscountSubtotal * 0.15;

  const grandTotal = totalDiscountSubtotal + vatAmount;

  // REPLACE HARDCODED WITH COMPANY SETTINGS
  const sellerName = companySettings.companyName || "Your Company Name";
  const vatNumber = companySettings.vatNumber || "123456789012345";

  const invoiceDateISO = new Date(invoice?.InvoiceDate).toISOString();

  const qrValue = generateZatcaQR(
    sellerName,
    vatNumber,
    invoiceDateISO,
    grandTotal.toFixed(2),
    vatAmount.toFixed(2)
  );

  return (
    <div
      style={{
        padding: "20px",
        fontFamily: "Arial",
        color: "#000",
      }}
    >
      {/* ===== TITLE + LOGO FIXED ===== */}
      {/* ===== LOGO + VAT INVOICE FIXED ===== */}
      <div
        style={{
          display: "flex",
          alignItems: "center", // aligns logo and text vertically
          width: "100%",
          marginBottom: 20,
        }}
      >
        {/* LOGO LEFT */}
        <div style={{ flex: "0 0 250px", marginRight: 20 }}>
          {companySettings.logo ? (
            <img
              src={companySettings.logo}
              alt="Company Logo"
              style={{
                height: "100px",
                width: "auto",
                objectFit: "contain",
                display: "block",
              }}
            />
          ) : (
            <div
              style={{
                height: "100px",
                width: "120px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "1px dashed #ccc",
              }}
            >
              <span style={{ fontSize: "12px", color: "#999" }}>Logo</span>
            </div>
          )}
        </div>

        {/* CENTER TITLE */}
        <div style={{ flex: 1, textAlign: "center", paddingRight: 40 }}>
          <div style={{ fontWeight: "bold", fontSize: 28 }}>VAT INVOICE</div>
          <div style={{ fontSize: 16, marginTop: 4 }}>
            VAT REG. No: {companySettings.vatNumber || "314104014200003"}
          </div>
        </div>

        {/* ===== ZATCA QR CODE ===== */}
        {/* RIGHT QR CODE */}
        <div style={{ flex: "0 0 180px", textAlign: "right" }}>
          <QRCodeCanvas
            value={qrValue}
            size={110}
            level="M"
          />
        </div>
      </div>
      {/* ===== COMPANY INFO ===== */}
      <div
        style={{
          width: "100%",
          marginTop: 10,
          marginBottom: 0,
          paddingBottom: 0,
          fontWeight: "bold",
          fontSize: 13,
          textAlign: "center",
        }}
      >
        {/* REPLACE HARDCODED WITH COMPANY NAME FROM SETTINGS */}
        {companySettings.companyName || "COMPANY INFO"}
      </div>
      {/* ===== HEADER TABLE ===== */}
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          marginTop: 20,
          fontSize: 12,
        }}
      >
        <tbody>
          <tr>
            <td style={{ width: "50%", verticalAlign: "top" }}>
              {/* REPLACE HARDCODED WITH COMPANY SETTINGS */}
              <div>{companySettings.companyName || "Company Name"}</div>
              <div>{companySettings.address || "Address"}</div>
              <div>{companySettings.mobileNumber || "Phone"}</div>
              <div>{companySettings.email || "Email"}</div>
              {companySettings.ibanNumber && (
                <div>
                  <strong>IBAN:</strong> {companySettings.ibanNumber}
                </div>
              )}
            </td>

            <td style={{ width: "50%", verticalAlign: "top" }}>
              <table style={{ width: "100%", fontSize: 12 }}>
                <tbody>
                  <tr>
                    {/* LEFT: INVOICE INFO */}
                    <td style={{ width: "50%", verticalAlign: "top" }}>
                      <table style={{ width: "100%" }}>
                        <tbody>
                          <tr>
                            <td>
                              <b>Invoice No.</b>
                            </td>
                            <td>{invoice?.ReceiptId}</td>
                          </tr>

                          <tr>
                            <td>
                              <b>Date</b>
                            </td>
                            <td>
                              {invoice?.InvoiceDate &&
                                new Date(
                                  invoice.InvoiceDate
                                ).toLocaleDateString("en-GB")}
                            </td>
                          </tr>

                          <tr>
                            <td>
                              <b>Customer ID</b>
                            </td>
                            <td>{invoice?.CustomerId}</td>
                          </tr>
                        </tbody>
                      </table>
                    </td>

                    {/* RIGHT: BANK DETAILS */}
                                     {/* RIGHT: BANK DETAILS */}
                    <td
                      style={{
                        width: "50%",
                        verticalAlign: "top",
                        paddingLeft: 15,
                      }}
                    >
                      <div style={{ fontWeight: "bold", marginBottom: 6 }}>
                        Bank Details
                      </div>
                      <div>{companySettings.companyName || "Bank Name"}</div>
                      <div style={{ fontWeight: "bold" }}>Account No</div>
                      <div>{companySettings.ibanNumber ? companySettings.ibanNumber.slice(-10) : "1234567890"}</div>
                      <div style={{ fontWeight: "bold" }}>IBAN</div>
                      <div>{companySettings.ibanNumber || "SA1234567890123456789012"}</div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </td>
          </tr>
        </tbody>
      </table>
      <div
        style={{
          fontWeight: "bold",
          fontSize: 14,
          marginBottom: 0,
          paddingBottom: 0,
          textAlign: "center",
        }}
      >
        Customer and delivery Info
      </div>

      {/* ===== CUSTOMER INFO ===== */}
      {/* ===== CUSTOMER / TO BLOCK ===== */}
      <table
        style={{
          width: "100%",
          marginTop: 15,
          borderCollapse: "collapse",
          fontSize: 12,
        }}
      >
        <tbody>
          <tr>
            {/* LEFT: TO / CUSTOMER */}
            <td style={{ width: "50%", verticalAlign: "top" }}>
              <table
                style={{
                  width: "100%",
                  fontSize: 12,
                  borderCollapse: "collapse",
                }}
              >
                <tbody>
                  <tr>
                    <td style={{ width: "40%", fontWeight: "bold" }}>To:</td>
                    <td>{invoice?.CustName}</td>
                  </tr>
                  <tr>
                    <td style={{ fontWeight: "bold" }}>Street Address:</td>
                    <td>{invoice?.Street}</td>
                  </tr>
                  <tr>
                    <td style={{ fontWeight: "bold" }}>City, ST ZIP Code:</td>
                    <td>
                      {invoice?.City}, {invoice?.Region} {invoice?.PostalCode}
                    </td>
                  </tr>
                  <tr>
                    <td style={{ fontWeight: "bold" }}>Customer VAT:</td>
                    <td>{invoice?.VATNo}</td>
                  </tr>
                  <tr>
                    <td style={{ fontWeight: "bold" }}>Phone:</td>
                    <td>{invoice?.Phone}</td>
                  </tr>
                </tbody>
              </table>
            </td>

            {/* RIGHT: DELIVERY DETAILS */}
            <td style={{ width: "50%", verticalAlign: "top" }}>
              <table
                style={{
                  width: "100%",
                  fontSize: 12,
                  borderCollapse: "collapse",
                }}
              >
                <tbody>
                  <tr>
                    <td style={{ fontWeight: "bold", width: "40%" }}>
                      DELIVERY DETAILS
                    </td>
                    <td></td>
                  </tr>

                  <tr>
                    <td style={{ fontWeight: "bold" }}>FOB</td>
                    <td></td>
                  </tr>

                  {/* EMPTY SPACE ROW */}
                  <tr>
                    <td style={{ height: "14px" }}></td>
                    <td></td>
                  </tr>

                  <tr>
                    <td style={{ fontWeight: "bold" }}>DUE DATE</td>
                    <td></td>
                  </tr>
                </tbody>
              </table>
            </td>
          </tr>
        </tbody>
      </table>

      {/* ===== ITEMS TABLE ===== */}
      <table
        style={{
          width: "100%",
          border: "1px solid #000",
          borderCollapse: "collapse",
          marginTop: 15,
          fontSize: 11,
        }}
      >
        <thead>
          <tr>
            <th style={th}>Item#</th>
            <th style={th}>Item Name</th>
            <th style={th}>Qty</th>
            <th style={th}>Unit</th>
            <th style={th}>Packing</th>
            <th style={th}>Unit Price</th>
            <th style={th}>Discount</th>
            <th style={th}>Delivery Time</th>
            <th style={th}>Line Total</th>
          </tr>
        </thead>

        <tbody>
          {invoice?.InvoiceDetails?.map((item, index) => {
            const qty = Number(item.Qty || 0);
            const unitPrice = Number(item.UnitPrice || 0);

            const discountAmount = Number(item.DiscountAmount || 0);
            const baseTotal = qty * unitPrice;
            const lineTotal = baseTotal - discountAmount; // NO VAT HERE

            return (
              <tr key={index}>
                <td style={tdCenter}>{index + 1}</td>

                <td style={td}>{item.ProductName}</td>

                <td style={tdCenter}>{qty}</td>

                <td style={tdCenter}>{item.Unit}</td>

                <td style={tdCenter}>{item.Packing}</td>

                <td style={tdRight}>{unitPrice.toFixed(2)}</td>

                <td style={tdRight}>{discountAmount.toFixed(2)}</td>

                <td style={tdCenter}>{item.DeliveryTime}</td>

                <td style={tdRight}>{lineTotal.toFixed(2)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* ===== TOTALS ===== */}
      <table
        style={{
          width: "40%",
          marginLeft: "auto",
          marginTop: 15,
          borderCollapse: "collapse",
          fontSize: 12,
        }}
      >
        {(() => {
          const details = invoice?.InvoiceDetails || [];

          //  Gross total BEFORE discount
          const grossSubtotal = details.reduce(
            (sum, item) =>
              sum + Number(item.Qty || 0) * Number(item.UnitPrice || 0),
            0
          );

          //  Total discount
          const totalDiscount = details.reduce(
            (sum, item) => sum + Number(item.DiscountAmount || 0),
            0
          );

          // 3️⃣ Subtotal AFTER discount
          const totalDiscountSubtotal = grossSubtotal - totalDiscount;

          // 4️⃣ VAT 15% AFTER discount
          const vat = totalDiscountSubtotal * 0.15;

          // 5️⃣ Final total
          const grandTotal = totalDiscountSubtotal + vat;

          return (
            <>
              <tr>
                <td
                  style={{
                    textAlign: "right",
                    paddingRight: 10,
                    whiteSpace: "nowrap",
                  }}
                >
                  <b>TOTAL DISCOUNT SUBTOTAL</b>
                </td>
                <td style={{ textAlign: "right", width: 120 }}>
                  {formatNumber(totalDiscountSubtotal)}
                </td>
              </tr>

              <tr>
                <td style={{ textAlign: "right", paddingRight: 10 }}>
                  <b>VAT @ 15%</b>
                </td>
                <td style={{ textAlign: "right" }}>{formatNumber(vat)}</td>
              </tr>

              <tr>
                <td style={{ textAlign: "right", paddingRight: 10 }}>
                  <b>Total ﷼</b>
                </td>
                <td style={{ textAlign: "right" }}>
                  {formatNumber(grandTotal)}
                </td>
              </tr>
            </>
          );
        })()}
      </table>

      {/* ===== FOOTER ===== */}
      <div
        style={{
          marginTop: 30,
          textAlign: "center",
          fontWeight: "bold",
          fontSize: 12,
        }}
      >
        THANK YOU FOR YOUR BUSINESS!
      </div>
    </div>
  );
}
