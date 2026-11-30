import React, { useEffect, useState } from "react";
import { Bell, Save } from "lucide-react";
import { getNotificationEvents, updateNotificationEvents } from "../../../api/adminApi";
import useFetch from "../../../hooks/useFetch";
import Loader from "../../../components/common/Loader";
import ErrorState from "../../../components/common/ErrorState";
import { useToast } from "../../../components/common/Toast";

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

export default function NotificationSettingsPage() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => getNotificationEvents(), []);

  const [settings, setSettings] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data) setSettings(data);
  }, [data]);

  const toggle = (key) => {
    setSettings((prev) => prev.map((s) => (s.key === key ? { ...s, enabled: !s.enabled } : s)));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateNotificationEvents(settings);
      toast?.showToast("Notification settings saved.", "success");
    } catch (err) {
      toast?.showToast(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (loading) return <Loader label="Loading settings..." />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Notification Settings</h1>
        <p className="text-sm text-slate-500">Choose which system events generate notifications</p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white">
        <div className="divide-y divide-slate-100">
          {settings.map((s) => (
            <div key={s.key} className="flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
                  <Bell className="h-4 w-4" />
                </div>
                <p className="text-sm font-medium text-slate-800">{s.label}</p>
              </div>
              <ToggleSwitch checked={s.enabled} onChange={() => toggle(s.key)} />
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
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