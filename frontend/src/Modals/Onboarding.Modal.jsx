import React, { useState } from "react";
import { X, GraduationCap, CheckCircle2, AlertTriangle, AlertCircle, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { api, getApiError } from "../api/client";
import { useAuthStore } from "../store/authStore";

const OnboardingModal = ({ onClose, onCompleted }) => {
  const { setUser, logout } = useAuthStore();

  const [step, setStep] = useState("form"); // 'form' | 'confirm' | 'not_found' | 'already_mapped' | 'manual'
  const [registerNo, setRegisterNo] = useState("");
  const [isLateral, setIsLateral] = useState(false);
  const [preview, setPreview] = useState(null);
  const [maskedEmail, setMaskedEmail] = useState("");
  const [dept, setDept] = useState("CSE");
  const [batch, setBatch] = useState(2026);
  const [regulation, setRegulation] = useState("r24");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const entryType = isLateral ? "lateral" : "regular";

  const handleLookup = async (e) => {
    e.preventDefault();
    setError("");
    const reg = registerNo.trim().toUpperCase();
    if (reg.length < 6) {
      setError("Enter a valid register number");
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post("/onboarding/lookup", {
        register_number: reg,
        entry_type: entryType,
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
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.post("/onboarding/confirm", {
        register_number: registerNo.trim().toUpperCase(),
        entry_type: entryType,
      });
      setUser(data.user);
      toast.success("Account linked!");
      onCompleted?.(data.user);
      onClose();
    } catch (err) {
      setError(getApiError(err, "Could not link account"));
    } finally {
      setLoading(false);
    }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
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
      onCompleted?.(data.user);
      onClose();
    } catch (err) {
      setError(getApiError(err, "Could not save profile"));
    } finally {
      setLoading(false);
    }
  };

  const handleRequest = async (type) => {
    setLoading(true);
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
      onClose();
    } catch (err) {
      setError(getApiError(err, "Could not submit request"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-hairline)]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-[var(--color-brand)]">
              <GraduationCap size={16} className="text-white" />
            </div>
            <h2 className="font-display text-[14px] font-bold text-[var(--text-midnight)]">
              Link Student ID
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md hover:bg-[var(--bg-subtle)] text-[var(--text-subtle)]"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {step === "form" && (
            <form onSubmit={handleLookup} className="space-y-4">
              <div>
                <label htmlFor="onb-reg" className="block text-[12px] font-medium text-[var(--text-mid)] mb-1.5">
                  Register Number
                </label>
                <input
                  id="onb-reg"
                  type="text"
                  required
                  value={registerNo}
                  onChange={(e) => setRegisterNo(e.target.value)}
                  placeholder="e.g. 212226040001"
                  className="input-modern w-full h-10 font-mono text-[13px] rounded-lg"
                  autoFocus
                />
              </div>

              <label className="flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isLateral}
                  onChange={(e) => setIsLateral(e.target.checked)}
                  className="w-4 h-4 accent-[var(--color-brand)]"
                />
                <span className="text-[13px] font-medium text-[var(--text-charcoal)]">
                  Lateral Entry
                </span>
              </label>

              {error && (
                <p className="text-[12px] text-[var(--color-danger)]">{error}</p>
              )}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="text-[12px] font-medium text-[var(--text-mid)] hover:text-[var(--text-charcoal)]"
                >
                  Skip for now
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="btn-brand h-9 px-5 rounded-lg text-[13px] font-semibold inline-flex items-center gap-2 disabled:opacity-50"
                >
                  {loading && <Loader2 size={14} className="animate-spin" />}
                  Find Student
                </button>
              </div>
            </form>
          )}

          {step === "confirm" && preview && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[var(--bg-off)] border border-[var(--border-subtle)] space-y-2 text-[13px]">
                <div className="flex justify-between">
                  <span className="text-[var(--text-mid)]">Register No</span>
                  <span className="font-mono font-bold text-[var(--text-midnight)]">{preview.register_number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-mid)]">Name</span>
                  <span className="font-semibold text-[var(--text-midnight)]">{preview.student_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-mid)]">Year / Dept</span>
                  <span className="font-semibold text-[var(--text-midnight)]">Year {preview.year || "—"} · {preview.dept}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-mid)]">Entry</span>
                  <span className="capitalize font-semibold text-[var(--text-midnight)]">{preview.entry_type}</span>
                </div>
              </div>

              {error && <p className="text-[12px] text-[var(--color-danger)]">{error}</p>}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep("form")}
                  className="flex-1 h-9 rounded-lg text-[13px] font-medium bg-[var(--bg-white)] text-[var(--text-charcoal)] border border-[var(--border-subtle)]"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleConfirm}
                  className="btn-brand flex-1 h-9 rounded-lg text-[13px] font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 size={14} />
                  Confirm
                </button>
              </div>
            </div>
          )}

          {step === "not_found" && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[var(--color-warning-soft)] dark:bg-amber-500/10 border border-[var(--color-warning)]/25 flex items-start gap-2.5 text-[12px] text-[var(--color-warning)]">
                <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                <span>
                  <strong className="font-mono">{registerNo.toUpperCase()}</strong> not found. Retry, continue manually, or request review.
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
                  onClick={() => setStep("form")}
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
                disabled={loading}
                onClick={() => handleRequest("missing")}
                className="w-full h-8 rounded-lg text-[12px] font-medium text-[var(--color-brand)] hover:bg-[var(--bg-off)]"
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
                placeholder="Explain why this ID is yours..."
                className="input-modern w-full h-9 text-[12px] rounded-lg"
              />

              {error && <p className="text-[12px] text-[var(--color-danger)]">{error}</p>}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await logout();
                    onClose();
                  }}
                  className="btn-brand h-9 rounded-lg text-[12px] font-semibold"
                >
                  Switch Account
                </button>
                <button
                  type="button"
                  disabled={loading}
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
                  disabled={loading}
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

export default OnboardingModal;
