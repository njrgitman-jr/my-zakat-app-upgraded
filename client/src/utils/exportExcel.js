//client/src/utils/exporExcel.js

import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

/**
 * Export an array of objects to Excel
 * @param {Array} data - Array of objects to export
 * @param {string} fileName - File name without extension
 */
export function exportToExcel(data, fileName = "export") {
  if (!data || data.length === 0) {
    alert("No data to export!");
    return;
  }

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Sheet1");

  const wbout = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
  const blob = new Blob([wbout], { type: "application/octet-stream" });
  saveAs(blob, `${fileName}.xlsx`);
}
