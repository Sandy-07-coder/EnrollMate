# Degree Tracker, Auth & Admin — Phase 3 Implementation Plan (MERN)

## Overview

Add optional **Case 0** features on top of the existing frontend-only EnrollMate app (Phases 1 & 2 stay 100% usable without login):

- **Authentication:** Email + password (with email confirmation & password reset) and **Continue with Google** OAuth.
- **Verified Student Mapping:** Register number + lateral entry lookup with confirmation, safe handling for *not found* / *already mapped* cases, and a `Skip for now` option.
- **Credits Manager (`/credits`):** Donut chart, category progress bars (`Completed` + `Planned` + `Remaining`), semester bar chart, and easy **per-semester course editing** (`+ Add` / `Remove`) backed by the department course catalog ([`CSE.json`](frontend/data/courses.data.json/CSE.json)) so manual fixes survive official Excel re-imports.
- **Cloud-Synced Lists:** Merge & sync Phase 2 `savedLists` to MongoDB for signed-in users.
- **Minimal Admin UI (`/admin`):** Approve/reject `missing` and `dispute` mapping requests and check basic stats (`role: "admin"` only).
- **Split Auth Screen (`/auth`):** Desktop left side with feature icons + `/timetable-preview.png` (`frontend/public/timetable-preview.png`); right side with Email/Password + **Continue with Google**.

**Project Type:** `FULL-STACK` (`WEB` React 19/Vite + `BACKEND` Node/Express/MongoDB/Mongoose)

---

## Success Criteria

- Guests can still use `/home` (Phase 1 Generator + Phase 2 `localStorage` lists) with zero signup.
- Email signup sends a real confirmation link; Google OAuth signs in directly and routes unmapped users to onboarding.
- Real student data (`2026-Students.json`) lives **strictly in MongoDB**—removed from `frontend/` and never exposed in client bundles or unauthenticated endpoints.
- Students can add/remove courses per semester from their dept catalog without losing edits when the next official exam-timetable Excel is re-imported.
- Unmapped / disputed register numbers never deadlock users and appear cleanly in `/admin`.
- `/home` ↔ `/credits` switching is 1 click via a single-row header pill (`Enroll | Credits`).
- All new UI strictly follows [`design-system.md`](design-system.md) tokens in light and dark modes.

---

## Tech Stack

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| Frontend | Existing React 19 + Vite 7 + Tailwind v4 + Zustand 5 + `axios` | Already installed; zero rewrite |
| Charts | `recharts` | Clean responsive Donut, Bar, and Tooltip support in React 19 |
| Backend | Node.js (ESM) + Express 5 + Mongoose 8 | Matches MERN decision & JSON document shape |
| Auth & Security | `bcryptjs`, `jsonwebtoken` (HTTP-only cookies), `google-auth-library`, `zod`, `helmet`, `cors`, `express-rate-limit` | Safe defaults, no JWT in `localStorage` |
| Email | `resend` | Reliable confirmation/reset emails without SMTP headaches |
| Database | MongoDB Atlas (M0 free tier) | Matches existing `completed_courses: { sem1: [...] }` shape |

---

## Database Model (MongoDB / Mongoose)

*Confirmed decisions applied:*
- **One `courses` entry per `(dept, course_code)`** (handles dept-specific categories cleanly).
- **`code_19` / `code_24` explicit fields** (no `aliases`).
- **Official `completed_courses` + non-destructive `course_overrides`** so students can fix missing/extra exam-timetable courses easily without being overwritten on re-import.

| Collection | Key Fields | Critical Indexes |
| :--- | :--- | :--- |
| `users` | `email`, `password_hash` (`select: false`), `auth_providers[]`, `google_id`, `email_verified`, `role` (`student`\|`admin`), `register_number`, `entry_type` (`regular`\|`lateral`), `verification_status` (`unmapped`\|`verified`\|`self_reported`\|`pending_review`), `confirmed_at`, `manual_profile` (`dept`, `batch`, `regulation`, `completed_courses`), `course_overrides` (`added: [{ sem, course_code }]`, `removed: [course_code]`) | `email` unique; `google_id` partial unique (string); `register_number` partial unique (string) |
| `auth_tokens` | `user_id`, `type` (`email_verify`\|`password_reset`), `token_hash` (SHA-256), `expires_at`, `used_at` | `{ token_hash, type }` unique; `expires_at` TTL (`0s`) |
| `students` | `register_number`, `student_name`, `college_email?`, `dept`, `batch`, `regulation` (`r19`\|`r24`), `entry_type`, `completed_courses: Map<sem, code[]>`, `imported_at` | `register_number` unique; `{ dept, batch, entry_type }` |
| `courses` | `dept`, `course_code`, `code_19`, `code_24`, `course_name`, `short_name`, `category`, `credits`, `prerequisites[]`, `is_active` | `{ dept, course_code }` unique; `code_19`, `code_24` partial |
| `curriculum_rules` | `dept`, `regulation`, `batch_from`, `entry_type`, `total_required_credits`, `categories: [{ code, label, required_credits }]` | `{ dept, regulation, entry_type, batch_from: -1 }` unique |
| `saved_lists` | `user_id`, `client_id?`, `name`, `courses[]`, `preferences` (`free_days`, `free_times`, `faculty_by_course`, `strict_mode`) | `{ user_id, updated_at: -1 }`; `{ user_id, client_id }` partial unique |
| `mapping_requests` | `user_id`, `register_number`, `entry_type`, `type` (`missing`\|`dispute`), `note`, `status` (`pending`\|`approved`\|`rejected`), `admin_note`, `resolved_by`, `resolved_at` | `{ status, created_at }` |

**Dynamic credit formula (never pre-stored):**
```text
effectiveCompleted(sem) = (official students.completed_courses[sem] ∪ user.course_overrides.added[sem]) \ user.course_overrides.removed
```
Join unique effective codes against `courses` (filtered by student's `dept`, matching `code_24` → `code_19` → `course_code`), then aggregate against the latest matching `curriculum_rules` (`batch_from <= student.batch`, `entry_type`).

---

## REST API Surface (`backend/src/routes/`)

| Group | Method & Path | Purpose |
| :--- | :--- | :--- |
| **Auth** | `POST /api/auth/register` | Create local user + send confirmation email (Resend) |
| | `POST /api/auth/verify-email` | Verify token from email link |
| | `POST /api/auth/resend-verification` | Rate-limited resend |
| | `POST /api/auth/login` | Email + password → HTTP-only JWT cookie |
| | `POST /api/auth/google` | Verify Google ID token (`google-auth-library`) → login/create |
| | `POST /api/auth/logout` | Clear auth cookie |
| | `POST /api/auth/forgot-password` / `POST /api/auth/reset-password` | Hashed TTL reset flow |
| | `GET /api/auth/me` | Return current sanitized user profile |
| **Onboarding** | `POST /api/onboarding/lookup` | Check `register_number` (rate-limited): returns `available` (masked preview), `already_mapped` (masked email hint), or `not_found` |
| | `POST /api/onboarding/confirm` | Bind `register_number` + `entry_type` to `req.user` (prevents duplicates via partial unique index) |
| | `POST /api/onboarding/manual` | Save `dept`, `batch`, `regulation`, `entry_type` as `self_reported` |
| | `POST /api/onboarding/request` | Create `missing` or `dispute` ticket in `mapping_requests` |
| **Credits & Catalog** | `GET /api/credits/summary` | Returns KPIs, per-category `{ completed, required, remaining, courses[] }`, per-semester totals, and `prerequisites` map |
| | `GET /api/courses?dept=CSE` | Public/auth catalog lookup for editing completed courses (no student PII) |
| | `POST /api/credits/courses` | Add a missing course to `course_overrides.added` (or `manual_profile`) |
| | `DELETE /api/credits/courses/:code` | Hide an extra course via `course_overrides.removed` |
| **Lists Sync** | `GET /api/lists`, `POST /api/lists`, `PUT /api/lists/:id`, `DELETE /api/lists/:id` | CRUD for signed-in user's `saved_lists` |
| | `POST /api/lists/sync` | Idempotent bulk upload of `localStorage` lists via `client_id` |
| **Admin** | `GET /api/admin/stats` | Total users, mapped students, pending requests (`requireAdmin`) |
| | `GET /api/admin/requests?status=pending` | Queue of `missing` / `dispute` tickets |
| | `PATCH /api/admin/requests/:id` | Approve (optionally reassign `register_number`) or reject with `admin_note` |

---

## File Structure (New & Modified)

```text
backend/                                      # [NEW] Express + Mongoose API
├── package.json
├── .env.example                              # MONGO_URI, JWT_SECRET, GOOGLE_CLIENT_ID, RESEND_API_KEY, CLIENT_URL
├── scripts/
│   ├── importCourses.js                      # [NEW] Upsert CSE.json -> courses (dept: "CSE")
│   ├── importStudents.js                     # [NEW] Idempotent upsert of student JSON/Excel -> students
│   └── seedRules.js                          # [NEW] Seed curriculum_rules (regular & lateral)
└── src/
    ├── server.js                             # Express bootstrap, helmet, cors, cookies, rate limits, error handler
    ├── config/db.js                          # Mongoose connection
    ├── models/                               # User, AuthToken, Student, Course, CurriculumRule, SavedList, MappingRequest
    ├── middleware/                           # requireAuth, requireAdmin, validate(zodSchema)
    ├── utils/                                # jwt.js, email.js (Resend), creditsCalculator.js, mask.js
    └── routes/                               # auth, onboarding, credits, courses, lists, admin

frontend/src/
├── api/client.js                             # [NEW] axios instance (baseURL = VITE_API_URL, withCredentials: true)
├── store/
│   ├── authStore.js                          # [NEW] user, loading, fetchMe, login, register, googleLogin, logout
│   ├── creditsStore.js                       # [NEW] summary, deptCatalog, addCourse, removeCourse, fetchSummary
│   └── listStore.js                          # [EDIT] Optional cloud sync helpers when user is signed in
├── pages/
│   ├── AuthPage.jsx                          # [NEW] Split screen: left = icons + /timetable-preview.png; right = Email/Pass + Google
│   ├── VerifyEmailPage.jsx                   # [NEW] Consumes ?token=... confirmation link
│   ├── ResetPasswordPage.jsx                 # [NEW] Consumes reset token
│   ├── CreditsPage.jsx                       # [NEW] KPIs, Donut, Category Progress Bars, Sem Bar Chart, Edit Completed Drawer
│   └── AdminPage.jsx                         # [NEW] Minimal admin queue (stats + approve/reject mapping requests)
├── Modals/
│   ├── Onboarding.Modal.jsx                  # [NEW] Register No + Lateral Entry + Confirm / Not Found / Already Mapped / Skip
│   └── EditCompletedCourses.Modal.jsx        # [NEW] Add/remove per-sem courses using dept catalog
├── components/
│   ├── Header.jsx                            # [EDIT] Add `Enroll | Credits` pill switcher + Sign In / Avatar menu
│   └── generator/StepSelectCourses.jsx       # [EDIT] Optional category filter chips (`OE -3 cr`) + live planned credits + prereq badges
└── App.jsx                                   # [EDIT] Routes: /auth, /verify-email, /reset-password, /credits, /admin + init auth
```

---

## Auth Screen Layout (`/auth`)

- **Desktop (`lg:` — 2-column split, `min-h-screen`):**
  - **Left panel** (`bg-[var(--bg-off)]`, hidden `< lg`):
    - EnrollMate logo + short headline (`"Plan smarter. Track every credit."`)
    - 3 concise icon feature rows (`lucide-react`: `CalendarDays`, `PieChart`, `Bookmark`)
    - Framed `/timetable-preview.png` (`frontend/public/timetable-preview.png`, same image bundled to `dist/timetable-preview.png`) using `rounded-2xl`, `bg-[var(--bg-white)]`, `--shadow-modal`
  - **Right panel** (`bg-[var(--bg-white)]`, centered `max-w-sm`):
    - `Sign In` | `Sign Up` segmented toggle
    - Email + Password inputs (`.input-modern`) + Forgot password link
    - Primary `.btn-brand` submit CTA
    - Hairline divider (`or`)
    - **`Continue with Google`** button (reuses clean white card border/shadow)
    - Quiet link back to guest mode (`Continue without account → /home`)
- **Mobile (`< lg`):** Centered single-column form with logo header (left visual hidden).

---

## Task Breakdown (Sub-Phases)

> Agents: `@backend-specialist` (T1–T6), `@frontend-specialist` (T7–T12), `@security-auditor` (T13).

| ID | Task | Deps | Sub-Phase | INPUT → OUTPUT → VERIFY |
| :--- | :--- | :--- | :--- | :--- |
| **T1** | Scaffold `backend/` + Mongoose models + indexes | — | 3A | Express 5 ESM setup, `db.js`, 7 models with partial unique & TTL indexes → Verify: server connects to MongoDB & indexes build cleanly. |
| **T2** | Build ETL scripts (`importCourses.js`, `importStudents.js`, `seedRules.js`) | T1 | 3A | Import `CSE.json` (`dept: "CSE"`) + student data + regular/lateral thresholds; remove `2026-Students.json` from `frontend/` (keep gitignored backup) → Verify: re-running scripts is idempotent (0 duplicates). |
| **T3** | Build Auth API + Resend email + Google OAuth | T1 | 3A | Register, email verify, login, Google ID token verify, forgot/reset password, logout, `/me` with HTTP-only cookies & rate limiting → Verify: curl/Postman full auth flow passes. |
| **T4** | Build Onboarding + Admin API | T1, T3 | 3B | `/onboarding/{lookup,confirm,manual,request}` (masked responses!) + `/admin/{stats,requests}` protected by `requireAdmin` → Verify: duplicate reg-no returns `409` with masked hint; non-admin gets `403`. |
| **T5** | Build Credits Calculator + Override API | T1, T2, T3 | 3B | `creditsCalculator.js` merging official + `course_overrides`, joining `(dept, code_24/code_19)` + `curriculum_rules` → Verify: unit test confirms adding/removing a course updates category & sem totals without mutating `students`. |
| **T6** | Build Cloud `saved_lists` API + idempotent sync | T1, T3 | 3B | CRUD + `POST /api/lists/sync` keyed by `client_id` → Verify: syncing same local list twice creates 1 DB doc. |
| **T7** | Build `AuthPage.jsx` (split screen) + `VerifyEmailPage` + `ResetPasswordPage` + `authStore.js` | T3 | 3C | Desktop left icons + `/timetable-preview.png`, right Email/Password + Google OAuth; axios client with cookies → Verify: desktop (`1280px`) & mobile (`375px`), light & dark modes. |
| **T8** | Build `Onboarding.Modal.jsx` + Header `Enroll \| Credits` switcher & Avatar menu | T4, T7 | 3C | Register no + lateral checkbox + masked confirm + Not Found / Already Mapped / Skip flows; single-row header switcher → Verify: all 3 onboarding branches navigate cleanly. |
| **T9** | Build `CreditsPage.jsx` + `EditCompletedCourses.Modal.jsx` (`recharts`) | T5, T7 | 3D | 4 KPIs, Donut chart, horizontal stacked category bars (`completed + planned + remaining`), semester bar chart, per-sem add/remove courses from dept catalog → Verify: adding/removing a course refreshes all charts immediately. |
| **T10** | Build minimal `AdminPage.jsx` | T4, T7 | 3D | Stats cards + pending/resolved tabs + Approve/Reject/Note actions for `missing` & `dispute` tickets → Verify: non-admin redirected; approving a request updates DB. |
| **T11** | Wire Phase 1 × Phase 3 crossover in `StepSelectCourses.jsx` & Phase 2 cloud sync prompt | T6, T9 | 3D | Category filter chips (`OE -3 cr`), live planned credit counter, prerequisite warning badges, one-time local → cloud list sync prompt → Verify: clicking `Plan OE courses →` from `/credits` opens Step 1 pre-filtered to `OE`. |
| **T12** | Phase X: End-to-End Verification & Security Audit | T1–T11 | 3X | Rate-limit, IDOR, cookie flags, XSS/Zod checks, ESLint, frontend build, smoke tests → Verify: all Phase X items pass. |

---

## Risks & Mitigations

| Risk | Mitigation |
| :--- | :--- |
| **PII leak via `/onboarding/lookup`** | Require auth, rate-limit (e.g. 10 req/15m), return masked name/email only until confirmed/verified. |
| **Excel re-import overwrites student fixes** | Store official exam-timetable data in `students` and student edits in `users.course_overrides`. |
| **Same code differs in category by dept** | Key `courses` uniquely on `(dept, course_code)`. |
| **Cold start on free backend host** | Show fast non-blocking guest `/home` immediately; never block initial render waiting on `/api/auth/me`. |
| **Real student JSON accidentally committed** | Move `2026-Students.json` outside `frontend/` and add to `.gitignore` before committing Phase 3. |

---

## Needed From You Before Coding `3A`
- The **category threshold table/image** (regular vs. lateral entry required credits per category for `CSE`) to populate `backend/scripts/seedRules.js`.
- Confirmation to install backend packages inside a new `backend/` folder (`recharts` + `@react-oauth/google` in `frontend/`).

---

## Phase X: Final Verification Checklist

- [x] `frontend/data/students.data.json/` added to root `.gitignore` (file preserved locally — move outside `frontend/` after running `importStudents.js`)
- [x] `creditsCalculator.js` & `mask.js` unit tests pass (regular vs. lateral, `code_19` & `code_24`, overrides add/remove, deduplication)
- [x] All backend JS files pass `node --check` syntax verification
- [x] Frontend `eslint` passes with 0 errors/warnings on all 14 new/modified files
- [x] `npm --prefix frontend run build` succeeds cleanly (zero new frontend dependencies required)
- [ ] Configure `backend/.env` (`MONGO_URI`, `JWT_SECRET`, `GOOGLE_CLIENT_ID`, `RESEND_API_KEY`), run `npm install` inside `backend/`, and replace placeholder thresholds in `backend/scripts/seedRules.js`
- [ ] Run ETL scripts: `npm run import:courses`, `npm run import:students`, `npm run seed:rules`
- [ ] End-to-end live check: email signup/verify, Google OAuth, split `/auth` screen, onboarding flows, `/credits` charts & edits, `Enroll | Credits` crossover, and `/admin` approve/reject
