---
name: enrollmate-context
description: Codebase architecture, domain business logic, API endpoints, data schemas, and critical constraints for EnrollMate (Saveetha Engineering College MERN planner). Read before making feature, auth, credits, parser, timetable, or ETL changes.
---

# EnrollMate — Codebase & Business Logic Context

EnrollMate is a full-stack **MERN** web app for Saveetha Engineering College students:
1. **Credits Tracker** (`/credits`) — Google OAuth + Register Number linking + semester-by-semester verification + category-wise degree credit dashboard.
2. **Saved Lists** (Modal + backend sync) — Reusable pre-enrollment plans (courses + free-day/time/faculty rules) with 1-click Apply and JSON Copy/Share/Import.
3. **Timetable Generator** (`/home`) — 3-step guided wizard (`Courses` → `Preferences` → `Results`) powered by an MRV backtracking CSP solver, plus manual search/filter mode and PDF export.
4. **Coming Soon Mode** (`/` + `/bypass`) — Env-flagged waiting page unlocked only for allowlisted Google emails.

---

## 1. Repository Map

| Path | Responsibility |
|---|---|
| `frontend/` | React 19 + Vite 7 + Tailwind CSS v4 + Zustand 5 SPA (`@vercel/analytics/react` in `src/main.jsx`) |
| `backend/` | Express 5 + Mongoose 8 + Zod + JWT HTTP-only cookies + `google-auth-library` |
| `design-system.md` | Authoritative UI tokens (`--bg-*`, `--text-*`, `--color-brand`, `--shadow-*`, `Be Vietnam Pro`, `lucide-react`) |
| `frontend/data/courses.data.json/*.json` | Department course catalogs (`CSE`, `IT`, `AIML`, `AIDS`, `CYBER`, `IOT`) |
| `frontend/data/students.data.json/` | **Gitignored PII** — never import into `frontend/src/` and never print real student records |
| `backend/data/curriculum_rules/all-departments.json` | Minimum credit thresholds per `(dept, regulation, entry_type)` |

### Key Frontend Files
- **Routing & Auth Gate:** `src/App.jsx` (`RequireAuth`, `BypassRoute`, `RootRoute`), `src/api/client.js` (`axios` with `withCredentials: true`).
- **Pages:** `LandingPage.jsx`, `ComingSoonPage.jsx`, `AuthPage.jsx`, `CreditsPage.jsx`, `HomePage.jsx`, `AdminPage.jsx`.
- **Stores (`src/store/`):** `authStore.js`, `courseStore.js` (default `mode: "wizard"`), `listStore.js` (`localStorage` key `enrollmate-lists`), `creditsStore.js`, `themeStore.js` (`enrollmate-theme`).
- **Generator (`src/components/generator/`):** `StepSelectCourses.jsx`, `StepPreferences.jsx`, `StepResults.jsx`.
- **Core Utils (`src/utils/`):**
  - `parseRawCourseData.js` — parses copied CAMU Full Registration text into course section objects.
  - `generateTimetables.js` — MRV backtracking CSP solver + joint cross-subject conflict detection + per-course `conflictReasons`.
  - `loadCatalogCourses.js` — normalizes dept course JSONs (explicit `code_19`/`code_24`, ignores `"NA"`/`"N/A"`/`"-"`).
  - `matchListToCourses.js` — matches saved list items against loaded CAMU courses: `code_24` → `code_19` → `courseCode` → `displayName` + fuzzy faculty match.
  - `listShare.js` — `version: 1` JSON serialize / copy / share / strict import validation.
  - `timeSlots.js`, `hasConflict.js`, `hasSameSubject.js`, `findConfictingCourse.js`, `filterByFreeDaysAndTimes.js`, `filterByNotConflict.js`, `findSubjectDetails.js`.

### Key Backend Files
- **Entry:** `src/server.js` (Helmet, CORS w/ credentials, `cookie-parser`, rate limiters on `/api/auth` and `/api/onboarding`).
- **Models (`src/models/`):**
  - `User.js` — Google-only (`email`, `google_id`, `role`, partial unique `register_number`, `verification_status`, `entry_type`, `confirmed_semesters`, `credits_confirmed_at`, `course_overrides`, `manual_profile`).
  - `Student.js` — imported student record (`register_number`, `student_name`, `dept`, `batch` = **admission year**, `batch_group` = `1 | 2` SBC/FC track, `entry_type`, `regulation`, `completed_courses`).
  - `Course.js` — unique index `{ dept, course_code }`, explicit `code_19` / `code_24` (NO `aliases`).
  - `CurriculumRule.js` — category minimum credit thresholds per `(dept, regulation, entry_type)`.
  - `SavedList.js` — cloud-synced user saved lists.
  - `MappingRequest.js` — admin review queue for `missing` or `dispute` register numbers.
- **Utils:** `src/utils/jwt.js`, `src/utils/mask.js` (`maskEmail`, `maskName`, `computeAcademicYear`, `sanitizeUser`), `src/utils/creditsCalculator.js`.
- **Middleware:** `src/middleware/auth.js` (`requireAuth`, `requireAdmin`), `src/middleware/validate.js` (Zod).
- **ETL Scripts (`backend/scripts/`):** All write/delete scripts use `confirmPrompt.js` to print a diff and require typing `yes`:
  - `importCourses.js` (`npm run import:courses`)
  - `importStudents.js` (`npm run import:students`)
  - `deleteStudents.js` (`npm run delete:students`)
  - `seedRules.js` (`npm run seed:rules`)

---

## 2. Backend API Surface

| Prefix | Endpoints | Notes |
|---|---|---|
| `/api/health` | `GET /` | Health check |
| `/api/auth` | `POST /google`, `POST /logout`, `GET /me` | Google GIS ID token → HTTP-only JWT cookie; enforces `COMING_SOON` + `PREVIEW_ALLOWLIST` |
| `/api/onboarding` | `POST /lookup`, `POST /confirm`, `POST /manual`, `POST /request` | Register number preview, linking, manual fallback, admin dispute/missing request |
| `/api/credits` | `GET /summary`, `POST /courses`, `DELETE /courses/:code`, `POST /confirm-semester` | Category totals, `course_overrides`, semester confirmation |
| `/api/courses` | `GET /` | Dept catalog lookup |
| `/api/lists` | `GET /`, `POST /`, `PUT /:id`, `DELETE /:id`, `POST /sync` | Saved Lists CRUD & sync |
| `/api/admin` | `GET /stats`, `GET /requests`, `PATCH /requests/:id` | Admin queue (`requireAdmin`) |

---

## 3. Core Business Logic Rules (Do NOT Violate)

1. **Authentication is Google-only & mandatory for the app:**
   - No password login/signup anywhere in the app.
   - `<RequireAuth>` gates `/home`, `/credits`, and `/admin`.
   - Unauthenticated users redirect to `/auth` (or `/` when `VITE_COMING_SOON=true`), preserving `location.state.from`.
2. **Coming Soon & `/bypass` (never hardcode credentials in frontend):**
   - Controlled solely by `COMING_SOON` + `PREVIEW_ALLOWLIST` in `backend/.env` and `VITE_COMING_SOON` in `frontend/.env`.
   - `/bypass` renders Google Sign-In (`isPreviewBypass`); backend rejects non-allowlisted accounts with `403` on both `POST /api/auth/google` and `GET /api/auth/me`.
3. **Explicit regulation codes — no `aliases`:**
   - Always use explicit `code_19` and `code_24` fields on courses and saved lists.
   - `cleanCode()` treats `"NA"`, `"N/A"`, and `"-"` as `null`.
4. **Student `batch` vs `batch_group`:**
   - In MongoDB `Student`: `batch` is the **admission year** (e.g., `2025`, `2026`); `batch_group` is `1` or `2` (SBC/FC track).
   - `computeAcademicYear(batch, entryType)` adds `+1` for `lateral` entry (e.g., 2nd-year lateral joining in 2026 → `admission_year: 2026` + `entry_type: "lateral"` → Year II).
5. **Credits calculation:**
   - Keeps one `Course` entry per `(dept, course_code)` so dept-specific categories work cleanly.
   - Deduplicates completed courses, merges `course_overrides` (added/removed), and tracks `confirmed_semesters` vs `pending_semesters`.
6. **Timetable slots & CAMU parser:**
   - Valid days: `Monday`–`Saturday`.
   - Valid times: `8-9`, `9-10`, `10-11`, `11-12`, `1-2`, `2-3`, `3-4`, `4-5`, `8-10`, `10-12`, `1-3`, `3-5`.
   - Pre-enlistment placeholder text (after `17:00`, 1-minute windows like `23:44 - 23:45`, dept names as staff) is intentionally rejected by `parseRawCourseData.js`.
7. **Interactive ETL scripts:**
   - Keep `confirmPrompt.js` diff + `yes` confirmation in all import/seed/delete scripts.

---

## 4. Frontend Styling & Tooling Gotchas

- **Tailwind CSS v4:** `@custom-variant dark (&:where(.dark, .dark *));` is required for `.dark` class toggling. Custom component classes (e.g., `.input-modern`) must live inside `@layer components` so utility classes (`pl-10`, `pr-10`) are not overridden.
- **Design tokens:** Always read and follow `design-system.md` (CSS variables only, light + dark support, no purple/violet, no inline `onFocus`/`onBlur` shadow mutation).
- **ESLint:** Run from `frontend/` (`cd frontend && npx eslint <files> && npm run build`). Note that `LandingPage.jsx` has a known pre-existing `no-unused-vars` false positive on `motion` (used via `<motion.div>`).
- **Backend syntax check:** `node --check <file>` for quick verification.

---

## 5. Privacy, Security & Open Items

- **Never** print secret values from `.env`, commit `.env` files, print student PII from `students.data.json`, or put credentials in frontend bundles.
- **Open items to keep in mind before large campus rollout:**
  - Align cyber security dept code (`"CSE(CS)"` in student JSONs vs `"CYB"` in `all-departments.json` vs `CYBER.json`).
  - Shared campus Wi-Fi NAT: `authLimiter` (30/15m) and `lookupLimiter` (15/15m) in `backend/src/server.js` are IP-based; add `trust proxy` and per-user keying for `/onboarding`.
