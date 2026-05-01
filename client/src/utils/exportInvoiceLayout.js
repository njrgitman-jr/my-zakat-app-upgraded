import { exportToExcel } from "./exportExcel";

export const exportInvoiceLayout = (invoice) => {
  if (!invoice) {
    alert("Invoice not loaded");
    return;
  }

  const details = invoice.InvoiceDetails || [];

  const grossSubtotal = details.reduce(
    (sum, item) =>
      sum + Number(item.Qty || 0) * Number(item.UnitPrice || 0),
    0
  );

  const totalDiscount = details.reduce(
    (sum, item) => sum + Number(item.DiscountAmount || 0),
    0
  );

  const subtotalAfterDiscount = grossSubtotal - totalDiscount;
  const vat = subtotalAfterDiscount * 0.15;
  const grandTotal = subtotalAfterDiscount + vat;

  const sheet = [];

  // ===== HEADER =====
  sheet.push({ A: "VAT INVOICE" });
  sheet.push({ A: "" });

  sheet.push({ A: "Invoice No:", B: invoice.ReceiptId });
  sheet.push({ A: "Date:", B: invoice.InvoiceDate });

  sheet.push({ A: "" });

  // ===== CUSTOMER =====
  sheet.push({ A: "Customer Information" });
  sheet.push({ A: "Name:", B: invoice.CustName });
  sheet.push({ A: "Street:", B: invoice.Street });
  sheet.push({
    A: "City:",
    B: `${invoice.City || ""} ${invoice.Region || ""}`,
  });
  sheet.push({ A: "VAT No:", B: invoice.VATNo });
  sheet.push({ A: "Phone:", B: invoice.Phone });

  sheet.push({ A: "" });
  sheet.push({ A: "" });

  // ===== TABLE HEADER =====
  sheet.push({
    A: "Item#",
    B: "Item Name",
    C: "Qty",
    D: "Unit",
    E: "Packing",
    F: "Unit Price",
    G: "Discount",
    H: "Delivery Time",
    I: "Line Total",
  });

  details.forEach((item, index) => {
    const qty = Number(item.Qty || 0);
    const unitPrice = Number(item.UnitPrice || 0);
    const discount = Number(item.DiscountAmount || 0);
    const lineTotal = qty * unitPrice - discount;

    sheet.push({
      A: index + 1,
      B: item.ProductName,
      C: qty,
      D: item.Unit,
      E: item.Packing,
      F: unitPrice.toFixed(2),
      G: discount.toFixed(2),
      H: item.DeliveryTime,
      I: lineTotal.toFixed(2),
    });
  });

  sheet.push({});

  sheet.push({
    H: "Subtotal After Discount",
    I: subtotalAfterDiscount.toFixed(2),
  });

  sheet.push({
    H: "VAT @ 15%",
    I: vat.toFixed(2),
  });

  sheet.push({
    H: "Grand Total",
    I: grandTotal.toFixed(2),
  });

  exportToExcel(sheet, `Invoice_${invoice.ReceiptId}`);
};
