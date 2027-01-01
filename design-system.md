# EnrollMate Design System

> Extracted directly from the existing frontend codebase (`frontend/src/index.css`, `frontend/index.html`, `frontend/src/store/themeStore.js`, pages, components, modals, and toasts).
> **Stack:** React 19 · Vite 7 · Tailwind CSS v4 (`@tailwindcss/vite` `4.1.16`, no `tailwind.config.*`) · Framer Motion 12 · Zustand 5 · `lucide-react` + `react-icons/fa` · `react-hot-toast` · `@radix-ui/react-checkbox`
> **Design Theme:** EnrollMate Design System v3 — *Cal.com-Inspired · Monochrome Confidence* (light default, class-based `.dark` toggle persisted in `localStorage` key `enrollmate-theme`)

---

## 1. Color Palette

All design tokens live in [`frontend/src/index.css`](frontend/src/index.css) under `:root` (light) and `.dark` (dark). Theme switching is managed by [`frontend/src/store/themeStore.js`](frontend/src/store/themeStore.js).

### Brand & Accent

| Role | CSS Variable | Light Hex | Light HSL | Dark Hex | Typical Tailwind Usage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Primary Brand | `--color-brand` | `#2563eb` | `hsl(221, 83%, 53%)` | *(unchanged)* | `.btn-brand`, `style={{ backgroundColor: "var(--color-brand)" }}`, `bg-[#2563eb]` |
| Brand Hover | `--color-brand-hover` | `#1d4ed8` | `hsl(224, 76%, 48%)` | *(unchanged)* | `.btn-brand:hover` |
| Brand Subtle | `--color-brand-subtle` | `#eff6ff` | `hsl(214, 100%, 97%)` | *(unchanged)* | `focus:shadow-[0_0_0_2px_var(--color-brand-subtle)]` |
| Link / Info Blue | `--color-link` | `#0099ff` | `hsl(204, 100%, 50%)` | *(unchanged)* | `.link-clean`, `.gradient-text-blue` |
| Ping Dot (one-off) | — | `#3b82f6` | `hsl(217, 91%, 60%)` | — | `bg-[#3b82f6]` (`Header.jsx`) |

### Background & Surface

| Role | CSS Variable | Light Hex | Light HSL | Dark Hex | Dark HSL | Typical Tailwind Usage |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Primary Surface | `--bg-white` | `#ffffff` | `hsl(0, 0%, 100%)` | `#111111` | `hsl(0, 0%, 7%)` | `bg-[var(--bg-white)]`, `.clean-card`, `.modal-content` |
| Page Canvas / Off | `--bg-off` | `#fafafa` | `hsl(0, 0%, 98%)` | `#18181b` | `hsl(240, 6%, 10%)` | `bg-[var(--bg-off)]` (`HomePage`, table headers, modal footers) |
| Subtle Surface / Input | `--bg-subtle` | `#f5f5f5` | `hsl(0, 0%, 96%)` | `#27272a` | `hsl(240, 4%, 16%)` | `bg-[var(--bg-subtle)]` (search bar, credit pills, filter guide) |
| Modal Overlay | — | `rgba(17, 17, 17, 0.5)` | — | *(unchanged)* | — | `.modal-overlay` + `backdrop-filter: blur(4px)` |

### Text & Neutral

| Role | CSS Variable | Light Hex | Light HSL | Dark Hex | Dark HSL | Typical Tailwind Usage |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Strongest Text / Pill Bg | `--text-midnight` | `#111111` | `hsl(0, 0%, 7%)` | `#ffffff` | `hsl(0, 0%, 100%)` | `text-[var(--text-midnight)]`, `bg-[var(--text-midnight)]` |
| Primary Text / CTA Bg | `--text-charcoal` | `#242424` | `hsl(0, 0%, 14%)` | `#f4f4f5` | `hsl(240, 5%, 96%)` | `text-[var(--text-charcoal)]`, `::selection`, `:focus-visible` |
| Secondary Text | `--text-mid` | `#898989` | `hsl(0, 0%, 54%)` | `#a1a1aa` | `hsl(240, 5%, 65%)` | `text-[var(--text-mid)]` |
| Muted / Placeholder | `--text-subtle` | `#b0b0b0` | `hsl(0, 0%, 69%)` | `#71717a` | `hsl(240, 4%, 46%)` | `text-[var(--text-subtle)]`, `placeholder-[var(--text-subtle)]` |
| Scrollbar Thumb | — | `#d4d4d4` | `hsl(0, 0%, 83%)` | *(no dark token)* | — | `::-webkit-scrollbar-thumb`, `scrollbar-color` |
| Scrollbar Thumb Hover | — | `#a3a3a3` | `hsl(0, 0%, 64%)` | *(no dark token)* | — | `::-webkit-scrollbar-thumb:hover` |

### Borders & Hairlines

No dedicated `--border-*` CSS variables exist. Borders use inline RGBA arbitrary values or `--shadow-ring`:

| Role | Light Value | Dark Class (intended) | Where Used |
| :--- | :--- | :--- | :--- |
| Strong Hairline | `rgba(34, 42, 53, 0.08)` | `dark:border-white/10` | Table headers, pills, dividers, Filter Guide |
| Default Hairline | `rgba(34, 42, 53, 0.06)` | `dark:border-white/10` | Card/modal headers & footers, Footer top, search items |
| Faint Hairline | `rgba(34, 42, 53, 0.04)` | `dark:border-white/5` | Timetable row dividers, selected course list items |
| Kbd Ring | `ring-black/5` | `dark:ring-white/10` | `<kbd>` badges in `PasteDataModal.jsx` |
| Footer CTA Ghost Btn | `rgba(255, 255, 255, 0.12)` (hover `0.25`) | — | "Star on GitHub" button in `LandingPage.jsx` |

### Semantic Colors

| Role | CSS Variable | Hex | HSL | Soft Token | Soft Hex | Soft HSL |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Success | `--color-success` | `#16a34a` | `hsl(142, 76%, 36%)` | `--color-success-soft` | `#f0fdf4` | `hsl(138, 76%, 97%)` |
| Warning | `--color-warning` | `#d97706` | `hsl(32, 95%, 44%)` | `--color-warning-soft` | `#fffbeb` | `hsl(48, 100%, 96%)` |
| Danger / Error | `--color-danger` | `#dc2626` | `hsl(0, 72%, 51%)` | `--color-danger-soft` | `#fef2f2` | `hsl(0, 86%, 97%)` |

*Tailwind semantic classes also used directly:* `bg-red-500`, `text-red-500`, `bg-red-500/5`, `bg-red-500/10`, `border-red-500/10`, `border-red-500/20`, `hover:text-[#ef4444]`, `bg-green-500`, `bg-green-500/10`, `text-green-500`, `bg-yellow-500`, `bg-orange-500`.

### Timetable Course Block Palette (`frontend/src/components/TimeTable.jsx`)

Assigned deterministically by sorted `uniqueId` index (`idx % 10`), all with white text (`text-white` / `text-white/70`):

`var(--color-brand)` (`#2563eb`) · `#0099ff` (`hsl(204, 100%, 50%)`) · `#16a34a` (`hsl(142, 76%, 36%)`) · `#d97706` (`hsl(32, 95%, 44%)`) · `#dc2626` (`hsl(0, 72%, 51%)`) · `#0891b2` (`hsl(192, 91%, 36%)`) · `#7c3aed` (`hsl(262, 83%, 58%)`) · `#0d9488` (`hsl(175, 84%, 32%)`) · `#be185d` (`hsl(335, 78%, 42%)`) · `#ea580c` (`hsl(21, 90%, 48%)`)

### PDF Export Theme (`frontend/src/libs/downloadPDF.js`)

Separate hardcoded GitHub-dark terminal palette used only inside the exported PDF HTML template:

| Element | Hex | HSL |
| :--- | :--- | :--- |
| Background / Surface / Hover | `#0d1117` / `#21262d` / `#161b22` | `hsl(216, 28%, 7%)` / `hsl(215, 15%, 15%)` / `hsl(215, 21%, 11%)` |
| Border / Muted / Footer Text | `#30363d` / `#8b949e` / `#484f58` | `hsl(212, 12%, 21%)` / `hsl(212, 9%, 58%)` / `hsl(214, 10%, 31%)` |
| Body / Heading / Staff / Credits | `#c9d1d9` / `#58a6ff` / `#a5d6ff` / `#d2a8ff` | `hsl(210, 17%, 82%)` / `hsl(212, 100%, 67%)` / `hsl(207, 100%, 82%)` / `hsl(269, 100%, 83%)` |
| Code Pill / Status Accent | `#7ee787` / `#ff7b72` | `hsl(125, 69%, 70%)` / `hsl(4, 100%, 72%)` |

---

## 2. Typography

### Font Families

| Role | Family / Stack | Source |
| :--- | :--- | :--- |
| Display (`.font-display`) | `'Be Vietnam Pro', -apple-system, system-ui, sans-serif` | Google Fonts (`frontend/index.html`, weights `300–800`) |
| Body (`body`) | `'Be Vietnam Pro', -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif` | Google Fonts (`frontend/index.html`, weights `300–800`) |
| Monospace (`font-mono`) | Tailwind v4 default monospace stack | Course codes/IDs, `<kbd>`, paste `<textarea>`, time chips, PDF filename preview |
| PDF Export | `'Fira Code', 'Courier New', monospace` | Inline `<style>` in `libs/downloadPDF.js` |

### Font Weights in Active Use

- `font-normal` (400) — subtle result counts
- `font-medium` (500) — body labels, nav links, secondary buttons, badges, overlines, placeholders
- `font-semibold` (600) — CTAs, table headers, search titles, timetable course labels, stat numbers
- `font-bold` (700) — display headings, modal titles, card titles, course code pills, credit pills
- *(Weights `300` and `800` are loaded via Google Fonts but unused; `font-black` appears only in unused `FeatureCard3D.jsx`.)*

### Type Scale (Actual Usage)

| Element | Class / Size | Weight | Line-Height | Letter-Spacing | Example Locations |
| :--- | :--- | :--- | :--- | :--- | :--- |
| H1 (Hero) | `text-[clamp(40px,7vw,72px)]` | 700 | `1.05` | `-0.03em` | `LandingPage.jsx` |
| Step Numeral | `text-[56px] sm:text-[64px]` | 700 | `1` (`leading-none`) | default | `LandingPage.jsx` |
| H2 (Landing Section) | `text-[clamp(28px,4vw,48px)]` | 700 | `1.10` | `-0.02em` | `LandingPage.jsx` |
| H2 (Landing Footer CTA) | `text-[clamp(28px,5vw,48px)]` | 700 | `1.10` | `-0.02em` | `LandingPage.jsx` |
| H2 (App Section) | `text-[18px] sm:text-[20px]` | 700 | default | `tracking-tight` | `TimeTable.jsx` ("Schedule") |
| H2 (Modal Title) | `text-[14px]` | 700 | default | default | All 4 modals |
| H3 (Landing Step) | `text-[17px]` | 700 | default | default | `LandingPage.jsx` |
| H3 (Landing Feature) | `text-[15px]` | 700 | default | default | `LandingPage.jsx` |
| H3 (Panel Header) | `text-[14px]` / `text-[13px]` | 700 / 600 | default | default | `SelectedCoursesBox.jsx`, `Filter.Modal.jsx` |
| H4 (Course/Subject Title) | `text-[14px]` / `text-[13px]` | 700 / 600 | `leading-snug` | default | `SelectedCoursesBox`, `SubjectCard`, `Header`, `ShowConflicts.Modal` |
| H5 (Course Card Title) | `text-[14px]` | 700 | `leading-snug` | default | `CourseCard.jsx` |
| *(H6)* | *Not used in codebase* | — | — | — | — |
| Body (Hero Subtitle) | `text-lg sm:text-xl` (18px / 20px) | 400 | `leading-relaxed` | default | `LandingPage.jsx` |
| Body (Default) | `16px` inherited; `body` base | 400 | `1.5` | `-0.011em` | `index.css` |
| Body (Compact / UI) | `text-[14px]` / `text-[13px]` | 400–500 | `1.5` / `leading-relaxed` | default | Descriptions, search input, list rows, modal body |
| Button (Hero / App / Sm) | `text-[15px]` / `text-[13px]` / `text-[12px]` | 500–600 | `1.5` (CSS classes) | default | `.btn-*`, modal & header actions |
| Caption / Pill / Meta | `text-[12px]` / `text-[11px]` | 500–700 | default | `tracking-wide` (codes/subtitles) | Staff, credits, course codes, footer |
| Table / Section Label | `text-[11px]` (`uppercase`) | 600 | default | `tracking-wider` / `tracking-widest` | `TimeTable.jsx` headers, `Filter.Modal.jsx` groups |
| Micro (Timetable / Badge) | `text-[10px]` / `text-[9px]` / `text-[8px]` / `text-[7px]` | 500–700 | `leading-snug` | default | Compact timetable slots, tooltip badge, `<kbd>` |

---

## 3. Spacing, Layout & Alignment

### Base Unit & CSS Spacing Tokens

- **Base unit:** Tailwind v4 default `4px` (`0.25rem`) scale (`gap-1` = 4px, `gap-2` = 8px, `p-4` = 16px, `p-6` = 24px, etc.).
- **CSS Variables (`index.css`):**
  - `--section-gap: 96px` (tablet `<=768px`: `64px`)
  - `--section-gap-mobile: 56px` *(defined, not directly referenced)*

### Container Max-Widths

| Context | Class | Padding |
| :--- | :--- | :--- |
| Landing Page | `max-w-[1200px] mx-auto` | `px-6 sm:px-8` |
| App Shell (`Header`, `HomePage`, `Footer`) | `max-w-[1400px] mx-auto` | `px-4 sm:px-6 lg:px-8` |
| Landing Inner Copy | `max-w-3xl` (hero), `max-w-2xl` (CTA), `max-w-xl` (subtitle), `max-w-md` (CTA sub) | — |
| Header Desktop Search | `flex-1 max-w-lg` | — |
| Modals | `max-w-4xl` (`Filter`), `max-w-2xl` (`PasteData`), `max-w-md` (`ShowConflicts`), `max-w-sm` (`DownloadPDF`) | `modal-overlay` has `p-4` |

### Grid & Flex Patterns

| Layout | Classes | File |
| :--- | :--- | :--- |
| App Main Split | `grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-5 min-h-[calc(100vh-130px)]` | `HomePage.jsx` |
| Sticky Sidebar | `h-fit sticky top-20` (course list `max-h-[420px] overflow-y-auto`) | `HomePage.jsx`, `SelectedCoursesBox.jsx` |
| Sticky Navbars | `sticky top-0 z-50 h-14` (app) / `h-16` (landing) with `bg-[var(--bg-white)]/95 backdrop-blur-sm` | `Header.jsx`, `LandingPage.jsx` |
| Features Grid | `grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5` | `LandingPage.jsx` |
| How It Works Grid | `grid grid-cols-1 sm:grid-cols-3 gap-10 sm:gap-8` | `LandingPage.jsx` |
| Filter Modal Split | `grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-5` | `Filter.Modal.jsx` |
| Paste Steps Grid | `grid grid-cols-3 gap-3` | `PasteDataModal.jsx` |
| Timetable Table | `w-full border-separate border-spacing-0`; `Day` col `w-[13%]`, 4 time cols `87/4%` each; cell `min-h-[52px] sm:min-h-[60px]` | `TimeTable.jsx` |

### Section & Card Padding

- Landing sections: `pt-20 sm:pt-28 pb-20 sm:pb-24` (hero), `py-24 sm:py-28` (features, steps, footer CTA), `py-20` (credits).
- App main container: `py-5 lg:py-6`.
- Cards: `p-6` (landing feature), `p-4 sm:p-6 lg:p-8` (timetable), `p-4` (`CourseCard`, `SubjectCard`, conflict cards), `px-5 py-4` (`SelectedCoursesBox` header & rows).
- Modals: headers `px-6 py-4`, footers `px-6 py-3` or `px-5 py-3`, bodies `p-5` / `p-6` / `px-6 py-4`.

### Responsive Breakpoints

Standard Tailwind v4 breakpoints (`2xl` is unused) + 2 custom media queries in `index.css`:

| Breakpoint | Width | Key Usage |
| :--- | :--- | :--- |
| `sm` | `640px` | Day abbreviations (`Mon` vs `Monday`), button labels, padding bumps, 3-col steps |
| `md` | `768px` | Desktop vs mobile search toggle, 2-col feature grid |
| `lg` | `1024px` | 3-col feature grid, Filter Modal sidebar split, app container padding |
| `xl` | `1280px` | Timetable + `320px` sidebar split |
| CSS `max-width: 768px` | `768px` | Overrides `--radius-xl: 12px`, `--section-gap: 64px` |
| CSS `max-width: 640px` | `640px` | Sets `.btn-primary` / `.btn-secondary` `min-height: 44px; padding: 0.5rem 1rem` |

---

## 4. Borders, Radii & Elevation

### Border-Radius Scale (`index.css`)

| Token | Value | Mobile (`<=768px`) | Tailwind Equivalent | Actual Usage |
| :--- | :--- | :--- | :--- | :--- |
| `--radius-xs` | `4px` | `4px` | `rounded` | Checkboxes, `<kbd>` |
| `--radius-sm` | `6px` | `6px` | `rounded-md` | Badges/chips, icon close buttons, course code/credit pills, tooltip |
| `--radius-md` | `8px` | `8px` | `rounded-lg` | Buttons, inputs, search bar, filter chips, timetable blocks, icon boxes, toasts |
| `--radius-lg` | `12px` | `12px` | `rounded-xl` | Cards, `TimeTable` wrapper, `SelectedCoursesBox`, dropdowns, step/conflict boxes |
| `--radius-xl` | `16px` | `12px` | `rounded-2xl` | `.modal-content` (and unused `3d-pin.jsx`) |
| `--radius-pill` | `9999px` | `9999px` | `rounded-full` | `.badge-clean`, scrollbar thumbs, timetable legend dots, ping dot |

### Elevation / Shadow System (`index.css`)

Shadow-first multi-layered depth inspired by Cal.com:

| Token | Light Mode Value | Dark Mode Value | Used On |
| :--- | :--- | :--- | :--- |
| `--shadow-ring` | `0px 0px 0px 1px rgba(34, 42, 53, 0.08)` | `0px 0px 0px 1px rgba(255, 255, 255, 0.1)` | Sticky header, badges, checkboxes, step boxes, filter results, inputs |
| `--shadow-soft` | `0px 4px 8px rgba(34, 42, 53, 0.05)` | `0px 4px 8px rgba(0, 0, 0, 0.5)` | Composed into `--shadow-card` |
| `--shadow-contact` | `0px 1px 5px -4px rgba(19, 19, 22, 0.7)` | `0px 1px 5px -4px rgba(0, 0, 0, 0.9)` | Filter button, composed into `--shadow-card` |
| `--shadow-card` | `--shadow-contact, --shadow-ring, --shadow-soft` | *(uses dark vars)* | Cards, `TimeTable`, `SelectedCoursesBox`, secondary buttons, toasts |
| `--shadow-inset` | `rgba(0, 0, 0, 0.16) 0px 1px 1.9px 0px inset` | `rgba(255, 255, 255, 0.05) 0px 1px 1.9px 0px inset` | `.input-modern`, modal textarea/input |
| `--shadow-btn-highlight` | `rgba(255, 255, 255, 0.15) 0px 2px 0px inset` | *(unchanged)* | `.btn-primary`, `.btn-brand` (hardcoded literal) |
| `--shadow-elevated` | `0px 8px 24px rgba(0,0,0,0.08), 0px 0px 0px 1px rgba(34,42,53,0.06)` | `0px 8px 24px rgba(0,0,0,0.5), 0px 0px 0px 1px rgba(255,255,255,0.12)` | `.clean-card:hover`, `.btn-secondary:hover` |
| `--shadow-modal` | `0px 16px 48px rgba(0,0,0,0.12), 0px 0px 0px 1px rgba(34,42,53,0.08)` | `0px 16px 48px rgba(0,0,0,0.6), 0px 0px 0px 1px rgba(255,255,255,0.15)` | `.modal-content`, search dropdown |

*Tailwind shadows also present in components:* `shadow-sm` (pills/guide/kbd), `shadow-md` (active filter chips), `shadow-lg` (`hover:shadow-lg` on cards, custom toasts).

---

## 5. Icons & Media

### Icon Libraries

| Library | Version | Role & Icons Used |
| :--- | :--- | :--- |
| `lucide-react` | `^0.552.0` | Primary UI icons: `Search`, `X`, `SlidersHorizontal`, `Check`, `AlertCircle`, `AlertTriangle`, `Sun`, `Moon`, `RefreshCw`, `Download`, `Upload`, `ClipboardPaste`, `CheckCircle2`, `ArrowLeft`, `HelpCircle`, `Clock`, `User`, `Terminal`, `BookOpen`, `ChevronRight`, `Hash`, `Loader2`, `CalendarDays`, `Users`, `Smartphone` |
| `react-icons/fa` | `^5.5.0` | Brand/landing icons only: `FaGithub`, `FaPaste`, `FaArrowRight` (`LandingPage.jsx`, `Footer.jsx`) |
| `lucide` | `^0.552.0` | Installed in `package.json`, **unused** |

### Default Icon Sizes & Stroke Widths

- **Standard UI:** `14px`–`16px` (`strokeWidth` default `2`).
- **Inline Metadata (staff, clock, code, hash):** `10px`–`13px`.
- **Nav Utility Buttons (theme, mobile search, modal header icon):** `16px`–`18px`.
- **Empty States:** `20px` (in `w-12 h-12 rounded-xl` box) or `28px` bare (`Search`, `SlidersHorizontal`).
- **Explicit stroke overrides:** `strokeWidth={2}` (landing feature icons), `strokeWidth={2.5}` (remove `X` icon), `strokeWidth={3}` (checkmarks in search & Radix checkbox).

### Media & Assets

| Asset | Actual Format / Dimensions | Usage | Notes |
| :--- | :--- | :--- | :--- |
| `frontend/public/logo-transparent.png` | PNG, `1024×1024` RGBA | `Header.jsx`, `LandingPage.jsx` | Rendered as `h-12 w-12 object-contain bg-transparent` (1:1 aspect ratio) |
| `frontend/public/logo.png` | JPEG data, `1024×1024` | `frontend/index.html` favicon | `.png` extension mismatches JPEG encoding; `href="public/logo.png"` + `type="image/svg+xml"` |
| `frontend/src/assets/feedback.png` | PNG, `512×512` RGBA | **Unused** | — |
| `frontend/src/assets/react.svg` | SVG | **Unused** | Vite starter asset |

No content photography or aspect-ratio utility classes (`aspect-*`) are used in active views.

---

## 6. Core UI Components

### Reusable CSS Classes (`frontend/src/index.css`)

```css
/* Primary CTA (actually used everywhere) */
.btn-brand       /* bg: --color-brand, color: --bg-white, top highlight inset */
/* Defined but largely unused in JSX */
.btn-primary     /* bg: --text-charcoal, color: white, rounded-md, 0.625rem 1.5rem */
.btn-secondary   /* bg: --bg-white, color: --text-charcoal, shadow-card */
.clean-card      /* bg: --bg-white, shadow-card, rounded-lg, hover: shadow-elevated */
.badge-clean     /* pill, 11px medium, shadow-ring, text-mid */
.link-clean      /* color: --color-link, underline reveal on hover */
.input-modern    /* bg: --bg-white, shadow-ring + shadow-inset, rounded-md */
.modal-overlay   /* fixed inset-0, rgba(17,17,17,0.5), blur(4px), z-50, p-4 */
.modal-content   /* bg: --bg-white, radius-xl, shadow-modal, max-h-90vh, scaleIn */
```

### Component Inventory & Conventions

| Component | Path | Visual Pattern |
| :--- | :--- | :--- |
| Primary Button | `.btn-brand` (`index.css`), [`DownloadPDFBtn.jsx`](frontend/src/components/DownloadPDFBtn.jsx) | `btn-brand` + explicit height/radius (`h-7 px-3 text-[12px]`, `h-8 px-4`, `h-9 px-5 text-[13px]`, `h-12 px-7/8 text-[15px]`, `rounded-md` or `rounded-lg`) |
| Secondary / Ghost Button | Inline Tailwind (`LandingPage.jsx`, modals, `Header.jsx`) | Either `bg-[var(--bg-white)]` + `--shadow-card` or transparent `hover:bg-[var(--bg-subtle)]`/`--bg-off` with `text-[var(--text-mid)] hover:text-[var(--text-charcoal)]` |
| Course Card | [`CourseCard.jsx`](frontend/src/components/CourseCard.jsx) | `bg-[var(--bg-white)] rounded-xl p-4`, `--shadow-card`, `hover:shadow-lg`, staff/code/credits pills, `.btn-brand` `+ Add` |
| Subject Card | [`SubjectCard.jsx`](frontend/src/components/SubjectCard.jsx) | Same card shell, clickable row with `ChevronRight`, `.badge-clean` credits + dark sections badge |
| Selected Courses Sidebar | [`SelectedCoursesBox.jsx`](frontend/src/components/SelectedCoursesBox.jsx) | `bg-[var(--bg-white)] rounded-xl`, `--shadow-card`, header count bar, hover-revealed delete button, copyable mono code pill (`bg-[var(--text-midnight)]`), footer with `DownloadPDFBtn` |
| Timetable Grid | [`TimeTable.jsx`](frontend/src/components/TimeTable.jsx) | `border-separate` table, color-coded rounded-lg course blocks (1h split `left`/`right` or 2h `full`), legend dots in header |
| Search & Inputs | [`Header.jsx`](frontend/src/components/Header.jsx), [`Filter.Modal.jsx`](frontend/src/Modals/Filter.Modal.jsx), [`PasteDataModal.jsx`](frontend/src/Modals/PasteDataModal.jsx), [`DownloadPDF.Modal.jsx`](frontend/src/Modals/DownloadPDF.Modal.jsx) | `h-9` (or `h-8` in FilterModal) rounded-lg inputs with leading icon or `font-mono` textarea; `@radix-ui/react-checkbox` `w-4 h-4 rounded` with `--color-brand` checked fill; pill toggle chips (`h-8 px-3 rounded-lg`) |
| Modals (4) | `frontend/src/Modals/{PasteDataModal,Filter.Modal,ShowConflicts.Modal,DownloadPDF.Modal}.jsx` | All wrap `.modal-overlay` (click outside closes) + `.modal-content` (`stopPropagation`) with icon badge header + `X` close button |
| Navigation Bars | [`Header.jsx`](frontend/src/components/Header.jsx) (`h-14`), [`LandingPage.jsx`](frontend/src/pages/LandingPage.jsx) (`h-16`) | Sticky frosted bar `bg-[var(--bg-white)]/95 backdrop-blur-sm`; app header has logo + search + Filter (with bouncing "Use Filter" tooltip & ping dot) + Change Data + theme toggle |
| Footer | [`Footer.jsx`](frontend/src/components/Footer.jsx) | Full-width `bg-[var(--bg-white)]`, top hairline, `max-w-[1400px]`, credits + GitHub link + copyright |
| Toasts | [`HomePage.jsx`](frontend/src/pages/HomePage.jsx) + `frontend/src/utils/toasts/*.toast.jsx` | `<Toaster position="top-center" />` (white card style) for `toast.success/error`; custom `toast.custom()` solid colored banners for `conflict` (3–5s), `duplicate`, `sameSubject`, `success` |
| Animation Tokens | `index.css` + `framer-motion` | `--ease-out: cubic-bezier(0.16, 1, 0.3, 1)`, `--ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1)`, `--duration-fast: 120ms`, `--duration-normal: 200ms`, `--duration-slow: 300ms`; `.animate-fade-in*`, `.animate-scale-in`, `.animate-slide-in-right`, `.stagger-1..6`; global `prefers-reduced-motion` guard |
| Unused Legacy UI | `frontend/src/components/ui/{animated-card-chart,3d-pin,FeatureCard3D}.jsx` | Dark/neon/3D components — **not imported anywhere** |

---

## 7. Inconsistencies Found

| # | Issue | Where Found | Recommended Standard |
| :--- | :--- | :--- | :--- |
| 1 | **Tailwind v4 `dark:` ignores `.dark` toggle** — `index.css` has `@import "tailwindcss";` with no `@custom-variant dark (&:where(.dark, .dark *));`. All `dark:border-white/*` and `dark:ring-white/10` classes react to OS preference instead of `themeStore`. | `index.css:1`, `Header.jsx`, `Footer.jsx`, `CourseCard.jsx`, `SelectedCoursesBox.jsx`, `TimeTable.jsx`, `PasteDataModal.jsx`, `Filter.Modal.jsx`, `ShowConflicts.Modal.jsx` | Add `@custom-variant dark (&:where(.dark, .dark *));` directly after `@import "tailwindcss";` (or replace pairs with CSS vars). |
| 2 | **Dark mode contrast breaks on `.btn-primary` and `.btn-brand`** — `.btn-primary` uses `background: var(--text-charcoal); color: white;` (white on `#f4f4f5` in dark mode). `.btn-brand` uses `color: var(--bg-white);` (dark `#111111` on `#2563eb` in dark mode). | `index.css:259-261`, `index.css:301-302` | Use `#ffffff` text on `.btn-brand`, and `color: var(--bg-white)` on `.btn-primary`. |
| 3 | **Hardcoded hex colors break dark mode** — Mobile search input, search results, tooltip arrow, ping dot, remove hover, and landing CTA button bypass CSS vars. | `Header.jsx:90-102,184-185,195-196,242-265`, `SelectedCoursesBox.jsx:55`, `LandingPage.jsx:314`, `HomePage.jsx:60,63` | Replace every hardcoded UI hex with `--bg-*`, `--text-*`, `--color-brand`, `--color-success`, `--color-danger`. |
| 4 | **Invalid CSS borders using `--shadow-ring`** — `--shadow-ring` is a `box-shadow` string (`0px 0px 0px 1px rgba(...)`), passed to `border-[var(--shadow-ring)]` and `borderColor: 'var(--shadow-ring)'`. | `LandingPage.jsx:219,277` | Add a `--border-subtle` color variable (light `rgba(34,42,53,0.08)`, dark `rgba(255,255,255,0.10)`) and use it for all hairline borders. |
| 5 | **Mixed shadow-first vs hairline border/shadow styles** — `index.css` prescribes `border: none` + `--shadow-card`/`--shadow-ring`, while components mix `--shadow-card` with Tailwind `border`, `shadow-sm`, `shadow-md`, `shadow-lg`, `hover:shadow-lg`. | `CourseCard.jsx`, `SubjectCard.jsx`, `SelectedCoursesBox.jsx`, `Filter.Modal.jsx`, `TimeTable.jsx` | Use `--shadow-card` (hover `--shadow-elevated`) for elevated surfaces and `--border-subtle` only for internal dividers. |
| 6 | **Dual conflicting toast styles** — `<Toaster>` uses white card styling (`--bg-white` + `--shadow-card`), while all 4 `src/utils/toasts/*.toast.jsx` helpers use solid Tailwind `bg-red-500`, `bg-yellow-500`, `bg-orange-500`, `bg-green-500` with `mt-14`. | `HomePage.jsx:45-67`, `src/utils/toasts/*.toast.jsx` | Unify on one toast style backed by `--color-success`/`--color-warning`/`--color-danger` tokens (and remove duplicate `mt-14` offset). |
| 7 | **Semantic color drift** — Error uses `--color-danger` (`#dc2626`), `#ef4444`, and `red-500`; success uses `--color-success` (`#16a34a`) and `green-500`; warning uses `--color-warning` (`#d97706`), `yellow-500`, and `orange-500`. | `SelectedCoursesBox.jsx`, `PasteDataModal.jsx`, `ShowConflicts.Modal.jsx`, `src/utils/toasts/*` | Always use `--color-success`, `--color-warning`, `--color-danger` (and their `-soft` pairs). |
| 8 | **Inline JS `onFocus`/`onBlur` shadow mutation + 4 different focus rings** — Inputs mutate `e.target.style.boxShadow` with varying alpha (`0.06`, `0.08`, `0.12`, `--color-brand-subtle`). | `PasteDataModal.jsx:92-93`, `DownloadPDF.Modal.jsx:49-50`, `Header.jsx:134`, `Filter.Modal.jsx:206`, `index.css:368` | Use the `.input-modern` CSS class (or a single Tailwind focus ring utility) everywhere; remove JS style handlers. |
| 9 | **Duplicate/unused CSS classes & inconsistent button sizing** — `.btn-primary`, `.btn-secondary`, `.clean-card`, `.glass-card`, `.glass`, `.glass-light`, `.gradient-text*`, `.input-modern` are mostly unused; `.btn-brand` lacks default padding/height so callers vary (`h-7`, `h-8`, `h-9`, `h-12`). | `index.css`, all buttons | Keep `.btn-brand`, `.btn-primary`, `.btn-secondary` with explicit size modifiers (`sm` `h-8`, `md` `h-9`, `lg` `h-12`) and prune unused legacy helpers. |
| 10 | **Inconsistent modal chrome** — `DownloadPDF.Modal` omits header/footer bands and dividers; `PasteDataModal` puts a standalone divider div; `Filter.Modal` and `ShowConflicts.Modal` use `border-b`/`border-t` bands with inconsistent padding (`p-5` vs `p-6`). | `frontend/src/Modals/*.jsx` | Standardize on header (`px-6 py-4 border-b`), body (`p-6`), footer (`px-6 py-3 bg-[var(--bg-off)] border-t`). |
| 11 | **Mixed icon libraries + unused `lucide` package** — `lucide-react` and `react-icons/fa` are mixed in `LandingPage.jsx`; raw `lucide` is unused in `package.json`. | `LandingPage.jsx`, `Footer.jsx`, `package.json` | Standardize on `lucide-react` (keep `react-icons/fa` only if needed for brand marks) and remove `lucide`. |
| 12 | **Export/UI divergence & copy mismatch** — `downloadPDF.js` uses an unrelated dark terminal theme (`#0d1117`, `#58a6ff`, `Fira Code`) and an unused 10-color palette different from `TimeTable.jsx`'s 10-color palette (which also includes `#7c3aed` violet). `LandingPage.jsx` says "Download as HTML" while exporting `.pdf`. | `libs/downloadPDF.js`, `TimeTable.jsx:11-15`, `LandingPage.jsx:50,247` | Share one course color palette token list; update landing copy to "PDF". |
| 13 | **Dead legacy UI files & unused assets** — `animated-card-chart.jsx` (`#0f172a`, `#8b5cf6`, Next.js `style jsx`), `3d-pin.jsx`, `FeatureCard3D.jsx` (`#00c37b`, `rounded-[50px]`, `style jsx`), `feedback.png`, `react.svg`. | `frontend/src/components/ui/*`, `frontend/src/assets/*` | Remove or move outside `src/components/ui/` so future sessions don't copy off-brand patterns. |
| 14 | **Asset, scrollbar & copy bugs** — Favicon uses `href="public/logo.png"` with `type="image/svg+xml"` (file is JPEG data); `Header.jsx` imports `../../public/logo-transparent.png` while `LandingPage.jsx` uses `/logo-transparent.png`; scrollbar colors lack `.dark` tokens; credit name spelled `"Prakathiswararn"` vs `"Prahathieswaran"`. | `frontend/index.html:6`, `Header.jsx:2`, `index.css:124-132`, `LandingPage.jsx:281`, `Footer.jsx:25` | Use `/logo-transparent.png` everywhere, fix favicon MIME/path, add dark scrollbar thumb var, align credit spelling. |

---

## Rules for AI Agents

1. **Use existing CSS variables only.** Never introduce hardcoded hex or RGB colors in components; reference `var(--bg-white)`, `var(--bg-off)`, `var(--bg-subtle)`, `var(--text-midnight)`, `var(--text-charcoal)`, `var(--text-mid)`, `var(--text-subtle)`, `var(--color-brand)`, `var(--color-brand-hover)`, `var(--color-brand-subtle)`, `var(--color-link)`, and `var(--color-success|warning|danger)` (`-soft`).
2. **Respect light and dark modes.** Every new surface, text, border, and shadow must work in both `:root` and `.dark` (remember Tailwind v4 requires `@custom-variant dark` before relying on `dark:` utilities).
3. **Follow the font and type scale.** Use `'Be Vietnam Pro'` (`.font-display` for headings, inherited on `body`) and `font-mono` only for course IDs/codes, time chips, `<kbd>`, and raw data input. Do not add new font families.
4. **Reuse existing styles and components.** Prefer `.btn-brand`, `.badge-clean`, `.link-clean`, `.modal-overlay`, `.modal-content`, `--shadow-card`, `--shadow-ring`, `--shadow-elevated`, `--shadow-modal`, and existing components (`CourseCard`, `SubjectCard`, `SelectedCoursesBox`, `DownloadPDFBtn`, `Header`, `Footer`) over one-off markup.
5. **Do not copy from `frontend/src/components/ui/`.** Those three files (`animated-card-chart.jsx`, `3d-pin.jsx`, `FeatureCard3D.jsx`) are unused legacy experiments that conflict with EnrollMate v3.
6. **Keep icons consistent.** Import UI icons from `lucide-react` at `12–16px` (`16–18px` for nav/modal headers, `20–28px` for empty states); do not add a third icon library.
7. **Match spacing, radii, and motion tokens.** Stick to Tailwind's `4px` spacing grid, `--radius-*` scale (`rounded-md`/`rounded-lg`/`rounded-xl`/`rounded-full`), container widths (`1200px` landing, `1400px` app), and `--ease-out` / `--ease-spring` / `--duration-*` transitions (preserving `prefers-reduced-motion`).
8. **Never use inline `onFocus`/`onBlur` style mutations or pass `box-shadow` tokens to `border-color`.** Use CSS classes / Tailwind utilities for states and hairline dividers.
9. **When fixing an inconsistency listed in Section 7, apply the recommended standard across every touched file** — do not propagate the conflicting pattern.
