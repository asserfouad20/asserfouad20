// src/components/salary/Payroll.js
// Admin: monthly payroll run — preview computed salaries, adjust, pay, download payslips.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import DataTable from "react-data-table-component";
import { FaDownload, FaFilePdf, FaPlay, FaSearch } from "react-icons/fa";
import { darkTableStyles, authHeader, MONTHS, money } from "../../utils/tableStyles";
import { exportToCsv } from "../../utils/csv";
import { downloadPayslip } from "../../utils/payslip";
import { showToast } from "../../utils/toast";

const pad = (n) => String(n).padStart(2, "0");
const round2 = (n) => Math.round(n * 100) / 100;
const lastDayOf = (y, m) => `${y}-${pad(m)}-${pad(new Date(Date.UTC(y, m, 0)).getUTCDate())}`;

const Payroll = () => {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [payDate, setPayDate] = useState(lastDayOf(now.getFullYear(), now.getMonth() + 1));
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const [adjust, setAdjust] = useState({}); // employeeId → { allowances, deductions, selected }
  const [history, setHistory] = useState([]);

  const loadHistory = useCallback(async () => {
    try {
      const { data } = await axios.get("/api/salary/payroll/history", { headers: authHeader() });
      setHistory(data.history || []);
    } catch {
      /* history is secondary; ignore */
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const loadPreview = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get(`/api/salary/payroll/preview?month=${month}&year=${year}`, {
        headers: authHeader(),
      });
      setPreview(data);
      const next = {};
      data.rows.forEach((r) => {
        next[r.employee] = { allowances: "", deductions: "", selected: !r.alreadyPaid };
      });
      setAdjust(next);
    } catch (err) {
      showToast.error(err.response?.data?.error || "Failed to load payroll preview");
    } finally {
      setLoading(false);
    }
  };

  // Changing the period invalidates the preview
  useEffect(() => {
    setPreview(null);
    setPayDate(lastDayOf(year, month));
  }, [month, year]);

  const rows = useMemo(() => {
    if (!preview) return [];
    return preview.rows.map((r) => {
      const a = adjust[r.employee] || {};
      const allowances = Number(a.allowances) || 0;
      const extra = Number(a.deductions) || 0;
      const deductions = round2(r.attendanceDeduction + extra);
      return {
        ...r,
        selected: Boolean(a.selected) && !r.alreadyPaid,
        allowanceInput: a.allowances ?? "",
        deductionInput: a.deductions ?? "",
        totalDeductions: deductions,
        net: round2(r.basicSalary + allowances - deductions),
      };
    });
  }, [preview, adjust]);

  const selected = rows.filter((r) => r.selected);
  const selectedTotal = round2(selected.reduce((s, r) => s + r.net, 0));
  const unpaid = rows.filter((r) => !r.alreadyPaid);

  const setField = (id, field, value) =>
    setAdjust((prev) => ({ ...prev, [id]: { ...prev[id], [field]: value } }));

  const toggleAll = (checked) =>
    setAdjust((prev) => {
      const next = { ...prev };
      unpaid.forEach((r) => {
        next[r.employee] = { ...next[r.employee], selected: checked };
      });
      return next;
    });

  const runPayroll = () => {
    const bad = selected.find(
      (r) => Number(r.allowanceInput) < 0 || Number(r.deductionInput) < 0 || r.net < 0
    );
    if (bad) {
      showToast.error(`Check the amounts for ${bad.name}: they must be 0 or more and net pay can't be negative`);
      return;
    }
    showToast.confirm(
      `Pay ${selected.length} employee(s) a total of ${money(selectedTotal)} for ${MONTHS[month - 1]} ${year}?`,
      async () => {
        setRunning(true);
        try {
          const { data } = await axios.post(
            "/api/salary/payroll/run",
            {
              month,
              year,
              payDate,
              items: selected.map((r) => ({
                employee: r.employee,
                allowances: r.allowanceInput === "" ? 0 : Number(r.allowanceInput),
                deductions: r.deductionInput === "" ? 0 : Number(r.deductionInput),
              })),
            },
            { headers: authHeader() }
          );
          showToast.success(data.message);
          await Promise.all([loadPreview(), loadHistory()]);
        } catch (err) {
          showToast.error(err.response?.data?.error || "Payroll run failed");
        } finally {
          setRunning(false);
        }
      }
    );
  };

  const numberInput = (row, field) => (
    <input
      type="number"
      min={0}
      step="0.01"
      disabled={row.alreadyPaid}
      value={field === "allowances" ? row.allowanceInput : row.deductionInput}
      onChange={(e) => setField(row.employee, field, e.target.value)}
      className="w-24 bg-[#1a1f26] border border-gray-600 text-gray-200 rounded-lg px-2 py-1 text-sm disabled:opacity-40"
      placeholder="0"
      aria-label={`${field} for ${row.name}`}
    />
  );

  const columns = [
    {
      name: (
        <input
          type="checkbox"
          aria-label="Select all unpaid"
          checked={unpaid.length > 0 && unpaid.every((r) => r.selected)}
          onChange={(e) => toggleAll(e.target.checked)}
        />
      ),
      cell: (r) => (
        <input
          type="checkbox"
          disabled={r.alreadyPaid}
          checked={r.selected}
          onChange={(e) => setField(r.employee, "selected", e.target.checked)}
          aria-label={`Select ${r.name}`}
        />
      ),
      width: "56px",
    },
    { name: "EMP ID", selector: (r) => r.employeeId, sortable: true, width: "100px" },
    {
      name: "EMPLOYEE",
      selector: (r) => r.name,
      sortable: true,
      cell: (r) => (
        <div>
          <div>{r.name}</div>
          <div className="text-xs text-gray-500">{r.department}</div>
        </div>
      ),
    },
    { name: "BASIC", selector: (r) => r.basicSalary, cell: (r) => money(r.basicSalary), sortable: true },
    {
      name: "ABSENCE",
      selector: (r) => r.unpaidDays,
      cell: (r) =>
        r.unpaidDays ? (
          <div className="text-red-300 text-sm">
            -{money(r.attendanceDeduction)}
            <div className="text-xs text-gray-500">
              {r.absentDays} absent{r.halfDays ? `, ${r.halfDays} half` : ""}
            </div>
          </div>
        ) : (
          <span className="text-gray-500">—</span>
        ),
    },
    { name: "ALLOWANCES", cell: (r) => numberInput(r, "allowances") },
    { name: "EXTRA DEDUCT.", cell: (r) => numberInput(r, "deductions") },
    {
      name: "NET PAY",
      selector: (r) => r.net,
      cell: (r) => <span className="font-semibold text-blue-300">{money(r.net)}</span>,
      sortable: true,
    },
    {
      name: "STATUS",
      cell: (r) =>
        r.alreadyPaid ? (
          <button
            onClick={() => downloadPayslip(r.salaryId)}
            className="flex items-center gap-1 text-xs text-green-300 hover:text-green-200"
            title="Download payslip"
          >
            <FaFilePdf /> Paid
          </button>
        ) : (
          <span className="text-xs text-yellow-300">Unpaid</span>
        ),
      width: "90px",
    },
  ];

  const exportPreview = () =>
    exportToCsv(`payroll-${year}-${pad(month)}.csv`, [
      { header: "Employee ID", value: (r) => r.employeeId },
      { header: "Name", value: (r) => r.name },
      { header: "Department", value: (r) => r.department },
      { header: "Basic Salary", value: (r) => r.basicSalary },
      { header: "Working Days", value: (r) => r.workingDays },
      { header: "Unpaid Days", value: (r) => r.unpaidDays },
      { header: "Absence Deduction", value: (r) => r.attendanceDeduction },
      { header: "Allowances", value: (r) => Number(r.allowanceInput) || 0 },
      { header: "Total Deductions", value: (r) => r.totalDeductions },
      { header: "Net Pay", value: (r) => r.net },
      { header: "Status", value: (r) => (r.alreadyPaid ? "Paid" : "Unpaid") },
    ], rows);

  const exportHistory = () =>
    exportToCsv("payroll-history.csv", [
      { header: "Period", value: (h) => `${h.year}-${pad(h.month)}` },
      { header: "Payments", value: (h) => h.count },
      { header: "Total Allowances", value: (h) => h.totalAllowances },
      { header: "Total Deductions", value: (h) => h.totalDeductions },
      { header: "Total Net", value: (h) => h.totalNet },
    ], history);

  return (
    <div className="p-3 md:p-6 space-y-6">
      <div>
        <h2 className="text-xl md:text-2xl font-bold text-gray-100">Monthly Payroll</h2>
        <p className="text-sm text-gray-400 mt-1">
          Net pay = basic salary + allowances − deductions. Absent days (and half of each half-day) are deducted at
          basic ÷ working days; approved leave is paid.
        </p>
      </div>

      <div className="bg-[#242b35] border border-gray-700/50 rounded-2xl p-4 md:p-6 shadow-lg flex flex-col md:flex-row md:items-end gap-4">
        <div>
          <label className="block text-sm text-gray-300 mb-1" htmlFor="pm">
            Month
          </label>
          <select
            id="pm"
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="bg-[#1a1f26] border border-gray-600 text-gray-200 rounded-xl px-3 py-2"
          >
            {MONTHS.map((m, i) => (
              <option key={m} value={i + 1}>
                {m}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm text-gray-300 mb-1" htmlFor="py">
            Year
          </label>
          <input
            id="py"
            type="number"
            min={2000}
            max={2100}
            value={year}
            onChange={(e) => {
              const y = Number(e.target.value);
              if (y >= 2000 && y <= 2100) setYear(y);
            }}
            className="w-28 bg-[#1a1f26] border border-gray-600 text-gray-200 rounded-xl px-3 py-2"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-300 mb-1" htmlFor="pd">
            Pay date
          </label>
          <input
            id="pd"
            type="date"
            value={payDate}
            onChange={(e) => setPayDate(e.target.value)}
            className="bg-[#1a1f26] border border-gray-600 text-gray-200 rounded-xl px-3 py-2"
          />
        </div>
        <button
          onClick={loadPreview}
          disabled={loading}
          className="flex items-center justify-center gap-2 bg-blue-600 text-white px-5 py-2 rounded-xl font-semibold hover:bg-blue-700 disabled:opacity-50"
        >
          <FaSearch /> {loading ? "Calculating…" : "Preview payroll"}
        </button>
      </div>

      {preview && (
        <div className="space-y-3">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <p className="text-sm text-gray-400">
              {MONTHS[preview.month - 1]} {preview.year}: <b className="text-gray-200">{preview.workingDays}</b> working
              days · {rows.length - unpaid.length} of {rows.length} already paid
            </p>
            <div className="flex gap-2">
              <button
                onClick={exportPreview}
                disabled={!rows.length}
                className="flex items-center gap-2 bg-[#242b35] border border-gray-600 text-gray-200 px-3 py-2 rounded-lg text-sm hover:border-blue-500 hover:text-blue-400 disabled:opacity-40"
              >
                <FaDownload /> Export CSV
              </button>
              <button
                onClick={runPayroll}
                disabled={running || !selected.length || !payDate}
                className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-green-700 disabled:opacity-40"
              >
                <FaPlay /> {running ? "Running…" : `Pay ${selected.length} · ${money(selectedTotal)}`}
              </button>
            </div>
          </div>
          <div className="bg-[#242b35] rounded-xl shadow-lg border border-gray-700/50 overflow-x-auto">
            <div className="min-w-[1000px]">
              <DataTable
                columns={columns}
                data={rows}
                keyField="employee"
                customStyles={darkTableStyles}
                pagination
                paginationPerPage={25}
                noDataComponent={<div className="p-8 text-gray-400">No employees found</div>}
              />
            </div>
          </div>
        </div>
      )}

      <div className="bg-[#242b35] border border-gray-700/50 rounded-2xl p-4 md:p-6 shadow-lg">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-semibold text-gray-100">Payroll history</h3>
          <button
            onClick={exportHistory}
            disabled={!history.length}
            className="flex items-center gap-2 bg-[#1a1f26] border border-gray-600 text-gray-200 px-3 py-2 rounded-lg text-sm hover:border-blue-500 hover:text-blue-400 disabled:opacity-40"
          >
            <FaDownload /> Export CSV
          </button>
        </div>
        {history.length === 0 ? (
          <p className="text-sm text-gray-400">No salary payments yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-400 border-b border-gray-700">
                  <th className="py-2 pr-4">Period</th>
                  <th className="py-2 pr-4 text-right">Payments</th>
                  <th className="py-2 pr-4 text-right">Allowances</th>
                  <th className="py-2 pr-4 text-right">Deductions</th>
                  <th className="py-2 text-right">Total net</th>
                </tr>
              </thead>
              <tbody>
                {history.map((h) => (
                  <tr
                    key={`${h.year}-${h.month}`}
                    className="border-b border-gray-700/50 text-gray-200 hover:bg-[#2d3748] cursor-pointer"
                    onClick={() => {
                      setMonth(h.month);
                      setYear(h.year);
                    }}
                    title="Select this period"
                  >
                    <td className="py-2 pr-4">
                      {MONTHS[h.month - 1]} {h.year}
                    </td>
                    <td className="py-2 pr-4 text-right">{h.count}</td>
                    <td className="py-2 pr-4 text-right">{money(h.totalAllowances)}</td>
                    <td className="py-2 pr-4 text-right">{money(h.totalDeductions)}</td>
                    <td className="py-2 text-right font-semibold text-blue-300">{money(h.totalNet)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Payroll;
