import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  CalendarDays,
  PieChart,
  Bookmark,
  Mail,
  Lock,
  ArrowRight,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuthStore } from "../store/authStore";

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";

const AuthPage = () => {
  const navigate = useNavigate();
  const { user, login, register, googleLogin, forgotPassword, resendVerification, loading } =
    useAuthStore();

  const [mode, setMode] = useState("login"); // 'login' | 'signup' | 'forgot'
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [feedback, setFeedback] = useState(null); // { type: 'error'|'success', text, showResend? }
  const googleBtnRef = useRef(null);

  useEffect(() => {
    if (user) {
      navigate("/home", { replace: true });
    }
  }, [user, navigate]);

  // Dynamically load Google Identity Services button when client ID is configured
  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || !googleBtnRef.current) return;

    const initGoogle = () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async (response) => {
          if (!response?.credential) return;
          const res = await googleLogin(response.credential);
          if (res.ok) {
            toast.success("Signed in!");
            navigate("/home", { replace: true });
          } else {
            setFeedback({ type: "error", text: res.error });
          }
        },
      });
      googleBtnRef.current.innerHTML = "";
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: "outline",
        size: "large",
        width: 340,
        text: "continue_with",
        shape: "rectangular",
      });
    };

    if (window.google?.accounts?.id) {
      initGoogle();
      return;
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = initGoogle;
    document.body.appendChild(script);
  }, [googleLogin, navigate, mode]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);

    if (mode === "forgot") {
      const res = await forgotPassword(email);
      setFeedback(
        res.ok
          ? { type: "success", text: res.message }
          : { type: "error", text: res.error }
      );
      return;
    }

    if (mode === "signup") {
      const res = await register(email, password);
      setFeedback(
        res.ok
          ? { type: "success", text: res.message }
          : { type: "error", text: res.error }
      );
      return;
    }

    const res = await login(email, password);
    if (res.ok) {
      toast.success("Signed in!");
      navigate("/home", { replace: true });
    } else {
      setFeedback({
        type: "error",
        text: res.error,
        showResend: res.code === "EMAIL_NOT_VERIFIED",
      });
    }
  };

  const handleResend = async () => {
    const res = await resendVerification(email);
    setFeedback(
      res.ok
        ? { type: "success", text: res.message }
        : { type: "error", text: res.error }
    );
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-[1.08fr_0.92fr] bg-[var(--bg-white)] transition-colors duration-200">
      {/* Left — Showcase Panel (Laptop / Desktop) */}
      <div className="hidden lg:flex flex-col justify-between p-10 xl:p-14 bg-[var(--bg-off)] border-r border-[var(--border-hairline)]">
        <Link to="/" className="inline-flex items-center gap-2.5 w-fit hover:opacity-80 transition-opacity">
          <img src="/logo-transparent.png" alt="EnrollMate" className="h-10 w-10 object-contain" />
          <span className="font-display text-[17px] font-bold text-[var(--text-midnight)] tracking-tight">
            EnrollMate
          </span>
        </Link>

        <div className="space-y-8 my-auto max-w-xl">
          <div>
            <h1 className="font-display text-[36px] xl:text-[42px] font-bold text-[var(--text-midnight)] leading-[1.08] tracking-[-0.03em] mb-3">
              Plan smarter.
              <br />
              Track every credit.
            </h1>
            <div className="flex flex-wrap gap-3 mt-5">
              <FeaturePill icon={<CalendarDays size={14} className="text-[var(--color-brand)]" />} label="Conflict-free schedules" />
              <FeaturePill icon={<PieChart size={14} className="text-[var(--color-brand)]" />} label="Category credit tracking" />
              <FeaturePill icon={<Bookmark size={14} className="text-[var(--color-brand)]" />} label="Cloud-synced lists" />
            </div>
          </div>

          <div
            className="rounded-2xl bg-[var(--bg-white)] p-2.5"
            style={{ boxShadow: "var(--shadow-modal)" }}
          >
            <div className="rounded-xl overflow-hidden bg-white">
              <img
                src="/timetable-preview.png"
                alt="EnrollMate timetable preview"
                width={898}
                height={505}
                className="w-full h-auto block"
              />
            </div>
          </div>
        </div>

        <p className="text-[12px] text-[var(--text-subtle)]">
          © {new Date().getFullYear()} EnrollMate
        </p>
      </div>

      {/* Right — Auth Form */}
      <div className="flex flex-col items-center justify-center p-6 sm:p-10">
        <Link to="/" className="lg:hidden inline-flex items-center gap-2 mb-8">
          <img src="/logo-transparent.png" alt="EnrollMate" className="h-10 w-10 object-contain" />
          <span className="font-display text-[17px] font-bold text-[var(--text-midnight)]">
            EnrollMate
          </span>
        </Link>

        <div className="w-full max-w-[360px] space-y-6">
          <div>
            <h2 className="font-display text-[24px] font-bold text-[var(--text-midnight)] tracking-tight">
              {mode === "login"
                ? "Welcome back"
                : mode === "signup"
                ? "Create account"
                : "Reset password"}
            </h2>
            <p className="text-[13px] text-[var(--text-mid)] mt-1">
              {mode === "forgot"
                ? "We'll email you a reset link."
                : "Sync lists & track degree credits."}
            </p>
          </div>

          {mode !== "forgot" && (
            <div className="grid grid-cols-2 p-1 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)]">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setFeedback(null);
                }}
                className={`h-8 rounded-md text-[13px] font-semibold transition-all ${
                  mode === "login"
                    ? "bg-[var(--bg-white)] text-[var(--text-midnight)] shadow-sm"
                    : "text-[var(--text-mid)] hover:text-[var(--text-charcoal)]"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setFeedback(null);
                }}
                className={`h-8 rounded-md text-[13px] font-semibold transition-all ${
                  mode === "signup"
                    ? "bg-[var(--bg-white)] text-[var(--text-midnight)] shadow-sm"
                    : "text-[var(--text-mid)] hover:text-[var(--text-charcoal)]"
                }`}
              >
                Sign Up
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label htmlFor="auth-email" className="block text-[12px] font-medium text-[var(--text-mid)] mb-1.5">
                Email
              </label>
              <div className="relative">
                <Mail size={15} className="text-[var(--text-subtle)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@college.edu"
                  className="input-modern w-full h-10 pl-9 pr-3 text-[13px] rounded-lg"
                />
              </div>
            </div>

            {mode !== "forgot" && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="auth-password" className="text-[12px] font-medium text-[var(--text-mid)]">
                    Password
                  </label>
                  {mode === "login" && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode("forgot");
                        setFeedback(null);
                      }}
                      className="text-[11px] font-medium text-[var(--color-brand)] hover:underline"
                    >
                      Forgot?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock size={15} className="text-[var(--text-subtle)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={mode === "signup" ? 8 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === "signup" ? "Min 8 characters" : "••••••••"}
                    className="input-modern w-full h-10 pl-9 pr-3 text-[13px] rounded-lg"
                  />
                </div>
              </div>
            )}

            {feedback && (
              <div
                className={`p-3 rounded-lg text-[12px] flex items-start gap-2 border ${
                  feedback.type === "success"
                    ? "bg-[var(--color-success-soft)] dark:bg-green-500/15 border-[var(--color-success)]/25 text-[var(--color-success)]"
                    : "bg-[var(--color-danger-soft)] dark:bg-red-500/15 border-[var(--color-danger)]/25 text-[var(--color-danger)]"
                }`}
              >
                {feedback.type === "success" ? (
                  <CheckCircle2 size={14} className="shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle size={14} className="shrink-0 mt-0.5" />
                )}
                <div className="space-y-1">
                  <p>{feedback.text}</p>
                  {feedback.showResend && (
                    <button
                      type="button"
                      onClick={handleResend}
                      className="underline font-semibold"
                    >
                      Resend verification email
                    </button>
                  )}
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-brand w-full h-10 rounded-lg text-[13px] font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading && <Loader2 size={14} className="animate-spin" />}
              {mode === "login"
                ? "Sign In"
                : mode === "signup"
                ? "Create Account"
                : "Send Reset Link"}
            </button>
          </form>

          {mode === "forgot" ? (
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setFeedback(null);
              }}
              className="w-full text-[12px] font-medium text-[var(--text-mid)] hover:text-[var(--text-charcoal)]"
            >
              Back to Sign In
            </button>
          ) : (
            <>
              <div className="flex items-center gap-3 text-[11px] text-[var(--text-subtle)] uppercase tracking-wider">
                <span className="h-px flex-1 bg-[var(--border-hairline)]" />
                or
                <span className="h-px flex-1 bg-[var(--border-hairline)]" />
              </div>

              {GOOGLE_CLIENT_ID ? (
                <div ref={googleBtnRef} className="flex justify-center" />
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    toast("Set VITE_GOOGLE_CLIENT_ID in frontend/.env to enable Google Sign-In")
                  }
                  className="w-full h-10 rounded-lg bg-[var(--bg-white)] text-[var(--text-charcoal)] border border-[var(--border-subtle)] hover:bg-[var(--bg-off)] text-[13px] font-medium inline-flex items-center justify-center gap-2.5 transition-colors"
                  style={{ boxShadow: "var(--shadow-card)" }}
                >
                  <GoogleMark />
                  Continue with Google
                </button>
              )}
            </>
          )}

          <div className="pt-2 text-center">
            <Link
              to="/home"
              className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--text-mid)] hover:text-[var(--text-charcoal)] transition-colors"
            >
              Continue without account
              <ArrowRight size={12} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

const FeaturePill = ({ icon, label }) => (
  <span
    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--bg-white)] text-[12px] font-medium text-[var(--text-charcoal)]"
    style={{ boxShadow: "var(--shadow-ring)" }}
  >
    {icon}
    {label}
  </span>
);

const GoogleMark = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
    />
  </svg>
);

export default AuthPage;
