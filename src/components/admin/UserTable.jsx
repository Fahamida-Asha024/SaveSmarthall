import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MoreVertical, Eye, Pencil, Power, Trash2, KeyRound } from "lucide-react";
import RoleBadge from "../common/Badge/RoleBadge";
import AccountStatusBadge from "../common/Badge/AccountStatusBadge";
import ConfirmDialog from "../common/ConfirmDialog";
import { useToast } from "../common/Toast";

/* ------------------------------------------------------------------
   Reusable user table — used by:
   - UserManagementPage (all roles)
   - HallAuthorityManagementPage (filtered to Hall Authority)
   - MaintenanceStaffManagementPage (filtered to Maintenance Staff)

   Actions menu ekhon document.body e portal diye render hoy
   (position: fixed). Age menu table er bhitore absolute chilo, ar
   table wrapper er `overflow-x-auto` oi menu ke clip kore felto,
   tai menu dekha jeto na.
------------------------------------------------------------------- */

const MENU_WIDTH = 176; // w-44
const MENU_HEIGHT = 210; // 5ta item er approx height (niche/upore jayga ache kina check er jonno)

export default function UserTable({
  users,
  showHallColumn = true,
  onView,
  onEdit,
  onToggleStatus,
  onResetPassword,
  onDelete,
  currentUserId,
}) {
  const toast = useToast();
  const [menu, setMenu] = useState(null); // { user, top, left } | null
  const [resetUser, setResetUser] = useState(null);
  const menuRef = useRef(null);

  /* ---------- menu open / close ---------- */

  const openMenu = (event, user) => {
    if (menu?.user.id === user.id) {
      setMenu(null);
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const top =
      spaceBelow >= MENU_HEIGHT + 8
        ? rect.bottom + 4
        : Math.max(8, rect.top - MENU_HEIGHT - 4);
    const left = Math.max(8, rect.right - MENU_WIDTH);

    setMenu({ user, top, left });
  };

  useEffect(() => {
    if (!menu) return undefined;

    const close = () => setMenu(null);

    const handleMouseDown = (e) => {
      if (menuRef.current?.contains(e.target)) return;
      if (e.target.closest?.("[data-user-menu-trigger]")) return; // trigger nijei toggle kore
      close();
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") close();
    };

    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true); // table/page scroll korle menu bondho

    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [menu]);

  // page/filter bodlale users list change hole menu bondho
  useEffect(() => {
    setMenu(null);
  }, [users]);

  const runAction = (handler) => {
    const target = menu?.user;
    setMenu(null);
    if (target) handler?.(target);
  };

  /* ---------- reset password ---------- */

  const confirmReset = async () => {
    const target = resetUser;
    setResetUser(null);
    try {
      await onResetPassword?.(target);
      toast?.showToast(`Password reset link sent to ${target.email}`, "success");
    } catch (err) {
      toast?.showToast(err.message, "error");
    }
  };

  if (users.length === 0) {
    return (
      <div className="py-12 text-center text-sm text-slate-400">
        No users match your search or filters.
      </div>
    );
  }

  const menuIsSelf = menu ? menu.user.id === currentUserId : false;
  const menuUser = menu?.user;

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400">
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Role</th>
              {showHallColumn && <th className="px-4 py-3 font-medium">Hall</th>}
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Last Active</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u.id} className="transition hover:bg-slate-50">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">
                      {u.fullName.charAt(0)}
                    </div>
                    <span className="font-medium text-slate-800">{u.fullName}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-500">{u.email}</td>
                <td className="px-4 py-3"><RoleBadge role={u.role} /></td>
                {showHallColumn && (
                  <td className="px-4 py-3 text-slate-500">{u.hall || "—"}</td>
                )}
                <td className="px-4 py-3"><AccountStatusBadge status={u.status} /></td>
                <td className="px-4 py-3 text-xs text-slate-400">
                  {new Date(u.lastActive).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    data-user-menu-trigger
                    aria-haspopup="menu"
                    aria-expanded={menu?.user.id === u.id}
                    aria-label={`Actions for ${u.fullName}`}
                    onClick={(e) => openMenu(e, u)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  >
                    <MoreVertical className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Actions menu — body te portal, tai kono overflow clip korte pare na */}
      {menu &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            style={{ position: "fixed", top: menu.top, left: menu.left, width: MENU_WIDTH }}
            className="z-50 rounded-lg border border-slate-200 bg-white py-1 text-left shadow-lg"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => runAction(onView)}
              className="flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
            >
              <Eye className="h-3.5 w-3.5" /> View Details
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => runAction(onEdit)}
              className="flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
            >
              <Pencil className="h-3.5 w-3.5" /> Edit
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => runAction(setResetUser)}
              className="flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
            >
              <KeyRound className="h-3.5 w-3.5" /> Reset Password
            </button>
            <button
              type="button"
              role="menuitem"
              disabled={menuIsSelf}
              title={menuIsSelf ? "You cannot change your own account status" : undefined}
              onClick={() => runAction(onToggleStatus)}
              className="flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
            >
              <Power className="h-3.5 w-3.5" /> {menuUser?.status === "Active" ? "Deactivate" : "Activate"}
            </button>
            <button
              type="button"
              role="menuitem"
              disabled={menuIsSelf}
              title={menuIsSelf ? "You cannot delete your own account" : undefined}
              onClick={() => runAction(onDelete)}
              className="flex w-full items-center gap-2 px-3 py-2 text-sm text-rose-600 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </button>
          </div>,
          document.body
        )}

      <ConfirmDialog
        open={!!resetUser}
        title="Reset password?"
        message={`A password reset link will be sent to ${resetUser?.email}.`}
        confirmLabel="Send Link"
        variant="default"
        onConfirm={confirmReset}
        onCancel={() => setResetUser(null)}
      />
    </>
  );
}