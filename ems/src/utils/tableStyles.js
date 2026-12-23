// src/utils/tableStyles.js
// Dark theme for react-data-table-component, matching the existing tables.
export const darkTableStyles = {
  table: { style: { backgroundColor: "#242b35", color: "#e5e7eb" } },
  headRow: {
    style: { backgroundColor: "#1a1f26", borderBottom: "2px solid #374151", minHeight: "52px" },
  },
  headCells: {
    style: { fontSize: "14px", fontWeight: "600", color: "#9ca3af", paddingLeft: "1rem" },
  },
  rows: {
    style: {
      backgroundColor: "#242b35",
      borderBottom: "1px solid #374151",
      color: "#e5e7eb",
      "&:hover": { backgroundColor: "#2d3748" },
    },
  },
  cells: { style: { color: "#e5e7eb", paddingLeft: "1rem" } },
  pagination: {
    style: { backgroundColor: "#1a1f26", borderTop: "1px solid #374151", color: "#e5e7eb" },
    pageButtonsStyle: { fill: "#9ca3af", "&:hover": { fill: "#3b82f6" } },
  },
  noData: { style: { backgroundColor: "#242b35", color: "#9ca3af" } },
  progress: { style: { backgroundColor: "#242b35", color: "#e5e7eb" } },
};

export const authHeader = () => ({ Authorization: `Bearer ${localStorage.getItem("token")}` });

export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** Format a stored UTC-midnight date as a local date string without shifting the day. */
export const formatDay = (value) =>
  value ? new Date(value).toLocaleDateString(undefined, { timeZone: "UTC" }) : "";

export const money = (n) =>
  `$${Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
