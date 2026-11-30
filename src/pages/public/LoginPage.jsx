import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  Building2,
  Mail,
  KeyRound,
  LogIn,
  GraduationCap,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { login } from "../../api/authApi"; // রিয়েল API ইমপোর্ট করা হলো

const ROLES = [
  { id: "Student", label: "Student", icon: GraduationCap },
  { id: "Admin", label: "Admin", icon: ShieldCheck },
  { id: "Hall Authority", label: "Hall Authority", icon: Building2 },
  { id: "Maintenance Staff", label: "Maintenance Staff", icon: Wrench },
];

function PrimaryButton({ children, ...props }) {
  return (
    <button
      {...props}
      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
    >
      {children}
    </button>
  );
}

export default function LoginPage() {
  const [selectedRole, setSelectedRole] = useState("Student"); // শুধু UI দেখানোর জন্য
  const [showPassword, setShowPassword] = useState(false);
  
  // রিয়েল ইমেইল এবং পাসওয়ার্ড স্টেট
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // রিয়েল ব্যাকএন্ডে কল করা হচ্ছে
      const data = await login(email, password);
      
      // টোকেন এবং ইউজারের রোল লোকাল স্টোরেজে সেভ করা
      localStorage.setItem("token", data.token);
      localStorage.setItem("hallmate_role", data.user.role);
      localStorage.setItem("hallmate_name", data.user.fullName);

      // ইউজারের রোল অনুযায়ী সঠিক ড্যাশবোর্ডে পাঠানো
      const userRole = data.user.role;
      if (userRole === "Admin") navigate("/admin/dashboard");
      else if (userRole === "Student") navigate("/student/dashboard");
      else if (userRole === "Hall Authority") navigate("/hall-authority/dashboard");
      else if (userRole === "Maintenance Staff") navigate("/maintenance/dashboard");
      else navigate("/");

    } catch (err) {
      setError(err.message || "Invalid email or password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-md">
        
        {/* BRAND HEADER */}
        <div className="mb-6 flex items-center justify-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600">
            <Building2 className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">HallMate</p>
            <p className="text-xs text-slate-500">Hall Complaint Management System</p>
          </div>
        </div>

        {/* LOGIN CARD */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h1 className="mb-1 text-xl font-bold text-slate-900">Welcome back</h1>
          <p className="mb-6 text-sm text-slate-500">Log in to continue to your dashboard.</p>

          {/* ROLE SELECTOR (UI Only) */}
          <div className="mb-6">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Demo: log in as</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {ROLES.map((role) => {
                const Icon = role.icon;
                const active = selectedRole === role.id;
                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => { setSelectedRole(role.id); setShowPassword(false); }}
                    className={`flex min-h-[78px] flex-col items-center justify-center gap-1.5 rounded-lg border px-2 py-3 text-xs font-medium transition ${
                      active ? "border-indigo-600 bg-indigo-50 text-indigo-600" : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="text-center leading-tight">{role.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* ERROR MESSAGE */}
          {error && (
            <div className="mb-4 rounded-lg bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">
              {error}
            </div>
          )}

          {/* LOGIN FORM */}
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Email</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@hallmate.edu"
                  required
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Password</label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-10 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <PrimaryButton type="submit" disabled={loading}>
              <LogIn className="h-4 w-4" />
              {loading ? "Logging in..." : "Log In"}
            </PrimaryButton>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            Don't have an account? <Link to="/register" className="font-medium text-indigo-600 hover:text-indigo-700">Register here</Link>
          </p>
        </div>
      </div>
    </div>
  );
}