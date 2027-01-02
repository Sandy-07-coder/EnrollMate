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
  Trash2,
  Search,
  Check,
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import Header from "../components/Header";
import Footer from "../components/Footer";
import OnboardingModal from "../Modals/Onboarding.Modal";
import EditCompletedCoursesModal from "../Modals/EditCompletedCourses.Modal";
import { normalizeCatalogRecords } from "../utils/loadCatalogCourses";
import cseRawCatalog from "../../data/courses.data.json/CSE.json";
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
    addCourseOverride,
    removeCourseOverride,
    confirmSemester,
  } = useCreditsStore();
  const selectedCourses = useCourseStore((s) => s.selectedCourses);

  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [openCategory, setOpenCategory] = useState(null);
  const [skipReview, setSkipReview] = useState(false);

  useEffect(() => {
    if (user) fetchSummary();
  }, [user, fetchSummary]);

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

  const pendingSemesters = summary?.pending_semesters || [];
  const showWizard = !skipReview && summary && pendingSemesters.length > 0;

  return (
    <main className="min-h-screen flex flex-col bg-[var(--bg-off)] transition-colors duration-200">
      <Header onOpenOnboarding={() => setIsOnboardingOpen(true)} />
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 3000,
          style: {
            marginTop: "56px",
            background: "var(--bg-white)",
            color: "var(--text-charcoal)",
            borderRadius: "10px",
            boxShadow: "var(--shadow-card)",
            fontSize: "13px",
            fontWeight: "500",
          },
        }}
      />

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
              Connect your register number with Google to verify and track credits.
            </p>
            <Link
              to="/auth"
              className="btn-brand h-10 px-6 rounded-lg text-[13px] font-semibold inline-flex items-center gap-2"
            >
              <LogIn size={14} />
              Connect ID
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
              Enter your register number or choose your department manually.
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
        ) : showWizard ? (
          <SemesterConfirmWizard
            profile={profile}
            summary={summary}
            activeSemKey={pendingSemesters[0]}
            onAdd={addCourseOverride}
            onRemove={removeCourseOverride}
            onConfirm={confirmSemester}
            onSkip={() => setSkipReview(true)}
          />
        ) : summary ? (
          <div className="space-y-5">
            {/* Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-[22px] font-bold text-[var(--text-midnight)] tracking-tight">
                  Credits
                </h1>
                <p className="text-[12px] text-[var(--text-mid)] mt-0.5">
                  {profile?.dept}
                  {profile?.year ? ` · Year ${profile.year}` : ""}
                  {profile?.batch ? ` (${profile.batch})` : ""} ·{" "}
                  <span className="capitalize">{profile?.entry_type}</span>
                  {profile?.register_number ? ` · ${profile.register_number}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {pendingSemesters.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSkipReview(false)}
                    className="h-9 px-3 rounded-lg text-[12px] font-semibold bg-[var(--color-warning-soft)] dark:bg-amber-500/15 text-[var(--color-warning)] border border-[var(--color-warning)]/25"
                  >
                    Confirm {pendingSemesters.length} sem
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(true)}
                  className="btn-brand h-9 px-4 rounded-lg text-[13px] font-semibold inline-flex items-center gap-1.5"
                >
                  <Plus size={14} />
                  Edit Courses
                </button>
              </div>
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

/* ─── Semester-by-Semester Confirmation Wizard ─── */

const SemesterConfirmWizard = ({
  profile,
  summary,
  activeSemKey,
  onAdd,
  onRemove,
  onConfirm,
  onSkip,
}) => {
  const [query, setQuery] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [busy, setBusy] = useState(false);

  const catalog = useMemo(() => normalizeCatalogRecords(cseRawCatalog), []);
  const activeSem = summary.semesters.find((s) => s.sem === activeSemKey) || {
    sem: activeSemKey,
    courses: [],
    credits: 0,
  };

  const completedSet = useMemo(
    () => new Set((summary.completed_codes || []).map((c) => String(c).toUpperCase())),
    [summary.completed_codes]
  );

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? catalog.filter(
          (c) =>
            c.displayName.toLowerCase().includes(q) ||
            (c.courseCode && c.courseCode.toLowerCase().includes(q)) ||
            (c.code_19 && c.code_19.toLowerCase().includes(q)) ||
            (c.code_24 && c.code_24.toLowerCase().includes(q))
        )
      : catalog;
    return list.slice(0, 12);
  }, [catalog, query]);

  const handleConfirm = async () => {
    setBusy(true);
    const res = await onConfirm(activeSem.sem);
    setBusy(false);
    if (res.ok) {
      toast.success(`${activeSem.sem.replace("sem", "Sem ")} confirmed!`);
      setShowAdd(false);
      setQuery("");
    } else {
      toast.error(res.error);
    }
  };

  const handleAdd = async (c) => {
    const code = c.code_24 || c.code_19 || c.courseCode;
    const res = await onAdd(activeSem.sem, code);
    if (res.ok) toast.success("Added");
    else toast.error(res.error);
  };

  const handleRemove = async (code) => {
    const res = await onRemove(code);
    if (res.ok) toast.success("Removed");
    else toast.error(res.error);
  };

  const semLabel = activeSem.sem.replace("sem", "Semester ");

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {/* Semester Progress Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {summary.semesters.map((s) => {
          const isCurrent = s.sem === activeSem.sem;
          return (
            <span
              key={s.sem}
              className={`h-8 px-3 rounded-full text-[12px] font-semibold inline-flex items-center gap-1.5 ${
                s.confirmed
                  ? "bg-[var(--color-success-soft)] dark:bg-green-500/15 text-[var(--color-success)]"
                  : isCurrent
                  ? "bg-[var(--color-brand)] text-white"
                  : "bg-[var(--bg-white)] text-[var(--text-mid)] border border-[var(--border-subtle)]"
              }`}
            >
              {s.confirmed && <Check size={12} strokeWidth={3} />}
              {s.sem.replace("sem", "Sem ")}
            </span>
          );
        })}
      </div>

      {/* Main Review Card */}
      <div
        className="bg-[var(--bg-white)] rounded-2xl overflow-hidden"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        <div className="px-6 py-5 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-[20px] font-bold text-[var(--text-midnight)]">
              Confirm {semLabel}
            </h1>
            <p className="text-[12px] text-[var(--text-mid)] mt-0.5">
              {profile?.dept}
              {profile?.year ? ` · Year ${profile.year}` : ""} · {activeSem.courses.length} courses · {activeSem.credits} cr
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="h-8 px-3 rounded-lg text-[12px] font-semibold bg-[var(--bg-off)] text-[var(--text-charcoal)] border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)] inline-flex items-center gap-1"
          >
            <Plus size={13} />
            Add missing
          </button>
        </div>

        {/* Inline Add Search */}
        {showAdd && (
          <div className="px-6 py-4 bg-[var(--bg-off)] border-b border-[var(--border-hairline)] space-y-2.5">
            <div className="relative">
              <Search size={14} className="text-[var(--text-subtle)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search department courses..."
                className="input-modern w-full h-9 pl-9 pr-3 text-[13px] rounded-lg"
                autoFocus
              />
            </div>
            <div className="max-h-52 overflow-y-auto space-y-1.5">
              {suggestions.map((c) => {
                const code = c.code_24 || c.code_19 || c.courseCode;
                const done =
                  completedSet.has(c.courseCode) ||
                  (c.code_19 && completedSet.has(c.code_19)) ||
                  (c.code_24 && completedSet.has(c.code_24));
                return (
                  <div
                    key={`${code}|${c.displayName}`}
                    className="p-2.5 rounded-lg bg-[var(--bg-white)] border border-[var(--border-subtle)] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-[12px] font-semibold text-[var(--text-midnight)] truncate">
                        {c.displayName}
                      </p>
                      <p className="text-[10px] font-mono text-[var(--text-mid)]">
                        {code} · {c.category} · {c.credits} cr
                      </p>
                    </div>
                    {done ? (
                      <span className="text-[10px] font-bold text-[var(--color-success)]">Added</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleAdd(c)}
                        className="h-7 px-2.5 rounded-md bg-[var(--bg-subtle)] hover:bg-[var(--color-brand)] hover:text-white text-[11px] font-semibold transition-colors"
                      >
                        + Add
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Courses in Active Semester */}
        <div className="p-5 sm:p-6 space-y-2">
          {activeSem.courses.map((c) => (
            <div
              key={c.course_code}
              className="p-3.5 rounded-xl bg-[var(--bg-off)] border border-[var(--border-subtle)] flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-[13px] font-bold text-[var(--text-midnight)] truncate">
                  {c.course_name}
                </p>
                <p className="text-[11px] font-mono text-[var(--text-mid)] mt-0.5">
                  {c.course_code} · {c.category} · {c.credits} cr
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleRemove(c.course_code)}
                className="p-1.5 rounded-lg text-[var(--text-subtle)] hover:text-[var(--color-danger)] hover:bg-[var(--color-danger-soft)] dark:hover:bg-red-500/15 transition-colors shrink-0"
                aria-label={`Remove ${c.course_name}`}
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-[var(--bg-off)] border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onSkip}
            className="text-[12px] font-medium text-[var(--text-mid)] hover:text-[var(--text-charcoal)]"
          >
            Skip to dashboard
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleConfirm}
            className="btn-brand h-10 px-5 rounded-lg text-[13px] font-semibold inline-flex items-center gap-2 disabled:opacity-50"
          >
            {busy ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={15} />}
            Confirm {semLabel}
            <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </div>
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
