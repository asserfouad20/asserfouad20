// src/components/EmployeeDashboard/MyAttendance.js
import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import DataTable from "react-data-table-component";
import { FaChevronLeft, FaChevronRight, FaDownload } from "react-icons/fa";
import { darkTableStyles, authHeader, MONTHS, formatDay } from "../../utils/tableStyles";
import { exportToCsv } from "../../utils/csv";

const STATUS_STYLES = {
  Present: "bg-green-600/30 text-green-300 border-green-600/50",
  Late: "bg-yellow-600/30 text-yellow-300 border-yellow-600/50",
  Absent: "bg-red-600/30 text-red-300 border-red-600/50",
  "Half-Day": "bg-orange-600/30 text-orange-300 border-orange-600/50",
  "Work from Home": "bg-blue-600/30 text-blue-300 border-blue-600/50",
  "On Leave": "bg-purple-600/30 text-purple-300 border-purple-600/50",
};
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const pad = (n) => String(n).padStart(2, "0");

const MyAttendance = () => {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [records, setRecords] = useState([]);
  const [holidays, setHolidays] = useState([]);
  const [weekendDays, setWeekendDays] = useState([0, 6]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError("");
      const startDate = `${year}-${pad(month)}-01`;
      const endDate = `${year}-${pad(month)}-${pad(daysInMonth)}`;
      try {
        const [att, hol] = await Promise.all([
          axios.get(`/api/attendance/my-attendance?startDate=${startDate}&endDate=${endDate}`, {
            headers: authHeader(),
          }),
          axios.get(`/api/holiday?year=${year}`, { headers: authHeader() }),
        ]);
        if (cancelled) return;
        setRecords(att.data.attendance || []);
        setHolidays(hol.data.holidays || []);
        if (Array.isArray(hol.data.weekendDays)) setWeekendDays(hol.data.weekendDays);
      } catch (err) {
        if (!cancelled) setError(err.response?.data?.error || "Failed to load attendance");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [month, year, daysInMonth]);

  const byDay = useMemo(() => {
    const map = {};
    records.forEach((r) => {
      map[new Date(r.date).toISOString().slice(0, 10)] = r;
    });
    return map;
  }, [records]);

  const holidayByDay = useMemo(() => {
    const map = {};
    holidays.forEach((h) => {
      map[new Date(h.date).toISOString().slice(0, 10)] = h;
    });
    return map;
  }, [holidays]);

  const summary = useMemo(() => {
    const count = (s) => records.filter((r) => r.status === s).length;
    return {
      present: count("Present"),
      late: count("Late"),
      absent: count("Absent"),
      halfDay: count("Half-Day"),
      wfh: count("Work from Home"),
      onLeave: count("On Leave"),
      hours: records.reduce((s, r) => s + (r.workingHours || 0), 0),
    };
  }, [records]);

  const monthHolidays = holidays.filter((h) => {
    const d = new Date(h.date);
    return d.getUTCMonth() + 1 === month && d.getUTCFullYear() === year;
  });

  const shiftMonth = (delta) => {
    let m = month + delta;
    let y = year;
    if (m < 1) {
      m = 12;
      y -= 1;
    } else if (m > 12) {
      m = 1;
      y += 1;
    }
    setMonth(m);
    setYear(y);
  };

  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const cells = [
    ...Array(firstWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  const todayKey = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

  const columns = [
    { name: "DATE", selector: (r) => r.date, cell: (r) => formatDay(r.date), sortable: true },
    {
      name: "STATUS",
      selector: (r) => r.status,
      cell: (r) => (
        <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${STATUS_STYLES[r.status] || ""}`}>
          {r.status}
        </span>
      ),
      sortable: true,
    },
    { name: "TIME IN", selector: (r) => r.timeIn || "—" },
    { name: "TIME OUT", selector: (r) => r.timeOut || "—" },
    {
      name: "HOURS",
      selector: (r) => r.workingHours || 0,
      cell: (r) => (r.workingHours ? r.workingHours.toFixed(2) : "—"),
      sortable: true,
    },
    { name: "REMARKS", selector: (r) => r.remarks || "", wrap: true },
  ];

  const exportCsv = () =>
    exportToCsv(`my-attendance-${year}-${pad(month)}.csv`, [
      { header: "Date", value: (r) => new Date(r.date).toISOString().slice(0, 10) },
      { header: "Status", value: (r) => r.status },
      { header: "Time In", value: (r) => r.timeIn || "" },
      { header: "Time Out", value: (r) => r.timeOut || "" },
      { header: "Hours", value: (r) => r.workingHours ?? "" },
      { header: "Remarks", value: (r) => r.remarks || "" },
    ], [...records].sort((a, b) => new Date(a.date) - new Date(b.date)));

  const cards = [
    ["Present", summary.present, "text-green-400"],
    ["Late", summary.late, "text-yellow-400"],
    ["Absent", summary.absent, "text-red-400"],
    ["Half-Day", summary.halfDay, "text-orange-400"],
    ["Work from Home", summary.wfh, "text-blue-400"],
    ["On Leave", summary.onLeave, "text-purple-400"],
    ["Hours worked", summary.hours.toFixed(1), "text-gray-100"],
  ];

  return (
    <div className="p-3 md:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <h2 className="text-2xl md:text-3xl font-bold text-gray-100">My Attendance</h2>
        <div className="flex items-center gap-2">
          <button
            onClick={() => shiftMonth(-1)}
            className="p-2 rounded-lg bg-[#242b35] border border-gray-700 text-gray-300 hover:text-blue-400"
            aria-label="Previous month"
          >
            <FaChevronLeft />
          </button>
          <select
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
          <input
            type="number"
            value={year}
            min={2000}
            max={2100}
            onChange={(e) => {
              const y = Number(e.target.value);
              if (y >= 2000 && y <= 2100) setYear(y);
            }}
            className="w-24 bg-[#1a1f26] border border-gray-600 text-gray-200 rounded-xl px-3 py-2"
          />
          <button
            onClick={() => shiftMonth(1)}
            className="p-2 rounded-lg bg-[#242b35] border border-gray-700 text-gray-300 hover:text-blue-400"
            aria-label="Next month"
          >
            <FaChevronRight />
          </button>
        </div>
      </div>

      {error && <div className="mb-4 text-red-400">{error}</div>}

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 mb-6">
        {cards.map(([label, value, color]) => (
          <div key={label} className="bg-[#242b35] border border-gray-700/50 rounded-xl p-4 shadow-lg">
            <p className="text-xs text-gray-400">{label}</p>
            <p className={`text-2xl font-bold ${color}`}>{loading ? "…" : value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-6">
        {/* Calendar */}
        <div className="xl:col-span-2 bg-[#242b35] border border-gray-700/50 rounded-xl p-4 shadow-lg">
          <h3 className="text-lg font-semibold text-gray-100 mb-3">
            {MONTHS[month - 1]} {year}
          </h3>
          <div className="grid grid-cols-7 gap-1 text-center text-xs text-gray-400 mb-1">
            {WEEKDAYS.map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((day, i) => {
              if (!day) return <div key={`e${i}`} />;
              const key = `${year}-${pad(month)}-${pad(day)}`;
              const rec = byDay[key];
              const hol = holidayByDay[key];
              const weekend = weekendDays.includes(new Date(Date.UTC(year, month - 1, day)).getUTCDay());
              const style = rec
                ? STATUS_STYLES[rec.status]
                : hol
                ? "bg-pink-600/20 text-pink-300 border-pink-600/40"
                : weekend
                ? "bg-[#1a1f26] text-gray-600 border-gray-800"
                : "bg-[#1a1f26] text-gray-300 border-gray-700";
              return (
                <div
                  key={key}
                  title={[rec?.status, hol?.name].filter(Boolean).join(" · ") || undefined}
                  className={`h-14 sm:h-16 rounded-lg border p-1 text-left overflow-hidden ${style} ${
                    key === todayKey ? "ring-2 ring-blue-500" : ""
                  }`}
                >
                  <div className="text-xs font-semibold">{day}</div>
                  <div className="text-[10px] leading-tight truncate">
                    {rec ? rec.status : hol ? hol.name : ""}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-3 mt-3 text-[11px] text-gray-400">
            {Object.entries(STATUS_STYLES).map(([s, cls]) => (
              <span key={s} className="flex items-center gap-1">
                <span className={`w-3 h-3 rounded border ${cls}`} /> {s}
              </span>
            ))}
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded border bg-pink-600/20 border-pink-600/40" /> Holiday
            </span>
          </div>
        </div>

        {/* Holidays this month */}
        <div className="bg-[#242b35] border border-gray-700/50 rounded-xl p-4 shadow-lg">
          <h3 className="text-lg font-semibold text-gray-100 mb-3">Holidays this month</h3>
          {monthHolidays.length === 0 ? (
            <p className="text-sm text-gray-400">No public holidays in {MONTHS[month - 1]}.</p>
          ) : (
            <ul className="space-y-2">
              {monthHolidays.map((h) => (
                <li key={h._id} className="flex justify-between gap-2 text-sm">
                  <span className="text-gray-200">{h.name}</span>
                  <span className="text-gray-400">{formatDay(h.date)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="flex justify-between items-center mb-3">
        <h3 className="text-lg font-semibold text-gray-100">Daily records</h3>
        <button
          onClick={exportCsv}
          disabled={!records.length}
          className="flex items-center gap-2 bg-[#242b35] border border-gray-600 text-gray-200 px-3 py-2 rounded-lg text-sm hover:border-blue-500 hover:text-blue-400 disabled:opacity-40"
        >
          <FaDownload /> Export CSV
        </button>
      </div>
      <div className="bg-[#242b35] rounded-xl shadow-lg overflow-hidden border border-gray-700/50">
        <DataTable
          columns={columns}
          data={records}
          customStyles={darkTableStyles}
          progressPending={loading}
          pagination
          defaultSortFieldId={1}
          noDataComponent={<div className="p-8 text-gray-400">No attendance recorded for this month</div>}
        />
      </div>
    </div>
  );
};

export default MyAttendance;
