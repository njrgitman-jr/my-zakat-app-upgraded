import ExcelJS from "exceljs";
import { saveAs } from "file-saver";
import QRCode from "qrcode";

export async function exportInvoiceFullLayout(invoice) {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("Invoice");

  worksheet.properties.defaultRowHeight = 20;

  worksheet.columns = [
    { width: 8 },
    { width: 28 },
    { width: 10 },
    { width: 10 },
    { width: 12 },
    { width: 14 },
    { width: 14 },
    { width: 15 },
    { width: 16 },
  ];

  // ======================
  // ZATCA TLV GENERATOR
  // ======================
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

  // ======================
  // CALCULATE TOTALS (USED FOR QR + DISPLAY)
  // ======================
  const gross = invoice.InvoiceDetails.reduce(
    (sum, i) => sum + Number(i.Qty || 0) * Number(i.UnitPrice || 0),
    0
  );

  const totalDiscount = invoice.InvoiceDetails.reduce(
    (sum, i) => sum + Number(i.DiscountAmount || 0),
    0
  );

  const subtotal = gross - totalDiscount;
  const vat = subtotal * 0.15;
  const grand = subtotal + vat;

  // ======================
  // PREPARE QR VALUES
  // ======================
  const sellerName = "Saleh ibn jard";
  const vatNumber = "314104014200003";
  const invoiceDateISO = new Date(invoice.InvoiceDate).toISOString();

  const qrValue = generateZatcaQR(
    sellerName,
    vatNumber,
    invoiceDateISO,
    grand.toFixed(2),
    vat.toFixed(2)
  );

  const qrImageData = await QRCode.toDataURL(qrValue);
  const qrBase64 = qrImageData.replace(/^data:image\/png;base64,/, "");

  // ======================
  // LOGO
  // ======================
  const logoResponse = await fetch("/logo.png");
  const logoBuffer = await logoResponse.arrayBuffer();

  const logoId = workbook.addImage({
    buffer: logoBuffer,
    extension: "png",
  });

  worksheet.addImage(logoId, {
    tl: { col: 0, row: 0 },
    ext: { width: 160, height: 80 },
  });

  // ======================
  // ADD QR IMAGE (TOP RIGHT)
  // ======================
  const qrId = workbook.addImage({
    base64: qrBase64,
    extension: "png",
  });

  worksheet.addImage(qrId, {
    tl: { col: 8, row: 0 },
    ext: { width: 120, height: 120 },
  });

  // ======================
  // TITLE
  // ======================
  worksheet.mergeCells("C2:G2");
  const title = worksheet.getCell("C2");
  title.value = "VAT INVOICE";
  title.font = { size: 18, bold: true };
  title.alignment = { horizontal: "center" };

  worksheet.mergeCells("C3:G3");
  worksheet.getCell("C3").value =
    "VAT REG. No: 314104014200003";
  worksheet.getCell("C3").alignment = { horizontal: "center" };

  // ======================
  // INVOICE INFO
  // ======================
  worksheet.getCell("A6").value = "Invoice No:";
  worksheet.getCell("B6").value = invoice.ReceiptId;

  worksheet.getCell("A7").value = "Date:";
  worksheet.getCell("B7").value =
    new Date(invoice.InvoiceDate).toLocaleDateString("en-GB");

  worksheet.getCell("A8").value = "Customer:";
  worksheet.getCell("B8").value = invoice.CustName;

  // ======================
  // TABLE HEADER
  // ======================
  const startRow = 11;

  const headers = [
    "Item#",
    "Item Name",
    "Qty",
    "Unit",
    "Packing",
    "Unit Price",
    "Discount",
    "Delivery Time",
    "Line Total",
  ];

  headers.forEach((text, index) => {
    const cell = worksheet.getRow(startRow).getCell(index + 1);
    cell.value = text;
    cell.font = { bold: true };
    cell.alignment = { horizontal: "center" };
    cell.border = {
      top: { style: "thin" },
      left: { style: "thin" },
      bottom: { style: "thin" },
      right: { style: "thin" },
    };
  });

  // ======================
  // TABLE DATA
  // ======================
  let rowIndex = startRow + 1;

  invoice.InvoiceDetails.forEach((item, index) => {
    const row = worksheet.getRow(rowIndex);

    const qty = Number(item.Qty || 0);
    const unitPrice = Number(item.UnitPrice || 0);
    const discount = Number(item.DiscountAmount || 0);
    const total = qty * unitPrice - discount;

    row.values = [
      index + 1,
      item.ProductName,
      qty,
      item.Unit,
      item.Packing,
      unitPrice,
      discount,
      item.DeliveryTime,
      total,
    ];

    row.eachCell((cell) => {
      cell.border = {
        top: { style: "thin" },
        left: { style: "thin" },
        bottom: { style: "thin" },
        right: { style: "thin" },
      };
    });

    rowIndex++;
  });

  // ======================
  // WRITE TOTALS TO SHEET
  // ======================
  worksheet.getCell(`H${rowIndex + 1}`).value = "Subtotal";
  worksheet.getCell(`I${rowIndex + 1}`).value = subtotal;

  worksheet.getCell(`H${rowIndex + 2}`).value = "VAT 15%";
  worksheet.getCell(`I${rowIndex + 2}`).value = vat;

  worksheet.getCell(`H${rowIndex + 3}`).value = "TOTAL";
  worksheet.getCell(`I${rowIndex + 3}`).value = grand;
  worksheet.getCell(`I${rowIndex + 3}`).font = { bold: true };

  // ======================
  // DOWNLOAD
  // ======================
  const buffer = await workbook.xlsx.writeBuffer();
  saveAs(new Blob([buffer]), `Invoice-${invoice.ReceiptId}.xlsx`);
}
