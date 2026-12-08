# CampusPulse

**Chosen Vertical:** Campus  
**Live Deployment URL:** `[Live URL Placeholder — Deploy to Vercel or Cloud Hosting]`

CampusPulse is an intelligent campus attendance tracking, predictive recovery planning, and academic insights platform built for college students.

---

## Problem Statement

Most university and engineering college students must maintain a strict minimum attendance threshold (typically 75% or 80%) per subject to remain eligible for final examinations. However, college ERP portals typically show only static, delayed percentages without answering the questions students actually need every morning:

- *If I am below 75% in Signals and Systems, how many consecutive classes must I attend to become eligible again?*
- *If I am at 81% in Mathematics, how many classes can I safely miss without dropping below the threshold?*
- *Which upcoming lectures on my weekly timetable carry the highest academic risk right now?*

Without clear predictive visibility, students frequently miscalculate recovery timelines and discover exam-eligibility shortages too late in the semester.

---

## Target Audience

- Undergraduate and postgraduate college students (engineering, sciences, management, and professional programs) subject to per-course attendance mandates.
- Student mentors and class representatives monitoring semester attendance pacing.

---

## Proposed Solution

CampusPulse combines a clean academic workspace with a deterministic **Smart Attendance Engine**:

1. **Real-Time Standing & Recovery Math**: Calculates exact attendance percentages, minimum consecutive classes needed to recover, maximum consecutive classes safely missable, and estimated weeks to recovery.
2. **Deterministic Recommendation Engine**: Ranks subjects automatically by academic urgency (`Critical`, `At Risk`, `On Threshold`, `Safe`) strictly from live attendance records and the student's configured threshold.
3. **Timetable-Linked Weekly Planner**: Integrates the weekly lecture schedule with live attendance risk indicators and highlights the next upcoming class.
4. **Interactive What-If Simulator & Insights**: Lets students test future attendance scenarios and inspect weekly trends, subject comparisons, and attended-vs-missed breakdowns.

---

## Approach & Decision-Making Logic

### Mathematical Engine (`src/lib/attendance/engine.ts`)

Let $a$ be attended lectures, $n$ be total conducted lectures ($0 \le a \le n$), and $T \in (0, 1]$ be the target threshold ratio (e.g., $T = 0.75$).

- **Current Attendance Percentage**:
  $$\text{Percentage} = \begin{cases} \text{null} & \text{if } n = 0 \\ \frac{a}{n} \times 100 & \text{if } n > 0 \end{cases}$$

- **Required Consecutive Attended Lectures**: Smallest non-negative integer $x$ satisfying:
  $$\frac{a + x}{n + x} \ge T$$
  - When $n = 0$ or $\frac{a}{n} \ge T$: $x = 0$.
  - When $T = 1$ (100% threshold) and $a < n$: mathematically impossible (`null`), flagged explicitly with an explanation.
  - Otherwise: $x = \left\lceil \frac{T n - a}{1 - T} \right\rceil$, verified with exact boundary checks to eliminate floating-point drift.

- **Maximum Safe Consecutive Absences**: Largest non-negative integer $x$ satisfying:
  $$\frac{a}{n + x} \ge T$$
  - When $n = 0$, $a = 0$, $\frac{a}{n} < T$, or $T = 1$: $x = 0$.
  - Otherwise: $x = \left\lfloor \frac{a}{T} - n \right\rfloor$, verified with exact boundary checks.

### Deterministic Recommendation Rules (`src/lib/attendance/recommendations.ts`)

Every advisory is computed dynamically from current records—no hardcoded recommendation text:
- **Critical**: More than 10 percentage points below threshold, or unreachable at a 100% threshold.
- **At Risk**: Below threshold by up to 10 percentage points; displays exact consecutive classes needed and recovery timeline in weeks.
- **On Threshold (Zero Margin)**: Meets threshold but `maxMissable === 0`; warns that missing the next lecture drops the subject below requirement.
- **Safe Cushion**: Above threshold with at least 1 safe missable class; reports exact absence allowance.

---

## Technology Stack

- **Frontend**: React 19, TypeScript, Vite
- **Styling**: Tailwind CSS v4 (warm off-white canvas, deep navy/slate navigation, tabular numerals via `IBM Plex Mono`, `Plus Jakarta Sans` + `DM Sans`)
- **Charts**: Recharts
- **Icons**: Lucide React
- **Persistence**: Versioned `localStorage` repository (`src/lib/storage/repository.ts`) with full schema validation, JSON backup export/import, and a clean repository interface ready for Supabase integration.

---

## Main Features

- **Dashboard**: Greeting & academic week, 4-KPI summary strip, cumulative & weekly attendance trajectory chart, upcoming classes widget, subject-wise table with one-click Present/Missed logging, and prioritized recommendations.
- **Subject Management**: Full add/edit/delete CRUD with validation (`attended <= conducted`), search and status filters, attendance history log with entry removal, and interactive What-If scenario simulator.
- **Weekly Academic Planner**: Week Grid and Day Agenda views (Mon–Sat), add/edit/delete sessions with time-overlap conflict detection, Next Upcoming Lecture spotlight, and inline risk indicators.
- **Insights**: Subject comparison bar chart with threshold reference line, attended vs. missed stacked chart, weekly consistency trend chart, and Risk & Recovery Matrix table.
- **Settings**: Student profile & academic context, configurable attendance threshold (50%–100% with quick presets), planner display toggles, JSON backup export/import, and confirmed demo data reset.

---

## Local Installation & Running

```bash
# 1. Install dependencies
npm install

# 2. Start the development server (runs on http://localhost:3000)
npm run dev

# 3. Run standalone attendance engine unit tests
npx tsx src/lib/attendance/engine.test.ts

# 4. Run TypeScript type check
npm run lint

# 5. Build for production
npm run build
```

---

## Assumptions & Limitations

- **Client-Side Persistence (MVP)**: All data is stored locally in the browser's `localStorage` under a versioned schema key (`campuspulse:academic_state:v1`). Clearing browser storage resets state unless exported via Settings JSON Backup.
- **Equal Lecture Weighting**: Each logged lecture/lab/tutorial counts as one attendance unit; weighted multi-hour lab credit policies are not yet differentiated.
- **No Institutional ERP Sync**: Attendance entries are manually recorded by the student rather than scraped from university portals.
- **Future Cloud Sync**: The `AcademicStorageRepository` interface in `src/lib/storage/repository.ts` is structured so a Supabase adapter with Row Level Security can be dropped in without changing UI components.

---

## Deployment (Vercel)

1. Push the single branch to your public GitHub repository.
2. Import the repository in [Vercel](https://vercel.com).
3. Set Build Command to `npm run build` and Output Directory to `dist` (Vite defaults).
4. No environment variables or secret keys are required for the LocalStorage MVP.
