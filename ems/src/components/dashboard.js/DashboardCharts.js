// src/components/dashboard.js/DashboardCharts.js
// Admin dashboard charts (Recharts). Colours follow the validated dark palette:
// one blue for single-series magnitude, fixed status colours for leave states.
import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
} from "recharts";
import { authHeader, money } from "../../utils/tableStyles";

const SURFACE = "#242b35";
const INK = "#e5e7eb";
const INK_2 = "#9ca3af";
const GRID = "#374151";
const BLUE = "#338ced";
const NEUTRAL = "#6b7280";
const LEAVE_COLORS = {
  Approved: "#0aac23",
  Pending: "#fbb315",
  Rejected: "#dc3c3d",
  Cancelled: NEUTRAL,
};

const axisProps = {
  stroke: GRID,
  tick: { fill: INK_2, fontSize: 12 },
  tickLine: false,
};

const tooltipProps = {
  cursor: { fill: "rgba(255,255,255,0.05)" },
  contentStyle: {
    background: "#1a1f26",
    border: "1px solid #374151",
    borderRadius: 10,
    color: INK,
    fontSize: 13,
  },
  labelStyle: { color: INK, fontWeight: 600, marginBottom: 4 },
  itemStyle: { color: INK },
};

/** Card with a title, the chart, and a collapsible data table for accessibility. */
function ChartCard({ title, subtitle, table, children, className = "" }) {
  return (
    <section className={`bg-[#242b35] border border-gray-700/50 rounded-xl shadow-lg p-4 md:p-5 ${className}`}>
      <h4 className="text-base md:text-lg font-semibold text-gray-100">{title}</h4>
      {subtitle && <p className="text-xs text-gray-400 mb-3">{subtitle}</p>}
      <div className="mt-2">{children}</div>
      {table && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-xs text-gray-400 hover:text-gray-200 select-none">
            Show data table
          </summary>
          <div className="overflow-x-auto mt-2">
            <table className="w-full text-xs text-gray-300">
              <thead>
                <tr className="border-b border-gray-700 text-gray-400">
                  {table.columns.map((c) => (
                    <th key={c} className="text-left py-1 pr-3 font-medium">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((r, i) => (
                  <tr key={i} className="border-b border-gray-700/40">
                    {r.map((v, j) => (
                      <td key={j} className="py-1 pr-3">
                        {v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </section>
  );
}

const Empty = ({ text }) => (
  <div className="h-56 flex items-center justify-center text-sm text-gray-500">{text}</div>
);

const DashboardCharts = () => {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    axios
      .get("/api/dashboard/analytics", { headers: authHeader() })
      .then(({ data: d }) => setData(d))
      .catch((err) => setError(err.response?.data?.error || "Could not load charts"));
  }, []);

  if (error) return <p className="mt-8 text-sm text-red-400">{error}</p>;
  if (!data) return <p className="mt-8 text-sm text-gray-400">Loading charts…</p>;

  const { headcountByDepartment, attendanceToday, attendanceRateToday, leaveTrend, payrollTrend } = data;
  const leaveStatuses = ["Approved", "Pending", "Rejected", "Cancelled"];
  const hasLeaves = leaveTrend.some((m) => leaveStatuses.some((s) => m[s] > 0));
  const hasPayroll = payrollTrend.some((m) => m.total > 0);
  const marked = attendanceToday.filter((a) => a.status !== "Not marked").reduce((s, a) => s + a.count, 0);
  const deptHeight = Math.max(160, headcountByDepartment.length * 40 + 30);

  // Top rounded corners only on the topmost non-zero segment of each stack
  const topOf = (row) => [...leaveStatuses].reverse().find((s) => row[s] > 0);

  return (
    <div className="mt-8 md:mt-12">
      <h4 className="text-xl md:text-2xl font-bold text-gray-100 mb-2">Analytics</h4>
      <p className="text-sm md:text-base text-gray-400 mb-4 md:mb-6">Workforce, attendance, leave and payroll trends</p>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 md:gap-6">
        {/* Headcount by department */}
        <ChartCard
          title="Headcount by department"
          subtitle="Employees per department"
          table={{
            columns: ["Department", "Employees"],
            rows: headcountByDepartment.map((d) => [d.department, d.count]),
          }}
        >
          {headcountByDepartment.length === 0 ? (
            <Empty text="No employees yet" />
          ) : (
            <ResponsiveContainer width="100%" height={deptHeight}>
              <BarChart data={headcountByDepartment} layout="vertical" margin={{ left: 8, right: 36 }}>
                <CartesianGrid horizontal={false} stroke={GRID} strokeDasharray="0" strokeOpacity={0.6} />
                <XAxis type="number" allowDecimals={false} {...axisProps} />
                <YAxis type="category" dataKey="department" width={120} {...axisProps} axisLine={false} />
                <Tooltip {...tooltipProps} formatter={(v) => [v, "Employees"]} />
                <Bar
                  dataKey="count"
                  fill={BLUE}
                  radius={[0, 4, 4, 0]}
                  barSize={18}
                  name="Employees"
                  label={{ position: "right", fill: INK, fontSize: 12 }}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Today's attendance */}
        <ChartCard
          title="Today's attendance"
          subtitle={`${marked} of ${marked + (attendanceToday.find((a) => a.status === "Not marked")?.count || 0)} employees marked`}
          table={{ columns: ["Status", "Employees"], rows: attendanceToday.map((a) => [a.status, a.count]) }}
        >
          <div className="flex items-baseline gap-2 mb-2">
            <span className="text-3xl font-bold text-gray-100">{attendanceRateToday}%</span>
            <span className="text-xs text-gray-400">at work today (present, late, remote or half-day)</span>
          </div>
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={attendanceToday} layout="vertical" margin={{ left: 8, right: 36 }}>
              <CartesianGrid horizontal={false} stroke={GRID} strokeOpacity={0.6} />
              <XAxis type="number" allowDecimals={false} {...axisProps} />
              <YAxis type="category" dataKey="status" width={120} {...axisProps} axisLine={false} />
              <Tooltip {...tooltipProps} formatter={(v) => [v, "Employees"]} />
              <Bar
                dataKey="count"
                radius={[0, 4, 4, 0]}
                barSize={16}
                name="Employees"
                label={{ position: "right", fill: INK, fontSize: 12 }}
              >
                {attendanceToday.map((a) => (
                  <Cell key={a.status} fill={a.status === "Not marked" ? NEUTRAL : BLUE} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Leave requests per month */}
        <ChartCard
          title="Leave requests"
          subtitle="Requests per month by status, last 6 months"
          table={{
            columns: ["Month", ...leaveStatuses],
            rows: leaveTrend.map((m) => [m.label, ...leaveStatuses.map((s) => m[s])]),
          }}
        >
          {!hasLeaves ? (
            <Empty text="No leave requests in the last 6 months" />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={leaveTrend} margin={{ top: 8, right: 8, left: -16 }}>
                <CartesianGrid vertical={false} stroke={GRID} strokeOpacity={0.6} />
                <XAxis dataKey="label" {...axisProps} />
                <YAxis allowDecimals={false} {...axisProps} axisLine={false} />
                <Tooltip {...tooltipProps} />
                <Legend
                  wrapperStyle={{ fontSize: 12 }}
                  iconType="circle"
                  iconSize={8}
                  itemSorter={(item) => leaveStatuses.indexOf(item.value)}
                  formatter={(value) => <span style={{ color: INK_2 }}>{value}</span>}
                />
                {leaveStatuses.map((s) => (
                  <Bar key={s} dataKey={s} stackId="leave" fill={LEAVE_COLORS[s]} stroke={SURFACE} strokeWidth={2} barSize={28}>
                    {leaveTrend.map((row) => (
                      <Cell key={row.label} radius={topOf(row) === s ? [4, 4, 0, 0] : 0} />
                    ))}
                  </Bar>
                ))}
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Payroll cost */}
        <ChartCard
          title="Payroll cost"
          subtitle="Total net salary paid per pay period, last 6 months"
          table={{
            columns: ["Month", "Total net", "Payments"],
            rows: payrollTrend.map((m) => [m.label, money(m.total), m.payments]),
          }}
        >
          {!hasPayroll ? (
            <Empty text="No salary payments in the last 6 months" />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={payrollTrend} margin={{ top: 20, right: 8, left: 8 }}>
                <CartesianGrid vertical={false} stroke={GRID} strokeOpacity={0.6} />
                <XAxis dataKey="label" {...axisProps} />
                <YAxis
                  {...axisProps}
                  axisLine={false}
                  width={60}
                  tickFormatter={(v) => (v >= 1000 ? `$${Math.round(v / 100) / 10}k` : `$${v}`)}
                />
                <Tooltip
                  {...tooltipProps}
                  formatter={(v, _n, item) => [`${money(v)} (${item.payload.payments} payments)`, "Net paid"]}
                />
                <Bar dataKey="total" fill={BLUE} radius={[4, 4, 0, 0]} barSize={28} name="Net paid" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>
    </div>
  );
};

export default DashboardCharts;
