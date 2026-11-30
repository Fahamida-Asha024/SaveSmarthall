import React, { useState } from "react";
import { UserPlus } from "lucide-react";

import {
  getUsers,
  getHalls,
  createUser,
  updateUser,
  setUserStatus,
  deleteUser,
  resetUserPassword,
} from "../../api/adminApi";
import useFetch from "../../hooks/useFetch";
import useDebounce from "../../hooks/useDebounce";
import useCurrentAdmin from "../../hooks/useCurrentAdmin";

import UserTable from "./UserTable";
import UserDetailsModal from "./UserDetailsModal";
import CreateEditUserModal from "./CreateEditUserModal";
import SearchBar from "../common/SearchBar";
import FilterPanel from "../common/FilterPanel";
import Pagination from "../common/Pagination";
import ConfirmDialog from "../common/ConfirmDialog";
import EmptyState from "../common/EmptyState";
import ErrorState from "../common/ErrorState";
import Loader from "../common/Loader";
import { useToast } from "../common/Toast";

const PAGE_SIZE = 6;
const ROLES = ["Student", "Hall Authority", "Maintenance Staff", "Admin"];
const STATUSES = ["Active", "Inactive"];

export default function UserManagementView({
  fixedRole,
  title,
  subtitle,
  createLabel,
  emptyTitle,
  deleteWarning = "This cannot be undone.",
}) {
  const toast = useToast();
  const admin = useCurrentAdmin();

  const showHall = !fixedRole || fixedRole === "Hall Authority";

  const [search, setSearch] = useState("");
  const [filterValues, setFilterValues] = useState({});
  const [page, setPage] = useState(1);
  const [modalUser, setModalUser] = useState(undefined); // undefined = closed, {} = new, {...} = edit
  const [viewUser, setViewUser] = useState(null); // View Details popup
  const [confirmAction, setConfirmAction] = useState(null); // { type: "toggle" | "delete", user }
  const [saving, setSaving] = useState(false);

  const debouncedSearch = useDebounce(search);

  const { data, loading, error, reload } = useFetch(
    () =>
      getUsers({
        role: fixedRole || filterValues.role,
        status: filterValues.status,
        hall: filterValues.hall,
        search: debouncedSearch,
        page,
        pageSize: PAGE_SIZE,
      }),
    [fixedRole, filterValues, debouncedSearch, page]
  );

  const { data: halls } = useFetch(() => getHalls(), []);

  const users = data?.items || [];
  const total = data?.total || 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const filters = [];
  if (!fixedRole) filters.push({ key: "role", label: "Role", options: ROLES });
  if (showHall) filters.push({ key: "hall", label: "Hall", options: halls || [] });
  filters.push({ key: "status", label: "Status", options: STATUSES });

  const handleFilterChange = (key, value) => {
    setFilterValues((previous) => ({ ...previous, [key]: value }));
    setPage(1);
  };

  const handleSearchChange = (value) => {
    setSearch(value);
    setPage(1);
  };

  /* ---------- activate / deactivate / delete ---------- */

  const runConfirmedAction = async () => {
    const { type, user } = confirmAction;
    setConfirmAction(null);

    try {
      if (type === "toggle") {
        const nextStatus = user.status === "Active" ? "Inactive" : "Active";
        await setUserStatus(user.id, nextStatus);
        toast?.showToast(`${user.fullName} is now ${nextStatus.toLowerCase()}.`, "success");
      } else {
        await deleteUser(user.id);
        toast?.showToast(`${user.fullName} was deleted.`, "success");
        if (users.length === 1 && page > 1) setPage(page - 1);
      }
      reload();
    } catch (err) {
      toast?.showToast(err.message, "error");
    }
  };

  /* ---------- create / edit ---------- */

  const handleSaveUser = async (formData) => {
    const payload = {
      fullName: formData.fullName,
      email: formData.email,
      role: fixedRole || formData.role,
      hall: formData.hall,
      status: formData.status,
    };

    setSaving(true);
    try {
      if (formData.id) {
        await updateUser(formData.id, payload);
        toast?.showToast("User updated.", "success");
      } else {
        await createUser(payload);
        toast?.showToast("User created.", "success");
      }
      setModalUser(undefined);
      reload();
    } catch (err) {
      toast?.showToast(err.message, "error"); // modal open thake, user abar try korte pare
    } finally {
      setSaving(false);
    }
  };

  const isDelete = confirmAction?.type === "delete";
  const isActive = confirmAction?.user?.status === "Active";

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">{title}</h1>
          <p className="text-sm text-slate-500">{subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => setModalUser({})}
          className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          <UserPlus className="h-4 w-4" />
          {createLabel}
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full sm:w-80">
          <SearchBar
            value={search}
            onChange={handleSearchChange}
            placeholder="Search by name or email..."
          />
        </div>
        <FilterPanel filters={filters} values={filterValues} onChange={handleFilterChange} />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white">
        {error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : loading && !data ? (
          <Loader label="Loading users..." />
        ) : users.length === 0 ? (
          <EmptyState title={emptyTitle} message="Try adjusting your search or filters." />
        ) : (
          <div className={loading ? "opacity-60 transition" : "transition"}>
            <UserTable
              users={users}
              showHallColumn={showHall}
              currentUserId={admin?.id}
              onView={setViewUser}
              onEdit={setModalUser}
              onToggleStatus={(user) => setConfirmAction({ type: "toggle", user })}
              onDelete={(user) => setConfirmAction({ type: "delete", user })}
              onResetPassword={(user) => resetUserPassword(user.id)}
            />
          </div>
        )}
      </div>

      {total > 0 && (
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      )}

      <UserDetailsModal
        user={viewUser}
        onClose={() => setViewUser(null)}
        onEdit={(user) => {
          setViewUser(null);
          setModalUser(user);
        }}
      />

      <CreateEditUserModal
        open={modalUser !== undefined}
        initialUser={modalUser}
        fixedRole={fixedRole}
        halls={halls || []}
        saving={saving}
        onSave={handleSaveUser}
        onClose={() => setModalUser(undefined)}
      />

      <ConfirmDialog
        open={!!confirmAction}
        title={
          isDelete
            ? `Delete ${confirmAction?.user?.fullName}?`
            : `${isActive ? "Deactivate" : "Activate"} this account?`
        }
        message={
          isDelete
            ? `${confirmAction?.user?.fullName} will be permanently removed. ${deleteWarning}`
            : `${confirmAction?.user?.fullName}'s account will be ${isActive ? "deactivated" : "activated"}.`
        }
        confirmLabel={isDelete ? "Delete" : "Confirm"}
        variant={isDelete ? "danger" : "default"}
        onConfirm={runConfirmedAction}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}