import React from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Clock } from "lucide-react";

import { getComplaintDetails } from "../../api/studentApi";
import { BASE_URL } from "../../api/apiClient";
import useFetch from "../../hooks/useFetch";
import StatusBadge from "../../components/common/Badge/StatusBadge";
import PriorityBadge from "../../components/common/Badge/PriorityBadge";
import CategoryIcon from "../../components/common/CategoryIcon";
import Loader from "../../components/common/Loader";
import ErrorState from "../../components/common/ErrorState";

const API_ORIGIN = BASE_URL.replace(/\/api$/, "");

export default function ComplaintDetailsPage() {
  const { id } = useParams();

  const { data: complaint, loading, error, reload } = useFetch(() => getComplaintDetails(id), [id]);

  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (loading || !complaint) return <Loader label="Loading complaint details..." />;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link to="/student/complaints" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
        <ArrowLeft className="h-4 w-4" /> Back to My Complaints
      </Link>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-start gap-4">
          <CategoryIcon category={complaint.category} size="md" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-400">{complaint.complaint_code}</p>
            <h1 className="mt-0.5 text-lg font-bold text-slate-900">{complaint.title}</h1>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <StatusBadge status={complaint.status} />
            <PriorityBadge priority={complaint.priority} />
          </div>
        </div>

        <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
          {complaint.description || "No description provided."}
        </p>

        {complaint.attachments?.length > 0 && (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {complaint.attachments.map((url) => (
              <a key={url} href={`${API_ORIGIN}${url}`} target="_blank" rel="noreferrer">
                <img
                  src={`${API_ORIGIN}${url}`}
                  alt=""
                  className="h-24 w-full rounded-lg border border-slate-200 object-cover hover:opacity-90"
                />
              </a>
            ))}
          </div>
        )}

        <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 text-sm sm:grid-cols-3">
          <div>
            <p className="text-slate-400">Category</p>
            <p className="font-medium text-slate-800">{complaint.category}</p>
          </div>
          <div>
            <p className="text-slate-400">Submitted Date</p>
            <p className="font-medium text-slate-800">
              {new Date(complaint.created_at).toLocaleDateString()}
            </p>
          </div>
          <div>
            <p className="text-slate-400">Expected Due Date</p>
            <p className="font-medium text-slate-800">
              {complaint.due_date ? new Date(complaint.due_date).toLocaleDateString() : "Not set yet"}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-800">
          <Clock className="h-4 w-4" /> Complaint Timeline
        </h2>

        <div className="relative ml-3 space-y-6 border-l border-slate-200">
          <div className="relative">
            <span className="absolute -left-[25px] top-1 flex h-4 w-4 items-center justify-center rounded-full bg-indigo-100 ring-4 ring-white">
              <span className="h-2 w-2 rounded-full bg-indigo-600" />
            </span>
            <p className="text-sm font-medium text-slate-800">Complaint Submitted</p>
            <p className="mt-0.5 text-xs text-slate-500">
              {new Date(complaint.created_at).toLocaleString()}
            </p>
          </div>

          {complaint.status !== "Pending" && (
            <div className="relative">
              <span className="absolute -left-[25px] top-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-100 ring-4 ring-white">
                <span className="h-2 w-2 rounded-full bg-emerald-600" />
              </span>
              <p className="text-sm font-medium text-slate-800">Status Updated: {complaint.status}</p>
              <p className="mt-0.5 text-xs text-slate-500">
                {complaint.status === "Rejected" && complaint.rejection_reason
                  ? `Reason: ${complaint.rejection_reason}`
                  : "Being handled by the hall authority."}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}