import React, { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { getSystemSettings, updateSystemSettings } from "../../../api/adminApi";
import useFetch from "../../../hooks/useFetch";
import Loader from "../../../components/common/Loader";
import ErrorState from "../../../components/common/ErrorState";
import { useToast } from "../../../components/common/Toast";

/* ------------------------------------------------------------------
   HallMate — System Settings
   ------------------------------------------------------------------
   Three tabs: Complaint Settings, Account Settings, Notification
   Settings (general toggles, separate from the per-event
   NotificationSettingsPage). Load/save adminApi.js diye hoy.
------------------------------------------------------------------- */

const TABS = ["Complaint Settings", "Account Settings", "Notification Settings"];

function validateSettings(complaint, account) {
  const errors = [];
  const inRange = (value, min, max) => {
    const n = Number(value);
    return Number.isInteger(n) && n >= min && n <= max;
  };

  if (!inRange(complaint.maxAttachments, 1, 20)) {
    errors.push("Maximum Attachments must be a whole number between 1 and 20.");
  }
  if (!inRange(complaint.maxFileSizeMb, 1, 50)) {
    errors.push("Maximum File Size must be a whole number between 1 and 50 MB.");
  }
  if (!String(complaint.allowedFormats || "").trim()) {
    errors.push("Allowed File Formats cannot be empty.");
  }
  if (complaint.allowReopening && !inRange(complaint.reopenWindowDays, 1, 365)) {
    errors.push("Reopen Window must be a whole number between 1 and 365 days.");
  }
  if (!inRange(account.minPasswordLength, 6, 64)) {
    errors.push("Minimum Password Length must be a whole number between 6 and 64.");
  }
  if (!inRange(account.sessionTimeoutMinutes, 5, 1440)) {
    errors.push("Session Timeout must be a whole number between 5 and 1440 minutes.");
  }
  return errors;
}

function ToggleSwitch({ checked, onChange }) {
  return (
    <button
      type="button"
      onClick={onChange}
      className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? "bg-indigo-600" : "bg-slate-300"}`}
    >
      <span
        className={`absolute left-0 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-5" : "translate-x-0.5"}`}
      />
    </button>
  );
}

function FieldRow({ label, description, children }) {
  return (
    <div className="flex items-center justify-between border-b border-slate-50 py-4 last:border-b-0">
      <div>
        <p className="text-sm font-medium text-slate-800">{label}</p>
        {description && <p className="text-xs text-slate-400">{description}</p>}
      </div>
      {children}
    </div>
  );
}

const INPUT_CLASS =
  "rounded-lg border border-slate-300 px-3 py-1.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

export default function SystemSettingsPage() {
  const [activeTab, setActiveTab] = useState(TABS[0]);

  const toast = useToast();
  const { data, loading, error: loadError, reload } = useFetch(() => getSystemSettings(), []);

  const [complaintSettings, setComplaintSettings] = useState(null);
  const [accountSettings, setAccountSettings] = useState(null);
  const [notificationPrefs, setNotificationPrefs] = useState(null);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState([]);

  useEffect(() => {
    if (data) {
      setComplaintSettings(data.complaint);
      setAccountSettings(data.account);
      setNotificationPrefs(data.notification);
    }
  }, [data]);

  const handleSave = async () => {
    const found = validateSettings(complaintSettings, accountSettings);
    setErrors(found);
    if (found.length > 0) return;

    setSaving(true);
    try {
      await updateSystemSettings({
        complaint: {
          ...complaintSettings,
          maxAttachments: Number(complaintSettings.maxAttachments),
          maxFileSizeMb: Number(complaintSettings.maxFileSizeMb),
          reopenWindowDays: Number(complaintSettings.reopenWindowDays),
        },
        account: {
          ...accountSettings,
          minPasswordLength: Number(accountSettings.minPasswordLength),
          sessionTimeoutMinutes: Number(accountSettings.sessionTimeoutMinutes),
        },
        notification: notificationPrefs,
      });
      toast?.showToast("System settings saved.", "success");
    } catch (err) {
      toast?.showToast(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  if (loadError) return <ErrorState message={loadError} onRetry={reload} />;
  if (loading || !complaintSettings || !accountSettings || !notificationPrefs) {
    return <Loader label="Loading settings..." />;
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">System Settings</h1>
        <p className="text-sm text-slate-500">Configure system-wide behavior and defaults</p>
      </div>

      {/* Tabs */}
      <div className="flex w-fit gap-1 rounded-xl bg-slate-100 p-1">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition
              ${activeTab === tab ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        {/* Complaint Settings */}
        {activeTab === "Complaint Settings" && (
          <div>
            <FieldRow label="Maximum Attachments" description="Max number of images per complaint">
              <input
                type="number"
                value={complaintSettings.maxAttachments}
                onChange={(e) => setComplaintSettings((s) => ({ ...s, maxAttachments: e.target.value }))}
                className={`w-20 ${INPUT_CLASS}`}
              />
            </FieldRow>
            <FieldRow label="Maximum File Size (MB)" description="Per uploaded image">
              <input
                type="number"
                value={complaintSettings.maxFileSizeMb}
                onChange={(e) => setComplaintSettings((s) => ({ ...s, maxFileSizeMb: e.target.value }))}
                className={`w-20 ${INPUT_CLASS}`}
              />
            </FieldRow>
            <FieldRow label="Allowed File Formats" description="Comma-separated list">
              <input
                type="text"
                value={complaintSettings.allowedFormats}
                onChange={(e) => setComplaintSettings((s) => ({ ...s, allowedFormats: e.target.value }))}
                className={`w-40 ${INPUT_CLASS}`}
              />
            </FieldRow>
            <FieldRow label="Allow Complaint Reopening" description="Students can reopen resolved complaints">
              <ToggleSwitch
                checked={complaintSettings.allowReopening}
                onChange={() => setComplaintSettings((s) => ({ ...s, allowReopening: !s.allowReopening }))}
              />
            </FieldRow>
            <FieldRow label="Reopen Window (days)" description="How long after resolution reopening is allowed">
              <input
                type="number"
                value={complaintSettings.reopenWindowDays}
                onChange={(e) => setComplaintSettings((s) => ({ ...s, reopenWindowDays: e.target.value }))}
                className={`w-20 ${INPUT_CLASS}`}
              />
            </FieldRow>
          </div>
        )}

        {/* Account Settings */}
        {activeTab === "Account Settings" && (
          <div>
            <FieldRow label="Minimum Password Length">
              <input
                type="number"
                value={accountSettings.minPasswordLength}
                onChange={(e) => setAccountSettings((s) => ({ ...s, minPasswordLength: e.target.value }))}
                className={`w-20 ${INPUT_CLASS}`}
              />
            </FieldRow>
            <FieldRow label="Require Email Verification" description="Students must verify university email at registration">
              <ToggleSwitch
                checked={accountSettings.requireEmailVerification}
                onChange={() => setAccountSettings((s) => ({ ...s, requireEmailVerification: !s.requireEmailVerification }))}
              />
            </FieldRow>
            <FieldRow label="Auto-Activate New Accounts" description="Skip manual activation step for new registrations">
              <ToggleSwitch
                checked={accountSettings.autoActivateAccounts}
                onChange={() => setAccountSettings((s) => ({ ...s, autoActivateAccounts: !s.autoActivateAccounts }))}
              />
            </FieldRow>
            <FieldRow label="Session Timeout (minutes)" description="Auto-logout after inactivity">
              <input
                type="number"
                value={accountSettings.sessionTimeoutMinutes}
                onChange={(e) => setAccountSettings((s) => ({ ...s, sessionTimeoutMinutes: e.target.value }))}
                className={`w-20 ${INPUT_CLASS}`}
              />
            </FieldRow>
          </div>
        )}

        {/* Notification Settings (general prefs, distinct from per-event page) */}
        {activeTab === "Notification Settings" && (
          <div>
            <FieldRow label="Email Notifications" description="Send notifications via email in addition to in-app">
              <ToggleSwitch
                checked={notificationPrefs.emailNotifications}
                onChange={() => setNotificationPrefs((s) => ({ ...s, emailNotifications: !s.emailNotifications }))}
              />
            </FieldRow>
            <FieldRow label="In-App Notifications" description="Show notifications inside HallMate">
              <ToggleSwitch
                checked={notificationPrefs.inAppNotifications}
                onChange={() => setNotificationPrefs((s) => ({ ...s, inAppNotifications: !s.inAppNotifications }))}
              />
            </FieldRow>
            <p className="pt-3 text-xs text-slate-400">
              To configure which specific events trigger notifications, see Notification Settings under the System menu.
            </p>
          </div>
        )}
      </div>

      {errors.length > 0 && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
          <p className="mb-1 text-sm font-medium text-rose-700">Please fix the following:</p>
          <ul className="list-disc space-y-0.5 pl-5 text-sm text-rose-600">
            {errors.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </div>
  );
}