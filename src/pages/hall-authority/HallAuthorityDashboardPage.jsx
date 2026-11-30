import React from "react";
import { Link } from "react-router-dom";
import { Inbox, FileClock, Loader2, CheckCircle2, ChevronRight } from "lucide-react";
import { getAuthorityDashboard, getHallComplaints } from "../../api/hallAuthorityApi"; 
import useFetch from "../../hooks/useFetch";
import StatusBadge from "../../components/common/Badge/StatusBadge";
import Loader from "../../components/common/Loader";
import ErrorState from "../../components/common/ErrorState";

function StatCard({ label, value, icon: Icon, tone }) {
  const tones = {
    slate: "bg-slate-100 text-slate-600",
    indigo: "bg-indigo-100 text-indigo-600",
    amber: "bg-amber-100 text-amber-600",
    emerald: "bg-emerald-100 text-emerald-600",
  };
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${tones[tone]}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="mt-3 text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
}

export default function HallAuthorityDashboardPage() {
  const { data: dashData, loading: dashLoading, error: dashError, reload: dashReload } = useFetch(() => getAuthorityDashboard(), []);
  const { data: complaints, loading: compLoading } = useFetch(() => getHallComplaints(), []);

  if (dashError) return <ErrorState message={dashError} onRetry={dashReload} />;
  if (dashLoading || compLoading) return <Loader label="Loading dashboard..." />;

  const counts = dashData?.counts || { total: 0, pending: 0, inProgress: 0, resolved: 0 };
  
  // রিসেন্ট ৫টি কমপ্লেইন
  const recentComplaints = complaints ? complaints.slice(0, 5) : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-sm text-slate-500">Complaints & maintenance overview for your hall</p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        <StatCard label="Total Complaints" value={counts.total} icon={Inbox} tone="slate" />
        <StatCard label="Pending Review" value={counts.pending} icon={FileClock} tone="amber" />
        <StatCard label="In Progress" value={counts.inProgress} icon={Loader2} tone="indigo" />
        <StatCard label="Resolved" value={counts.resolved} icon={CheckCircle2} tone="emerald" />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-800">Recently Submitted Complaints</h2>
          <Link to="/hall-authority/complaints" className="flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700">
            View All <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="divide-y divide-slate-100">
          {recentComplaints.length === 0 ? (
             <p className="py-6 text-center text-sm text-slate-400">No complaints yet.</p>
          ) : (
            recentComplaints.map((c) => (
              <Link key={c.id} to={`/hall-authority/complaints/${c.id}`} className="flex items-center justify-between gap-3 py-3 transition hover:bg-slate-50 px-2 rounded-lg">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-800">{c.title}</p>
                </div><p className="text-xs text-slate-400">{c.student_name} • {c.complaint_code}</p>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <StatusBadge status={c.status} />
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}