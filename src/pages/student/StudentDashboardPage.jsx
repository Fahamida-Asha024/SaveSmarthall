import React from "react";
import { Link } from "react-router-dom";
import {
  PlusCircle, FileText, ChevronRight,
  Clock, Loader2, CheckCircle2, RotateCcw, Inbox
} from "lucide-react";

import { getStudentDashboard, getMyComplaints } from "../../api/studentApi";
import useFetch from "../../hooks/useFetch";
import Loader from "../../components/common/Loader";
import ErrorState from "../../components/common/ErrorState";
import StatusBadge from "../../components/common/Badge/StatusBadge";
import CategoryIcon from "../../components/common/CategoryIcon";
import { mockNotifications } from "../../mockStudentData";

// ---------------- নতুন আধুনিক Stat Card ----------------
function StatCard({ label, value, icon: Icon, color }) {
  const colors = {
    indigo: { bg: "bg-indigo-50", text: "text-indigo-600", iconBg: "bg-indigo-100" },
    amber: { bg: "bg-amber-50", text: "text-amber-600", iconBg: "bg-amber-100" },
    sky: { bg: "bg-sky-50", text: "text-sky-600", iconBg: "bg-sky-100" },
    emerald: { bg: "bg-emerald-50", text: "text-emerald-600", iconBg: "bg-emerald-100" },
    rose: { bg: "bg-rose-50", text: "text-rose-600", iconBg: "bg-rose-100" },
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
      <div className="flex items-start justify-between relative z-10">
        <div>
          <p className="text-sm font-medium text-slate-500 mb-1">{label}</p>
          <p className="text-3xl font-extrabold text-slate-800">{value}</p>
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${colors[color].iconBg} ${colors[color].text}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      {/* ব্যাকগ্রাউন্ডে হালকা কালার ইফেক্ট */}
      <div className={`absolute -bottom-6 -right-6 h-24 w-24 rounded-full ${colors[color].bg} opacity-50`} />
    </div>
  );
}

// ---------------- Complaint row ----------------
function ComplaintRow({ complaint }) {
  return (
    <Link
      to={`/student/complaints/${complaint.complaint_code || complaint.id}`}
      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl p-4 transition hover:bg-slate-50 border-b border-slate-50 last:border-0"
    >
      <div className="flex items-center gap-4 min-w-0">
        <CategoryIcon category={complaint.category} size="md" />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-800">{complaint.title}</p>
          <p className="text-xs font-medium text-slate-400 mt-0.5">{complaint.complaint_code || complaint.id}</p>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <StatusBadge status={complaint.status} />
      </div>
    </Link>
  );
}

export default function StudentDashboardPage() {
  const { data: dashData, loading: dashLoading, error: dashError, reload: dashReload } = useFetch(() => getStudentDashboard(), []);
  const { data: complaints, loading: compLoading } = useFetch(() => getMyComplaints(), []);

  if (dashError) return <ErrorState message={dashError} onRetry={dashReload} />;
  if (dashLoading || compLoading) return <Loader label="Loading dashboard..." />;

  const counts = dashData?.counts || { total: 0, pending: 0, inProgress: 0, resolved: 0, reopened: 0 };
  const recentlySubmitted = complaints ? complaints.slice(0, 4) : [];
  const recentNotifications = [...mockNotifications].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, 3);

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      
      {/* হেডার সেকশন */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Welcome back, Rafiul 👋</h1>
          <p className="text-sm text-slate-500 mt-1">Here's an overview of your hall complaints.</p>
        </div>
        <Link 
          to="/student/complaints/new" 
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-200 hover:bg-indigo-700 transition"
        >
          <PlusCircle className="h-4 w-4" /> Submit New Complaint
        </Link>
      </div>

      {/* আধুনিক স্ট্যাট কার্ডসমূহ */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard label="Total Complaints" value={counts.total} icon={Inbox} color="indigo" />
        <StatCard label="Pending" value={counts.pending} icon={Clock} color="amber" />
        <StatCard label="In Progress" value={counts.inProgress} icon={Loader2} color="sky" />
        <StatCard label="Resolved" value={counts.resolved} icon={CheckCircle2} color="emerald" />
        <StatCard label="Reopened" value={counts.reopened} icon={RotateCcw} color="rose" />
      </div>

      {/* মূল কন্টেন্ট গ্রিড (মাঝখানের লিংকগুলো বাদ দেওয়া হয়েছে) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-2">
        
        {/* রিসেন্ট কমপ্লেইন (২ কলাম) */}
        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-bold text-slate-800">Recent Complaints</h2>
            <Link to="/student/complaints" className="flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700">
              View All <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="space-y-1">
            {recentlySubmitted.length === 0 ? (
              <div className="py-12 text-center">
                <FileText className="h-10 w-10 text-slate-200 mx-auto mb-3" />
                <p className="text-sm text-slate-400">You haven't submitted any complaints yet.</p>
              </div>
            ) : (
              recentlySubmitted.map((c) => <ComplaintRow key={c.id} complaint={c} />)
            )}
          </div>
        </div>

        {/* নোটিফিকেশনস (১ কলাম) */}
        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm lg:col-span-1">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-bold text-slate-800">Notifications</h2>
            <Link to="/student/notifications" className="flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700">
              View All <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="space-y-3">
            {recentNotifications.map((n) => (
              <div
                key={n.id}
                className={`rounded-xl border p-4 transition ${n.read ? "border-slate-100 bg-white" : "border-indigo-100 bg-indigo-50/30"}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-800 line-clamp-1">{n.title}</p>
                  {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-indigo-500" />}
                </div>
                <p className="mt-1 text-xs text-slate-500 line-clamp-2 leading-relaxed">{n.message}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
      
    </div>
  );
}