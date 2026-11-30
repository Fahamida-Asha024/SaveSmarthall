import React, { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Play, CheckCircle2 } from "lucide-react";

import { getTaskDetails, updateTaskStatus } from "../../api/maintenanceApi";
import useFetch from "../../hooks/useFetch";
import MaintenanceStatusBadge from "../../components/common/Badge/MaintenanceStatusBadge";
import PriorityBadge from "../../components/common/Badge/PriorityBadge";
import Loader from "../../components/common/Loader";
import ErrorState from "../../components/common/ErrorState";
import { useToast } from "../../components/common/Toast";

export default function TaskDetailsPage() {
  const { id } = useParams();
  const toast = useToast();
  
  
  const { data: order, loading, error, reload } = useFetch(() => getTaskDetails(id), [id]);
  
  const [workerNotes, setWorkerNotes] = useState("");
  const [updating, setUpdating] = useState(false);

  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (loading || !order) return <Loader label="Loading task details..." />;
  const setStatus = async (newStatus) => {
    setUpdating(true);
    try {
      await updateTaskStatus(order.id, { status: newStatus, notes: workerNotes });
      toast?.showToast(`Task marked as ${newStatus}!`, "success");
      reload(); 
    } catch (err) {
      
      alert("ERROR: " + (err.message || "Failed to update status."));
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link to="/maintenance/dashboard" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
        <ArrowLeft className="h-4 w-4" /> Back to Dashboard
      </Link>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs text-slate-400">{order.complaint_code}</p>
            <h1 className="mt-1 text-xl font-bold text-slate-900">{order.title}</h1>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-2">
            <MaintenanceStatusBadge status={order.status} />
            <PriorityBadge priority={order.priority} />
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs text-slate-400">Student / Location</p>
            <p className="mt-1 text-sm font-medium text-slate-800">{order.student_name} • {order.hall_name}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Category</p>
            <p className="mt-1 text-sm font-medium text-slate-800">{order.category}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Expected Completion</p>
            <p className="mt-1 text-sm font-medium text-slate-800">
              {order.expected_completion ? new Date(order.expected_completion).toLocaleDateString() : "N/A"}
            </p>
          </div>
        </div>

        <div className="mt-6 rounded-lg bg-slate-50 p-4">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
            Complaint Description
          </p>
          <p className="text-sm leading-6 text-slate-600">{order.description}</p>
          
          {order.assignment_instructions && (
            <div className="mt-3 border-t border-slate-200 pt-3">
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-indigo-500">
                Hall Authority Instructions
              </p>
              <p className="text-sm leading-6 text-indigo-700">{order.assignment_instructions}</p>
            </div>
          )}
        </div>
      </div>

      {/* Work Notes */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-800">Work Notes</h2>
        <p className="mt-1 text-xs text-slate-400">Add any relevant information about the work (visible to admin).</p>
        <textarea
          value={workerNotes}
          onChange={(e) => setWorkerNotes(e.target.value)}
          rows={4}
          placeholder="Write notes about the maintenance work..."
          className="mt-4 w-full resize-none rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
        />
      </div>

      {/* Actions */}
      {order.status !== "Resolved" && order.status !== "Closed" && (
        <div className="flex justify-end">
          {order.status === "Assigned" && (
            <button
              onClick={() => setStatus("In Progress")}
              disabled={updating}
              className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
            >
              <Play className="h-4 w-4" /> Start Work
            </button>
          )}

          {order.status === "In Progress" && (
            <button
              onClick={() => setStatus("Resolved")}
              disabled={updating}
              className="flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" /> Mark as Completed
            </button>
          )}
        </div>
      )}

      {(order.status === "Resolved" || order.status === "Closed") && (
         <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
           <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600 mb-2" />
           <p className="text-sm font-semibold text-emerald-800">Work Completed</p>
           <p className="text-xs text-emerald-600">This work order has been successfully resolved.</p>
         </div>
      )}
    </div>
  );
}