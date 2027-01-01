import React, { useMemo, useState } from "react";
import {
  Search,
  X,
  Check,
  ArrowRight,
  AlertTriangle,
  BookOpen,
  Trash2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useCourseStore } from "../../store/courseStore";
import { checkFeasibility } from "../../utils/generateTimetables";

const StepSelectCourses = () => {
  const navigate = useNavigate();
  const {
    courses,
    lockedSubjects,
    preferences,
    toggleLockSubject,
    clearLockedSubjects,
    setStep,
  } = useCourseStore();

  const [query, setQuery] = useState("");

  const groupedSubjects = useMemo(() => {
    const map = new Map();
    for (const c of courses) {
      if (!map.has(c.courseName)) {
        map.set(c.courseName, {
          courseName: c.courseName,
          courseCode: c.courseCode || c.uniqueId?.split("_")[1] || "",
          displayName: c.displayName || c.courseName,
          category: c.category || null,
          credits: c.credits || 0,
          faculty: new Set(),
        });
      }
      if (c.staff) map.get(c.courseName).faculty.add(c.staff);
    }
    return Array.from(map.values())
      .map((s) => ({ ...s, faculty: Array.from(s.faculty) }))
      .sort((a, b) => a.displayName.localeCompare(b.displayName));
  }, [courses]);

  const filteredSubjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return groupedSubjects;
    return groupedSubjects.filter(
      (s) =>
        s.courseName.toLowerCase().includes(q) ||
        s.displayName.toLowerCase().includes(q) ||
        s.courseCode.toLowerCase().includes(q) ||
        (s.category && s.category.toLowerCase().includes(q)) ||
        s.faculty.some((name) => name.toLowerCase().includes(q))
    );
  }, [groupedSubjects, query]);

  const lockedSet = useMemo(
    () => new Set(lockedSubjects.map((item) => item.courseName)),
    [lockedSubjects]
  );

  const feasibility = useMemo(
    () => checkFeasibility(courses, lockedSubjects, preferences),
    [courses, lockedSubjects, preferences]
  );

  const totalSelectedCredits = useMemo(
    () =>
      lockedSubjects.reduce((sum, item) => {
        const subj = groupedSubjects.find((g) => g.courseName === item.courseName);
        return sum + (subj?.credits || 0);
      }, 0),
    [lockedSubjects, groupedSubjects]
  );

  if (courses.length === 0) {
    return (
      <div
        className="bg-[var(--bg-white)] rounded-xl p-10 sm:p-14 text-center"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        <div className="w-12 h-12 mx-auto rounded-xl bg-[var(--bg-subtle)] flex items-center justify-center mb-4">
          <BookOpen size={22} className="text-[var(--text-subtle)]" />
        </div>
        <h2 className="font-display text-[18px] font-bold text-[var(--text-midnight)] mb-5">
          No courses loaded
        </h2>
        <button
          type="button"
          onClick={() => navigate("/", { state: { skipRedirect: true } })}
          className="btn-brand h-10 px-5 rounded-lg text-[13px] font-semibold inline-flex items-center gap-2"
        >
          Load Data
          <ArrowRight size={14} />
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-5 pb-24 xl:pb-0">
      {/* Left — Course Tile Grid */}
      <div
        className="bg-[var(--bg-white)] rounded-xl overflow-hidden flex flex-col"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        {/* Header & Search */}
        <div className="p-4 sm:p-6 border-b border-[var(--border-hairline)]">
          <div className="flex items-center justify-between gap-3 mb-3.5">
            <h2 className="font-display text-[18px] sm:text-[20px] font-bold text-[var(--text-midnight)] tracking-tight">
              Courses
            </h2>
            <span className="badge-clean">
              {groupedSubjects.length} available
            </span>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-[var(--text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search courses..."
              className="input-modern w-full h-10 pl-10 pr-10 text-[13px] rounded-lg"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[var(--text-subtle)] hover:text-[var(--text-charcoal)] hover:bg-[var(--bg-subtle)] transition-colors"
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Tile Grid (2 per row on sm, 3 per row on md/lg) */}
        <div className="p-4 sm:p-5 max-h-[640px] overflow-y-auto">
          {filteredSubjects.length === 0 ? (
            <div className="text-center py-12">
              <Search className="mx-auto text-[var(--text-subtle)] mb-2" size={26} />
              <p className="text-[13px] font-medium text-[var(--text-mid)]">
                No matches for &ldquo;{query}&rdquo;
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredSubjects.map((subject) => {
                const isSelected = lockedSet.has(subject.courseName);

                return (
                  <button
                    key={subject.courseName}
                    type="button"
                    onClick={() => toggleLockSubject(subject.courseName)}
                    aria-pressed={isSelected}
                    className={`group text-left rounded-xl p-4 border min-h-[144px] flex flex-col justify-between transition-all duration-150 cursor-pointer ${
                      isSelected
                        ? "bg-[var(--color-brand-subtle)] dark:bg-[#2563eb]/15 border-[var(--color-brand)] shadow-sm"
                        : "bg-[var(--bg-white)] border-[var(--border-subtle)] hover:bg-[var(--bg-off)] hover:border-[var(--text-subtle)]/50"
                    }`}
                  >
                    {/* Top row: course code + tick circle */}
                    <div className="flex items-start justify-between gap-2 w-full">
                      {subject.courseCode ? (
                        <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[var(--bg-subtle)] text-[var(--text-charcoal)]">
                          {subject.courseCode}
                        </span>
                      ) : (
                        <span />
                      )}

                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-all duration-150 ${
                          isSelected
                            ? "bg-[var(--color-brand)] text-white scale-105"
                            : "bg-[var(--bg-off)] border border-[var(--border-subtle)] text-transparent group-hover:border-[var(--color-brand)]/50 group-hover:text-[var(--text-subtle)]"
                        }`}
                      >
                        <Check size={13} strokeWidth={3} />
                      </span>
                    </div>

                    {/* Middle: course name */}
                    <h3 className="text-[14px] font-bold text-[var(--text-midnight)] leading-snug line-clamp-2 my-3">
                      {subject.displayName}
                    </h3>

                    {/* Bottom: credits + optional category */}
                    <div className="flex items-center justify-between gap-2 w-full pt-2 border-t border-[var(--border-hairline)]">
                      <span className="text-[12px] font-bold text-[var(--text-charcoal)]">
                        {subject.credits} cr
                      </span>
                      {subject.category && (
                        <span className="text-[10px] font-medium uppercase tracking-wide text-[var(--text-mid)] truncate max-w-[140px]">
                          {subject.category}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right — Selected Courses Sidebar */}
      <aside className="hidden xl:block h-fit sticky top-20">
        <div
          className="bg-[var(--bg-white)] rounded-xl overflow-hidden"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <div className="px-5 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between">
            <h3 className="font-display text-[14px] font-bold text-[var(--text-midnight)]">
              Selected
            </h3>
            <div className="flex items-center gap-2 text-[12px] text-[var(--text-mid)]">
              <span><strong className="text-[var(--text-midnight)]">{lockedSubjects.length}</strong></span>
              <span className="opacity-40">|</span>
              <span><strong className="text-[var(--text-midnight)]">{totalSelectedCredits}</strong> cr</span>
            </div>
          </div>

          <div className="max-h-[380px] overflow-y-auto">
            {lockedSubjects.length === 0 ? (
              <div className="text-center py-10 px-5">
                <div className="w-10 h-10 mx-auto rounded-full bg-[var(--bg-subtle)] flex items-center justify-center mb-2">
                  <Check size={18} className="text-[var(--text-subtle)]" />
                </div>
                <p className="text-[13px] font-medium text-[var(--text-mid)]">None selected</p>
              </div>
            ) : (
              lockedSubjects.map((item) => {
                const subj = groupedSubjects.find((g) => g.courseName === item.courseName);
                return (
                  <div
                    key={item.courseName}
                    className="px-5 py-3 border-b border-[var(--border-hairline)] last:border-b-0 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-[var(--text-midnight)] leading-snug break-words">
                        {subj?.displayName || item.courseName}
                      </p>
                      <p className="text-[11px] text-[var(--text-mid)] mt-0.5">
                        {subj?.courseCode ? <span className="font-mono">{subj.courseCode} · </span> : null}
                        {subj?.credits || 0} cr
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleLockSubject(item.courseName)}
                      className="p-1 rounded-md text-[var(--text-subtle)] hover:text-[var(--color-danger)] hover:bg-[var(--color-danger-soft)] dark:hover:bg-red-500/15 transition-colors shrink-0"
                      aria-label={`Remove ${subj?.displayName || item.courseName}`}
                    >
                      <X size={14} />
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {!feasibility.possible && (
            <div className="mx-4 my-3 p-3 rounded-lg bg-[var(--color-danger-soft)] dark:bg-red-500/15 border border-[var(--color-danger)]/20 flex items-start gap-2 text-[12px] text-[var(--color-danger)]">
              <AlertTriangle size={14} className="shrink-0 mt-0.5" />
              <span>
                <strong>{feasibility.conflictingSubjects.join(" & ")}</strong> conflict. Remove one.
              </span>
            </div>
          )}

          <div className="px-5 py-3.5 bg-[var(--bg-off)] border-t border-[var(--border-hairline)] space-y-2">
            <button
              type="button"
              disabled={lockedSubjects.length === 0}
              onClick={() => setStep(2)}
              className="btn-brand w-full h-10 rounded-lg text-[13px] font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Next
              <ArrowRight size={14} />
            </button>
            {lockedSubjects.length > 0 && (
              <button
                type="button"
                onClick={clearLockedSubjects}
                className="w-full h-8 rounded-lg text-[12px] font-medium text-[var(--text-mid)] hover:text-[var(--color-danger)] hover:bg-[var(--bg-subtle)] transition-colors inline-flex items-center justify-center gap-1.5"
              >
                <Trash2 size={12} />
                Clear
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile/Tablet Sticky Bottom Bar */}
      <div
        className="xl:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--bg-white)]/95 backdrop-blur-sm border-t border-[var(--border-subtle)] px-4 py-3"
        style={{ boxShadow: "var(--shadow-elevated)" }}
      >
        <div className="max-w-[1400px] mx-auto flex items-center justify-between gap-3">
          <div className="text-[13px] text-[var(--text-mid)]">
            <strong className="text-[var(--text-midnight)]">{lockedSubjects.length}</strong> selected ·{" "}
            <strong className="text-[var(--text-midnight)]">{totalSelectedCredits}</strong> cr
          </div>
          <button
            type="button"
            disabled={lockedSubjects.length === 0}
            onClick={() => setStep(2)}
            className="btn-brand h-10 min-h-[44px] px-5 rounded-lg text-[13px] font-semibold inline-flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Next
            <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default StepSelectCourses;
