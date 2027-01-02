import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  RotateCcw,
  Bookmark,
  Plus,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { useCourseStore } from "../../store/courseStore";
import { useListStore, buildSnapshotFromCourseStore } from "../../store/listStore";
import { checkFeasibility } from "../../utils/generateTimetables";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const TIME_SLOTS = ["8-10", "10-12", "1-3", "3-5"];

const StepPreferences = ({ onOpenSaveList }) => {
  const {
    courses,
    lockedSubjects,
    preferences,
    toggleFreeDay,
    toggleFreeTime,
    toggleFacultyPref,
    clearFacultyPrefs,
    setStrictMode,
    resetPreferences,
    runGenerator,
    setStep,
  } = useCourseStore();

  const {
    savedLists,
    editingListId,
    draftList,
    updateList,
    setEditingListId,
    closeDraft,
    toggleDraftFreeDay,
    toggleDraftFreeTime,
    addDraftFacultyTag,
    removeDraftFacultyTag,
    setDraftStrictMode,
  } = useListStore();

  const [tagInputs, setTagInputs] = useState({});

  const isPreloadDraft = Boolean(draftList);
  const editingList = editingListId ? savedLists.find((l) => l.id === editingListId) : null;

  const feasibility = useMemo(
    () => (isPreloadDraft ? null : checkFeasibility(courses, lockedSubjects, preferences)),
    [isPreloadDraft, courses, lockedSubjects, preferences]
  );

  // === Pre-load Draft Preferences View ===
  if (isPreloadDraft) {
    const activePrefs = draftList.preferences;

    const handleSaveDraft = () => {
      if (draftList.id) {
        updateList(draftList.id, {
          courses: draftList.courses,
          preferences: draftList.preferences,
        });
        toast.success(`Updated "${draftList.name}"!`);
        closeDraft();
        setStep(1);
      } else {
        onOpenSaveList("newDraft");
      }
    };

    const handleAddTag = (courseCode) => {
      const val = (tagInputs[courseCode] || "").trim();
      if (!val) return;
      addDraftFacultyTag(courseCode, val);
      setTagInputs((prev) => ({ ...prev, [courseCode]: "" }));
    };

    return (
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-5">
        <div className="space-y-5">
          <div
            className="bg-[var(--bg-white)] rounded-xl p-5 sm:p-6 space-y-6"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-[18px] sm:text-[20px] font-bold text-[var(--text-midnight)]">
                {draftList.id ? `Edit: ${draftList.name}` : "Preferences"}
              </h2>
              <span className="badge-clean">Draft</span>
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-[var(--text-subtle)] mb-2.5">
                Free Days
              </p>
              <div className="flex flex-wrap gap-2">
                {DAYS.map((day) => {
                  const active = activePrefs.freeDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleDraftFreeDay(day)}
                      className={`h-9 px-3.5 rounded-lg text-[13px] font-medium transition-all ${
                        active
                          ? "bg-[var(--text-midnight)] text-[var(--bg-white)] shadow-sm"
                          : "bg-[var(--bg-off)] text-[var(--text-charcoal)] border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)]"
                      }`}
                    >
                      {day.slice(0, 3)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="h-px bg-[var(--border-hairline)]" />

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-[var(--text-subtle)] mb-2.5">
                Avoid Slots
              </p>
              <div className="flex flex-wrap gap-2">
                {TIME_SLOTS.map((slot) => {
                  const active = activePrefs.freeTimes.includes(slot);
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => toggleDraftFreeTime(slot)}
                      className={`h-9 px-3.5 rounded-lg text-[13px] font-mono font-medium transition-all ${
                        active
                          ? "bg-[var(--text-midnight)] text-[var(--bg-white)] shadow-sm"
                          : "bg-[var(--bg-off)] text-[var(--text-charcoal)] border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)]"
                      }`}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="h-px bg-[var(--border-hairline)]" />

            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={activePrefs.strictMode}
                onChange={(e) => setDraftStrictMode(e.target.checked)}
                className="w-4 h-4 accent-[var(--color-brand)] cursor-pointer"
              />
              <span className="text-[13px] font-medium text-[var(--text-charcoal)]">
                Exact matches only
              </span>
            </label>
          </div>

          <div
            className="bg-[var(--bg-white)] rounded-xl p-5 sm:p-6"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <div className="flex items-baseline justify-between gap-2 mb-4">
              <h3 className="font-display text-[15px] font-bold text-[var(--text-midnight)]">
                Faculty
              </h3>
              <span className="text-[11px] text-[var(--text-subtle)]">
                Optional names
              </span>
            </div>

            <div className="space-y-3">
              {draftList.courses.map((course) => {
                const tags = activePrefs.facultyByCourse[course.courseCode] || [];
                return (
                  <div
                    key={course.courseCode}
                    className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-off)]/60 space-y-2.5"
                  >
                    <h4 className="text-[13px] font-bold text-[var(--text-midnight)]">
                      {course.displayName}
                    </h4>

                    {tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {tags.map((tag, idx) => (
                          <span
                            key={tag}
                            className="h-7 px-2 rounded-md bg-[var(--color-brand)] text-white text-[12px] font-medium inline-flex items-center gap-1.5"
                          >
                            <span className="text-[10px] font-bold opacity-80">{idx + 1}</span>
                            {tag}
                            <button
                              type="button"
                              onClick={() => removeDraftFacultyTag(course.courseCode, tag)}
                              className="hover:opacity-75"
                              aria-label={`Remove ${tag}`}
                            >
                              <X size={12} />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={tagInputs[course.courseCode] || ""}
                        onChange={(e) =>
                          setTagInputs((prev) => ({
                            ...prev,
                            [course.courseCode]: e.target.value,
                          }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddTag(course.courseCode);
                          }
                        }}
                        placeholder="Add faculty name"
                        className="input-modern h-8 flex-1 text-[12px] rounded-md"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddTag(course.courseCode)}
                        className="h-8 px-3 rounded-md text-[12px] font-semibold bg-[var(--bg-white)] text-[var(--text-charcoal)] border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)] inline-flex items-center gap-1"
                      >
                        <Plus size={12} />
                        Add
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <aside className="h-fit sticky top-20">
          <div
            className="bg-[var(--bg-white)] rounded-xl overflow-hidden"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <div className="px-5 py-4 border-b border-[var(--border-hairline)]">
              <h3 className="font-display text-[14px] font-bold text-[var(--text-midnight)]">
                Summary
              </h3>
            </div>
            <div className="p-4 text-[12px] text-[var(--text-mid)]">
              {courses.length === 0
                ? "Conflicts check after loading data."
                : "Apply after saving to check conflicts."}
            </div>
            <div className="px-5 py-3.5 bg-[var(--bg-off)] border-t border-[var(--border-hairline)] space-y-2">
              <button
                type="button"
                onClick={handleSaveDraft}
                className="btn-brand w-full h-10 rounded-lg text-[13px] font-semibold inline-flex items-center justify-center gap-2"
              >
                <Bookmark size={14} />
                {draftList.id ? "Update List" : "Save List"}
              </button>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="w-full h-8 rounded-lg text-[12px] font-medium text-[var(--text-mid)] hover:bg-[var(--bg-subtle)] inline-flex items-center justify-center gap-1.5"
              >
                <ArrowLeft size={13} />
                Back
              </button>
            </div>
          </div>
        </aside>
      </div>
    );
  }

  // === Live Loaded CAMU Mode ===
  const handleUpdateCurrentList = () => {
    if (!editingList) return;
    const snap = buildSnapshotFromCourseStore(courses, lockedSubjects, preferences);
    updateList(editingList.id, snap);
    toast.success(`Updated "${editingList.name}"!`);
  };

  return (
    <div className="space-y-4">
      {/* Editing Saved List Bar */}
      {editingList && (
        <div
          className="bg-[var(--color-brand-subtle)] dark:bg-[#2563eb]/15 border border-[var(--color-brand)]/30 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2"
        >
          <span className="text-[12px] font-semibold text-[var(--text-midnight)] inline-flex items-center gap-1.5">
            <Bookmark size={13} className="text-[var(--color-brand)]" />
            Editing: {editingList.name}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleUpdateCurrentList}
              className="btn-brand h-7 px-3 rounded-md text-[11px] font-semibold"
            >
              Update
            </button>
            <button
              type="button"
              onClick={() => onOpenSaveList("live")}
              className="h-7 px-3 rounded-md text-[11px] font-medium bg-[var(--bg-white)] text-[var(--text-charcoal)] border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)]"
            >
              Save New
            </button>
            <button
              type="button"
              onClick={() => setEditingListId(null)}
              className="p-1 rounded-md text-[var(--text-mid)] hover:bg-[var(--bg-subtle)]"
              aria-label="Stop editing list"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-5">
        {/* Left — Preferences Form */}
        <div className="space-y-5">
          <div
            className="bg-[var(--bg-white)] rounded-xl p-5 sm:p-6 space-y-6"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-[18px] sm:text-[20px] font-bold text-[var(--text-midnight)] tracking-tight">
                Preferences
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onOpenSaveList("live")}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[12px] font-medium bg-[var(--bg-off)] text-[var(--text-charcoal)] border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)] transition-colors"
                >
                  <Bookmark size={12} />
                  Save List
                </button>
                <button
                  type="button"
                  onClick={resetPreferences}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[12px] font-medium text-[var(--text-mid)] hover:text-[var(--text-charcoal)] hover:bg-[var(--bg-subtle)] transition-colors"
                >
                  <RotateCcw size={12} />
                  Reset
                </button>
              </div>
            </div>

            {/* Free Days */}
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-[var(--text-subtle)] mb-2.5">
                Free Days
              </p>
              <div className="flex flex-wrap gap-2">
                {DAYS.map((day) => {
                  const active = preferences.freeDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleFreeDay(day)}
                      className={`h-9 px-3.5 rounded-lg text-[13px] font-medium transition-all ${
                        active
                          ? "bg-[var(--text-midnight)] text-[var(--bg-white)] shadow-sm"
                          : "bg-[var(--bg-off)] text-[var(--text-charcoal)] border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)]"
                      }`}
                    >
                      {day.substring(0, 3)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="h-px bg-[var(--border-hairline)]" />

            {/* Free Times */}
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-[var(--text-subtle)] mb-2.5">
                Avoid Slots
              </p>
              <div className="flex flex-wrap gap-2">
                {TIME_SLOTS.map((slot) => {
                  const active = preferences.freeTimes.includes(slot);
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => toggleFreeTime(slot)}
                      className={`h-9 px-3.5 rounded-lg text-[13px] font-mono font-medium transition-all ${
                        active
                          ? "bg-[var(--text-midnight)] text-[var(--bg-white)] shadow-sm"
                          : "bg-[var(--bg-off)] text-[var(--text-charcoal)] border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)]"
                      }`}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="h-px bg-[var(--border-hairline)]" />

            {/* Strict vs Best-Effort */}
            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={preferences.strictMode}
                onChange={(e) => setStrictMode(e.target.checked)}
                className="w-4 h-4 accent-[var(--color-brand)] cursor-pointer"
              />
              <span className="text-[13px] font-medium text-[var(--text-charcoal)]">
                Exact matches only
              </span>
            </label>
          </div>

          {/* Per-Subject Faculty Preferences */}
          <div
            className="bg-[var(--bg-white)] rounded-xl p-5 sm:p-6"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <div className="flex items-baseline justify-between gap-2 mb-4">
              <h3 className="font-display text-[15px] font-bold text-[var(--text-midnight)]">
                Faculty
              </h3>
              <span className="text-[11px] text-[var(--text-subtle)]">
                Tap in priority order
              </span>
            </div>

            <div className="space-y-4">
              {lockedSubjects.map((item) => {
                const info = feasibility.bySubject[item.courseName];
                const sampleCourse = courses.find((c) => c.courseName === item.courseName);
                const label = sampleCourse?.displayName || item.courseName;
                const selectedFaculty = preferences.facultyBySubject[item.courseName] || [];

                return (
                  <div
                    key={item.courseName}
                    className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-off)]/60"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                      <h4 className="text-[13px] font-bold text-[var(--text-midnight)] truncate">
                        {label}
                      </h4>
                      {selectedFaculty.length > 0 && (
                        <button
                          type="button"
                          onClick={() => clearFacultyPrefs(item.courseName)}
                          className="text-[11px] font-medium text-[var(--text-mid)] hover:text-[var(--text-charcoal)]"
                        >
                          Clear
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {(info?.availableFaculty || []).map((staff) => {
                        const rank = selectedFaculty.indexOf(staff);
                        const isChosen = rank !== -1;
                        return (
                          <button
                            key={staff}
                            type="button"
                            onClick={() => toggleFacultyPref(item.courseName, staff)}
                            className={`h-8 px-2.5 rounded-lg text-[12px] font-medium inline-flex items-center gap-1.5 transition-all ${
                              isChosen
                                ? "bg-[var(--color-brand)] text-white"
                                : "bg-[var(--bg-white)] text-[var(--text-charcoal)] border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)]"
                            }`}
                          >
                            {isChosen && (
                              <span className="w-4 h-4 rounded-full bg-white/25 text-[10px] font-bold flex items-center justify-center">
                                {rank + 1}
                              </span>
                            )}
                            {staff}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right — Live Feasibility Panel */}
        <aside className="h-fit sticky top-20">
          <div
            className="bg-[var(--bg-white)] rounded-xl overflow-hidden"
            style={{ boxShadow: "var(--shadow-card)" }}
          >
            <div className="px-5 py-4 border-b border-[var(--border-hairline)]">
              <h3 className="font-display text-[14px] font-bold text-[var(--text-midnight)]">
                Conflicts
              </h3>
            </div>

            <div className="p-4 space-y-2.5 max-h-[420px] overflow-y-auto">
              {/* Hard Conflict */}
              {!feasibility.possible && (
                <div className="p-3 rounded-lg bg-[var(--color-danger-soft)] dark:bg-red-500/15 border border-[var(--color-danger)]/25 flex items-start gap-2 text-[12px] text-[var(--color-danger)]">
                  <AlertCircle size={15} className="shrink-0 mt-0.5" />
                  <span>
                    Impossible combination
                    {feasibility.conflictingSubjects.length > 0 && (
                      <>: <strong>{feasibility.conflictingSubjects.join(", ")}</strong></>
                    )}
                  </span>
                </div>
              )}

              {/* Exact Match Confirmed */}
              {feasibility.possible && feasibility.exactPossible && feasibility.hasAnyPrefs && (
                <div className="p-3 rounded-lg bg-[var(--color-success-soft)] dark:bg-green-500/15 border border-[var(--color-success)]/25 flex items-center gap-2 text-[12px] font-medium text-[var(--color-success)]">
                  <CheckCircle2 size={15} className="shrink-0" />
                  <span>Exact match available</span>
                </div>
              )}

              {/* Per-Subject Breakdown */}
              {lockedSubjects.map((item) => {
                const info = feasibility.bySubject[item.courseName];
                const sampleCourse = courses.find((c) => c.courseName === item.courseName);
                const label = sampleCourse?.displayName || item.courseName;
                const matches = info?.matchingAllPrefs ?? 0;
                const total = info?.totalSections ?? 0;
                const reasons = info?.conflictReasons || [];
                const isInJointPair = feasibility.jointConflicts.some((c) =>
                  c.courseNames?.includes(item.courseName)
                );
                const hasConflict = matches === 0 || isInJointPair || reasons.length > 0;
                const isOk = !hasConflict;

                return (
                  <div
                    key={item.courseName}
                    className={`p-3 rounded-lg border ${
                      isOk
                        ? "bg-[var(--bg-off)] border-[var(--border-subtle)]"
                        : "bg-[var(--color-warning-soft)] dark:bg-amber-500/10 border-[var(--color-warning)]/25"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[12px] font-semibold text-[var(--text-midnight)] leading-snug">
                        {label}
                      </span>
                      {isOk ? (
                        <CheckCircle2 size={14} className="text-[var(--color-success)] shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle size={14} className="text-[var(--color-warning)] shrink-0 mt-0.5" />
                      )}
                    </div>
                    <p className="text-[11px] text-[var(--text-mid)] mt-1">
                      {matches === 0
                        ? `0/${total} match`
                        : hasConflict
                        ? `Conflict`
                        : `${matches}/${total} match`}
                    </p>
                    {hasConflict && reasons.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {reasons.map((reason) => (
                          <span
                            key={reason}
                            className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[var(--bg-white)] text-[var(--color-warning)] border border-[var(--color-warning)]/25"
                          >
                            {reason}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="px-5 py-3.5 bg-[var(--bg-off)] border-t border-[var(--border-hairline)] space-y-2">
              <button
                type="button"
                disabled={!feasibility.possible || lockedSubjects.length === 0 || (preferences.strictMode && !feasibility.exactPossible)}
                onClick={runGenerator}
                className="btn-brand w-full h-10 rounded-lg text-[13px] font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Sparkles size={14} />
                Generate
                <ArrowRight size={14} />
              </button>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="w-full h-8 rounded-lg text-[12px] font-medium text-[var(--text-mid)] hover:text-[var(--text-charcoal)] hover:bg-[var(--bg-subtle)] transition-colors inline-flex items-center justify-center gap-1.5"
              >
                <ArrowLeft size={13} />
                Back
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default StepPreferences;
