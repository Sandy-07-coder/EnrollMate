# Saved Lists & Sharing — Phase 2 Implementation Plan

## Overview

Add **Case 2 (Pre-Enrollment Saved Lists)** so students can create, save, edit, apply, and **share (Copy/Share JSON)** named semester plans (`courses + free days + avoid slots + ranked faculty prefs`) in `localStorage` via Zustand—**both before and after** CAMU course data is loaded.

**Core Flows:**
1. **Before CAMU data loads:** Open `/home` (or `Lists` in header) → create named lists using the clean department course catalog ([`CSE.json`](frontend/data/courses.data.json/CSE.json)) or manual entry + free-text faculty tags.
2. **Save from live workflow:** Click `Save List` in Step 2 (`Preferences`) or Step 3 (`Results`) to store the current setup in one click.
3. **Apply after loading CAMU data:** Click `Apply` on a list → fuzzy-match courses (`code_24` / `code_19` → normalized `displayName`) and faculty →
   - Exact match & no mismatches → jump directly to **Step 3 (`Results`)**.
   - Missing courses / missing faculty → open compact **Apply Review Modal** (`Skip course` / `Any faculty`).
   - Preference conflicts → drop directly into **Step 2 (`Preferences`)** with an `"Editing: <listName>"` bar (`Update List` / `Save as New` / `Generate`) reusing existing per-course conflict pills (`Sat`, `1-3`, faculty).
4. **1-Click Share & Import JSON:** Copy or share any list as clean, versioned JSON so friends can import it in seconds (zero backend).

**Project Type:** `WEB` (Frontend-only — React 19 + Tailwind CSS v4 + Zustand 5 `persist`, zero backend, zero new npm packages)

---

## Success Criteria

- Students can create, rename, duplicate, delete, and apply named lists in `localStorage` both **before** and **after** pasting CAMU data.
- Lists never store brittle CAMU section `uniqueId`s—matching works across semesters via `code_24` / `code_19` / normalized `displayName` and fuzzy faculty matching.
- Applying a conflicting list immediately surfaces affected day/time/faculty conflict pills in Step 2 with one-click `Update List` vs. `Generate`.
- **1-click Copy / Share JSON** exports a validated, compact payload; **Import JSON** validates strictly, rejects malformed input safely, and never crashes or overwrites existing lists.
- Minimal copy matching the streamlined Phase 1 UI and strictly adhering to [`design-system.md`](design-system.md) tokens in light and dark modes.

---

## Tech Stack (No New Dependencies)

| Layer | Choice | Rationale |
| :--- | :--- | :--- |
| State & Persistence | New Zustand store (`frontend/src/store/listStore.js`) | Keeps [`courseStore.js`](frontend/src/store/courseStore.js) focused on live scheduling; persists under `enrollmate-lists` |
| Matching & Validation | Pure JS utils (`matchListToCourses.js`, `listShare.js`) | Deterministic, unit-testable with `node --input-type=module` |
| Catalog Adapter | `utils/loadCatalogCourses.js` | Loads and normalizes `CSE.json` keeping explicit `code_19` / `code_24` fields (no `aliases` array) without loading student PII |
| Share API | `navigator.clipboard` + optional `navigator.share` fallback | Native 1-click Copy/Share on desktop & mobile |
| UI & Icons | Existing modal/card/chip styles + `lucide-react` | Reuses `.modal-overlay`, `.modal-content`, `.btn-brand`, `--shadow-card` |

> **Security Note:** Never import `frontend/data/students.data.json/2026-Students.json` anywhere in React. Only course catalog data (`CSE.json`) is referenced.

---

## Data Schema

### 1. Saved List Record (`localStorage` key: `enrollmate-lists`)
```js
{
  id: "list_1735780000000_a1b2",
  name: "Morning Plan",
  createdAt: 1735780000000,
  updatedAt: 1735780000000,
  courses: [
    {
      courseCode: "SH1101",                  // primary display key (prefers code_24, falls back to code_19)
      code_19: "19EN101",                    // Regulation 2019 code (nullable)
      code_24: "SH1101",                     // Regulation 2024 code (nullable)
      displayName: "Communicative English",
      credits: 4,                            // optional (0 if unknown manual entry)
      category: "HS",                        // optional null
    }
  ],
  preferences: {
    freeDays: ["Saturday"],                  // ["Monday".."Saturday"]
    freeTimes: ["8-10"],                     // ["8-10"|"10-12"|"1-3"|"3-5"]
    facultyByCourse: {
      SH1101: ["Saravanan"],                 // keyed by courseCode (NOT uniqueId!)
    },
    strictMode: false,
  },
}
```

### 2. Share / Import JSON Payload (`version: 1`)
```json
{
  "app": "EnrollMate",
  "version": 1,
  "list": {
    "name": "Morning Plan",
    "courses": [
      { "courseCode": "SH1101", "code_19": "19EN101", "code_24": "SH1101", "displayName": "Communicative English", "credits": 4, "category": "HS" }
    ],
    "preferences": {
      "freeDays": ["Saturday"],
      "freeTimes": ["8-10"],
      "facultyByCourse": { "SH1101": ["Saravanan"] },
      "strictMode": false
    }
  }
}
```
*Strict validation rules on import:* valid JSON object, size cap (`<= 50 KB`), `version === 1`, non-empty sanitized string `name` (max 60 chars), `courses` array (`1–15` items, whitelisted fields only), `freeDays` restricted to `Mon–Sat`, `freeTimes` restricted to `["8-10","10-12","1-3","3-5"]`, `facultyByCourse` values capped to string arrays. Prototype-pollution keys (`__proto__`, `constructor`, `prototype`) stripped.

### 3. Matcher Output (`utils/matchListToCourses.js`)
```js
{
  matched: [
    {
      listCourse,                            // item from saved list
      matchedCourseName,                     // exact courseName in loaded CAMU data
      matchedVia: "code_24" | "code_19" | "courseCode" | "name",
      facultyMatches: [
        { wanted: "Saravanan", resolved: "Saravanan T" | null } // fuzzy trim/case/substring
      ],
    }
  ],
  missingCourses: [listCourse],              // not offered in pasted CAMU data
  missingFaculty: [                          // prof not teaching this course this sem
    { listCourse, matchedCourseName, wanted: "Dr. Missing", available: ["Prof A", "Prof B"] }
  ],
  hasIssues: boolean,                        // true if any missing course or faculty
}
```

---

## File Structure (Changes Only)

```text
frontend/src/
├── utils/
│   ├── loadCatalogCourses.js            # [NEW] Normalizes CSE.json keeping explicit code_19 & code_24 fields
│   ├── matchListToCourses.js            # [NEW] Fuzzy course (code_24/code_19/name) + faculty matcher
│   └── listShare.js                     # [NEW] serializeList(), shareOrCopyList(), parseImportedList() with strict validation
├── store/
│   ├── listStore.js                     # [NEW] Zustand persist store: savedLists CRUD, editingListId, import/duplicate
│   └── courseStore.js                   # [EDIT] Add hydrateFromList(matchedCourses, preferences) helper
├── Modals/
│   ├── SavedLists.Modal.jsx             # [NEW] List cards (Apply/Edit/Copy/Share/Rename/Duplicate/Delete) + Import JSON tab
│   ├── SaveList.Modal.jsx               # [NEW] Compact name prompt ("Save" / "Update")
│   └── ApplyListReview.Modal.jsx        # [NEW] Minimal resolver when courses or faculty don't match loaded CAMU data
├── components/
│   ├── Header.jsx                       # [EDIT] Add compact `Lists` button (+ count badge) opening SavedLists.Modal
│   └── generator/
│       ├── StepSelectCourses.jsx        # [EDIT] Empty state shows Saved Lists + "+ New List" + catalog tiles; loaded state shows quick-apply strip
│       ├── StepPreferences.jsx          # [EDIT] Add "Save List" button, "Editing: <name>" bar (Update/Save New), & free-text faculty chips when pre-load
│       └── StepResults.jsx              # [EDIT] Add "Save List" button next to Download
└── pages/
    └── HomePage.jsx                     # [EDIT] Mount SavedLists / SaveList / ApplyListReview modals + wire list-editing & apply flow
```

---

## Task Breakdown

> All tasks assigned to `@frontend-specialist` (skills: `clean-code`, `tailwind-patterns`, `frontend-design`, `react-best-practices`, `lint-and-validate`).

| ID | Task | Deps | INPUT → OUTPUT → VERIFY |
| :--- | :--- | :--- | :--- |
| **T1** | Build `utils/loadCatalogCourses.js` | — | Normalize `CSE.json` records into `{ courseCode, code_19, code_24, displayName, credits, category }` (accepting `code_19`/`code_2019` and `code_24`/`code_2024`, keeping explicit regulation fields—no `aliases`) → Verify: Node script confirms normalized codes and zero student data imported. |
| **T2** | Build `utils/matchListToCourses.js` | T1 | Match saved list items against loaded CAMU `courses` by `code_24` → `code_19` → `courseCode` → normalized `displayName`, then fuzzy-match faculty names → Verify: Node assertions cover `code_24` match, `code_19` match (`19EN101` ↔ `SH1101`), name fallback, missing course, partial faculty match (`"Saravanan"` → `"Saravanan T"`), missing faculty. |
| **T3** | Build `utils/listShare.js` | — | Implement `serializeList(list)`, `shareOrCopyList(list)` (`navigator.share` on mobile if supported, else clipboard copy), and `parseImportedList(rawText)` with strict schema/size/value validation → Verify: Node assertions cover valid round-trip, wrong version, oversized string, invalid days/times, duplicate/bad JSON, and stripped unsafe keys. |
| **T4** | Create `store/listStore.js` & add `hydrateFromList` in `courseStore.js` | T2, T3 | Zustand `persist` (`enrollmate-lists`) with `createList`, `updateList`, `renameList`, `duplicateList`, `deleteList`, `importList`, `startEditingList`, `stopEditingList`, plus `courseStore.hydrateFromList()` → Verify: CRUD persists in `localStorage`; editing/renaming doesn't mutate unrelated lists; `eslint` passes. |
| **T5** | Build `SaveList.Modal.jsx` & `SavedLists.Modal.jsx` | T3, T4 | Minimal modals using `.modal-overlay` / `.modal-content` & `design-system.md` tokens. `SavedLists.Modal` shows cards with **Apply**, **Edit**, **Copy JSON**, **Share**, **Duplicate**, **Rename**, **Delete** + **Import JSON** view (textarea + inline error/success) → Verify: create, copy JSON, paste into Import, confirm cloned list appears cleanly. |
| **T6** | Build `ApplyListReview.Modal.jsx` | T2, T4 | Shows *only* unmatched courses (`Skip`) and missing faculty (`Any faculty` or pick available) before committing → Verify: applying a list with 1 missing course & 1 missing prof shows only those 2 items; confirming routes cleanly to Step 2 or Step 3. |
| **T7** | Update `Header.jsx` with `Lists` button (+ badge) | T5 | Add compact `Lists` button (with count when `> 0`) opening `SavedLists.Modal` in both wizard & manual states → Verify: reachable on desktop & mobile, light & dark modes. |
| **T8** | Integrate pre-load editing & quick-apply into `StepSelectCourses.jsx` | T1, T4, T5 | When `courses.length === 0`, show Saved Lists cards + **`+ New List`** + **`Load Data`** (plus tile picker from `loadCatalogCourses()` / manual `+ Add` when creating/editing a list). When `courses.length > 0`, show compact quick-apply pills if lists exist → Verify: create a 3-course list with **no** CAMU data loaded; reload page; confirm list persists. |
| **T9** | Wire `Save List`, `"Editing: <name>"` bar & free-text faculty tags in `StepPreferences.jsx` / `StepResults.jsx` | T4, T5 | Add `Save List` button in both steps. When `editingListId` is set, show compact bar (`Editing: <name>` · `Update` · `Save New` · `Done`), switch faculty selector to add/remove free-text tags when `courses.length === 0`, and reuse existing per-course conflict pills when loaded → Verify: load conflicting CAMU data, apply list, see conflict pills in Step 2, click `Update`, re-apply and verify updated prefs persist. |
| **T10** | Wire all modals & apply router in `HomePage.jsx` | T5–T9 | Centralize `handleApplyList(list)`: run `matchListToCourses()` → if `hasIssues`, open `ApplyListReview.Modal` → else hydrate `courseStore` → run `checkFeasibility()` → jump to Step 3 if `exactPossible`, or Step 2 with `editingListId` if conflicts exist → Verify: all 3 outcomes (clean exact, mismatch, conflict) work end-to-end. |
| **T11** | Phase X: Verification | T1–T10 | Run automated util tests, `eslint`, `npm run build`, and document manual browser checks → Verify: zero lint errors, clean build, all assertions pass. |

### Dependency Flow

```text
T1 (Catalog) ──► T2 (Matcher) ──┐
T3 (Share/JSON) ────────────────┴─► T4 (listStore + hydrate) ─┬─► T5 (Saved/Save Modals) ─┐
                                                              ├─► T6 (Apply Review Modal) ─┼─► T10 (HomePage) ─► T11 (Verify)
                                                              ├─► T7 (Header button) ──────┤
                                                              ├─► T8 (Step 1 integration) ─┤
                                                              └─► T9 (Step 2/3 integration)┘
```

*Parallelizable pairs:* `(T1, T3)` first; `(T5, T6, T7)` once `T4` lands; `(T8, T9)` in parallel after `T5`.

---

## Risks & Edge Cases

| Risk | Mitigation |
| :--- | :--- |
| **Malformed / huge pasted Share JSON** | Strict whitelist validator in `listShare.js` (`<= 50 KB`, `version === 1`, max 15 courses, safe keys only) with inline error text—never throws or writes bad data to `localStorage`. |
| **`navigator.share` unavailable on desktop browsers** | Feature-detect `navigator.share`; transparently fall back to `navigator.clipboard.writeText()` + toast `"JSON copied!"`. |
| **Clipboard API blocked (insecure HTTP)** | Fallback textarea select + `document.execCommand('copy')` error-safe helper or prompt user to copy manually. |
| **Duplicate list names on import** | Auto-append ` (2)`, ` (3)`, etc. (never overwrite an existing saved list). |
| **Course renamed or different regulation code** | Matcher checks `code_24` → `code_19` → `courseCode` → normalized `displayName`; unresolvable items go to `ApplyListReview.Modal` instead of failing silently. |
| **Faculty name partial match (`"Saravanan"` vs `"Saravanan T"`)** | Case-insensitive substring matching; if multiple staff match one tag, include all matching names in ranked order and let user trim in Step 2. |
| **Bundle size from `CSE.json` (`73 KB`)** | Lazy-import `CSE.json` (`await import(...)`) only when user opens pre-load list builder, keeping initial landing/app bundle light. |
| **Mixed PII safety** | Keep `2026-Students.json` strictly untouched and unimported. |

---

## Minimal Copy Standard (Consistent with Phase 1)

- Header button: `Lists` *(with count badge)*
- Modal tabs: `My Lists` | `Import`
- Card actions: `Apply` · `Edit` · `Copy` · `Share` · `Delete` *(icon buttons for Duplicate/Rename)*
- Empty state banner: `No courses loaded` + `New List` / `Load Data`
- Conflict edit bar in Step 2: `Editing: <Name>` · `Update` · `Save New`
- Buttons in Step 2/3: `Save List`
- Toasts: `Saved!`, `Copied JSON!`, `Imported "<Name>"!`, `Applied "<Name>"!`, `Updated "<Name>"!`

---

## Phase X: Final Verification Checklist

- [x] `node --input-type=module` assertions pass for `loadCatalogCourses.js` (`280` CSE courses, explicit `code_19`/`code_24`), `matchListToCourses.js`, and `listShare.js` (including malformed JSON & oversized payload checks)
- [x] `npx eslint` passes with 0 errors/warnings on all 13 new/modified files
- [x] `npm --prefix frontend run build` succeeds cleanly (confirm `CSE.json` lazy-splits into its own chunk)
- [ ] Manual check: create a list **before** loading CAMU data, refresh, confirm persistence
- [ ] Manual check: save a list **after** loading CAMU data from Step 2 and Step 3
- [ ] Manual check: **Copy JSON** → **Import** creates a clean copy; invalid JSON shows inline error
- [ ] Manual check: **Apply** works for all 3 paths (clean exact → Step 3; mismatch → Review modal; conflict → Step 2 conflict pills + `Update`)
- [ ] Manual check: light & dark modes + mobile (`375px`) layout
