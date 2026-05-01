// client/src/utils/numberFormat.js

export const formatPrice = (value) => {
  if (value === null || value === undefined || value === "") return "0.00";
  const number = Number(value);
  if (Number.isNaN(number)) return "0.00";
  return number.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

export const parsePrice = (value) => {
  if (value === null || value === undefined) return "";
  return String(value).replace(/,/g, "");
};


