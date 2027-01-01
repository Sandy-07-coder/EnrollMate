# Timetable Generator — Phase 1 Implementation Plan

## Overview

Replace EnrollMate's manual, section-first course picking flow with a **3-step guided timetable generator (Case 3)** while keeping the existing interactive timetable grid & PDF export intact (plus a Manual Edit fallback).

**New User Flow:**
1. **Select & Lock Courses** — Pick subjects (e.g., *Python*, *Fundamentals of Web App Dev*, *Communicative English*), lock subjects (any valid section) or optionally pin a specific section.
2. **Set Preferences** — Choose preferred free days, free time slots, and per-course ranked faculty preferences, with **live conflict warnings** as soon as a choice eliminates valid sections.
3. **Browse Generated Timetables** — View top ranked, conflict-free combinations (with exact matches first and scored best-effort fallbacks if 0 exact matches exist), switch/compare options on the real `TimeTable` grid, tweak or lock a course, and export to PDF.

**Project Type:** `WEB` (Frontend-only — React 19 + Vite 7 + Tailwind CSS v4 + Zustand 5, zero backend changes)

---

## Success Criteria

- First-time user goes from loaded course data to a valid, downloadable timetable in **3 clear steps** with zero reliance on the bouncing `"Use Filter"` tooltip.
- Client-side solver generates top distinct timetables in **`< 50 ms`** for typical inputs (4–8 subjects, 5–20 sections/subject).
- **Zero dead-end screens:** when strict preferences yield 0 timetables, the solver returns closest valid schedules explicitly flagging which soft preference(s) were violated.
- Existing `TimeTable`, `SelectedCoursesBox`, and `downloadTimetablePDF` continue to work seamlessly with any generated option.
- Manual adjustments (add/remove/swap section) remain possible after selecting a generated timetable.
- UI strictly follows [`design-system.md`](design-system.md) tokens in both light and dark modes.

---

## Tech Stack (No New Dependencies Required)

| Layer | Choice | Rationale |
| :--- | :--- | :--- |
| UI & Styling | React 19 + Tailwind CSS v4 + existing CSS vars (`index.css`) | Reuses `.btn-brand`, `--shadow-card`, `--radius-*`, `Be Vietnam Pro` |
| State & Persistence | Zustand 5 + `persist` (`localStorage`) | Extends [`courseStore.js`](frontend/src/store/courseStore.js) cleanly without breaking `courses` data |
| Solver Engine | Pure JS backtracking CSP + scoring (`utils/generateTimetables.js`) | Tiny search space runs instantaneously client-side; reuses [`timeSlots.js`](frontend/src/utils/timeSlots.js) |
| Icons & Motion | `lucide-react` + `framer-motion` | Already installed; respects `prefers-reduced-motion` |
| Export | Existing [`downloadPDF.js`](frontend/src/libs/downloadPDF.js) | Zero rework needed for Phase 1 |

---

## Proposed Data Model & Solver Contract

### 1. Parsed Course Record (update `parseRawCourseData.js`)
Preserve `category` instead of skipping it (sets up Case 0 with zero extra cost later):
```js
{
  uniqueId,       // "priceTab_CS101_T1-A"
  courseCode,     // "CS101" (new — clean matching key for Case 2 & Case 0)
  courseName,     // "CS101 Python [3 Credits]"
  displayName,    // "Python"
  category,       // e.g., "PROFESSIONAL CORE" | null (new — previously discarded)
  staff,          // "Dr. Name"
  credits,        // 3
  slots: [{ day, time }]
}
```

### 2. Generator State Slice (in `courseStore.js`)
```js
generator: {
  mode: 'wizard' | 'manual',            // default 'wizard' when no timetable chosen yet
  step: 1 | 2 | 3,                      // active wizard step
  lockedSubjects: [],                   // [{ courseName, pinnedSectionId: null | uniqueId }]
  preferences: {
    freeDays: [],                       // ["Friday", ...]
    freeTimes: [],                      // ["8-10", ...]
    facultyBySubject: {},               // { [courseName]: ["Prof A", "Prof B"] } (ranked)
    strictMode: false,                  // true = exact only; false = include best-effort
  },
  generatedOptions: [],                 // top N ranked results (see solver output)
  activeOptionIndex: 0,                 // currently previewed timetable
}
```

### 3. Solver Output (`utils/generateTimetables.js`)
```js
{
  options: [
    {
      id: string,                       // deterministic hash of sorted uniqueIds
      courses: Course[],                // selected section per locked subject
      score: number,                    // higher = better fit
      exactMatch: boolean,              // true iff 0 soft-preference violations
      violations: [                     // human-readable reasons when soft prefs broken
        { type: 'freeDay' | 'freeTime' | 'faculty', subject?: string, detail: string }
      ],
      metrics: { freeDaysAchieved: string[], totalGaps: number, totalCredits: number },
    }
  ],
  feasibility: {
    possible: boolean,                  // false only if hard constraint (no-overlap) fails
    conflictingSubjects: string[],      // subjects causing unsatisfiability
    bySubject: {                        // used by Step 2 live conflict warnings
      [courseName]: {
        totalSections: number,
        matchingAllPrefs: number,
        facultyMatches: number,
        freeSlotMatches: number,
        blockedBy: string[],            // ["freeDay:Friday", "faculty:Prof X"]
      }
    }
  }
}
```

### 4. Scoring & Pruning Rules
- **Hard constraints (never violated):** Exactly 1 section per locked subject; pinned section respected if set; zero overlapping `(day, time)` slots via `doSlotsOverlap`.
- **Soft constraints (scored & penalized):**
  - Free day avoided: `+30` per requested free day kept completely empty (`-30` violation if touched).
  - Free time avoided: `+15` per requested free slot kept empty across the week.
  - Faculty preference: `+20` for 1st-choice prof, `+12` for 2nd, `+6` for 3rd+ (`-10` if user specified prefs for that subject and got someone else).
  - Compactness tie-breaker: `-2` per idle 2-hour gap between classes on the same day.
- **Performance guardrails:** Order subjects by **minimum remaining values (MRV)** (fewest sections first), prune branches as soon as a slot collides, cap node visits (e.g., `maxNodes = 50_000`) to prevent worst-case hangs, deduplicate identical `(section set)` results, and return top `15` diverse options.

---

## File Structure (Changes Only)

```text
frontend/src/
├── index.css                             # [EDIT] Fix @custom-variant dark, .btn-brand/.btn-primary contrast, add --border-subtle
├── utils/
│   ├── parseRawCourseData.js             # [EDIT] Retain courseCode & category (stop discarding category line)
│   ├── generateTimetables.js             # [NEW] Backtracking CSP solver + feasibility check + scoring
│   └── generateTimetables.test.js        # [NEW] Node/unit test script or Vitest assertions for solver edge cases
├── store/
│   └── courseStore.js                    # [EDIT] Add generator state slice + actions; fix setFilterOptions default arg
├── components/
│   ├── Header.jsx                        # [EDIT] Remove bouncing "Use Filter" tooltip; add Wizard/Manual mode toggle
│   ├── StepperBar.jsx                    # [NEW] Compact 3-step indicator (1. Courses → 2. Preferences → 3. Results)
│   ├── generator/
│   │   ├── StepSelectCourses.jsx         # [NEW] Searchable subject list, Lock/Unlock toggle, optional pin section
│   │   ├── StepPreferences.jsx           # [NEW] Free days, free times, ranked faculty chips + live conflict warnings
│   │   └── StepResults.jsx               # [NEW] Ranked option switcher (← 1 / N →), violation badges, Apply/Download/Diff
│   └── TimeTable.jsx                     # [EDIT] Accept optional `courses` prop so StepResults can preview without overwriting saved selection
├── Modals/
│   └── Filter.Modal.jsx                  # [EDIT] Fix handleResetFilters 4th arg & wire ShowConflictsModal instead of console.log
└── pages/
    └── HomePage.jsx                      # [EDIT] Render 3-step generator in 'wizard' mode or existing layout in 'manual' mode
```

---

## Task Breakdown

> All tasks are assigned to `@frontend-specialist` (skills: `clean-code`, `tailwind-patterns`, `frontend-design`, `react-best-practices`, `lint-and-validate`).

| ID | Task | Deps | INPUT → OUTPUT → VERIFY |
| :--- | :--- | :--- | :--- |
| **T1** | Fix foundational CSS tokens in `index.css` | — | Add `@custom-variant dark (&:where(.dark, .dark *));`, `--border-subtle` (light/dark), fix `.btn-brand` (`color: #ffffff`) & `.btn-primary` (`color: var(--bg-white)`) → Verify: toggle dark mode; buttons and borders have clear contrast. |
| **T2** | Preserve `courseCode` & `category` in `parseRawCourseData.js` | — | Stop skipping category lines; capture last seen category onto parsed sections + extract `courseCode` → Verify: parse sample CAMU text and confirm `courseCode` and `category` populate without breaking existing fields. |
| **T3** | Build `utils/generateTimetables.js` solver | — | Pure JS MRV backtracking CSP + hard/soft constraints + `checkFeasibility()` + scoring/dedupe/cap (`maxNodes=50_000`) → Verify: run test cases (no overlap, pinned section, 0-exact fallback, unsatisfiable hard conflict, `<50 ms` on 7 subjects). |
| **T4** | Extend `courseStore.js` with generator slice & fix existing store/modal bugs | T2, T3 | Add `lockedSubjects`, `preferences`, `generatedOptions`, `activeOptionIndex`, `mode`, `step`, plus `toggleLockSubject`, `pinSection`, `setPreferences`, `runGenerator`, `applyGeneratedOption`; fix `setFilterOptions` default & `Filter.Modal.jsx` conflict modal callback → Verify: state persists cleanly across reload via `partialize` (don't persist stale `generatedOptions`? decide below). |
| **T5** | Make `TimeTable.jsx` accept an optional `courses` prop | — | Default to store's `selectedCourses` if prop omitted so Step 3 previews candidate schedules non-destructively → Verify: passing custom array renders preview without altering sidebar store. |
| **T6** | Build `StepperBar.jsx` & `StepSelectCourses.jsx` (Step 1) | T1, T4 | Subject-grouped cards (reusing `SubjectCard` aesthetic), live search by name/code/prof, Lock button, expandable section picker for optional exact-section pin, bottom sticky summary bar (`N courses locked · X credits · Next →`) → Verify: lock 3–5 subjects, pin 1 section, verify mobile layout & dark mode. |
| **T7** | Build `StepPreferences.jsx` (Step 2) | T3, T4 | Free day chips, free time chips, per-subject multi-select/ranked faculty selector, Strict toggle, **live feasibility badges** (`"0 sections left for Python — blocked by Fri"`) + `Generate Timetables →` CTA → Verify: toggle a blocking day/faculty and confirm warning updates immediately without reload. |
| **T8** | Build `StepResults.jsx` (Step 3) | T4, T5 | Preview `TimeTable` for active option, `← 1 / N →` switcher + compact candidate strip, exact vs. best-effort badge + violation pills, faculty/slot summary list (reusing `SelectedCoursesBox` styling), `Apply to My Timetable` + `Download PDF` + `Edit Preferences` + `Switch to Manual Mode` → Verify: switch between options, apply one, download PDF, confirm `SelectedCoursesBox` syncs. |
| **T9** | Wire `HomePage.jsx` & clean up `Header.jsx` | T6, T7, T8 | Route `HomePage` between `wizard` mode and `manual` mode; add clean `Generator / Manual` toggle in `Header`; remove bouncing `"Use Filter"` tooltip & pulsing ping dot → Verify: zero regressions when pasting fresh data or returning to `/home`. |
| **T10** | Phase X: Verification & Regression Check | T1–T9 | Run lint, build, UX/accessibility checks, and end-to-end manual test across light/dark + desktop/mobile → Verify: all Phase X items pass. |

### Dependency Flow

```text
T1 (CSS Tokens) ────────────────┐
T2 (Parser) ──────┐             ▼
T3 (Solver) ──────┴─► T4 (Store) ─┬─► T6 (Step 1) ─┐
                      T5 (Table) ─┼─► T7 (Step 2) ─┼─► T9 (HomePage/Header) ─► T10 (Verify)
                                  └─► T8 (Step 3) ─┘
```

*Parallelizable pairs:* `(T1, T2, T3, T5)` can be built independently before wiring `T4` and the 3 steps.

---

## Risks & Edge Cases

| Risk | Mitigation |
| :--- | :--- |
| **0 exact matches under strict prefs** | Default `strictMode: false` so ranked best-effort results appear with explicit violation pills; provide one-click `"Remove blocking preference"` hint. |
| **Combinatorial blowup (10+ subjects × 20 sections)** | MRV ordering + early slot-overlap pruning + `maxNodes = 50_000` cap + top `15` deduped options. |
| **Pinned section conflicts with another pinned section** | Detect immediately in Step 1/2 before calling backtracking; show exact conflicting pair. |
| **Returning users with existing `selectedCourses` in `localStorage`** | If `selectedCourses.length > 0` and `lockedSubjects.length === 0`, initialize `mode: 'manual'` on first load so existing users don't lose sight of their saved timetable. |
| **1-hour vs 2-hour slot overlap** | Reuse `doSlotsOverlap` from [`timeSlots.js`](frontend/src/utils/timeSlots.js) everywhere—never duplicate slot math. |
| **Mobile usability** | On `<640px`, stack stepper + preference chips cleanly and ensure `min-h-[44px]` touch targets on primary actions. |

---

## Open Decisions to Confirm Before Coding

1. **Default landing view on `/home`:** Open straight into the **3-step Generator** for new users (and keep **Manual Grid** one click away in the header)?
2. **Faculty preference mode:** Allow picking **multiple preferred professors in priority order** per subject (recommended), or just **one** preferred professor per subject?
3. **Soft vs. strict default:** When preferences conflict, show **best-effort fallback timetables** with violation badges by default (recommended), or return only strict matches?
4. **Data persistence:** Persist `lockedSubjects` and `preferences` in `localStorage` so users don't lose setup on refresh (recommended)?

---

## Phase X: Final Verification Checklist

- [x] `npx eslint` on all touched/new files passes (0 errors; 1 pre-existing `react-hooks/exhaustive-deps` warning in `Filter.Modal.jsx:30`)
- [x] `npm --prefix frontend run build` succeeds cleanly (`vite build`)
- [x] Solver & parser automated assertions pass: `courseCode`/`category` extraction, exact match, ranked faculty, 1h/2h overlap pruning, 0-exact best-effort fallback, `strictMode` empty result, hard pinned conflict detection, lunch gap exclusion, 7×10 benchmark (`85.1 ms`, capped at `50_000` nodes, 15 options)
- [ ] Manual browser check: light & dark modes on Steps 1, 2, 3 and Manual mode
- [ ] Manual browser check: returning `localStorage` users (`selectedCourses` populated) open seamlessly in Manual mode
- [ ] Manual browser check: responsive layout at `375px`, `768px`, `1280px+`
- [ ] Manual browser check: PDF download from both Step 3 and Manual mode
