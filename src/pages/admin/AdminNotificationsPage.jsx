import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  UserCog,
  AlertTriangle,
  Settings as SettingsIcon,
  FileBarChart,
  Bell as BellIcon,
  X,
} from "lucide-react";
import useAdminNotifications from "../../hooks/useAdminNotifications";
import SettingsTabs from "../../components/admin/SettingsTabs";
import Loader from "../../components/common/Loader";
import ErrorState from "../../components/common/ErrorState";

/* ------------------------------------------------------------------
   HallMate — Admin Notifications
   ------------------------------------------------------------------
   Admin's personal notification inbox — distinct from
   NotificationSettingsPage (System > Notification Settings), which
   configures *which events* generate notifications system-wide.

   Notification e click korle details popup khole (r read mark hoy).
   Popup er bhitore "Go to ..." button diye related page e jaoa jay.
------------------------------------------------------------------- */

const TYPE_CONFIG = {
  user: { icon: UserCog, bg: "bg-sky-100", color: "text-sky-600", label: "User" },
  alert: { icon: AlertTriangle, bg: "bg-rose-100", color: "text-rose-600", label: "Alert" },
  system: { icon: SettingsIcon, bg: "bg-slate-100", color: "text-slate-500", label: "System" },
  report: { icon: FileBarChart, bg: "bg-emerald-100", color: "text-emerald-600", label: "Report" },
  default: { icon: BellIcon, bg: "bg-slate-100", color: "text-slate-500", label: "Notification" },
};

// Notification type -> related page (popup er button e use hoy)
const TYPE_LINK = {
  user: { to: "/admin/users", label: "Go to Users" },
  alert: { to: "/admin/reports", label: "Go to Reports" },
  system: { to: "/admin/categories", label: "Go to Categories" },
  report: { to: "/admin/reports", label: "Go to Reports" },
};

function relativeTime(timestamp) {
  const diffMs = Date.now() - new Date(timestamp).getTime();
  const minutes = Math.max(0, Math.floor(diffMs / 60000));
  if (minutes < 60) return `${minutes} min${minutes !== 1 ? "s" : ""} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours !== 1 ? "s" : ""} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days !== 1 ? "s" : ""} ago`;
}

const TABS = ["All", "Unread", "Read"];

/* ---------------- details popup ---------------- */

function NotificationDetailsModal({ notification, onClose }) {
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const config = TYPE_CONFIG[notification.type] || TYPE_CONFIG.default;
  const Icon = config.icon;
  const link = TYPE_LINK[notification.type];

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
          <div className={`flex h-11 w-11 items-center justify-center rounded-full ${config.bg} ${config.color}`}>
            <Icon className="h-5 w-5" />
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${config.bg} ${config.color}`}>
          {config.label}
        </span>

        <h3 className="mt-3 text-base font-semibold text-slate-900">{notification.title}</h3>
        <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
          {notification.message}
        </p>

        <p className="mt-4 text-xs text-slate-400">
          {new Date(notification.timestamp).toLocaleString(undefined, {
            weekday: "short",
            month: "short",
            day: "numeric",
            year: "numeric",
            hour: "numeric",
            minute: "2-digit",
          })}
          {" · "}
          {relativeTime(notification.timestamp)}
        </p>

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Close
          </button>
          {link && (
            <Link
              to={link.to}
              onClick={onClose}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              {link.label}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------- page ---------------- */

export default function AdminNotificationsPage() {
  const { notifications, loading, error, reload, markAllRead, markOneRead } =
    useAdminNotifications();
  const [activeTab, setActiveTab] = useState("All");
  const [selectedId, setSelectedId] = useState(null);

  // list theke derive kora hoy, tai read status bodlale popup o sync thake
  const selected = notifications.find((n) => n.id === selectedId) || null;

  const unreadCount = notifications.filter((n) => !n.read).length;
  const readCount = notifications.length - unreadCount;

  const counts = { All: notifications.length, Unread: unreadCount, Read: readCount };

  const filtered = notifications.filter((n) => {
    if (activeTab === "Unread") return !n.read;
    if (activeTab === "Read") return n.read;
    return true;
  });

  const openNotification = (n) => {
    setSelectedId(n.id);
    if (!n.read) markOneRead(n.id);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Notifications</h1>
          <p className="text-sm text-slate-500">System alerts and account activity relevant to administration</p>
        </div>
        <button
          type="button"
          onClick={markAllRead}
          disabled={unreadCount === 0}
          className="text-sm font-medium text-indigo-600 hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Mark all as read
        </button>
      </div>

      <SettingsTabs tabs={TABS} activeTab={activeTab} onChange={setActiveTab} counts={counts} />

      <div className="rounded-2xl border border-slate-200 bg-white p-2 sm:p-4">
        {error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : loading ? (
          <Loader label="Loading notifications..." />
        ) : filtered.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-400">No notifications here.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((n) => {
              const config = TYPE_CONFIG[n.type] || TYPE_CONFIG.default;
              const Icon = config.icon;
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => openNotification(n)}
                  className={`flex w-full items-start gap-3 p-4 text-left transition hover:bg-slate-50 ${!n.read ? "bg-indigo-50/40" : ""}`}
                >
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${config.bg} ${config.color}`}>
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-800">{n.title}</p>
                    <p className="mt-0.5 line-clamp-2 text-sm text-slate-500">{n.message}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      {new Date(n.timestamp).toLocaleString(undefined, {
                        month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit",
                      })}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <span className="text-xs text-slate-400">{relativeTime(n.timestamp)}</span>
                    {!n.read && <span className="h-2 w-2 rounded-full bg-indigo-500" />}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {selected && (
        <NotificationDetailsModal
          notification={selected}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
}