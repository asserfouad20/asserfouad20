// src/utils/payslip.js
import axios from "axios";
import { showToast } from "./toast";

/** Download the payslip PDF for a salary record. */
export async function downloadPayslip(salaryId) {
  try {
    const res = await axios.get(`/api/salary/payslip/${salaryId}`, {
      responseType: "blob",
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    });
    const disposition = res.headers["content-disposition"] || "";
    const match = /filename="([^"]+)"/.exec(disposition);
    const url = URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = match ? match[1] : "payslip.pdf";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (err) {
    // Error bodies arrive as a Blob because of responseType
    let message = "Could not download payslip";
    try {
      const text = await err.response?.data?.text?.();
      if (text) message = JSON.parse(text).error || message;
    } catch {
      /* keep default message */
    }
    showToast.error(message);
  }
}
