import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";

import { getHallComplaints } from "../../api/hallAuthorityApi"; // আপনার তৈরি করা API
import useFetch from "../../hooks/useFetch";
import StatusBadge from "../../components/common/Badge/StatusBadge";
import PriorityBadge from "../../components/common/Badge/PriorityBadge";
import CategoryIcon from "../../components/common/CategoryIcon";
import SearchBar from "../../components/common/SearchBar";
import FilterPanel from "../../components/common/FilterPanel";
import SortDropdown from "../../components/common/SortDropdown";
import Pagination from "../../components/common/Pagination";
import EmptyState from "../../components/common/EmptyState";
import Loader from "../../components/common/Loader";
import ErrorState from "../../components/common/ErrorState";

const PAGE_SIZE = 6;

const CATEGORIES = ["Electrical", "Plumbing", "Internet", "Cleaning", "Furniture", "Dining", "Security", "Environment", "Other"];
const PRIORITIES = ["Low", "Medium", "High", "Critical"];
const STATUSES = ["Pending", "Assigned", "In Progress", "Resolved", "Closed", "Reopened"];

export default function AllComplaintsPage() {
  // রিয়েল API থেকে ডেটা লোড
  const { data: complaints, loading, error, reload } = useFetch(() => getHallComplaints(), []);

  const [search, setSearch] = useState("");
  const [filterValues, setFilterValues] = useState({});
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    let result = complaints ? [...complaints] : [];

    // ১. সার্চ (Title, Complaint Code, Student Name)
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      result = result.filter(
        (c) => c.title.toLowerCase().includes(q) || 
               c.complaint_code.toLowerCase().includes(q) || 
               c.student_name.toLowerCase().includes(q)
      );
    }

    // ২. ফিল্টারসমূহ
    if (filterValues.category && filterValues.category !== "All") result = result.filter((c) => c.category === filterValues.category);
    if (filterValues.priority && filterValues.priority !== "All") result = result.filter((c) => c.priority === filterValues.priority);
    if (filterValues.status && filterValues.status !== "All") result = result.filter((c) => c.status === filterValues.status);

    // ৩. সর্টিং (Sorting)
    const priorityRank = { Critical: 4, High: 3, Medium: 2, Low: 1 };
    if (sort === "newest") result.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    if (sort === "oldest") result.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    if (sort === "priority") result.sort((a, b) => priorityRank[b.priority] - priorityRank[a.priority]);

    return result;
  }, [complaints, search, filterValues, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (loading || !complaints) return <Loader label="Loading complaints..." />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">All Complaints</h1>
        <p className="text-sm text-slate-500">Every complaint submitted by students in your hall</p>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="w-full sm:w-72">
            <SearchBar value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search complaints, students..." />
          </div>
          <SortDropdown value={sort} onChange={setSort} />
        </div>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <FilterPanel
            filters={[
              { key: "category", label: "Category", options: CATEGORIES },
              { key: "priority", label: "Priority", options: PRIORITIES },
              { key: "status", label: "Status", options: STATUSES },
            ]}
            values={filterValues}
            onChange={(k, v) => { setFilterValues((p) => ({ ...p, [k]: v })); setPage(1); }}
          />
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-2 sm:p-4">
        {paginated.length === 0 ? (
          <EmptyState title="No complaints found" message="Try adjusting your search or filters." />
        ) : (
          <div className="divide-y divide-slate-100 px-2">
            {paginated.map((c) => (
              <div key={c.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:gap-4">
                <CategoryIcon category={c.category} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-800">{c.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{c.student_name} • Room {c.room_number}</p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {c.complaint_code} • {new Date(c.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-start gap-1 sm:items-end">
                  <StatusBadge status={c.status} />
                  <PriorityBadge priority={c.priority} />
                </div>
                {/* ডিটেইলস পেজে যাওয়ার লিংক */}
                <Link
                  to={`/hall-authority/complaints/${c.id}`}
                  className="flex shrink-0 items-center gap-1 rounded-lg border border-indigo-200 px-3 py-2 text-sm font-medium text-indigo-600 transition hover:bg-indigo-50 sm:ml-2"
                >
                  View <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>

      {filtered.length > 0 && <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />}
    </div>
  );
}