import React, { useEffect, useState } from "react";
import { Camera, Pencil, KeyRound, Mail, Phone, Briefcase, ShieldCheck } from "lucide-react";
import {
  getAdminProfile,
  updateAdminProfile,
  changeAdminPassword,
} from "../../api/adminApi";
import useFetch from "../../hooks/useFetch";
import RoleBadge from "../../components/common/Badge/RoleBadge";
import AccountStatusBadge from "../../components/common/Badge/AccountStatusBadge";
import Loader from "../../components/common/Loader";
import ErrorState from "../../components/common/ErrorState";
import { useToast } from "../../components/common/Toast";

/* ------------------------------------------------------------------
   HallMate — Admin Profile
   ------------------------------------------------------------------
   Profile picture, name, email, phone, designation, role, account
   status, edit phone, change password.
   Data ashe getAdminProfile() theke; phone save ar password change
   adminApi.js er function diye hoy.
------------------------------------------------------------------- */

const PHONE_PATTERN = /^01\d{9}$/; // 01 diye shuru, mot 11 digit
const MIN_PASSWORD_LENGTH = 8;

const INPUT_CLASS =
  "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-100";

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center justify-between border-b border-slate-50 py-3 last:border-b-0">
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <Icon className="h-4 w-4 text-slate-400" />
        {label}
      </div>
      <span className="text-sm font-medium text-slate-800">{value}</span>
    </div>
  );
}

export default function AdminProfilePage() {
  const toast = useToast();
  const { data: profile, setData: setProfile, loading, error, reload } = useFetch(
    () => getAdminProfile(),
    []
  );

  const [editing, setEditing] = useState(false);
  const [phone, setPhone] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [savingPhone, setSavingPhone] = useState(false);

  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" });
  const [passwordError, setPasswordError] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (profile) setPhone(profile.phone || "");
  }, [profile]);

  /* ---------- phone edit ---------- */

  const handleToggleEdit = async () => {
    if (!editing) {
      setEditing(true);
      return;
    }

    if (!PHONE_PATTERN.test(phone)) {
      setPhoneError("Phone number must be 11 digits and start with 01.");
      return;
    }

    setPhoneError("");
    setSavingPhone(true);
    try {
      const updated = await updateAdminProfile({ phone });
      setProfile(updated);
      toast?.showToast("Phone number updated.", "success");
      setEditing(false);
    } catch (err) {
      toast?.showToast(err.message, "error");
    } finally {
      setSavingPhone(false);
    }
  };

  /* ---------- change password ---------- */

  const closePasswordForm = () => {
    setShowPasswordForm(false);
    setPasswords({ current: "", next: "", confirm: "" });
    setPasswordError("");
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();

    if (!passwords.current || !passwords.next || !passwords.confirm) {
      setPasswordError("Please fill in all fields.");
      return;
    }
    if (passwords.next.length < MIN_PASSWORD_LENGTH) {
      setPasswordError(`New password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }
    if (passwords.next !== passwords.confirm) {
      setPasswordError("New password and confirmation do not match.");
      return;
    }
    if (passwords.next === passwords.current) {
      setPasswordError("New password must be different from the current one.");
      return;
    }

    setPasswordError("");
    setSavingPassword(true);
    try {
      await changeAdminPassword({
        currentPassword: passwords.current,
        newPassword: passwords.next,
      });
      toast?.showToast("Password changed successfully.", "success");
      closePasswordForm();
    } catch (err) {
      setPasswordError(err.message);
    } finally {
      setSavingPassword(false);
    }
  };

  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (loading || !profile) return <Loader label="Loading profile..." />;

  return (
    <div className="space-y-5">
      {/* Hero banner */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-100 via-slate-50 to-white p-6 sm:p-8">
        <div className="relative z-10 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <div className="relative h-24 w-24 shrink-0">
              <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-slate-700 text-3xl font-semibold text-white shadow-sm">
                {profile.profilePicture ? (
                  <img src={profile.profilePicture} alt="" className="h-full w-full object-cover" />
                ) : (
                  profile.fullName.charAt(0)
                )}
              </div>
              <button
                type="button"
                className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-slate-700 text-white hover:bg-slate-800"
              >
                <Camera className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="text-center sm:text-left">
              <div className="flex flex-col items-center gap-2 sm:flex-row">
                <h1 className="text-xl font-bold text-slate-900">{profile.fullName}</h1>
                <RoleBadge role={profile.role} />
              </div>
              <p className="text-sm text-slate-500">{profile.designation}</p>
              <div className="mt-2">
                <AccountStatusBadge status={profile.accountStatus} />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setEditing(true)}
            className="flex items-center gap-2 self-center rounded-lg bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-900 sm:self-start"
          >
            <Pencil className="h-4 w-4" /> Edit Profile
          </button>
        </div>
      </div>

      {/* Stacked column: Account Information → Security */}
      <div className="mx-auto max-w-2xl space-y-5">
        {/* Account Information */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="mb-1 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-800">Account Information</h2>
            <button
              type="button"
              onClick={handleToggleEdit}
              disabled={savingPhone}
              className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-60"
            >
              {savingPhone ? "Saving..." : editing ? "Done" : "Edit"}
            </button>
          </div>

          <InfoRow icon={Briefcase} label="Full Name" value={profile.fullName} />
          <InfoRow icon={Mail} label="Email" value={profile.email} />

          <div className="border-b border-slate-50 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <Phone className="h-4 w-4 text-slate-400" />
                Phone Number
              </div>
              {editing ? (
                <input
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setPhoneError("");
                  }}
                  inputMode="numeric"
                  maxLength={11}
                  className="w-40 rounded-md border border-slate-300 px-2 py-1 text-right text-sm outline-none focus:border-slate-500 focus:ring-1 focus:ring-slate-200"
                />
              ) : (
                <span className="text-sm font-medium text-slate-800">{profile.phone}</span>
              )}
            </div>
            {phoneError && (
              <p className="mt-1 text-right text-xs text-rose-600">{phoneError}</p>
            )}
          </div>

          <InfoRow icon={Briefcase} label="Designation" value={profile.designation} />
          <InfoRow icon={ShieldCheck} label="Role" value={profile.role} />
        </div>

        {/* Security */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="mb-3 text-sm font-semibold text-slate-800">Security</h2>

          <div className="flex items-center justify-between rounded-xl border border-slate-100 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                <KeyRound className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-800">Password</p>
                <p className="text-xs text-slate-400">••••••••••</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => (showPasswordForm ? closePasswordForm() : setShowPasswordForm(true))}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {showPasswordForm ? "Cancel" : "Change Password"}
            </button>
          </div>

          {showPasswordForm && (
            <form onSubmit={handleChangePassword} className="mt-4 space-y-3 rounded-xl border border-slate-100 p-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Current Password</label>
                <input
                  type="password"
                  value={passwords.current}
                  onChange={(e) => setPasswords((p) => ({ ...p, current: e.target.value }))}
                  autoComplete="current-password"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">New Password</label>
                <input
                  type="password"
                  value={passwords.next}
                  onChange={(e) => setPasswords((p) => ({ ...p, next: e.target.value }))}
                  autoComplete="new-password"
                  className={INPUT_CLASS}
                />
                <p className="mt-1 text-xs text-slate-400">At least {MIN_PASSWORD_LENGTH} characters.</p>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Confirm New Password</label>
                <input
                  type="password"
                  value={passwords.confirm}
                  onChange={(e) => setPasswords((p) => ({ ...p, confirm: e.target.value }))}
                  autoComplete="new-password"
                  className={INPUT_CLASS}
                />
              </div>

              {passwordError && (
                <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600">{passwordError}</p>
              )}

              <div className="flex justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={closePasswordForm}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-900 disabled:opacity-60"
                >
                  {savingPassword ? "Saving..." : "Update Password"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}