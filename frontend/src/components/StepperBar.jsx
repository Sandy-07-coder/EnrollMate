import React from "react";
import { Check } from "lucide-react";

const STEPS = [
  { id: 1, label: "Courses", short: "Courses" },
  { id: 2, label: "Preferences", short: "Prefs" },
  { id: 3, label: "Results", short: "Results" },
];

const StepperBar = ({ currentStep, onStepClick, canGoToStep2, canGoToStep3 }) => {
  const isAccessible = (id) => {
    if (id === 1) return true;
    if (id === 2) return canGoToStep2;
    if (id === 3) return canGoToStep3;
    return false;
  };

  return (
    <div
      className="bg-[var(--bg-white)] rounded-xl px-4 sm:px-6 py-3 mb-5 transition-colors duration-200"
      style={{ boxShadow: "var(--shadow-card)" }}
    >
      <nav aria-label="Timetable generator steps" className="flex items-center justify-between gap-2 sm:gap-4">
        {STEPS.map((step, idx) => {
          const isActive = currentStep === step.id;
          const isCompleted = currentStep > step.id;
          const allowed = isAccessible(step.id);

          return (
            <React.Fragment key={step.id}>
              <button
                type="button"
                disabled={!allowed}
                onClick={() => allowed && onStepClick(step.id)}
                className={`flex items-center gap-2 sm:gap-2.5 min-w-0 rounded-lg px-2 py-1.5 transition-all duration-150 ${
                  allowed ? "cursor-pointer hover:bg-[var(--bg-off)]" : "cursor-not-allowed opacity-50"
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 transition-colors ${
                    isActive
                      ? "bg-[var(--color-brand)] text-white"
                      : isCompleted
                      ? "bg-[var(--color-success)] text-white"
                      : "bg-[var(--bg-subtle)] text-[var(--text-mid)]"
                  }`}
                >
                  {isCompleted ? <Check size={12} strokeWidth={3} /> : step.id}
                </span>
                <span
                  className={`text-[13px] truncate transition-colors ${
                    isActive
                      ? "font-bold text-[var(--text-midnight)]"
                      : isCompleted
                      ? "font-semibold text-[var(--text-charcoal)]"
                      : "font-medium text-[var(--text-mid)]"
                  }`}
                >
                  <span className="hidden sm:inline">{step.label}</span>
                  <span className="sm:hidden">{step.short}</span>
                </span>
              </button>

              {idx < STEPS.length - 1 && (
                <div className="flex-1 h-px bg-[var(--border-subtle)] min-w-[16px]" aria-hidden="true" />
              )}
            </React.Fragment>
          );
        })}
      </nav>
    </div>
  );
};

export default StepperBar;
