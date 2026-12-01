import React, { useState, useEffect, useRef } from "react";
import { Camera, ChevronRight, KeyRound } from "lucide-react";
import { request, BASE_URL } from "../../api/apiClient";

const API_ORIGIN = BASE_URL.replace(/\/api$/, "");

function InfoRow({ label, value }) {
  return (
    <div className="flex justify-between py-1.5 text-sm">
      <span className="text-slate-500">{label}</span>
      <span className="font-medium text-slate-800">{value}</span>
    </div>
  );
}

export default function StudentProfilePage() {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const fileRef = useRef(null);

  useEffect(() => {
    request("/profile")
      .then((data) => {
        setProfile(data);
        setPhone(data.phone || "");
      })
      .catch((err) => setError(err.message));
  }, []);

  const handlePicture = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      alert("Image must be under 2 MB.");
      e.target.value = "";
      return;
    }
    const form = new FormData();
    form.append("picture", file);
    try {
      const data = await request("/profile/picture", { method: "POST", body: form });
      setProfile((p) => ({ ...p, profile_picture: data.profilePicture }));
    } catch (err) {
      alert(err.message);
    }
    e.target.value = "";
  };

  const handleSavePhone = async () => {
    setSaving(true);
    setFormError("");
    try {
      await request("/profile", { method: "PUT", body: { phone } });
      setProfile((p) => ({ ...p, phone }));
      setEditing(false);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setPhone(profile.phone || "");
    setFormError("");
    setEditing(false);
  };

  if (error) return <p className="text-sm text-red-600">{error}</p>;
  if (!profile) return <p className="text-sm text-slate-500">Loading...</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">My Profile</h1>
        <p className="text-sm text-slate-500">View and manage your profile information</p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center">
          <div className="relative mx-auto mb-4 h-24 w-24">
            <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-indigo-100 text-3xl font-semibold text-indigo-600">
              {profile.profile_picture ? (
                <img
                  src={`${API_ORIGIN}${profile.profile_picture}`}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                profile.full_name.charAt(0)
              )}
            </div>

            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={handlePicture}
            />
            <button
              type="button"
              onClick={() => fileRef.current.click()}
              className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-indigo-600 text-white hover:bg-indigo-700"
            >
              <Camera className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="text-base font-semibold text-slate-900">{profile.full_name}</p>
          <p className="text-sm text-slate-500">{profile.role}</p>
          <p className="mt-1 text-xs text-slate-400">{profile.email}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-800">Personal Information</h2>
            {editing ? (
              <div className="flex gap-3">
                <button
                  onClick={handleCancel}
                  className="text-xs font-medium text-slate-500 hover:text-slate-700"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSavePhone}
                  disabled={saving}
                  className="text-xs font-medium text-indigo-600 hover:text-indigo-700 disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save"}
                </button>
              </div>
            ) : (
              <button
                onClick={() => setEditing(true)}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
              >
                Edit
              </button>
            )}
          </div>

          <InfoRow label="Full Name" value={profile.full_name} />
          <InfoRow label="Email" value={profile.email} />

          <div className="flex items-center justify-between py-1.5 text-sm">
            <span className="text-slate-500">Phone Number</span>
            {editing ? (
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01XXXXXXXXX"
                maxLength={11}
                className="w-36 rounded-md border border-slate-300 px-2 py-1 text-right text-sm outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100"
              />
            ) : (
              <span className="font-medium text-slate-800">{profile.phone || "Not set"}</span>
            )}
          </div>
          {formError && <p className="mt-2 text-xs text-red-600">{formError}</p>}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-800">Hall Information</h2>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-400">
              Read-only
            </span>
          </div>
          <InfoRow label="Assigned Hall" value={profile.hall_name || "Not assigned"} />
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="mb-3 text-sm font-semibold text-slate-800">Security</h2>
        <button className="flex w-full items-center gap-3 rounded-xl border border-slate-100 p-3 text-left transition hover:bg-slate-50">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
            <KeyRound className="h-4 w-4" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-slate-800">Change Password</p>
            <p className="text-xs text-slate-400">
              Update your password regularly to keep your account secure.
            </p>
          </div>
          <ChevronRight className="h-4 w-4 text-slate-300" />
        </button>
      </div>
    </div>
  );
}