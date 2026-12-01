import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Eye } from "lucide-react";

import { getHallComplaints } from "../../api/hallAuthorityApi";
import useFetch from "../../hooks/useFetch";
import PriorityBadge from "../../components/common/Badge/PriorityBadge";
import CategoryIcon from "../../components/common/CategoryIcon";
import SearchBar from "../../components/common/SearchBar";
import EmptyState from "../../components/common/EmptyState";
import Loader from "../../components/common/Loader";
import ErrorState from "../../components/common/ErrorState";

export default function PendingComplaintsPage() {
  const { data: complaints, loading, error, reload } = useFetch(() => getHallComplaints(), []);
  const [search, setSearch] = useState("");

  const pending = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (complaints || [])
      .filter((c) => c.status === "Pending")
      .filter(
        (c) =>
          !q ||
          c.title.toLowerCase().includes(q) ||
          (c.student_name || "").toLowerCase().includes(q) ||
          c.complaint_code.toLowerCase().includes(q)
      )
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }, [complaints, search]);

  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (loading || !complaints) return <Loader label="Loading complaints..." />;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Pending Review</h1>
          <p className="text-sm text-slate-500">
            Complaints waiting for your review before assignment or rejection
          </p>
        </div>
        <div className="w-full sm:w-72">
          <SearchBar value={search} onChange={setSearch} placeholder="Search..." />
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-2 sm:p-4">
        {pending.length === 0 ? (
          <EmptyState title="Nothing to review" message="All complaints have been reviewed." />
        ) : (
          <div className="divide-y divide-slate-100 px-2">
            {pending.map((c) => (
              <div key={c.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:gap-4">
                <CategoryIcon category={c.category} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-800">{c.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{c.student_name}</p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {c.complaint_code} • Submitted{" "}
                    {new Date(c.created_at).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </p>
                </div>
                <PriorityBadge priority={c.priority} />
                <Link
                  to={`/hall-authority/complaints/${c.id}`}
                  className="flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-indigo-700 sm:ml-2"
                >
                  <Eye className="h-4 w-4" /> Review
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}