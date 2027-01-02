import React, { useMemo, useState } from "react";
import { X, Search, Plus, Trash2, Check } from "lucide-react";
import toast from "react-hot-toast";
import { normalizeCatalogRecords } from "../utils/loadCatalogCourses";
import cseRawCatalog from "../../data/courses.data.json/CSE.json";
import { useCreditsStore } from "../store/creditsStore";

const SEMESTERS = ["sem1", "sem2", "sem3", "sem4", "sem5", "sem6", "sem7", "sem8"];

const EditCompletedCoursesModal = ({ onClose }) => {
  const { summary, addCourseOverride, removeCourseOverride } = useCreditsStore();
  const [selectedSem, setSelectedSem] = useState("sem1");
  const [query, setQuery] = useState("");
  const [busyCode, setBusyCode] = useState(null);

  const catalog = useMemo(() => normalizeCatalogRecords(cseRawCatalog), []);

  const completedCodes = useMemo(() => {
    const set = new Set();
    for (const c of summary?.completed_codes || []) {
      set.add(String(c).toUpperCase());
    }
    return set;
  }, [summary]);

  const semBucket = useMemo(
    () => (summary?.semesters || []).find((s) => s.sem === selectedSem),
    [summary, selectedSem]
  );

  const filteredCatalog = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? catalog.filter(
          (c) =>
            c.displayName.toLowerCase().includes(q) ||
            (c.courseCode && c.courseCode.toLowerCase().includes(q)) ||
            (c.code_19 && c.code_19.toLowerCase().includes(q)) ||
            (c.code_24 && c.code_24.toLowerCase().includes(q)) ||
            (c.category && c.category.toLowerCase().includes(q))
        )
      : catalog;
    return list.slice(0, 60);
  }, [catalog, query]);

  const isCompleted = (c) =>
    completedCodes.has(c.courseCode) ||
    (c.code_19 && completedCodes.has(c.code_19)) ||
    (c.code_24 && completedCodes.has(c.code_24));

  const handleAdd = async (course) => {
    const code = course.code_24 || course.code_19 || course.courseCode;
    setBusyCode(code);
    const res = await addCourseOverride(selectedSem, code);
    setBusyCode(null);
    if (res.ok) toast.success("Added");
    else toast.error(res.error);
  };

  const handleRemove = async (code) => {
    setBusyCode(code);
    const res = await removeCourseOverride(code);
    setBusyCode(null);
    if (res.ok) toast.success("Removed");
    else toast.error(res.error);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content w-full max-w-3xl flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-hairline)] shrink-0">
          <h2 className="font-display text-[14px] font-bold text-[var(--text-midnight)]">
            Edit Completed Courses
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md hover:bg-[var(--bg-subtle)] text-[var(--text-subtle)]"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        {/* Semester Tabs */}
        <div className="px-5 py-3 border-b border-[var(--border-hairline)] flex items-center gap-1.5 overflow-x-auto shrink-0">
          {SEMESTERS.map((sem) => {
            const active = sem === selectedSem;
            return (
              <button
                key={sem}
                type="button"
                onClick={() => setSelectedSem(sem)}
                className={`h-8 px-3 rounded-lg text-[12px] font-semibold uppercase shrink-0 transition-all ${
                  active
                    ? "bg-[var(--color-brand)] text-white"
                    : "bg-[var(--bg-off)] text-[var(--text-mid)] border border-[var(--border-subtle)] hover:text-[var(--text-charcoal)]"
                }`}
              >
                {sem.replace("sem", "Sem ")}
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Current Semester */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-[var(--text-subtle)]">
                In {selectedSem.replace("sem", "Sem ")}
              </p>
              <span className="badge-clean">{semBucket?.credits || 0} cr</span>
            </div>

            {!semBucket?.courses?.length ? (
              <p className="text-[12px] text-[var(--text-mid)] p-4 rounded-xl bg-[var(--bg-off)] border border-[var(--border-subtle)] text-center">
                No courses in this semester
              </p>
            ) : (
              <div className="space-y-2">
                {semBucket.courses.map((c) => (
                  <div
                    key={c.course_code}
                    className="p-3 rounded-lg bg-[var(--bg-off)] border border-[var(--border-subtle)] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-[12px] font-semibold text-[var(--text-midnight)] truncate">
                        {c.course_name}
                      </p>
                      <p className="text-[10px] font-mono text-[var(--text-mid)]">
                        {c.course_code} · {c.category} · {c.credits} cr
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busyCode === c.course_code}
                      onClick={() => handleRemove(c.course_code)}
                      className="p-1.5 rounded-md text-[var(--text-subtle)] hover:text-[var(--color-danger)] hover:bg-[var(--color-danger-soft)] dark:hover:bg-red-500/15 shrink-0"
                      aria-label={`Remove ${c.course_name}`}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Add From Dept Catalog */}
          <div className="space-y-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[var(--text-subtle)]">
              Add Course
            </p>
            <div className="relative">
              <Search size={14} className="text-[var(--text-subtle)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search catalog..."
                className="input-modern w-full h-9 pl-9 pr-3 text-[12px] rounded-lg"
              />
            </div>
            <div className="space-y-1.5 max-h-[340px] overflow-y-auto pr-1">
              {filteredCatalog.map((c) => {
                const done = isCompleted(c);
                const code = c.code_24 || c.code_19 || c.courseCode;
                return (
                  <div
                    key={`${c.courseCode}|${c.displayName}`}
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
                      <span className="h-7 px-2 rounded-md bg-[var(--color-success-soft)] dark:bg-green-500/15 text-[var(--color-success)] text-[10px] font-bold inline-flex items-center gap-1 shrink-0">
                        <Check size={11} />
                        Done
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={busyCode === code}
                        onClick={() => handleAdd(c)}
                        className="h-7 px-2.5 rounded-md bg-[var(--bg-subtle)] hover:bg-[var(--color-brand)] hover:text-white text-[var(--text-charcoal)] text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 transition-colors"
                      >
                        <Plus size={11} />
                        Add
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="px-6 py-3 bg-[var(--bg-off)] border-t border-[var(--border-hairline)] flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="btn-brand h-9 px-5 rounded-lg text-[13px] font-semibold"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditCompletedCoursesModal;
