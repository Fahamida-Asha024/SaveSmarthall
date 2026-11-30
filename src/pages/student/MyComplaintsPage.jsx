import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, SlidersHorizontal } from "lucide-react";

import { getMyComplaints } from "../../api/studentApi";
import useFetch from "../../hooks/useFetch";
import StatusBadge from "../../components/common/Badge/StatusBadge";
import CategoryIcon from "../../components/common/CategoryIcon";
import SearchBar from "../../components/common/SearchBar";
import Pagination from "../../components/common/Pagination";
import FilterPanel from "../../components/common/FilterPanel";
import EmptyState from "../../components/common/EmptyState";
import Loader from "../../components/common/Loader";
import ErrorState from "../../components/common/ErrorState";

const PAGE_SIZE = 5;

// স্ট্যাটাস গ্রুপিং (ব্যাকএন্ডের স্ট্যাটাসের সাথে মিলানো হয়েছে)
const CHIP_GROUPS = {
  All: null,
  Pending: ["Pending"],
  "In Progress": ["Assigned", "In Progress"],
  Resolved: ["Resolved", "Closed"],
  Reopened: ["Reopened"],
};

const CATEGORIES = ["Electrical", "Plumbing", "Internet", "Cleaning", "Furniture", "Dining", "Security", "Environment", "Other"];
const PRIORITIES = ["Low", "Medium", "High", "Critical"];

function countForChip(complaints, chipLabel) {
  const statuses = CHIP_GROUPS[chipLabel];
  if (!statuses) return complaints.length;
  return complaints.filter((c) => statuses.includes(c.status)).length;
}

function ComplaintRow({ complaint }) {
  return (
    <div className="flex flex-col gap-3 border-b border-slate-100 py-4 last:border-b-0 sm:flex-row sm:items-center sm:gap-4">
      <CategoryIcon category={complaint.category} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-800">{complaint.title}</p>
        <p className="mt-0.5 text-xs text-slate-500">{complaint.category}</p>
        <p className="mt-0.5 text-xs text-slate-400">
          {complaint.complaint_code} • {new Date(complaint.created_at).toLocaleDateString(undefined, {
            month: "short", day: "numeric", year: "numeric",
          })}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-start gap-1 sm:items-end">
        <StatusBadge status={complaint.status} />
      </div>
      <Link
        to={`/student/complaints/${complaint.id}`}
        className="flex shrink-0 items-center gap-1 rounded-lg border border-indigo-200 px-3 py-2 text-sm font-medium text-indigo-600 transition hover:bg-indigo-50 sm:ml-2"
      >
        View Details <ChevronRight className="h-4 w-4" />
      </Link>
    </div>
  );
}

export default function MyComplaintsPage() {
  // রিয়েল API থেকে ডেটা আনা
  const { data: complaints, loading, error, reload } = useFetch(() => getMyComplaints(), []);

  const [activeChip, setActiveChip] = useState("All");
  const [search, setSearch] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [filterValues, setFilterValues] = useState({});
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    let result = complaints ? [...complaints] : [];

    // ১. স্ট্যাটাস চিপ ফিল্টার
    const chipStatuses = CHIP_GROUPS[activeChip];
    if (chipStatuses) {
      result = result.filter((c) => chipStatuses.includes(c.status));
    }

    // ২. সার্চ (title বা ID)
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      result = result.filter(
        (c) => c.title.toLowerCase().includes(q) || c.complaint_code.toLowerCase().includes(q)
      );
    }

    // ৩. এক্সট্রা ফিল্টার (Category, Priority)
    if (filterValues.category && filterValues.category !== "All") {
      result = result.filter((c) => c.category === filterValues.category);
    }
    if (filterValues.priority && filterValues.priority !== "All") {
      result = result.filter((c) => c.priority === filterValues.priority);
    }

    // নতুনগুলো আগে দেখানো
    result.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return result;
  }, [complaints, activeChip, search, filterValues]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (loading || !complaints) return <Loader label="Loading complaints..." />;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">My Complaints</h1>
          <p className="text-sm text-slate-500">View and track all your submitted complaints</p>
        </div>
        <div className="flex gap-2">
          <div className="w-56 sm:w-72">
            <SearchBar value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search by title or ID..." />
          </div>
          <button
            onClick={() => setShowFilters((s) => !s)}
            className={`flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition
              ${showFilters ? "border-indigo-300 bg-indigo-50 text-indigo-600" : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50"}`}
          >
            <SlidersHorizontal className="h-4 w-4" /> Filters
          </button>
        </div>
      </div>

      {/* Optional filters */}
      {showFilters && (
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <FilterPanel
            filters={[
              { key: "category", label: "Category", options: CATEGORIES },
              { key: "priority", label: "Priority", options: PRIORITIES },
            ]}
            values={filterValues}
            onChange={(k, v) => { setFilterValues((p) => ({ ...p, [k]: v })); setPage(1); }}
          />
        </div>
      )}

      {/* Status chips */}
      <div className="flex flex-wrap gap-2">
        {Object.keys(CHIP_GROUPS).map((chip) => {
          const active = activeChip === chip;
          const count = countForChip(complaints, chip);
          return (
            <button
              key={chip}
              onClick={() => { setActiveChip(chip); setPage(1); }}
              className={`flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition
                ${active
                  ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}
            >
              {chip}
              <span
                className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-xs font-semibold
                  ${active ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-500"}`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Complaint list */}
      <div className="rounded-2xl border border-slate-200 bg-white p-2 sm:p-4">
        {paginated.length === 0 ? (
          <EmptyState
            title="No complaints found"
            message="Try adjusting your search or filters."
          />
        ) : (
          <div className="divide-y divide-slate-100 px-2">
            {paginated.map((c) => (
              <ComplaintRow key={c.id} complaint={c} />
            ))}
          </div>
        )}
      </div>

      {/* Pagination */}
      {filtered.length > 0 && (
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      )}
    </div>
  );
}