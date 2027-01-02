import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  CalendarDays,
  PieChart,
  Bookmark,
  ArrowRight,
  Loader2,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  GraduationCap,
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import { api, getApiError } from "../api/client";
import { useAuthStore } from "../store/authStore";

const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim();
const IS_GOOGLE_CONFIGURED =
  Boolean(GOOGLE_CLIENT_ID) && !GOOGLE_CLIENT_ID.includes("your-google-client-id");

const AuthPage = ({ defaultDestination = "/credits", isPreviewBypass = false }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, googleLogin, logout, setUser, loading } = useAuthStore();

  const destination =
    location.state?.from &&
    location.state.from !== "/auth" &&
    location.state.from !== "/bypass"
      ? location.state.from
      : defaultDestination;

  const [step, setStep] = useState("entry"); // 'entry' | 'confirm' | 'not_found' | 'already_mapped' | 'manual'
  const [registerNo, setRegisterNo] = useState("");
  const [isLateral, setIsLateral] = useState(false);
  const [preview, setPreview] = useState(null);
  const [maskedEmail, setMaskedEmail] = useState("");
  const [dept, setDept] = useState("CSE");
  const [batch, setBatch] = useState(2026);
  const [regulation, setRegulation] = useState("r24");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const googleBtnRef = useRef(null);
  const regNoRef = useRef(registerNo);
  const lateralRef = useRef(isLateral);
  regNoRef.current = registerNo;
  lateralRef.current = isLateral;

  const entryType = isLateral ? "lateral" : "regular";

  const runLookup = useCallback(async (reg, entry) => {
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post("/onboarding/lookup", {
        register_number: reg,
        entry_type: entry,
      });
      setPreview(data.preview);
      setStep("confirm");
    } catch (err) {
      const status = err?.response?.status;
      if (status === 404) setStep("not_found");
      else if (status === 409) {
        setMaskedEmail(err?.response?.data?.masked_email || "***");
        setStep("already_mapped");
      } else {
        setError(getApiError(err, "Lookup failed"));
      }
    } finally {
      setBusy(false);
    }
  }, []);

  // Redirect already-linked returning users to their intended destination
  useEffect(() => {
    if (user?.verification_status === "verified" || user?.verification_status === "self_reported") {
      if (step === "entry") {
        navigate(destination, { replace: true });
      }
    }
  }, [user, step, navigate, destination]);

  // Dynamically load Google Identity Services button when client ID is configured
  useEffect(() => {
    if (step !== "entry" || !IS_GOOGLE_CONFIGURED || !googleBtnRef.current) return;

    let cancelled = false;
    const initGoogle = () => {
      if (cancelled || !window.google?.accounts?.id || !googleBtnRef.current) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async (response) => {
          if (!response?.credential) {
            setError("Google did not return a credential.");
            return;
          }
          setError("");
          const res = await googleLogin(response.credential);
          if (!res.ok) {
            setError(res.error);
            return;
          }

          const signedUser = res.user;
          // Returning linked student goes to intended destination
          if (
            signedUser.verification_status === "verified" ||
            signedUser.verification_status === "self_reported"
          ) {
            toast.success("Signed in!");
            navigate(destination, { replace: true });
            return;
          }

          // New student with Register Number entered -> lookup & confirm
          const reg = regNoRef.current.trim().toUpperCase();
          if (reg.length >= 6) {
            await runLookup(reg, lateralRef.current ? "lateral" : "regular");
          } else {
            toast.success("Google connected! Enter your register number.");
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
      return () => {
        cancelled = true;
      };
    }

    const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existing) {
      existing.addEventListener("load", initGoogle);
      return () => {
        cancelled = true;
        existing.removeEventListener("load", initGoogle);
      };
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = initGoogle;
    script.onerror = () => {
      if (!cancelled) setError("Failed to load Google Sign-In.");
    };
    document.body.appendChild(script);

    return () => {
      cancelled = true;
    };
  }, [googleLogin, navigate, destination, runLookup, step]);

  const handleAlreadyAuthedLookup = async (e) => {
    e.preventDefault();
    const reg = registerNo.trim().toUpperCase();
    if (reg.length < 6) {
      setError("Enter a valid register number");
      return;
    }
    await runLookup(reg, entryType);
  };

  const handleConfirmLink = async () => {
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post("/onboarding/confirm", {
        register_number: preview.register_number,
        entry_type: preview.entry_type,
      });
      setUser(data.user);
      toast.success("Account linked!");
      navigate(destination, { replace: true });
    } catch (err) {
      setError(getApiError(err, "Could not link account"));
    } finally {
      setBusy(false);
    }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post("/onboarding/manual", {
        dept,
        batch: Number(batch),
        regulation,
        entry_type: entryType,
      });
      setUser(data.user);
      toast.success("Profile saved!");
      navigate(destination, { replace: true });
    } catch (err) {
      setError(getApiError(err, "Could not save profile"));
    } finally {
      setBusy(false);
    }
  };

  const handleRequest = async (type) => {
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post("/onboarding/request", {
        register_number: registerNo.trim().toUpperCase(),
        entry_type: entryType,
        type,
        note,
      });
      if (data.user) setUser(data.user);
      toast.success("Request sent for review");
      navigate("/home", { replace: true });
    } catch (err) {
      setError(getApiError(err, "Could not submit request"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] bg-[var(--bg-white)] transition-colors duration-200">
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 3500,
          style: {
            background: "var(--bg-white)",
            color: "var(--text-charcoal)",
            borderRadius: "10px",
            boxShadow: "var(--shadow-card)",
            fontSize: "13px",
            fontWeight: "500",
          },
        }}
      />

      {/* Left — Showcase Panel (Laptop / Desktop) */}
      <div className="hidden lg:flex flex-col justify-between p-8 xl:p-12 bg-[var(--bg-off)] border-r border-[var(--border-hairline)]">
        <Link to="/" className="inline-flex items-center gap-2.5 w-fit hover:opacity-80 transition-opacity">
          <img src="/logo-transparent.png" alt="EnrollMate" className="h-10 w-10 object-contain" />
          <span className="font-display text-[17px] font-bold text-[var(--text-midnight)] tracking-tight">
            EnrollMate
          </span>
        </Link>

        <div className="w-full max-w-[600px] mx-auto my-auto py-6 flex flex-col gap-6">
          <div className="space-y-3">
            <h1 className="font-display text-[32px] xl:text-[38px] font-bold text-[var(--text-midnight)] leading-[1.08] tracking-[-0.03em]">
              Track every credit.
              <br />
              Plan smarter.
            </h1>
            <p className="text-[14px] text-[var(--text-mid)] leading-relaxed max-w-lg">
              Link your student ID once to view completed credits by category, save reusable lists, and build conflict-free schedules.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <FeaturePill icon={<PieChart size={14} className="text-[var(--color-brand)]" />} label="Credit tracking" />
              <FeaturePill icon={<CalendarDays size={14} className="text-[var(--color-brand)]" />} label="Conflict-free schedules" />
              <FeaturePill icon={<Bookmark size={14} className="text-[var(--color-brand)]" />} label="Saved lists" />
            </div>
          </div>

          <div
            className="w-full rounded-2xl bg-[var(--bg-white)] p-2"
            style={{ boxShadow: "var(--shadow-modal)" }}
          >
            <div className="rounded-xl overflow-hidden bg-[var(--bg-off)]">
              <img
                src="/credits-preview.png"
                alt="EnrollMate credits dashboard showing completed credits, credit share donut chart, and category-wise progress bars"
                width={1484}
                height={895}
                className="w-full h-auto block"
              />
            </div>
          </div>
        </div>

        <p className="text-[12px] text-[var(--text-subtle)]">
          © {new Date().getFullYear()} EnrollMate
        </p>
      </div>

      {/* Right — Register Number + Connect with Google */}
      <div className="flex flex-col items-center justify-center p-6 sm:p-10">
        <Link to="/" className="lg:hidden inline-flex items-center gap-2 mb-8">
          <img src="/logo-transparent.png" alt="EnrollMate" className="h-10 w-10 object-contain" />
          <span className="font-display text-[17px] font-bold text-[var(--text-midnight)]">
            EnrollMate
          </span>
        </Link>

        <div className="w-full max-w-[360px] space-y-6">
          <div>
            {isPreviewBypass && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--color-brand-subtle)] dark:bg-[#2563eb]/15 text-[var(--color-brand)] text-[11px] font-semibold mb-3">
                Preview Access
              </span>
            )}
            <h2 className="font-display text-[24px] font-bold text-[var(--text-midnight)] tracking-tight">
              {step === "confirm"
                ? "Confirm your profile"
                : step === "manual"
                ? "Manual setup"
                : "Connect student ID"}
            </h2>
            <p className="text-[13px] text-[var(--text-mid)] mt-1">
              {step === "confirm"
                ? "Verify these details before linking Gmail."
                : step === "entry"
                ? "Enter your register number, then connect Gmail."
                : step === "not_found"
                ? "We couldn't find that register number."
                : step === "already_mapped"
                ? "This ID is linked to another account."
                : "Pick your department details."}
            </p>
          </div>

          {step === "entry" && (
            <form onSubmit={handleAlreadyAuthedLookup} className="space-y-4">
              <div>
                <label htmlFor="auth-reg" className="block text-[12px] font-medium text-[var(--text-mid)] mb-1.5">
                  Register Number
                </label>
                <div className="relative">
                  <GraduationCap size={15} className="text-[var(--text-subtle)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-reg"
                    type="text"
                    value={registerNo}
                    onChange={(e) => {
                      setRegisterNo(e.target.value);
                      if (error) setError("");
                    }}
                    placeholder="e.g. 212226040001"
                    className="input-modern w-full h-10 pl-9 pr-3 font-mono text-[13px] rounded-lg"
                    autoFocus
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isLateral}
                  onChange={(e) => setIsLateral(e.target.checked)}
                  className="w-4 h-4 accent-[var(--color-brand)] cursor-pointer"
                />
                <span className="text-[13px] font-medium text-[var(--text-charcoal)]">
                  Lateral Entry
                </span>
              </label>

              {error && (
                <div className="p-3 rounded-lg text-[12px] flex items-start gap-2 border bg-[var(--color-danger-soft)] dark:bg-red-500/15 border-[var(--color-danger)]/25 text-[var(--color-danger)]">
                  <AlertCircle size={14} className="shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {user ? (
                <div className="space-y-2.5">
                  <p className="text-[11px] text-[var(--text-mid)]">
                    Connected as <strong className="text-[var(--text-midnight)]">{user.email}</strong>
                  </p>
                  <button
                    type="submit"
                    disabled={busy}
                    className="btn-brand w-full h-10 rounded-lg text-[13px] font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {busy && <Loader2 size={14} className="animate-spin" />}
                    Find My Profile
                    <ArrowRight size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={logout}
                    className="w-full h-8 text-[12px] font-medium text-[var(--text-mid)] hover:text-[var(--text-charcoal)]"
                  >
                    Use a different Google account
                  </button>
                </div>
              ) : IS_GOOGLE_CONFIGURED ? (
                <div className="space-y-2.5">
                  <div ref={googleBtnRef} className="flex justify-center min-h-[42px]" />
                  {(loading || busy) && (
                    <div className="flex items-center justify-center gap-2 text-[12px] text-[var(--text-mid)]">
                      <Loader2 size={13} className="animate-spin" />
                      Connecting...
                    </div>
                  )}
                  <p className="text-[11px] text-center text-[var(--text-subtle)]">
                    Already linked? Leave register number blank and click Google.
                  </p>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    const msg =
                      "Add VITE_GOOGLE_CLIENT_ID to frontend/.env and restart Vite.";
                    setError(msg);
                    toast.error(msg);
                  }}
                  className="w-full h-10 rounded-lg bg-[var(--bg-white)] text-[var(--text-charcoal)] border border-[var(--border-subtle)] hover:bg-[var(--bg-off)] text-[13px] font-medium inline-flex items-center justify-center gap-2.5 transition-colors"
                  style={{ boxShadow: "var(--shadow-card)" }}
                >
                  <GoogleMark />
                  Connect with Google
                </button>
              )}
            </form>
          )}

          {step === "confirm" && preview && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[var(--bg-off)] border border-[var(--border-subtle)] space-y-2.5 text-[13px]">
                <Row label="Name" value={preview.student_name} />
                <Row label="Register No" value={preview.register_number} mono />
                <Row label="Department" value={preview.dept} />
                <Row label="Year" value={`Year ${preview.year || "—"} (${preview.batch})`} />
                <Row label="Entry" value={preview.entry_type} capitalize />
                {user?.email && <Row label="Gmail" value={user.email} />}
              </div>

              {error && (
                <p className="text-[12px] text-[var(--color-danger)]">{error}</p>
              )}

              <button
                type="button"
                disabled={busy}
                onClick={handleConfirmLink}
                className="btn-brand w-full h-10 rounded-lg text-[13px] font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {busy ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={15} />}
                Confirm &amp; Link Account
              </button>

              <button
                type="button"
                onClick={() => {
                  setPreview(null);
                  setStep("entry");
                }}
                className="w-full h-8 text-[12px] font-medium text-[var(--text-mid)] hover:text-[var(--text-charcoal)]"
              >
                Not me — go back
              </button>
            </div>
          )}

          {step === "not_found" && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[var(--color-warning-soft)] dark:bg-amber-500/10 border border-[var(--color-warning)]/25 flex items-start gap-2.5 text-[12px] text-[var(--color-warning)]">
                <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                <span>
                  <strong className="font-mono">{registerNo.toUpperCase()}</strong> not found.
                </span>
              </div>

              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Optional note for admin..."
                className="input-modern w-full h-9 text-[12px] rounded-lg"
              />

              {error && <p className="text-[12px] text-[var(--color-danger)]">{error}</p>}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setStep("entry")}
                  className="h-9 rounded-lg text-[12px] font-medium bg-[var(--bg-white)] text-[var(--text-charcoal)] border border-[var(--border-subtle)]"
                >
                  Retry
                </button>
                <button
                  type="button"
                  onClick={() => setStep("manual")}
                  className="btn-brand h-9 rounded-lg text-[12px] font-semibold"
                >
                  Continue Manually
                </button>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleRequest("missing")}
                className="w-full h-8 text-[12px] font-medium text-[var(--color-brand)] hover:underline"
              >
                Request admin link
              </button>
            </div>
          )}

          {step === "already_mapped" && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[var(--color-danger-soft)] dark:bg-red-500/15 border border-[var(--color-danger)]/25 flex items-start gap-2.5 text-[12px] text-[var(--color-danger)]">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>
                  Already linked to <strong className="font-mono">{maskedEmail}</strong>.
                </span>
              </div>

              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Note for admin..."
                className="input-modern w-full h-9 text-[12px] rounded-lg"
              />

              {error && <p className="text-[12px] text-[var(--color-danger)]">{error}</p>}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await logout();
                    setStep("entry");
                  }}
                  className="btn-brand h-9 rounded-lg text-[12px] font-semibold"
                >
                  Switch Google
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleRequest("dispute")}
                  className="h-9 rounded-lg text-[12px] font-medium bg-[var(--bg-white)] text-[var(--text-charcoal)] border border-[var(--border-subtle)]"
                >
                  Report Issue
                </button>
              </div>
            </div>
          )}

          {step === "manual" && (
            <form onSubmit={handleManualSubmit} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-mid)] mb-1">Dept</label>
                  <select
                    value={dept}
                    onChange={(e) => setDept(e.target.value)}
                    className="input-modern w-full h-9 text-[13px] rounded-lg"
                  >
                    <option value="CSE">CSE</option>
                    <option value="ECE">ECE</option>
                    <option value="EEE">EEE</option>
                    <option value="MECH">MECH</option>
                    <option value="CIVIL">CIVIL</option>
                    <option value="IT">IT</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-mid)] mb-1">Batch</label>
                  <input
                    type="number"
                    min={2019}
                    max={2035}
                    value={batch}
                    onChange={(e) => setBatch(e.target.value)}
                    className="input-modern w-full h-9 text-[13px] rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-mid)] mb-1">Regulation</label>
                  <select
                    value={regulation}
                    onChange={(e) => setRegulation(e.target.value)}
                    className="input-modern w-full h-9 text-[13px] rounded-lg"
                  >
                    <option value="r24">R2024</option>
                    <option value="r19">R2019</option>
                  </select>
                </div>
                <label className="flex items-center gap-2 pt-5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={isLateral}
                    onChange={(e) => setIsLateral(e.target.checked)}
                    className="w-4 h-4 accent-[var(--color-brand)]"
                  />
                  <span className="text-[12px] font-medium text-[var(--text-charcoal)]">Lateral</span>
                </label>
              </div>

              {error && <p className="text-[12px] text-[var(--color-danger)]">{error}</p>}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setStep("not_found")}
                  className="flex-1 h-9 rounded-lg text-[13px] font-medium bg-[var(--bg-white)] text-[var(--text-charcoal)] border border-[var(--border-subtle)]"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="btn-brand flex-1 h-9 rounded-lg text-[13px] font-semibold"
                >
                  Save Profile
                </button>
              </div>
            </form>
          )}

        </div>
      </div>
    </div>
  );
};

const Row = ({ label, value, mono = false, capitalize = false }) => (
  <div className="flex items-center justify-between gap-3">
    <span className="text-[var(--text-mid)] shrink-0">{label}</span>
    <span
      className={`font-semibold text-[var(--text-midnight)] text-right truncate ${
        mono ? "font-mono" : ""
      } ${capitalize ? "capitalize" : ""}`}
    >
      {value}
    </span>
  </div>
);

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
