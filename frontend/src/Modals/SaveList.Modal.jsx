import React, { useState } from "react";
import { X, Bookmark } from "lucide-react";

const SaveListModal = ({ initialName = "", title = "Save List", onSave, onClose }) => {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e?.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Enter a list name");
      return;
    }
    onSave(trimmed);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-hairline)]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-[var(--color-brand)]">
              <Bookmark size={15} className="text-white" />
            </div>
            <h2 className="font-display text-[14px] font-bold text-[var(--text-midnight)]">
              {title}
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

        <form onSubmit={handleSubmit} className="p-6 space-y-3">
          <div>
            <label htmlFor="save-list-name" className="block text-[12px] font-medium text-[var(--text-mid)] mb-1.5">
              Name
            </label>
            <input
              id="save-list-name"
              type="text"
              maxLength={60}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError("");
              }}
              placeholder="e.g. Morning Plan"
              className="input-modern w-full h-9 text-[13px] rounded-lg"
              autoFocus
            />
            {error && (
              <p className="text-[11px] text-[var(--color-danger)] mt-1">{error}</p>
            )}
          </div>
        </form>

        <div className="flex items-center justify-end gap-2 px-6 py-3 bg-[var(--bg-off)] border-t border-[var(--border-hairline)]">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-lg text-[13px] font-medium text-[var(--text-mid)] hover:text-[var(--text-charcoal)] hover:bg-[var(--bg-subtle)] transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="btn-brand h-9 px-5 rounded-lg text-[13px] font-semibold"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
};

export default SaveListModal;
