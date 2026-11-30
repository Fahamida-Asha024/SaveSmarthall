import React, { useState } from "react";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import { Download } from "lucide-react";
import { getReports } from "../../../api/adminApi";
import useFetch from "../../../hooks/useFetch";
import DateRangePicker from "../../../components/common/DateRangePicker";
import Loader from "../../../components/common/Loader";
import ErrorState from "../../../components/common/ErrorState";

/* ------------------------------------------------------------------
   HallMate — System-Wide Reports
   ------------------------------------------------------------------
   Requires: npm install recharts
   Data ashe getReports({ startDate, endDate }) theke. Date range
   bodlale notun kore fetch hoy.
------------------------------------------------------------------- */

const COLORS = ["#6366f1", "#0ea5e9", "#f59e0b", "#ef4444", "#10b981", "#a855f7", "#f97316", "#84cc16"];

function downloadCsv(report) {
  const rows = [
    ["Section", "Label", "Value"],
    ...report.byCategory.map((r) => ["By Category", r.category, r.count]),
    ...report.byPriority.map((r) => ["By Priority", r.priority, r.count]),
    ...report.overTime.map((r) => ["Over Time (submitted)", r.month, r.submitted]),
    ...report.overTime.map((r) => ["Over Time (resolved)", r.month, r.resolved]),
  ];
  const csv = rows.map((r) => r.join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "hallmate-report.csv";
  a.click();
  URL.revokeObjectURL(url);
}

function StatBlock({ label, value, suffix = "" }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center">
      <p className="text-2xl font-bold text-slate-900">{value}{suffix}</p>
      <p className="mt-1 text-sm text-slate-500">{label}</p>
    </div>
  );
}

function ChartCard({ title, children }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="mb-4 text-sm font-semibold text-slate-800">{title}</h2>
      <div className="h-64">{children}</div>
    </div>
  );
}

export default function ReportsPage() {
  const [dateRange, setDateRange] = useState({ startDate: "", endDate: "" });

  const { data: report, loading, error, reload } = useFetch(
    () => getReports(dateRange),
    [dateRange]
  );

  if (error) return <ErrorState message={error} onRetry={reload} />;

  const stats = report?.resolutionStats;
  const counts = report?.counts;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Reports & Analytics</h1>
          <p className="text-sm text-slate-500">System-wide complaint statistics across all halls</p>
        </div>
        <button
          type="button"
          onClick={() => report && downloadCsv(report)}
          disabled={!report}
          className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          <Download className="h-4 w-4" /> Export Report
        </button>
      </div>

      {/* Date range filter */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <DateRangePicker
          startDate={dateRange.startDate}
          endDate={dateRange.endDate}
          onChange={setDateRange}
        />
      </div>

      {loading && !report && <Loader label="Loading report..." />}

      {report && (
        <div className={`space-y-6 transition ${loading ? "opacity-60" : ""}`}>
          {/* Summary stat blocks */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <StatBlock label="Total Complaints" value={counts.total} />
            <StatBlock label="Resolution Rate" value={stats.resolutionRate} suffix="%" />
            <StatBlock label="Avg. Resolution Time" value={stats.avgResolutionTimeDays} suffix=" days" />
            <StatBlock label="Reopened Rate" value={stats.reopenedRate} suffix="%" />
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <ChartCard title="Complaints by Category">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={report.byCategory} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" />
                  <YAxis type="category" dataKey="category" width={80} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#6366f1" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Complaints by Priority">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={report.byPriority}
                    dataKey="count"
                    nameKey="priority"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={3}
                  >
                    {report.byPriority.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Complaints Over Time">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={report.overTime}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="submitted" stroke="#6366f1" strokeWidth={2} />
                  <Line type="monotone" dataKey="resolved" stroke="#10b981" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Resolved vs Unresolved">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={[
                      { name: "Resolved/Closed", value: counts.resolved + counts.closed },
                      { name: "Unresolved", value: counts.pending + counts.inProgress + counts.reopened },
                    ]}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={3}
                  >
                    <Cell fill="#10b981" />
                    <Cell fill="#f59e0b" />
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>
        </div>
      )}
    </div>
  );
}