import React, { useState } from "react";
import {
  X,
  Bookmark,
  Plus,
  Copy,
  Share2,
  Trash2,
  Pencil,
  Files,
  Play,
  Download,
  Check,
  AlertCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import { useListStore } from "../store/listStore";
import { copyListJSON, shareOrCopyList, parseImportedList } from "../utils/listShare";

const SavedListsModal = ({
  hasLoadedCourses,
  onClose,
  onApplyList,
  onNewList,
  onEditList,
}) => {
  const { savedLists, renameList, duplicateList, deleteList, importList } = useListStore();

  const [tab, setTab] = useState("lists"); // 'lists' | 'import'
  const [importText, setImportText] = useState("");
  const [importError, setImportError] = useState("");
  const [renamingId, setRenamingId] = useState(null);
  const [renameValue, setRenameValue] = useState("");

  const startRename = (list) => {
    setRenamingId(list.id);
    setRenameValue(list.name);
  };

  const commitRename = () => {
    if (renamingId && renameValue.trim()) {
      renameList(renamingId, renameValue.trim());
    }
    setRenamingId(null);
    setRenameValue("");
  };

  const handleCopy = async (list) => {
    const { ok } = await copyListJSON(list);
    if (ok) toast.success("Copied JSON!");
    else toast.error("Copy failed");
  };

  const handleShare = async (list) => {
    const res = await shareOrCopyList(list);
    if (res.method === "share" && res.ok) toast.success("Shared!");
    else if (res.method === "copy" && res.ok) toast.success("Copied JSON!");
    else if (res.method !== "cancelled") toast.error("Share failed");
  };

  const handleImport = () => {
    const res = parseImportedList(importText);
    if (!res.ok) {
      setImportError(res.error);
      return;
    }
    const created = importList(res.data);
    toast.success(`Imported "${created.name}"!`);
    setImportText("");
    setImportError("");
    setTab("lists");
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content w-full max-w-2xl flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-hairline)] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-[var(--color-brand)]">
              <Bookmark size={15} className="text-white" />
            </div>
            <h2 className="font-display text-[14px] font-bold text-[var(--text-midnight)]">
              Saved Lists
            </h2>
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

        {/* Tabs */}
        <div className="px-6 pt-3 pb-2 border-b border-[var(--border-hairline)] flex items-center justify-between gap-3 shrink-0">
          <div className="inline-flex p-0.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={() => setTab("lists")}
              className={`h-7 px-3 rounded-md text-[12px] font-semibold transition-all ${
                tab === "lists"
                  ? "bg-[var(--bg-white)] text-[var(--text-midnight)] shadow-sm"
                  : "text-[var(--text-mid)] hover:text-[var(--text-charcoal)]"
              }`}
            >
              My Lists ({savedLists.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("import");
                setImportError("");
              }}
              className={`h-7 px-3 rounded-md text-[12px] font-semibold transition-all ${
                tab === "import"
                  ? "bg-[var(--bg-white)] text-[var(--text-midnight)] shadow-sm"
                  : "text-[var(--text-mid)] hover:text-[var(--text-charcoal)]"
              }`}
            >
              Import
            </button>
          </div>

          {tab === "lists" && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onNewList();
              }}
              className="btn-brand h-8 px-3 rounded-lg text-[12px] font-semibold inline-flex items-center gap-1"
            >
              <Plus size={13} />
              New List
            </button>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === "lists" ? (
            savedLists.length === 0 ? (
              <div className="text-center py-12">
                <Bookmark size={26} className="mx-auto text-[var(--text-subtle)] mb-2" />
                <p className="text-[14px] font-medium text-[var(--text-mid)]">No saved lists</p>
                <p className="text-[12px] text-[var(--text-subtle)] mt-1">
                  Save a plan or import a friend&rsquo;s JSON.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {savedLists.map((list) => {
                  const totalCredits = (list.courses || []).reduce(
                    (sum, c) => sum + (c.credits || 0),
                    0
                  );
                  const freeDays = list.preferences?.freeDays || [];
                  const freeTimes = list.preferences?.freeTimes || [];
                  const isRenaming = renamingId === list.id;

                  return (
                    <div
                      key={list.id}
                      className="rounded-xl p-4 bg-[var(--bg-off)] border border-[var(--border-subtle)] space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          {isRenaming ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                maxLength={60}
                                value={renameValue}
                                onChange={(e) => setRenameValue(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") commitRename();
                                  if (e.key === "Escape") setRenamingId(null);
                                }}
                                className="input-modern h-8 text-[13px] rounded-md flex-1"
                                autoFocus
                              />
                              <button
                                type="button"
                                onClick={commitRename}
                                className="h-8 w-8 rounded-md bg-[var(--color-brand)] text-white flex items-center justify-center shrink-0"
                                aria-label="Save name"
                              >
                                <Check size={14} />
                              </button>
                            </div>
                          ) : (
                            <h3 className="text-[14px] font-bold text-[var(--text-midnight)] truncate">
                              {list.name}
                            </h3>
                          )}

                          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                            <span className="text-[11px] font-medium text-[var(--text-mid)]">
                              {list.courses.length} course{list.courses.length !== 1 ? "s" : ""}
                            </span>
                            {totalCredits > 0 && (
                              <>
                                <span className="text-[var(--text-subtle)]">·</span>
                                <span className="text-[11px] font-medium text-[var(--text-mid)]">
                                  {totalCredits} cr
                                </span>
                              </>
                            )}
                            {freeDays.map((d) => (
                              <span key={d} className="badge-clean">
                                No {d.slice(0, 3)}
                              </span>
                            ))}
                            {freeTimes.map((t) => (
                              <span key={t} className="badge-clean font-mono">
                                No {t}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => startRename(list)}
                            className="p-1.5 rounded-md text-[var(--text-subtle)] hover:text-[var(--text-charcoal)] hover:bg-[var(--bg-subtle)] transition-colors"
                            title="Rename"
                            aria-label="Rename list"
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              duplicateList(list.id);
                              toast.success("Duplicated!");
                            }}
                            className="p-1.5 rounded-md text-[var(--text-subtle)] hover:text-[var(--text-charcoal)] hover:bg-[var(--bg-subtle)] transition-colors"
                            title="Duplicate"
                            aria-label="Duplicate list"
                          >
                            <Files size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteList(list.id)}
                            className="p-1.5 rounded-md text-[var(--text-subtle)] hover:text-[var(--color-danger)] hover:bg-[var(--color-danger-soft)] dark:hover:bg-red-500/15 transition-colors"
                            title="Delete"
                            aria-label="Delete list"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border-hairline)]">
                        {hasLoadedCourses && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onApplyList(list);
                            }}
                            className="btn-brand h-8 px-3 rounded-lg text-[12px] font-semibold inline-flex items-center gap-1.5"
                          >
                            <Play size={12} />
                            Apply
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onEditList(list);
                          }}
                          className="h-8 px-3 rounded-lg text-[12px] font-medium bg-[var(--bg-white)] text-[var(--text-charcoal)] border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)] transition-colors inline-flex items-center gap-1.5"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopy(list)}
                          className="h-8 px-3 rounded-lg text-[12px] font-medium bg-[var(--bg-white)] text-[var(--text-charcoal)] border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)] transition-colors inline-flex items-center gap-1.5 ml-auto"
                        >
                          <Copy size={12} />
                          Copy
                        </button>
                        <button
                          type="button"
                          onClick={() => handleShare(list)}
                          className="h-8 px-3 rounded-lg text-[12px] font-medium bg-[var(--bg-white)] text-[var(--text-charcoal)] border border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)] transition-colors inline-flex items-center gap-1.5"
                        >
                          <Share2 size={12} />
                          Share
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            <div className="space-y-3">
              <textarea
                value={importText}
                onChange={(e) => {
                  setImportText(e.target.value);
                  if (importError) setImportError("");
                }}
                placeholder='{"app":"EnrollMate","version":1,"list":{...}}'
                className="input-modern w-full h-48 font-mono text-[12px] rounded-lg resize-none leading-relaxed"
                autoFocus
              />
              {importError && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-[var(--color-danger-soft)] dark:bg-red-500/15 border border-[var(--color-danger)]/20 text-[12px] text-[var(--color-danger)]">
                  <AlertCircle size={14} className="shrink-0" />
                  <span>{importError}</span>
                </div>
              )}
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setImportText("");
                    setImportError("");
                  }}
                  className="h-9 px-3 rounded-lg text-[12px] font-medium text-[var(--text-mid)] hover:bg-[var(--bg-subtle)] transition-colors"
                >
                  Clear
                </button>
                <button
                  type="button"
                  disabled={!importText.trim()}
                  onClick={handleImport}
                  className="btn-brand h-9 px-5 rounded-lg text-[13px] font-semibold inline-flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Download size={14} />
                  Import
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SavedListsModal;
