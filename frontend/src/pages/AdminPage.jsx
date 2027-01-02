import React, { useCallback, useEffect, useState } from "react";
import { Shield, Check, X, Loader2 } from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import { Navigate } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { api, getApiError } from "../api/client";
import { useAuthStore } from "../store/authStore";

const AdminPage = () => {
  const { user, initialized } = useAuthStore();
  const [stats, setStats] = useState(null);
  const [requests, setRequests] = useState([]);
  const [tab, setTab] = useState("pending");
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState({});

  const loadData = useCallback(async (statusFilter) => {
    setLoading(true);
    try {
      const [statsRes, reqRes] = await Promise.all([
        api.get("/admin/stats"),
        api.get(`/admin/requests?status=${statusFilter}`),
      ]);
      setStats(statsRes.data);
      setRequests(reqRes.data.requests || []);
    } catch (err) {
      toast.error(getApiError(err, "Failed to load admin data"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === "admin") {
      loadData(tab);
    }
  }, [user, tab, loadData]);

  const handleResolve = async (id, status) => {
    try {
      await api.patch(`/admin/requests/${id}`, {
        status,
        admin_note: notes[id] || "",
      });
      toast.success(`Request ${status}`);
      loadData(tab);
    } catch (err) {
      toast.error(getApiError(err, "Action failed"));
    }
  };

  if (initialized && (!user || user.role !== "admin")) {
    return <Navigate to="/home" replace />;
  }

  return (
    <main className="min-h-screen flex flex-col bg-[var(--bg-off)]">
      <Header />
      <Toaster position="top-center" />

      <div className="w-full flex-1 max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[var(--color-brand)] flex items-center justify-center">
            <Shield size={18} className="text-white" />
          </div>
          <h1 className="font-display text-[20px] font-bold text-[var(--text-midnight)]">
            Admin Queue
          </h1>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <StatCard label="Users" value={stats?.total_users ?? "—"} />
          <StatCard label="Verified" value={stats?.verified_users ?? "—"} />
          <StatCard label="Students DB" value={stats?.total_students ?? "—"} />
          <StatCard label="Pending" value={stats?.pending_requests ?? "—"} />
        </div>

        {/* Requests */}
        <div
          className="bg-[var(--bg-white)] rounded-xl overflow-hidden"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <div className="px-5 py-3 border-b border-[var(--border-hairline)] flex items-center gap-2">
            {["pending", "approved", "rejected"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setTab(st)}
                className={`h-8 px-3 rounded-lg text-[12px] font-semibold capitalize transition-all ${
                  tab === st
                    ? "bg-[var(--color-brand)] text-white"
                    : "text-[var(--text-mid)] hover:bg-[var(--bg-off)]"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="p-5">
            {loading ? (
              <div className="flex justify-center py-10">
                <Loader2 size={20} className="animate-spin text-[var(--color-brand)]" />
              </div>
            ) : requests.length === 0 ? (
              <p className="text-center py-10 text-[13px] text-[var(--text-mid)]">
                No {tab} requests.
              </p>
            ) : (
              <div className="space-y-3">
                {requests.map((r) => (
                  <div
                    key={r._id}
                    className="p-4 rounded-xl bg-[var(--bg-off)] border border-[var(--border-subtle)] space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[13px] font-bold text-[var(--text-midnight)]">
                          {r.register_number}
                        </span>
                        <span className="badge-clean uppercase">{r.type}</span>
                        <span className="badge-clean capitalize">{r.entry_type}</span>
                      </div>
                      <span className="text-[11px] text-[var(--text-mid)]">
                        {r.user_id?.email || "—"}
                      </span>
                    </div>

                    {r.note && (
                      <p className="text-[12px] text-[var(--text-charcoal)]">{r.note}</p>
                    )}

                    {tab === "pending" && (
                      <div className="flex flex-col sm:flex-row gap-2 pt-1">
                        <input
                          type="text"
                          value={notes[r._id] || ""}
                          onChange={(e) =>
                            setNotes((prev) => ({ ...prev, [r._id]: e.target.value }))
                          }
                          placeholder="Optional admin note..."
                          className="input-modern h-8 flex-1 text-[12px] rounded-lg"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleResolve(r._id, "approved")}
                            className="btn-brand h-8 px-3 rounded-lg text-[12px] font-semibold inline-flex items-center gap-1"
                          >
                            <Check size={13} />
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => handleResolve(r._id, "rejected")}
                            className="h-8 px-3 rounded-lg text-[12px] font-semibold bg-[var(--color-danger-soft)] dark:bg-red-500/15 text-[var(--color-danger)] inline-flex items-center gap-1"
                          >
                            <X size={13} />
                            Reject
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <Footer />
    </main>
  );
};

const StatCard = ({ label, value }) => (
  <div
    className="bg-[var(--bg-white)] rounded-xl p-4"
    style={{ boxShadow: "var(--shadow-card)" }}
  >
    <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
      {label}
    </p>
    <p className="font-display text-[22px] font-bold text-[var(--text-midnight)] mt-1 tabular-nums">
      {value}
    </p>
  </div>
);

export default AdminPage;
