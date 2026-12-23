// src/components/leave/LeaveSettings.js
// Admin: public holiday calendar + yearly leave allowances.
import React, { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { FaTrash, FaPlus, FaSave } from "react-icons/fa";
import { authHeader, formatDay } from "../../utils/tableStyles";
import { showToast } from "../../utils/toast";

const inputClass =
  "w-full bg-[#1a1f26] border border-gray-600 text-gray-200 placeholder-gray-500 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500";

const LeaveSettings = () => {
  const [year, setYear] = useState(new Date().getFullYear());
  const [holidays, setHolidays] = useState([]);
  const [loadingHolidays, setLoadingHolidays] = useState(true);
  const [form, setForm] = useState({ name: "", date: "", description: "" });
  const [adding, setAdding] = useState(false);

  const [policy, setPolicy] = useState([]);
  const [savingPolicy, setSavingPolicy] = useState(false);

  const loadHolidays = useCallback(async () => {
    setLoadingHolidays(true);
    try {
      const { data } = await axios.get(`/api/holiday?year=${year}`, { headers: authHeader() });
      setHolidays(data.holidays || []);
    } catch (err) {
      showToast.error(err.response?.data?.error || "Failed to load holidays");
    } finally {
      setLoadingHolidays(false);
    }
  }, [year]);

  useEffect(() => {
    loadHolidays();
  }, [loadHolidays]);

  useEffect(() => {
    axios
      .get("/api/leave/policy", { headers: authHeader() })
      .then(({ data }) => setPolicy(data.policy || []))
      .catch(() => showToast.error("Failed to load leave policy"));
  }, []);

  const addHoliday = async (e) => {
    e.preventDefault();
    setAdding(true);
    try {
      const { data } = await axios.post("/api/holiday", form, { headers: authHeader() });
      showToast.success(`Holiday "${data.holiday.name}" added`);
      setForm({ name: "", date: "", description: "" });
      const addedYear = new Date(data.holiday.date).getUTCFullYear();
      if (addedYear !== year) setYear(addedYear);
      else loadHolidays();
    } catch (err) {
      showToast.error(err.response?.data?.error || "Failed to add holiday");
    } finally {
      setAdding(false);
    }
  };

  const deleteHoliday = (h) => {
    showToast.confirm(`Delete holiday "${h.name}"?`, async () => {
      try {
        await axios.delete(`/api/holiday/${h._id}`, { headers: authHeader() });
        showToast.success("Holiday deleted");
        loadHolidays();
      } catch (err) {
        showToast.error(err.response?.data?.error || "Failed to delete holiday");
      }
    });
  };

  const savePolicy = async () => {
    const invalid = policy.find(
      (p) => !Number.isInteger(Number(p.daysPerYear)) || p.daysPerYear === "" || Number(p.daysPerYear) < 0 || Number(p.daysPerYear) > 366
    );
    if (invalid) {
      showToast.error(`Days for ${invalid.leaveType} must be a whole number between 0 and 366`);
      return;
    }
    setSavingPolicy(true);
    try {
      const { data } = await axios.put(
        "/api/leave/policy",
        { policy: policy.map((p) => ({ leaveType: p.leaveType, daysPerYear: Number(p.daysPerYear) })) },
        { headers: authHeader() }
      );
      setPolicy(data.policy);
      showToast.success("Leave policy saved");
    } catch (err) {
      showToast.error(err.response?.data?.error || "Failed to save leave policy");
    } finally {
      setSavingPolicy(false);
    }
  };

  return (
    <div className="p-3 md:p-6 space-y-8">
      <div>
        <h2 className="text-xl md:text-2xl font-bold text-gray-100">Holidays & Leave Policy</h2>
        <p className="text-sm text-gray-400 mt-1">
          Public holidays and weekends are not counted as leave days and are left out of payroll working days.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        {/* Holiday calendar */}
        <section className="xl:col-span-3 bg-[#242b35] border border-gray-700/50 rounded-2xl p-4 md:p-6 shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-100">Public holidays</h3>
            <div className="flex items-center gap-2">
              <label htmlFor="holidayYear" className="text-sm text-gray-400">
                Year
              </label>
              <input
                id="holidayYear"
                type="number"
                min={2000}
                max={2100}
                value={year}
                onChange={(e) => {
                  const y = Number(e.target.value);
                  if (y >= 2000 && y <= 2100) setYear(y);
                }}
                className="w-24 bg-[#1a1f26] border border-gray-600 text-gray-200 rounded-xl px-3 py-1.5"
              />
            </div>
          </div>

          <form onSubmit={addHoliday} className="grid grid-cols-1 md:grid-cols-12 gap-3 mb-5">
            <input
              className={`${inputClass} md:col-span-4`}
              placeholder="Holiday name"
              required
              maxLength={100}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <input
              type="date"
              className={`${inputClass} md:col-span-3`}
              required
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
            <input
              className={`${inputClass} md:col-span-3`}
              placeholder="Description (optional)"
              maxLength={300}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
            <button
              type="submit"
              disabled={adding}
              className="md:col-span-2 flex items-center justify-center gap-2 bg-blue-600 text-white rounded-xl px-3 py-2 font-semibold hover:bg-blue-700 disabled:opacity-50"
            >
              <FaPlus /> {adding ? "Adding…" : "Add"}
            </button>
          </form>

          {loadingHolidays ? (
            <p className="text-gray-400 text-sm">Loading…</p>
          ) : holidays.length === 0 ? (
            <p className="text-gray-400 text-sm">No holidays added for {year} yet.</p>
          ) : (
            <ul className="divide-y divide-gray-700">
              {holidays.map((h) => (
                <li key={h._id} className="flex items-center justify-between py-3 gap-3">
                  <div className="min-w-0">
                    <p className="text-gray-100 font-medium">{h.name}</p>
                    <p className="text-xs text-gray-400">
                      {new Date(h.date).toLocaleDateString(undefined, {
                        timeZone: "UTC",
                        weekday: "long",
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                      {h.description ? ` · ${h.description}` : ""}
                    </p>
                  </div>
                  <button
                    onClick={() => deleteHoliday(h)}
                    className="p-2 rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-600/10"
                    aria-label={`Delete ${h.name} (${formatDay(h.date)})`}
                  >
                    <FaTrash />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Leave policy */}
        <section className="xl:col-span-2 bg-[#242b35] border border-gray-700/50 rounded-2xl p-4 md:p-6 shadow-lg">
          <h3 className="text-lg font-semibold text-gray-100 mb-1">Yearly leave allowance</h3>
          <p className="text-xs text-gray-400 mb-4">
            Working days each employee may take per calendar year. Pending requests reserve days until reviewed.
          </p>
          <div className="space-y-3">
            {policy.map((p, i) => (
              <div key={p.leaveType} className="flex items-center justify-between gap-3">
                <label htmlFor={`policy-${i}`} className="text-gray-200 text-sm">
                  {p.leaveType}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id={`policy-${i}`}
                    type="number"
                    min={0}
                    max={366}
                    step={1}
                    value={p.daysPerYear}
                    onChange={(e) =>
                      setPolicy((list) =>
                        list.map((x, j) => (j === i ? { ...x, daysPerYear: e.target.value } : x))
                      )
                    }
                    className="w-24 bg-[#1a1f26] border border-gray-600 text-gray-200 rounded-xl px-3 py-1.5 text-right"
                  />
                  <span className="text-xs text-gray-500 w-8">days</span>
                </div>
              </div>
            ))}
          </div>
          <button
            onClick={savePolicy}
            disabled={savingPolicy || !policy.length}
            className="mt-6 w-full flex items-center justify-center gap-2 bg-blue-600 text-white rounded-xl px-4 py-2 font-semibold hover:bg-blue-700 disabled:opacity-50"
          >
            <FaSave /> {savingPolicy ? "Saving…" : "Save policy"}
          </button>
        </section>
      </div>
    </div>
  );
};

export default LeaveSettings;
