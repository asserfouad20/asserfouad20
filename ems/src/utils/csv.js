// src/utils/csv.js
// Export rows to a CSV file that opens correctly in Excel (UTF-8 BOM, CRLF).

/** Quote a value; neutralise spreadsheet formulas (=, +, -, @) to block CSV injection. */
function cell(value) {
  if (value === null || value === undefined) return "";
  let s = String(value);
  if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = `'${s}`;
  if (/[",\r\n]/.test(s)) s = `"${s.replace(/"/g, '""')}"`;
  return s;
}

/**
 * @param {string} filename   e.g. "employees.csv"
 * @param {{ header: string, value: (row) => any }[]} columns
 * @param {object[]} rows
 */
export function exportToCsv(filename, columns, rows) {
  const lines = [
    columns.map((c) => cell(c.header)).join(","),
    ...rows.map((row) => columns.map((c) => cell(c.value(row))).join(",")),
  ];
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Today's date as YYYY-MM-DD, for file names. */
export const today = () => new Date().toISOString().slice(0, 10);
