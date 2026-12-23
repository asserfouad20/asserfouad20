// Backend/utils/validate.js
import mongoose from "mongoose";

export const isValidId = (id) =>
  typeof id === "string" && mongoose.Types.ObjectId.isValid(id) && /^[a-f\d]{24}$/i.test(id);

/** Parse a money amount. Empty → fallback. Returns NaN for anything invalid or negative. */
export function parseAmount(value, fallback = 0) {
  if (value === undefined || value === null || value === "") return fallback;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return NaN;
  return Math.round(n * 100) / 100;
}

/** Escape a string for use inside a RegExp. */
export const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
