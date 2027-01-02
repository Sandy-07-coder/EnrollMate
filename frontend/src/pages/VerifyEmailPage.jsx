import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { api, getApiError } from "../api/client";
import { useAuthStore } from "../store/authStore";

const VerifyEmailPage = () => {
  const [params] = useSearchParams();
  const token = params.get("token");
  const setUser = useAuthStore((s) => s.setUser);
  const [state, setState] = useState({ status: "loading", message: "" });

  useEffect(() => {
    if (!token) {
      setState({ status: "error", message: "Missing verification token." });
      return;
    }
    api
      .post("/auth/verify-email", { token })
      .then(({ data }) => {
        if (data.user) setUser(data.user);
        setState({ status: "success", message: "Email verified!" });
      })
      .catch((err) => {
        setState({ status: "error", message: getApiError(err, "Verification failed") });
      });
  }, [token, setUser]);

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--bg-off)]">
      <div
        className="bg-[var(--bg-white)] rounded-2xl p-8 w-full max-w-sm text-center space-y-4"
        style={{ boxShadow: "var(--shadow-modal)" }}
      >
        {state.status === "loading" && (
          <>
            <Loader2 size={28} className="mx-auto animate-spin text-[var(--color-brand)]" />
            <p className="text-[14px] text-[var(--text-mid)]">Verifying email...</p>
          </>
        )}
        {state.status === "success" && (
          <>
            <CheckCircle2 size={32} className="mx-auto text-[var(--color-success)]" />
            <h1 className="font-display text-[18px] font-bold text-[var(--text-midnight)]">
              {state.message}
            </h1>
            <Link
              to="/home"
              className="btn-brand h-10 px-6 rounded-lg text-[13px] font-semibold inline-flex items-center justify-center"
            >
              Continue to EnrollMate
            </Link>
          </>
        )}
        {state.status === "error" && (
          <>
            <AlertCircle size={32} className="mx-auto text-[var(--color-danger)]" />
            <h1 className="font-display text-[18px] font-bold text-[var(--text-midnight)]">
              Link invalid
            </h1>
            <p className="text-[13px] text-[var(--text-mid)]">{state.message}</p>
            <Link
              to="/auth"
              className="h-10 px-6 rounded-lg text-[13px] font-medium bg-[var(--bg-off)] text-[var(--text-charcoal)] border border-[var(--border-subtle)] inline-flex items-center justify-center"
            >
              Back to Sign In
            </Link>
          </>
        )}
      </div>
    </div>
  );
};

export default VerifyEmailPage;
