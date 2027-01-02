import React, { useEffect, useMemo, useState } from "react";
import {
  Search,
  X,
  Check,
  ArrowRight,
  AlertTriangle,
  Bookmark,
  Trash2,
  Plus,
  Play,
  Copy,
  Share2,
  Upload,
} from "lucide-react";
import toast from "react-hot-toast";
import { useCourseStore } from "../../store/courseStore";
import { useListStore } from "../../store/listStore";
import { useCreditsStore } from "../../store/creditsStore";
import { checkFeasibility } from "../../utils/generateTimetables";
import { normalizeCatalogRecords } from "../../utils/loadCatalogCourses";
import cseRawCatalog from "../../../data/courses.data.json/CSE.json";
import { copyListJSON, shareOrCopyList } from "../../utils/listShare";

const StepSelectCourses = ({ onApplyList, onOpenLists, onOpenPasteData }) => {
  const {
    courses,
    lockedSubjects,
    preferences,
    toggleLockSubject,
    clearLockedSubjects,
    setStep,
  } = useCourseStore();

  const {
    savedLists,
    draftList,
    startNewDraft,
    startEditDraft,
    closeDraft,
    toggleDraftCourse,
    deleteList,
  } = useListStore();

  const [query, setQuery] = useState("");
  const [manualName, setManualName] = useState("");
  const [manualCode, setManualCode] = useState("");
  const [showManualAdd, setShowManualAdd] = useState(false);
  const { pendingCategoryFilter, setPendingCategoryFilter } = useCreditsStore();

  useEffect(() => {
    if (pendingCategoryFilter) {
      setQuery(pendingCategoryFilter);
      setPendingCategoryFilter(null);
    }
  }, [pendingCategoryFilter, setPendingCategoryFilter]);

  const catalog = useMemo(() => normalizeCatalogRecords(cseRawCatalog), []);
  const isPreloadBuilder = Boolean(draftList);

  // === Pre-load Empty State (no CAMU data, no active draft) ===
  if (courses.length === 0 && !draftList) {
    return (
      <div className="space-y-5">
        <div
          className="bg-[var(--bg-white)] rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <div>
            <h2 className="font-display text-[18px] sm:text-[20px] font-bold text-[var(--text-midnight)]">
              Plan ahead
            </h2>
            <p className="text-[13px] text-[var(--text-mid)] mt-0.5">
              Build a list now or load course data to generate.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={startNewDraft}
              className="h-10 px-4 rounded-lg text-[13px] font-semibold bg-[var(--bg-white)] text-[var(--text-charcoal)] border border-[var(--border-subtle)] hover:bg-[var(--bg-off)] transition-colors inline-flex items-center gap-1.5"
            >
              <Plus size={14} />
              New List
            </button>
            <button
              type="button"
              onClick={onOpenPasteData}
              className="btn-brand h-10 px-5 rounded-lg text-[13px] font-semibold inline-flex items-center gap-2"
            >
              <Upload size={14} />
              Load Data
            </button>
          </div>
        </div>

        <div
          className="bg-[var(--bg-white)] rounded-xl p-5 sm:p-6"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-[15px] font-bold text-[var(--text-midnight)]">
              Saved Lists
            </h3>
            <button
              type="button"
              onClick={onOpenLists}
              className="text-[12px] font-semibold text-[var(--color-brand)] hover:underline"
            >
              Import JSON
            </button>
          </div>

          {savedLists.length === 0 ? (
            <div className="text-center py-10">
              <Bookmark size={24} className="mx-auto text-[var(--text-subtle)] mb-2" />
              <p className="text-[13px] font-medium text-[var(--text-mid)]">No saved lists</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {savedLists.map((list) => {
                const totalCr = list.courses.reduce((s, c) => s + (c.credits || 0), 0);
                return (
                  <div
                    key={list.id}
                    className="rounded-xl p-4 bg-[var(--bg-off)] border border-[var(--border-subtle)] flex flex-col justify-between gap-3"
                  >
                    <div>
                      <h4 className="text-[14px] font-bold text-[var(--text-midnight)] truncate">
                        {list.name}
                      </h4>
                      <p className="text-[11px] text-[var(--text-mid)] mt-1">
                        {list.courses.length} course{list.courses.length !== 1 ? "s" : ""}
                        {totalCr > 0 ? ` · ${totalCr} cr` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 pt-2 border-t border-[var(--border-hairline)]">
                      <button
                        type="button"
                        onClick={() => startEditDraft(list)}
                        className="h-8 px-3 rounded-lg text-[12px] font-medium bg-[var(--bg-white)] text-[var(--text-charcoal)] border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)]"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const { ok } = await copyListJSON(list);
                          if (ok) toast.success("Copied JSON!");
                        }}
                        className="h-8 w-8 rounded-lg bg-[var(--bg-white)] text-[var(--text-mid)] border border-[var(--border-subtle)] hover:text-[var(--text-charcoal)] flex items-center justify-center ml-auto"
                        title="Copy JSON"
                      >
                        <Copy size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await shareOrCopyList(list);
                          if (res.method === "share" && res.ok) toast.success("Shared!");
                          else if (res.method === "copy" && res.ok) toast.success("Copied JSON!");
                        }}
                        className="h-8 w-8 rounded-lg bg-[var(--bg-white)] text-[var(--text-mid)] border border-[var(--border-subtle)] hover:text-[var(--text-charcoal)] flex items-center justify-center"
                        title="Share"
                      >
                        <Share2 size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteList(list.id)}
                        className="h-8 w-8 rounded-lg bg-[var(--bg-white)] text-[var(--text-subtle)] border border-[var(--border-subtle)] hover:text-[var(--color-danger)] flex items-center justify-center"
                        title="Delete"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // === Pre-load Draft Builder (catalog tiles + manual add) ===
  if (isPreloadBuilder) {
    const selectedCodes = new Set(draftList.courses.map((c) => c.courseCode));
    const q = query.trim().toLowerCase();
    const visibleCatalog = q
      ? catalog.filter(
          (c) =>
            c.displayName.toLowerCase().includes(q) ||
            (c.courseCode && c.courseCode.toLowerCase().includes(q)) ||
            (c.code_19 && c.code_19.toLowerCase().includes(q)) ||
            (c.code_24 && c.code_24.toLowerCase().includes(q)) ||
            (c.category && c.category.toLowerCase().includes(q))
        )
      : catalog;

    const totalCredits = draftList.courses.reduce((s, c) => s + (c.credits || 0), 0);

    const handleAddManual = (e) => {
      e.preventDefault();
      const name = manualName.trim();
      if (!name) return;
      const code =
        manualCode.trim().toUpperCase() ||
        name.toUpperCase().replace(/[^A-Z0-9]+/g, "_").slice(0, 24);
      const is19 = /^(19|22)/.test(code);
      toggleDraftCourse({
        courseCode: code,
        code_19: is19 ? code : null,
        code_24: !is19 && manualCode.trim() ? code : null,
        displayName: name,
        credits: 0,
        category: null,
      });
      setManualName("");
      setManualCode("");
      setShowManualAdd(false);
    };

    return (
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-5 pb-24 xl:pb-0">
        <div
          className="bg-[var(--bg-white)] rounded-xl overflow-hidden flex flex-col"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <div className="p-4 sm:p-6 border-b border-[var(--border-hairline)] space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <h2 className="font-display text-[18px] sm:text-[20px] font-bold text-[var(--text-midnight)]">
                  {draftList.id ? `Edit: ${draftList.name}` : "New List"}
                </h2>
                <span className="badge-clean">Draft</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowManualAdd((v) => !v)}
                  className="h-8 px-3 rounded-lg text-[12px] font-medium bg-[var(--bg-off)] text-[var(--text-charcoal)] border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)] inline-flex items-center gap-1"
                >
                  <Plus size={13} />
                  Add manually
                </button>
                <button
                  type="button"
                  onClick={closeDraft}
                  className="h-8 px-3 rounded-lg text-[12px] font-medium text-[var(--text-mid)] hover:bg-[var(--bg-subtle)]"
                >
                  Cancel
                </button>
              </div>
            </div>

            {showManualAdd && (
              <form
                onSubmit={handleAddManual}
                className="p-3 rounded-xl bg-[var(--bg-off)] border border-[var(--border-subtle)] flex flex-col sm:flex-row gap-2"
              >
                <input
                  type="text"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  placeholder="Code (optional)"
                  className="input-modern h-9 sm:w-36 text-[12px] font-mono rounded-lg"
                />
                <input
                  type="text"
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  placeholder="Course name"
                  className="input-modern h-9 flex-1 text-[13px] rounded-lg"
                  autoFocus
                />
                <button
                  type="submit"
                  className="btn-brand h-9 px-4 rounded-lg text-[12px] font-semibold"
                >
                  Add
                </button>
              </form>
            )}

            <div className="relative">
              <Search className="w-4 h-4 text-[var(--text-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search catalog..."
                className="input-modern w-full h-10 pl-10 pr-10 text-[13px] rounded-lg"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[var(--text-subtle)] hover:text-[var(--text-charcoal)] hover:bg-[var(--bg-subtle)]"
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>

          <div className="p-4 sm:p-5 max-h-[640px] overflow-y-auto">
            {visibleCatalog.length === 0 ? (
              <p className="text-center py-12 text-[13px] text-[var(--text-mid)]">
                No matches. Use &ldquo;Add manually&rdquo; above.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {visibleCatalog.slice(0, 120).map((course) => {
                  const isSelected = selectedCodes.has(course.courseCode);
                  return (
                    <button
                      key={`${course.courseCode}|${course.displayName}`}
                      type="button"
                      onClick={() => toggleDraftCourse(course)}
                      aria-pressed={isSelected}
                      className={`group text-left rounded-xl p-4 border min-h-[144px] flex flex-col justify-between transition-all duration-150 cursor-pointer ${
                        isSelected
                          ? "bg-[var(--color-brand-subtle)] dark:bg-[#2563eb]/15 border-[var(--color-brand)] shadow-sm"
                          : "bg-[var(--bg-white)] border-[var(--border-subtle)] hover:bg-[var(--bg-off)] hover:border-[var(--text-subtle)]/50"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 w-full">
                        <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[var(--bg-subtle)] text-[var(--text-charcoal)]">
                          {course.courseCode}
                        </span>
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
                      <h3 className="text-[14px] font-bold text-[var(--text-midnight)] leading-snug line-clamp-2 my-3">
                        {course.displayName}
                      </h3>
                      <div className="flex items-center justify-between gap-2 w-full pt-2 border-t border-[var(--border-hairline)]">
                        <span className="text-[12px] font-bold text-[var(--text-charcoal)]">
                          {course.credits} cr
                        </span>
                        {course.category && (
                          <span className="text-[10px] font-medium uppercase tracking-wide text-[var(--text-mid)] truncate max-w-[140px]">
                            {course.category}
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
                <span><strong className="text-[var(--text-midnight)]">{draftList.courses.length}</strong></span>
                <span className="opacity-40">|</span>
                <span><strong className="text-[var(--text-midnight)]">{totalCredits}</strong> cr</span>
              </div>
            </div>
            <div className="max-h-[380px] overflow-y-auto">
              {draftList.courses.length === 0 ? (
                <div className="text-center py-10 px-5">
                  <div className="w-10 h-10 mx-auto rounded-full bg-[var(--bg-subtle)] flex items-center justify-center mb-2">
                    <Check size={18} className="text-[var(--text-subtle)]" />
                  </div>
                  <p className="text-[13px] font-medium text-[var(--text-mid)]">None selected</p>
                </div>
              ) : (
                draftList.courses.map((c) => (
                  <div
                    key={c.courseCode}
                    className="px-5 py-3 border-b border-[var(--border-hairline)] last:border-b-0 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-[var(--text-midnight)] leading-snug break-words">
                        {c.displayName}
                      </p>
                      <p className="text-[11px] text-[var(--text-mid)] mt-0.5 font-mono">
                        {c.courseCode}
                        {c.credits > 0 ? ` · ${c.credits} cr` : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleDraftCourse(c)}
                      className="p-1 rounded-md text-[var(--text-subtle)] hover:text-[var(--color-danger)] hover:bg-[var(--color-danger-soft)] dark:hover:bg-red-500/15"
                      aria-label={`Remove ${c.displayName}`}
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>
            <div className="px-5 py-3.5 bg-[var(--bg-off)] border-t border-[var(--border-hairline)]">
              <button
                type="button"
                disabled={draftList.courses.length === 0}
                onClick={() => setStep(2)}
                className="btn-brand w-full h-10 rounded-lg text-[13px] font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Next
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </aside>

        {/* Mobile Bottom Bar */}
        <div
          className="xl:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--bg-white)]/95 backdrop-blur-sm border-t border-[var(--border-subtle)] px-4 py-3"
          style={{ boxShadow: "var(--shadow-elevated)" }}
        >
          <div className="max-w-[1400px] mx-auto flex items-center justify-between gap-3">
            <div className="text-[13px] text-[var(--text-mid)]">
              <strong className="text-[var(--text-midnight)]">{draftList.courses.length}</strong> selected ·{" "}
              <strong className="text-[var(--text-midnight)]">{totalCredits}</strong> cr
            </div>
            <button
              type="button"
              disabled={draftList.courses.length === 0}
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
  }

  // === Standard Loaded CAMU Mode ===
  const groupedSubjects = [];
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
  for (const s of map.values()) {
    groupedSubjects.push({ ...s, faculty: Array.from(s.faculty) });
  }
  groupedSubjects.sort((a, b) => a.displayName.localeCompare(b.displayName));

  const q = query.trim().toLowerCase();
  const filteredSubjects = !q
    ? groupedSubjects
    : groupedSubjects.filter(
        (s) =>
          s.courseName.toLowerCase().includes(q) ||
          s.displayName.toLowerCase().includes(q) ||
          s.courseCode.toLowerCase().includes(q) ||
          (s.category && s.category.toLowerCase().includes(q)) ||
          s.faculty.some((name) => name.toLowerCase().includes(q))
      );

  const lockedSet = new Set(lockedSubjects.map((item) => item.courseName));
  const feasibility = checkFeasibility(courses, lockedSubjects, preferences);
  const totalSelectedCredits = lockedSubjects.reduce((sum, item) => {
    const subj = groupedSubjects.find((g) => g.courseName === item.courseName);
    return sum + (subj?.credits || 0);
  }, 0);

  return (
    <div className="space-y-4 pb-24 xl:pb-0">
      {/* Quick-Apply Strip when Saved Lists exist */}
      {savedLists.length > 0 && (
        <div
          className="bg-[var(--bg-white)] rounded-xl px-4 py-3 flex items-center gap-2 overflow-x-auto"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)] shrink-0 flex items-center gap-1">
            <Bookmark size={12} />
            Saved
          </span>
          {savedLists.map((list) => (
            <button
              key={list.id}
              type="button"
              onClick={() => onApplyList(list)}
              className="h-7 px-2.5 rounded-md text-[12px] font-medium bg-[var(--bg-off)] text-[var(--text-charcoal)] border border-[var(--border-subtle)] hover:bg-[var(--color-brand)] hover:text-white hover:border-[var(--color-brand)] transition-colors shrink-0 inline-flex items-center gap-1.5"
            >
              <Play size={10} />
              {list.name}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-5">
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

          {/* Tile Grid */}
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

                      <h3 className="text-[14px] font-bold text-[var(--text-midnight)] leading-snug line-clamp-2 my-3">
                        {subject.displayName}
                      </h3>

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
      </div>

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
