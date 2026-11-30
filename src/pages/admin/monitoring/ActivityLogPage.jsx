import React, { useState } from "react";
import { getAuditLog, getAuditActions } from "../../../api/adminApi";
import useFetch from "../../../hooks/useFetch";
import useDebounce from "../../../hooks/useDebounce";
import SearchBar from "../../../components/common/SearchBar";
import FilterPanel from "../../../components/common/FilterPanel";
import DateRangePicker from "../../../components/common/DateRangePicker";
import Pagination from "../../../components/common/Pagination";
import EmptyState from "../../../components/common/EmptyState";
import RoleBadge from "../../../components/common/Badge/RoleBadge";
import Loader from "../../../components/common/Loader";
import ErrorState from "../../../components/common/ErrorState";

const PAGE_SIZE = 8;
const ROLES = ["Student", "Hall Authority", "Maintenance Staff", "Admin"];

export default function ActivityLogPage() {
  const [search, setSearch] = useState("");
  const [filterValues, setFilterValues] = useState({});
  const [dateRange, setDateRange] = useState({ startDate: "", endDate: "" });
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebounce(search);

  const { data, loading, error, reload } = useFetch(
    () =>
      getAuditLog({
        search: debouncedSearch,
        role: filterValues.role,
        action: filterValues.action,
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        page,
        pageSize: PAGE_SIZE,
      }),
    [debouncedSearch, filterValues, dateRange, page]
  );
  const { data: actionTypes } = useFetch(() => getAuditActions(), []);

  const logs = data?.items || [];
  const total = data?.total || 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Activity Log</h1>
        <p className="text-sm text-slate-500">Read-only audit trail of important system actions</p>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="w-full sm:w-72">
            <SearchBar
              value={search}
              onChange={(v) => { setSearch(v); setPage(1); }}
              placeholder="Search by user, action, or ID..."
            />
          </div>
          <FilterPanel
            filters={[
              { key: "role", label: "Role", options: ROLES },
              { key: "action", label: "Action", options: actionTypes || [] },
            ]}
            values={filterValues}
            onChange={(key, value) => { setFilterValues((p) => ({ ...p, [key]: value })); setPage(1); }}
          />
        </div>
        <DateRangePicker
          startDate={dateRange.startDate}
          endDate={dateRange.endDate}
          onChange={(v) => { setDateRange(v); setPage(1); }}
        />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white">
        {error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : loading && !data ? (
          <Loader label="Loading activity..." />
        ) : logs.length === 0 ? (
          <EmptyState title="No activity found" message="Try adjusting your search, filters, or date range." />
        ) : (
          <div className={`divide-y divide-slate-100 transition ${loading ? "opacity-60" : ""}`}>
            {logs.map((log) => (
              <div key={log.id} className="flex items-start gap-4 p-4">
                <div className="w-32 shrink-0 text-xs text-slate-400">
                  {new Date(log.timestamp).toLocaleString(undefined, {
                    month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
                  })}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-800">{log.action}</p>
                  <p className="mt-0.5 text-sm text-slate-500">{log.description}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-medium text-slate-700">{log.user}</p>
                  <div className="mt-1"><RoleBadge role={log.role} /></div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {total > 0 && (
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      )}
    </div>
  );
}