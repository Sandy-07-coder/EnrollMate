# EnrollMate

A free, open-source semester planner for **Saveetha Engineering College** students. Track your degree credits, save course lists ahead of time, and build a conflict-free timetable in minutes.

---

## What You Can Do

- **Sign in with Google** — Link your register number once to load your student profile.
- **Track Degree Credits** — Verify completed semesters and see progress by category (`HS`, `BS`, `ES`, `PC`, `PE`, `OE`, `EEC`, `MC`) with charts.
- **Save Course Lists** — Plan courses, free days, and faculty preferences before enrollment opens. Reuse or share lists as JSON in one click.
- **Build Conflict-Free Timetables** — Paste your CAMU enrollment page text, lock subjects, set free-day/time rules, and switch between generated timetable options.
- **Search & Filter Manually** — Switch to manual mode anytime to browse sections by day, time, or instructor.
- **Export as PDF** — Download your final timetable cleanly as a PDF.
- **Dark Mode & Mobile Ready** — Works smoothly on phones and laptops, with light/dark themes.

---

## Tech Stack

| Part | Tools |
|------|-------|
| **Frontend** | React 19, Vite 7, Tailwind CSS 4, Zustand, Framer Motion, Lucide Icons, Vercel Analytics |
| **Backend** | Node.js, Express 5, MongoDB (Mongoose), Google OAuth, JWT Cookies, Zod |
| **PDF Export** | jsPDF + html2canvas |

---

## Project Structure

```text
EnrollMate/
├── frontend/              # React + Vite web app
│   ├── public/            # Logo & preview screenshots
│   └── src/
│       ├── pages/         # Landing, Coming Soon, Auth, Credits, Home, Admin
│       ├── components/    # Header, Timetable, 3-step Generator
│       ├── Modals/        # Paste Data, Filter, Saved Lists, Credits, PDF
│       ├── store/         # Zustand state (auth, courses, lists, credits, theme)
│       └── utils/         # CAMU parser, timetable solver, list sharing
├── backend/               # Express + MongoDB API
│   ├── data/              # Curriculum credit rules
│   ├── scripts/           # Safe import / seed / delete scripts
│   └── src/
│       ├── models/        # User, Student, Course, CurriculumRule, SavedList, MappingRequest
│       ├── routes/        # auth, onboarding, credits, courses, lists, admin
│       └── utils/         # JWT, credit calculator, privacy masks
├── design-system.md       # UI colors, typography, spacing rules
└── .agent/skills/         # AI agent guides (includes enrollmate-context/SKILL.md)
```

---

## Quick Start (Local Setup)

### 1. Prerequisites
- **Node.js 18+** (20 recommended)
- **MongoDB** (local or MongoDB Atlas free cluster)
- **Google OAuth Web Client ID** (from Google Cloud Console)

### 2. Run the Backend
```bash
cd backend
npm install
cp .env.example .env
# Fill in MONGO_URI, JWT_SECRET, GOOGLE_CLIENT_ID, CLIENT_URL
npm run dev
```
API starts at `http://localhost:5000`.

### 3. Run the Frontend
```bash
cd frontend
npm install
cp .env.example .env
# Fill in VITE_API_URL and VITE_GOOGLE_CLIENT_ID
npm run dev
```
App opens at `http://localhost:5173`.

---

## Environment Flags

### Coming Soon Mode (Optional)
Hide the full app behind a waiting page while testing privately via `/bypass`:

- **`backend/.env`**:
  ```env
  COMING_SOON=true
  PREVIEW_ALLOWLIST=your-email@gmail.com
  ```
- **`frontend/.env`**:
  ```env
  VITE_COMING_SOON=true
  VITE_LAUNCH_DATE=2027-01-10T09:00:00+05:30   # optional countdown
  VITE_YOUTUBE_URL=                            # optional demo button
  ```

On launch day, set both flags to `false` and redeploy.

---

## Common Scripts

**Frontend** (run inside `frontend/`):
- `npm run dev` — Start dev server
- `npm run build` — Build for production
- `npm run lint` — Check code with ESLint

**Backend** (run inside `backend/`):
- `npm run dev` — Start API with auto-reload
- `npm start` — Run production API
- `npm run seed:rules` — Import credit threshold rules (asks for `yes` before writing)
- `npm run import:courses` — Import course catalogs (asks for `yes`)
- `npm run import:students` — Import student JSON data (asks for `yes`)
- `npm run delete:students` — Safely remove student records (asks for `yes`)

---

## How to Use

1. **Sign In** — Open the app, click **Get Started**, enter your Register Number, and sign in with Google.
2. **Confirm Credits** — Review your past semesters and edit any missing or extra courses.
3. **Save a List (Optional)** — Open **Lists** to prepare courses, free days, and faculty picks before enrollment.
4. **Load CAMU Data** — Copy your CAMU Full Registration page (`Ctrl+A` → `Ctrl+C`) and paste it into **Paste Course Data**.
5. **Generate & Export** — Pick a conflict-free timetable option and click **Download PDF**.

---

## Contribute

First time contributing? Read the short step-by-step guide in **[CONTRIBUTING.md](CONTRIBUTING.md)** — help is welcome in **Design**, **Code**, **Features**, and **Course Data**!

Open an issue or pick a task on [GitHub Issues](https://github.com/Sandy-07-Coder/EnrollMate/issues).

---

## Credits

- **Concept:** Prakathiswararn
- **Built by:** Santhosh Sandy, Bala Saravanan K
- **Via:** Tech Society, Saveetha Engineering College

## License

Licensed under the [MIT License](LICENSE).

> **Note:** EnrollMate is a student-built planning tool and is not officially affiliated with Saveetha Engineering College or CAMU. Always complete final registration on the official portal.
