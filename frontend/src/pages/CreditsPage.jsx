import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  PieChart,
  GraduationCap,
  Plus,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Loader2,
  LogIn,
} from "lucide-react";
import { Toaster } from "react-hot-toast";
import Header from "../components/Header";
import Footer from "../components/Footer";
import OnboardingModal from "../Modals/Onboarding.Modal";
import EditCompletedCoursesModal from "../Modals/EditCompletedCourses.Modal";
import { useAuthStore } from "../store/authStore";
import { useCreditsStore } from "../store/creditsStore";
import { useCourseStore } from "../store/courseStore";

const CAT_COLORS = [
  "#2563eb",
  "#0099ff",
  "#16a34a",
  "#d97706",
  "#0891b2",
  "#dc2626",
  "#0d9488",
  "#ea580c",
];

const CreditsPage = () => {
  const navigate = useNavigate();
  const { user, initialized } = useAuthStore();
  const {
    linked,
    profile,
    summary,
    loading,
    fetchSummary,
    setPendingCategoryFilter,
  } = useCreditsStore();
  const selectedCourses = useCourseStore((s) => s.selectedCourses);

  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [openCategory, setOpenCategory] = useState(null);

  useEffect(() => {
    if (user) fetchSummary();
  }, [user, fetchSummary]);

  // Planned credits per category from current timetable in Phase 1
  const plannedByCat = useMemo(() => {
    const map = {};
    for (const c of selectedCourses || []) {
      const cat = c.category ? String(c.category).toUpperCase().split(/\s+/)[0] : null;
      if (!cat) continue;
      map[cat] = (map[cat] || 0) + (c.credits || 0);
    }
    return map;
  }, [selectedCourses]);

  const totalPlanned = useMemo(
    () => (selectedCourses || []).reduce((s, c) => s + (c.credits || 0), 0),
    [selectedCourses]
  );

  const jumpToPlanCategory = (catCode) => {
    setPendingCategoryFilter(catCode);
    navigate("/home");
  };

  return (
    <main className="min-h-screen flex flex-col bg-[var(--bg-off)] transition-colors duration-200">
      <Header onOpenOnboarding={() => setIsOnboardingOpen(true)} />
      <Toaster position="top-center" />

      <div className="w-full flex-1 max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {!initialized ? (
          <div className="flex justify-center py-20">
            <Loader2 size={24} className="animate-spin text-[var(--color-brand)]" />
          </div>
        ) : !user ? (
          <div
            className="bg-[var(--bg-white)] rounded-2xl p-10 sm:p-14 text-center max-w-lg mx-auto my-8 space-y-4"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <div className="w-12 h-12 rounded-xl bg-[var(--color-brand-subtle)] dark:bg-[#2563eb]/15 flex items-center justify-center mx-auto">
              <PieChart size={22} className="text-[var(--color-brand)]" />
            </div>
            <h1 className="font-display text-[20px] font-bold text-[var(--text-midnight)]">
              Track your degree credits
            </h1>
            <p className="text-[13px] text-[var(--text-mid)]">
              Sign in to link your register number and track category-wise credits.
            </p>
            <Link
              to="/auth"
              className="btn-brand h-10 px-6 rounded-lg text-[13px] font-semibold inline-flex items-center gap-2"
            >
              <LogIn size={14} />
              Sign In
            </Link>
          </div>
        ) : !linked ? (
          <div
            className="bg-[var(--bg-white)] rounded-2xl p-10 sm:p-14 text-center max-w-lg mx-auto my-8 space-y-4"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <div className="w-12 h-12 rounded-xl bg-[var(--color-brand-subtle)] dark:bg-[#2563eb]/15 flex items-center justify-center mx-auto">
              <GraduationCap size={22} className="text-[var(--color-brand)]" />
            </div>
            <h1 className="font-display text-[20px] font-bold text-[var(--text-midnight)]">
              Link your student ID
            </h1>
            <p className="text-[13px] text-[var(--text-mid)]">
              Enter your register number or choose your department manually to view credits.
            </p>
            <button
              type="button"
              onClick={() => setIsOnboardingOpen(true)}
              className="btn-brand h-10 px-6 rounded-lg text-[13px] font-semibold inline-flex items-center gap-2"
            >
              <GraduationCap size={14} />
              Link ID
            </button>
          </div>
        ) : loading && !summary ? (
          <div className="flex justify-center py-20">
            <Loader2 size={24} className="animate-spin text-[var(--color-brand)]" />
          </div>
        ) : summary ? (
          <div className="space-y-5">
            {/* Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-[22px] font-bold text-[var(--text-midnight)] tracking-tight">
                  Credits
                </h1>
                <p className="text-[12px] text-[var(--text-mid)] mt-0.5">
                  {profile?.dept} · {profile?.batch} ·{" "}
                  <span className="capitalize">{profile?.entry_type}</span>
                  {profile?.register_number ? ` · ${profile.register_number}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(true)}
                className="btn-brand h-9 px-4 rounded-lg text-[13px] font-semibold inline-flex items-center gap-1.5"
              >
                <Plus size={14} />
                Edit Courses
              </button>
            </div>

            {/* KPI Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <KpiCard
                label="Completed"
                value={`${summary.total_completed_credits} / ${summary.total_required_credits}`}
                sub={`${summary.completion_percent}%`}
              />
              <KpiCard
                label="Remaining"
                value={`${summary.remaining_credits} cr`}
                sub="To graduate"
              />
              <KpiCard
                label="Categories Done"
                value={`${summary.categories_done} / ${summary.total_categories}`}
                sub="Thresholds met"
              />
              <KpiCard
                label="Planned"
                value={`+${totalPlanned} cr`}
                sub="Current timetable"
              />
            </div>

            {/* Main Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-5">
              {/* Donut Chart */}
              <div
                className="bg-[var(--bg-white)] rounded-xl p-6 flex flex-col items-center justify-center"
                style={{ boxShadow: "var(--shadow-card)" }}
              >
                <h2 className="font-display text-[14px] font-bold text-[var(--text-midnight)] self-start mb-4">
                  Credit Share
                </h2>
                <DonutChart
                  categories={summary.categories}
                  completed={summary.total_completed_credits}
                  required={summary.total_required_credits}
                  percent={summary.completion_percent}
                />
                <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 mt-5 w-full text-[11px]">
                  {summary.categories.map((cat, idx) => (
                    <div key={cat.code} className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: CAT_COLORS[idx % CAT_COLORS.length] }}
                      />
                      <span className="font-semibold text-[var(--text-charcoal)]">{cat.code}</span>
                      <span className="text-[var(--text-mid)] ml-auto tabular-nums">{cat.completed}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Category Progress Bars */}
              <div
                className="bg-[var(--bg-white)] rounded-xl p-6 space-y-3"
                style={{ boxShadow: "var(--shadow-card)" }}
              >
                <h2 className="font-display text-[14px] font-bold text-[var(--text-midnight)] mb-3">
                  Category Progress
                </h2>
                <div className="space-y-2.5">
                  {summary.categories.map((cat, idx) => {
                    const color = CAT_COLORS[idx % CAT_COLORS.length];
                    const planned = plannedByCat[cat.code] || 0;
                    const max = Math.max(cat.required, cat.completed + planned, 1);
                    const compPct = Math.min(100, (cat.completed / max) * 100);
                    const planPct = Math.min(100 - compPct, (planned / max) * 100);
                    const isOpen = openCategory === cat.code;

                    return (
                      <div
                        key={cat.code}
                        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-off)]/60 overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => setOpenCategory(isOpen ? null : cat.code)}
                          className="w-full p-3.5 text-left space-y-2 hover:bg-[var(--bg-off)] transition-colors"
                        >
                          <div className="flex items-center justify-between gap-2 text-[12px]">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-mono font-bold text-[var(--text-midnight)]">
                                {cat.code}
                              </span>
                              <span className="text-[var(--text-mid)] truncate">{cat.label}</span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0 tabular-nums">
                              <span className="font-bold text-[var(--text-midnight)]">
                                {cat.completed}
                                {cat.required > 0 ? ` / ${cat.required}` : ""} cr
                              </span>
                              {cat.done && cat.required > 0 ? (
                                <CheckCircle2 size={14} className="text-[var(--color-success)]" />
                              ) : cat.remaining > 0 ? (
                                <span className="text-[10px] font-semibold text-[var(--color-warning)]">
                                  -{cat.remaining}
                                </span>
                              ) : null}
                              {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                            </div>
                          </div>

                          <div className="h-2 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden flex">
                            <div
                              className="h-full transition-all duration-300"
                              style={{ width: `${compPct}%`, backgroundColor: color }}
                            />
                            {planPct > 0 && (
                              <div
                                className="h-full opacity-40 transition-all duration-300"
                                style={{ width: `${planPct}%`, backgroundColor: color }}
                              />
                            )}
                          </div>
                        </button>

                        {isOpen && (
                          <div className="px-3.5 pb-3.5 pt-2 border-t border-[var(--border-hairline)] space-y-2">
                            {cat.courses.length === 0 ? (
                              <p className="text-[11px] text-[var(--text-mid)]">No completed courses yet.</p>
                            ) : (
                              <div className="flex flex-wrap gap-1.5">
                                {cat.courses.map((c) => (
                                  <span
                                    key={c.course_code}
                                    className="text-[11px] px-2 py-1 rounded-md bg-[var(--bg-white)] border border-[var(--border-subtle)] text-[var(--text-charcoal)]"
                                  >
                                    {c.short_name || c.course_name} · {c.credits}cr
                                  </span>
                                ))}
                              </div>
                            )}
                            {!cat.done && cat.required > 0 && (
                              <button
                                type="button"
                                onClick={() => jumpToPlanCategory(cat.code)}
                                className="text-[12px] font-semibold text-[var(--color-brand)] hover:underline inline-flex items-center gap-1 pt-1"
                              >
                                Plan {cat.code} courses
                                <ArrowRight size={12} />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Semester Bar Chart */}
            <div
              className="bg-[var(--bg-white)] rounded-xl p-6"
              style={{ boxShadow: "var(--shadow-card)" }}
            >
              <h2 className="font-display text-[14px] font-bold text-[var(--text-midnight)] mb-4">
                Semester Progress
              </h2>
              {summary.semesters.length === 0 ? (
                <p className="text-[13px] text-[var(--text-mid)] py-6 text-center">
                  No semester data yet. Click &ldquo;Edit Courses&rdquo; to add completed subjects.
                </p>
              ) : (
                <SemesterBarChart semesters={summary.semesters} />
              )}
            </div>
          </div>
        ) : null}
      </div>

      {isOnboardingOpen && (
        <OnboardingModal
          onClose={() => setIsOnboardingOpen(false)}
          onCompleted={() => fetchSummary()}
        />
      )}

      {isEditModalOpen && (
        <EditCompletedCoursesModal onClose={() => setIsEditModalOpen(false)} />
      )}

      <Footer />
    </main>
  );
};

const KpiCard = ({ label, value, sub }) => (
  <div
    className="bg-[var(--bg-white)] rounded-xl p-4 sm:p-5"
    style={{ boxShadow: "var(--shadow-card)" }}
  >
    <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
      {label}
    </p>
    <p className="font-display text-[22px] font-bold text-[var(--text-midnight)] mt-1 tabular-nums">
      {value}
    </p>
    <p className="text-[11px] text-[var(--text-mid)] mt-0.5">{sub}</p>
  </div>
);

const DonutChart = ({ categories, completed, required, percent }) => {
  const size = 188;
  const stroke = 20;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const totalBase = Math.max(completed, required, 1);

  let offset = 0;
  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--bg-subtle)"
          strokeWidth={stroke}
        />
        {categories.map((cat, idx) => {
          if (cat.completed <= 0) return null;
          const len = (cat.completed / totalBase) * circumference;
          const el = (
            <circle
              key={cat.code}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={CAT_COLORS[idx % CAT_COLORS.length]}
              strokeWidth={stroke}
              strokeDasharray={`${len} ${circumference - len}`}
              strokeDashoffset={-offset}
            />
          );
          offset += len;
          return el;
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-display text-[22px] font-bold text-[var(--text-midnight)] tabular-nums">
          {percent}%
        </span>
        <span className="text-[11px] text-[var(--text-mid)] tabular-nums">
          {completed} / {required} cr
        </span>
      </div>
    </div>
  );
};

const SemesterBarChart = ({ semesters }) => {
  const maxCredits = Math.max(...semesters.map((s) => s.credits), 24);
  return (
    <div className="flex items-end gap-3 sm:gap-5 h-44 pt-4">
      {semesters.map((s) => {
        const pct = Math.max(6, Math.round((s.credits / maxCredits) * 100));
        return (
          <div key={s.sem} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
            <span className="text-[11px] font-bold text-[var(--text-midnight)] tabular-nums">
              {s.credits}
            </span>
            <div className="w-full max-w-[56px] bg-[var(--bg-subtle)] rounded-t-lg h-full flex items-end overflow-hidden">
              <div
                className="w-full rounded-t-lg bg-[var(--color-brand)] transition-all duration-300"
                style={{ height: `${pct}%` }}
              />
            </div>
            <span className="text-[11px] font-medium text-[var(--text-mid)] uppercase">
              {s.sem.replace("sem", "S")}
            </span>
          </div>
        );
      })}
    </div>
  );
};

export default CreditsPage;
