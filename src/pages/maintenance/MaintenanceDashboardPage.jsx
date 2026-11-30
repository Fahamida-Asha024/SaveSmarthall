import React from "react";
import { Link } from "react-router-dom";
import { ClipboardList, Bell, Loader2, PauseCircle, CheckCircle2, ChevronRight } from "lucide-react";
import { getMaintenanceDashboard, getMyTasks } from "../../api/maintenanceApi";
import useFetch from "../../hooks/useFetch";
import MaintenanceStatusBadge from "../../components/common/Badge/MaintenanceStatusBadge";
import PriorityBadge from "../../components/common/Badge/PriorityBadge";
import Loader from "../../components/common/Loader";
import ErrorState from "../../components/common/ErrorState";

function StatCard({ label, value, icon: Icon, tone }) {
  const tones = {
    sky: "bg-sky-100 text-sky-600",
    indigo: "bg-indigo-100 text-indigo-600",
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

export default function MaintenanceDashboardPage() {
  const { data: dashData, loading: dashLoading, error, reload } = useFetch(() => getMaintenanceDashboard(), []);
  const { data: tasks, loading: tasksLoading } = useFetch(() => getMyTasks(), []);

  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (dashLoading || tasksLoading) return <Loader label="Loading dashboard..." />;

  const counts = dashData?.counts || { total: 0, assigned: 0, inProgress: 0, completed: 0 };
  const orders = tasks || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">My Workspace</h1>
        <p className="text-sm text-slate-500">Here are your assigned work orders</p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <StatCard label="Assigned" value={counts.assigned} icon={Bell} tone="sky" />
        <StatCard label="In Progress" value={counts.inProgress} icon={Loader2} tone="indigo" />
        <StatCard label="Completed" value={counts.completed} icon={CheckCircle2} tone="emerald" />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-2 sm:p-4">
        <h2 className="mb-2 px-2 text-sm font-semibold text-slate-800">My Tasks</h2>
        <div className="divide-y divide-slate-100">
          {orders.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">No tasks assigned yet.</p>
          ) : (
            orders.map((wo) => (
              <div key={wo.id} className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:gap-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-800">{wo.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{wo.hall_name} • {wo.category}</p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {wo.complaint_code} • Due {wo.expected_completion ? new Date(wo.expected_completion).toLocaleDateString() : "N/A"}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-start gap-1 sm:items-end">
                  <MaintenanceStatusBadge status={wo.status} />
                  <PriorityBadge priority={wo.priority} />
                </div>
                <Link
                  to={`/maintenance/tasks/${wo.id}`}
                  className="flex shrink-0 items-center gap-1 rounded-lg border border-emerald-200 px-3 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50"
                >
                  Open <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}