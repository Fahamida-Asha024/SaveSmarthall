import React, { useEffect } from "react";
import { X, Mail, ShieldCheck, Building2, CalendarPlus, Clock, Hash, Pencil } from "lucide-react";
import RoleBadge from "../common/Badge/RoleBadge";
import AccountStatusBadge from "../common/Badge/AccountStatusBadge";

/* ------------------------------------------------------------------
   Read-only user details popup (UserTable -> "View Details").
   Esc ba baire click korle bondho hoy. "Edit" button chaple
   details bondho hoye edit modal khole.
------------------------------------------------------------------- */

function formatDate(value, withTime = false) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
  });
}

function DetailRow({ icon: Icon, label, children }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-slate-50 py-3 last:border-b-0">
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <Icon className="h-4 w-4 text-slate-400" />
        {label}
      </div>
      <div className="text-right text-sm font-medium text-slate-800">{children}</div>
    </div>
  );
}

export default function UserDetailsModal({ user, onClose, onEdit }) {
  useEffect(() => {
    if (!user) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [user, onClose]);

  if (!user) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between">
          <h3 className="text-base font-semibold text-slate-900">User Details</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Header */}
        <div className="mb-3 flex items-center gap-3">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xl font-semibold text-slate-600">
            {user.fullName?.charAt(0)}
          </div>
          <div className="min-w-0">
            <p className="truncate text-base font-semibold text-slate-900">{user.fullName}</p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <RoleBadge role={user.role} />
              <AccountStatusBadge status={user.status} />
            </div>
          </div>
        </div>

        {/* Details */}
        <div>
          <DetailRow icon={Mail} label="Email">
            <span className="break-all">{user.email}</span>
          </DetailRow>
          <DetailRow icon={ShieldCheck} label="Role">{user.role}</DetailRow>
          <DetailRow icon={Building2} label="Hall">{user.hall || "—"}</DetailRow>
          <DetailRow icon={CalendarPlus} label="Created">{formatDate(user.createdAt)}</DetailRow>
          <DetailRow icon={Clock} label="Last Active">{formatDate(user.lastActive, true)}</DetailRow>
          <DetailRow icon={Hash} label="User ID">
            <span className="font-mono text-xs">{user.id}</span>
          </DetailRow>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Close
          </button>
          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(user)}
              className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              <Pencil className="h-3.5 w-3.5" /> Edit
            </button>
          )}
        </div>
      </div>
    </div>
  );
}