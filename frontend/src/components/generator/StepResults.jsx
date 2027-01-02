import React, { useEffect } from "react";
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  SlidersHorizontal,
  Download,
  Check,
  Terminal,
  User,
  Sparkles,
  Wrench,
  Bookmark,
} from "lucide-react";
import toast from "react-hot-toast";
import TimeTable from "../TimeTable";
import { useCourseStore } from "../../store/courseStore";

const StepResults = ({ onDownloadOption, onOpenSaveList }) => {
  const {
    generatedOptions,
    generatorFeasibility,
    activeOptionIndex,
    preferences,
    setActiveOptionIndex,
    applyGeneratedOption,
    setStep,
    setMode,
    setStrictMode,
    runGenerator,
  } = useCourseStore();

  const total = generatedOptions.length;
  const activeOption = generatedOptions[activeOptionIndex] || null;
  const exactCount = generatedOptions.filter((o) => o.exactMatch).length;

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      if (e.key === "ArrowLeft" && activeOptionIndex > 0) {
        setActiveOptionIndex(activeOptionIndex - 1);
      } else if (e.key === "ArrowRight" && activeOptionIndex < total - 1) {
        setActiveOptionIndex(activeOptionIndex + 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeOptionIndex, total, setActiveOptionIndex]);

  const handleApply = () => {
    if (applyGeneratedOption(activeOptionIndex)) {
      toast.success("Applied!");
    }
  };

  const handleRelaxAndRetry = () => {
    setStrictMode(false);
    runGenerator();
  };

  if (!activeOption) {
    return (
      <div
        className="bg-[var(--bg-white)] rounded-xl p-10 sm:p-14 text-center"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        <div className="w-12 h-12 mx-auto rounded-xl bg-[var(--color-danger-soft)] dark:bg-red-500/15 flex items-center justify-center mb-4">
          <AlertTriangle size={22} className="text-[var(--color-danger)]" />
        </div>
        <h2 className="font-display text-[18px] font-bold text-[var(--text-midnight)] mb-1.5">
          No valid timetables
        </h2>
        <p className="text-[13px] text-[var(--text-mid)] max-w-sm mx-auto mb-6">
          {preferences.strictMode
            ? "Relax a preference or turn off exact-only mode."
            : generatorFeasibility?.conflictingSubjects?.length
            ? `Conflict: ${generatorFeasibility.conflictingSubjects.join(", ")}`
            : "Selected courses overlap."}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {preferences.strictMode && (
            <button
              type="button"
              onClick={handleRelaxAndRetry}
              className="btn-brand h-10 px-5 rounded-lg text-[13px] font-semibold inline-flex items-center gap-2"
            >
              <Sparkles size={14} />
              Show Best Effort
            </button>
          )}
          <button
            type="button"
            onClick={() => setStep(2)}
            className="h-10 px-4 rounded-lg text-[13px] font-medium bg-[var(--bg-white)] text-[var(--text-charcoal)] border border-[var(--border-subtle)] hover:bg-[var(--bg-off)] inline-flex items-center gap-2"
          >
            <SlidersHorizontal size={14} />
            Preferences
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Option Switcher Bar */}
      <div
        className="bg-[var(--bg-white)] rounded-xl p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            disabled={activeOptionIndex === 0}
            onClick={() => setActiveOptionIndex(activeOptionIndex - 1)}
            className="h-8 w-8 rounded-lg flex items-center justify-center border border-[var(--border-subtle)] text-[var(--text-charcoal)] hover:bg-[var(--bg-subtle)] disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
            aria-label="Previous timetable"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="text-[13px] font-bold text-[var(--text-midnight)] tabular-nums">
            {activeOptionIndex + 1} / {total}
          </span>
          <button
            type="button"
            disabled={activeOptionIndex >= total - 1}
            onClick={() => setActiveOptionIndex(activeOptionIndex + 1)}
            className="h-8 w-8 rounded-lg flex items-center justify-center border border-[var(--border-subtle)] text-[var(--text-charcoal)] hover:bg-[var(--bg-subtle)] disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
            aria-label="Next timetable"
          >
            <ChevronRight size={16} />
          </button>

          <span className="text-[12px] text-[var(--text-mid)] ml-1">
            {exactCount > 0 ? `${exactCount} exact` : "Best effort"}
          </span>
        </div>

        {/* Compact Option Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {generatedOptions.map((opt, idx) => {
            const isSelected = idx === activeOptionIndex;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setActiveOptionIndex(idx)}
                className={`h-7 px-2.5 rounded-md text-[11px] font-semibold shrink-0 inline-flex items-center gap-1.5 transition-all ${
                  isSelected
                    ? "bg-[var(--color-brand)] text-white"
                    : "bg-[var(--bg-off)] text-[var(--text-charcoal)] border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)]"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isSelected
                      ? "bg-white"
                      : opt.exactMatch
                      ? "bg-[var(--color-success)]"
                      : "bg-[var(--color-warning)]"
                  }`}
                />
                #{idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split: Timetable Preview + Option Summary */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-5">
        <div
          className="bg-[var(--bg-white)] rounded-xl overflow-hidden animate-fade-in"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <TimeTable
            courses={activeOption.courses}
            subtitle={`${activeOption.metrics.totalCredits} cr · ${activeOption.metrics.freeDaysAchieved.length} free day${activeOption.metrics.freeDaysAchieved.length !== 1 ? "s" : ""}`}
          />
        </div>

        <aside className="h-fit sticky top-20 space-y-4">
          <div
            className="bg-[var(--bg-white)] rounded-xl overflow-hidden"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            {/* Status Header */}
            <div className="px-5 py-4 border-b border-[var(--border-hairline)]">
              <div className="flex items-center justify-between gap-2 mb-2">
                {activeOption.exactMatch ? (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2 py-1 rounded-full bg-[var(--color-success-soft)] dark:bg-green-500/15 text-[var(--color-success)]">
                    <CheckCircle2 size={12} />
                    Exact
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2 py-1 rounded-full bg-[var(--color-warning-soft)] dark:bg-amber-500/15 text-[var(--color-warning)]">
                    <AlertTriangle size={12} />
                    Best effort
                  </span>
                )}
                <span className="text-[11px] font-mono text-[var(--text-subtle)]">
                  {activeOption.score} pts
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center mt-3">
                <div className="p-2 rounded-lg bg-[var(--bg-off)] border border-[var(--border-subtle)]">
                  <div className="text-[14px] font-bold text-[var(--text-midnight)]">
                    {activeOption.metrics.totalCredits}
                  </div>
                  <div className="text-[10px] text-[var(--text-mid)]">Credits</div>
                </div>
                <div className="p-2 rounded-lg bg-[var(--bg-off)] border border-[var(--border-subtle)]">
                  <div className="text-[14px] font-bold text-[var(--text-midnight)]">
                    {activeOption.metrics.freeDaysAchieved.length}
                  </div>
                  <div className="text-[10px] text-[var(--text-mid)]">Free days</div>
                </div>
                <div className="p-2 rounded-lg bg-[var(--bg-off)] border border-[var(--border-subtle)]">
                  <div className="text-[14px] font-bold text-[var(--text-midnight)]">
                    {activeOption.metrics.totalGaps}h
                  </div>
                  <div className="text-[10px] text-[var(--text-mid)]">Gaps</div>
                </div>
              </div>

              {activeOption.violations.length > 0 && (
                <div className="mt-3 space-y-1">
                  {activeOption.violations.map((v, i) => (
                    <div
                      key={i}
                      className="text-[11px] text-[var(--color-warning)] bg-[var(--color-warning-soft)] dark:bg-amber-500/10 border border-[var(--color-warning)]/20 rounded-md px-2 py-1"
                    >
                      {v.detail}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Selected Sections */}
            <div className="max-h-[300px] overflow-y-auto">
              {activeOption.courses.map((course) => {
                const code = course.uniqueId?.split("_").pop();
                return (
                  <div
                    key={course.uniqueId}
                    className="px-5 py-3 border-b border-[var(--border-hairline)] last:border-b-0"
                  >
                    <p className="text-[13px] font-bold text-[var(--text-midnight)] leading-snug">
                      {course.displayName || course.courseName}
                    </p>
                    <div className="flex items-center justify-between gap-2 mt-1.5">
                      <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-mid)] truncate">
                        <User size={11} className="shrink-0" />
                        <span className="truncate">{course.staff}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          if (code) {
                            navigator.clipboard.writeText(code);
                            toast.success("Code copied!");
                          }
                        }}
                        title="Copy section code"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--text-midnight)] text-[var(--bg-white)] font-mono text-[10px] font-bold shrink-0 cursor-copy hover:opacity-85 transition-opacity"
                      >
                        <Terminal size={9} />
                        {code}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Actions */}
            <div className="px-5 py-3.5 bg-[var(--bg-off)] border-t border-[var(--border-hairline)] space-y-2">
              <button
                type="button"
                onClick={handleApply}
                className="btn-brand w-full h-10 rounded-lg text-[13px] font-semibold inline-flex items-center justify-center gap-2"
              >
                <Check size={14} strokeWidth={2.5} />
                Apply
              </button>
              <button
                type="button"
                onClick={() => onDownloadOption(activeOption.courses)}
                className="w-full h-9 rounded-lg text-[13px] font-medium bg-[var(--bg-white)] text-[var(--text-charcoal)] border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)] transition-colors inline-flex items-center justify-center gap-2"
              >
                <Download size={14} />
                Download
              </button>
              <button
                type="button"
                onClick={() => onOpenSaveList("live")}
                className="w-full h-8 rounded-lg text-[12px] font-medium text-[var(--text-charcoal)] border border-[var(--border-subtle)] bg-[var(--bg-white)] hover:bg-[var(--bg-subtle)] transition-colors inline-flex items-center justify-center gap-1.5"
              >
                <Bookmark size={12} />
                Save List
              </button>
              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="h-8 rounded-lg text-[12px] font-medium text-[var(--text-mid)] hover:text-[var(--text-charcoal)] hover:bg-[var(--bg-subtle)] transition-colors inline-flex items-center justify-center gap-1"
                >
                  <SlidersHorizontal size={12} />
                  Prefs
                </button>
                <button
                  type="button"
                  onClick={() => setMode("manual")}
                  className="h-8 rounded-lg text-[12px] font-medium text-[var(--text-mid)] hover:text-[var(--text-charcoal)] hover:bg-[var(--bg-subtle)] transition-colors inline-flex items-center justify-center gap-1"
                >
                  <Wrench size={12} />
                  Manual
                </button>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default StepResults;
