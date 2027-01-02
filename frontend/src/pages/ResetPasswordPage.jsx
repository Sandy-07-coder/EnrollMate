import React, { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Lock, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { api, getApiError } from "../api/client";

const ResetPasswordPage = () => {
  const [params] = useSearchParams();
  const token = params.get("token");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) {
      setFeedback({ type: "error", text: "Missing reset token." });
      return;
    }
    setLoading(true);
    setFeedback(null);
    try {
      const { data } = await api.post("/auth/reset-password", { token, password });
      setFeedback({ type: "success", text: data.message });
    } catch (err) {
      setFeedback({ type: "error", text: getApiError(err, "Reset failed") });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--bg-off)]">
      <div
        className="bg-[var(--bg-white)] rounded-2xl p-8 w-full max-w-sm space-y-5"
        style={{ boxShadow: "var(--shadow-modal)" }}
      >
        <h1 className="font-display text-[20px] font-bold text-[var(--text-midnight)]">
          Set new password
        </h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Lock size={15} className="text-[var(--text-subtle)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="New password (min 8 chars)"
              className="input-modern w-full h-10 pl-9 pr-3 text-[13px] rounded-lg"
            />
          </div>

          {feedback && (
            <div
              className={`p-3 rounded-lg text-[12px] flex items-center gap-2 border ${
                feedback.type === "success"
                  ? "bg-[var(--color-success-soft)] dark:bg-green-500/15 border-[var(--color-success)]/25 text-[var(--color-success)]"
                  : "bg-[var(--color-danger-soft)] dark:bg-red-500/15 border-[var(--color-danger)]/25 text-[var(--color-danger)]"
              }`}
            >
              {feedback.type === "success" ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
              <span>{feedback.text}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-brand w-full h-10 rounded-lg text-[13px] font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading && <Loader2 size={14} className="animate-spin" />}
            Update Password
          </button>
        </form>

        <div className="text-center">
          <Link to="/auth" className="text-[12px] font-medium text-[var(--color-brand)] hover:underline">
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ResetPasswordPage;
