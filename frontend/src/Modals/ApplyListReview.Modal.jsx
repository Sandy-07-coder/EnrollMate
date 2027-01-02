import React, { useState } from "react";
import { X, AlertTriangle, Check } from "lucide-react";

const ApplyListReviewModal = ({ list, matchResult, onConfirm, onClose }) => {
  // Per missing faculty item: null = "Any faculty" (skip), or selected staff string
  const [facultyOverrides, setFacultyOverrides] = useState({});

  const matchedCount = matchResult.matched.length;
  const missingCourses = matchResult.missingCourses || [];
  const missingFaculty = matchResult.missingFaculty || [];

  const handleConfirm = () => {
    const courseNames = matchResult.matched.map((m) => m.matchedCourseName);
    const facultyBySubject = {};

    for (const m of matchResult.matched) {
      const resolved = [];
      for (const fm of m.facultyMatches) {
        if (fm.resolved) {
          if (!resolved.includes(fm.resolved)) resolved.push(fm.resolved);
        } else {
          const overrideKey = `${m.matchedCourseName}|${fm.wanted}`;
          const picked = facultyOverrides[overrideKey];
          if (picked && !resolved.includes(picked)) {
            resolved.push(picked);
          }
        }
      }
      if (resolved.length > 0) {
        facultyBySubject[m.matchedCourseName] = resolved;
      }
    }

    onConfirm({
      courseNames,
      preferences: {
        freeDays: [...(list.preferences?.freeDays || [])],
        freeTimes: [...(list.preferences?.freeTimes || [])],
        facultyBySubject,
        strictMode: Boolean(list.preferences?.strictMode),
      },
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content w-full max-w-lg flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-hairline)] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-[var(--color-warning-soft)] dark:bg-amber-500/15">
              <AlertTriangle size={16} className="text-[var(--color-warning)]" />
            </div>
            <div>
              <h2 className="font-display text-[14px] font-bold text-[var(--text-midnight)]">
                Review &ldquo;{list.name}&rdquo;
              </h2>
              <p className="text-[11px] text-[var(--text-mid)]">
                {matchedCount} matched
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md hover:bg-[var(--bg-subtle)] text-[var(--text-subtle)] transition-colors"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {missingCourses.length > 0 && (
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-[var(--text-subtle)]">
                Not offered (skipped)
              </p>
              {missingCourses.map((c) => (
                <div
                  key={c.courseCode}
                  className="p-3 rounded-lg bg-[var(--color-danger-soft)] dark:bg-red-500/15 border border-[var(--color-danger)]/20 flex items-center justify-between gap-2 text-[12px]"
                >
                  <span className="font-semibold text-[var(--text-midnight)] truncate">
                    {c.displayName}
                  </span>
                  <span className="font-mono text-[10px] text-[var(--color-danger)] shrink-0">
                    {c.courseCode}
                  </span>
                </div>
              ))}
            </div>
          )}

          {missingFaculty.length > 0 && (
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-[var(--text-subtle)]">
                Faculty unavailable
              </p>
              {missingFaculty.map((mf) => {
                const key = `${mf.matchedCourseName}|${mf.wanted}`;
                const picked = facultyOverrides[key] || "";
                return (
                  <div
                    key={key}
                    className="p-3 rounded-lg bg-[var(--color-warning-soft)] dark:bg-amber-500/10 border border-[var(--color-warning)]/25 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 text-[12px]">
                      <span className="font-semibold text-[var(--text-midnight)] truncate">
                        {mf.listCourse.displayName}
                      </span>
                      <span className="text-[11px] text-[var(--color-warning)] shrink-0">
                        {mf.wanted}
                      </span>
                    </div>
                    <select
                      value={picked}
                      onChange={(e) =>
                        setFacultyOverrides((prev) => ({ ...prev, [key]: e.target.value }))
                      }
                      className="input-modern w-full h-8 text-[12px] rounded-md"
                    >
                      <option value="">Any faculty</option>
                      {mf.available.map((staff) => (
                        <option key={staff} value={staff}>
                          {staff}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 px-6 py-3 bg-[var(--bg-off)] border-t border-[var(--border-hairline)] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-lg text-[13px] font-medium text-[var(--text-mid)] hover:bg-[var(--bg-subtle)] transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={matchedCount === 0}
            onClick={handleConfirm}
            className="btn-brand h-9 px-5 rounded-lg text-[13px] font-semibold inline-flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Check size={14} />
            Continue ({matchedCount})
          </button>
        </div>
      </div>
    </div>
  );
};

export default ApplyListReviewModal;
