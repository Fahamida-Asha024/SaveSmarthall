
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  MailCheck,
  RefreshCw,
} from "lucide-react";

import {
  verifyRegistrationOtp,
  requestRegistrationOtp,
} from "../../../api/authApi";

export default function StepEmailVerification({
  formData,
  updateFormData,
  onNext,
  onBack,
}) {
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [resendCountdown, setResendCountdown] = useState(60);

  // Resend countdown
  useEffect(() => {
    if (resendCountdown <= 0) return;

    const timer = setTimeout(() => {
      setResendCountdown((previous) => previous - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [resendCountdown]);

  // Verify OTP
  const handleVerify = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    const studentId = formData.studentId.trim();
    const email = formData.universityEmail.trim().toLowerCase();
    const otp = formData.verificationCode.trim();

    if (!otp) {
      setError("Please enter your verification code.");
      return;
    }

    try {
      setLoading(true);

      // Verify OTP through backend
      await verifyRegistrationOtp(studentId, email, otp);

      // Move to Step 3 only after successful verification
      onNext();

    } catch (err) {
      setError(
        err.message ||
        "Invalid or expired verification code. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP
  const handleResend = async () => {
    setError("");
    setSuccess("");

    const studentId = formData.studentId.trim();
    const email = formData.universityEmail.trim().toLowerCase();

    try {
      setResending(true);

      await requestRegistrationOtp(studentId, email);

      setSuccess("A new verification code has been sent to your email.");
      setResendCountdown(60);

      // Clear previous OTP
      updateFormData("verificationCode", "");

    } catch (err) {
      setError(
        err.message ||
        "Failed to resend verification code. Please try again."
      );
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">

      {/* Header */}

      <div className="mb-7 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50">
          <MailCheck className="h-6 w-6 text-indigo-600" />
        </div>

        <h1 className="mb-1 text-xl font-bold text-slate-900">
          Verify your email
        </h1>

        <p className="mx-auto max-w-md text-sm leading-6 text-slate-500">
          We've sent a verification code to
          <span className="font-medium text-slate-700">
            {" "}{formData.universityEmail || "your university email"}
          </span>
          .
        </p>
      </div>

      <form onSubmit={handleVerify} className="space-y-5">

        {/* Verification Code */}

        <div>
          <label
            htmlFor="verificationCode"
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            Verification Code
          </label>

          <input
            id="verificationCode"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={formData.verificationCode || ""}
            onChange={(e) => {
              updateFormData(
                "verificationCode",
                e.target.value.replace(/\D/g, "").slice(0, 6)
              );
            }}
            placeholder="Enter 6-digit code"
            disabled={loading}
            required
            maxLength={6}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-3 text-center text-lg tracking-[0.35em] text-slate-900 outline-none transition placeholder:text-sm placeholder:tracking-normal placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:opacity-60"
          />
        </div>

        {/* Resend */}

        <div className="text-center">
          <button
            type="button"
            onClick={handleResend}
            disabled={resending || loading || resendCountdown > 0}
            className="mx-auto flex items-center gap-2 text-sm font-medium text-indigo-600 transition hover:text-indigo-700 disabled:cursor-not-allowed disabled:text-slate-400"
          >
            <RefreshCw
              className={`h-4 w-4 ${resending ? "animate-spin" : ""}`}
            />

            {resending
              ? "Sending..."
              : resendCountdown > 0
                ? `Resend code in ${resendCountdown}s`
                : "Resend verification code"}
          </button>
        </div>

        {/* Error */}

        {error && (
          <p
            className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600"
            role="alert"
          >
            {error}
          </p>
        )}

        {/* Success */}

        {success && (
          <p
            className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700"
            role="status"
          >
            {success}
          </p>
        )}

        {/* Buttons */}

        <div className="flex gap-3">

          <button
            type="button"
            onClick={onBack}
            disabled={loading}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-60"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>

          <button
            type="submit"
            disabled={loading || resending}
            className="inline-flex flex-[2] items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Verifying..." : "Verify Email"}

            {!loading && (
              <ArrowRight className="h-4 w-4" />
            )}
          </button>

        </div>

      </form>

    </div>
  );
}
