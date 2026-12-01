
import { useState } from "react";
import {
  Check,
  FileText,
  ShieldCheck,
  ArrowLeft,
  Loader2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { registerStudent } from "../../../api/authApi";

const hallIdMap = {
  "Shah Paran Hall": 1,
  "Ayesha Siddiqa Hall": 2,
  "Bijoy 24 Hall": 3,
  "Begum Sirajunnessa Chowdhury Hall": 4,
  "Fatimah Tuz Zahra Hall": 5,
};

export default function StepTerms({
  formData,
  updateFormData,
  onBack,
}) {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleCreateAccount = async (e) => {
    e.preventDefault();
    setError("");

    if (
      !formData.termsAccepted ||
      !formData.privacyAccepted ||
      !formData.informationConfirmed
    ) {
      setError("Please accept all three confirmations to continue.");
      return;
    }

    const hallId = hallIdMap[formData.hallName];

    if (!hallId) {
      setError("Please select a valid residential hall.");
      return;
    }

    if (
      !formData.studentId?.trim() ||
      !formData.universityEmail?.trim() ||
      !formData.fullName?.trim() ||
      !formData.phone?.trim() ||
      !formData.session?.trim() ||
      !formData.department?.trim() ||
      !formData.block?.trim() ||
      !formData.roomNumber?.trim() ||
      !formData.password
    ) {
      setError("Some registration information is missing. Please go back and check your details.");
      return;
    }

    const registrationData = {
      studentId: formData.studentId.trim(),
      email: formData.universityEmail.trim().toLowerCase(),
      fullName: formData.fullName.trim(),
      password: formData.password,
      phone: formData.phone.trim(),
      session: formData.session,
      department: formData.department,
      hallId,
      block: formData.block,
      roomNumber: formData.roomNumber,
    };

    try {
      setLoading(true);

      await registerStudent(registrationData);

      navigate("/login", {
        replace: true,
        state: {
          registrationSuccess: true,
          email: formData.universityEmail,
        },
      });
    } catch (err) {
      setError(
        err.message || "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">

      {/* Header */}

      <div className="mb-7">
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50">
          <FileText className="h-5 w-5 text-indigo-600" />
        </div>

        <h1 className="mb-1 text-xl font-bold text-slate-900">
          Terms & Policies
        </h1>

        <p className="text-sm leading-6 text-slate-500">
          Please review and accept the following policies to complete your
          HallMate registration.
        </p>
      </div>

      <form onSubmit={handleCreateAccount} className="space-y-5">

        {/* Terms */}

        <label className="flex cursor-pointer gap-3 rounded-xl border border-slate-200 p-4 transition hover:bg-slate-50">
          <input
            type="checkbox"
            checked={Boolean(formData.termsAccepted)}
            onChange={(e) =>
              updateFormData("termsAccepted", e.target.checked)
            }
            disabled={loading}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />

          <div>
            <p className="text-sm font-semibold text-slate-800">
              Terms of Service
            </p>

            <p className="mt-1 text-xs leading-5 text-slate-500">
              I agree to follow the rules and regulations of the HallMate
              system and my residential hall.
            </p>
          </div>
        </label>

        {/* Privacy */}

        <label className="flex cursor-pointer gap-3 rounded-xl border border-slate-200 p-4 transition hover:bg-slate-50">
          <input
            type="checkbox"
            checked={Boolean(formData.privacyAccepted)}
            onChange={(e) =>
              updateFormData("privacyAccepted", e.target.checked)
            }
            disabled={loading}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />

          <div>
            <p className="text-sm font-semibold text-slate-800">
              Privacy Policy
            </p>

            <p className="mt-1 text-xs leading-5 text-slate-500">
              I understand that my registration and hall-related information
              may be stored and used for managing hall services.
            </p>
          </div>
        </label>

        {/* Information confirmation */}

        <label className="flex cursor-pointer gap-3 rounded-xl border border-slate-200 p-4 transition hover:bg-slate-50">
          <input
            type="checkbox"
            checked={Boolean(formData.informationConfirmed)}
            onChange={(e) =>
              updateFormData("informationConfirmed", e.target.checked)
            }
            disabled={loading}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />

          <div>
            <p className="text-sm font-semibold text-slate-800">
              Information Confirmation
            </p>

            <p className="mt-1 text-xs leading-5 text-slate-500">
              I confirm that the information I provided during registration
              is accurate.
            </p>
          </div>
        </label>

        {/* Security Notice */}

        <div className="flex gap-3 rounded-xl bg-indigo-50 p-4">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />

          <div>
            <p className="text-sm font-semibold text-indigo-900">
              Your information is protected
            </p>

            <p className="mt-1 text-xs leading-5 text-indigo-700">
              HallMate uses your information only for account and hall
              management purposes.
            </p>
          </div>
        </div>

        {/* Error Message */}

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600"
          >
            {error}
          </div>
        )}

        {/* Buttons */}

        <div className="flex gap-3 pt-2">

          <button
            type="button"
            onClick={onBack}
            disabled={loading}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex flex-[2] items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating Account...
              </>
            ) : (
              <>
                <Check className="h-4 w-4" />
                Accept & Create Account
              </>
            )}
          </button>

        </div>

      </form>
    </div>
  );
}
