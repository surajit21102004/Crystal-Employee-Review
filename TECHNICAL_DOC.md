# Crystal People (Lite) — Technical Documentation

## 1. Architecture Overview
**Crystal People (Lite)** is a full-stack internal monthly performance check-in and coaching web application built for a 20-person team at **Crystal Group (Cold Chain Solution Company)**.

- **Framework & Styling:** Next.js `16.5.3` (App Router, TypeScript) + Tailwind CSS `4.3.3` + `lucide-react` icons.
- **Session & Auth Flow:**
  - `/login` (and `/` redirect): Two-step role sign-in (`Login as Manager` or `Login as Employee`).
  - `POST /api/auth/login` (`src/app/api/auth/login/route.ts`): Server-side passcode verification using SHA-256 + `crypto.timingSafeEqual` and per-IP rate limiting (25 attempts/min).
  - `src/context/AuthContext.tsx`: Stores the active session in React Context + `localStorage` (`crystal_people_demo_session_v1`) via `useSyncExternalStore`, followed by a branded `EntryTransition` welcome overlay.
- **Manager Workspace (`/manager` — `src/app/manager/page.tsx`):**
  - **Collapsible Full-Height Sidebar:** Switches cleanly between **Overview**, focused **Team Reviews** sub-views (`All Staff`, `Pending`, `Reviewed`) with breadcrumb navigation, **Charts & Analytics**, and **AI Insights & Usage**, plus a quick employee search input and manual **Guided Tour** replay.
  - **Dynamic Month–Year Picker (`MonthYearPicker.tsx`):** Auto-selects the live calendar month/year (`getCurrentReviewMonth()`), advancing automatically each month (e.g., `December 2026` → `January 2027`), with a custom Month/Year popover (no day grid).
  - **Department Filtering & Leaderboards (`TopPerformersSection.tsx`):** Filters KPIs, charts, CSV exports, and staff lists by department, and ranks the **Top 3 Employees (All Departments)** alongside **Top Employee by Department**.
  - **Interactive Review Modal (`ReviewModal.tsx`) & Searchable Dropdown (`EmployeeSelect.tsx`):** Supports 1–5 ratings across **Output Quality**, **Attendance**, and **Teamwork**, live average calculation, searchable/department-filterable employee selection, and **Enhance with AI**.
  - **Monthly CSV Export:** Exports scoped monthly scores and comments with formula-injection neutralization (`sanitizeCsvCell`).
- **Employee Workspace (`/employee` — `src/app/employee/page.tsx`):**
  - Personal average header, interactive SVG **Monthly Performance History** chart + **Career Pillar Averages** (`PerformanceCharts.tsx`), **AI Performance Coach** 3-bullet card, and a chronological **Timeline View** highlighting scores `<= 3` in gold.
- **One-Time Guided Tour (`GuidedTour.tsx`):**
  - Step-by-step spotlight tooltips explaining dashboard workflows and AI usage. Advances on **Next** and completes on **Finish**, persisting state in `localStorage` (`crystal_tour_completed_manager_v1` / `crystal_tour_completed_employee_v1`) so it does not auto-open on subsequent logins.

---

## 2. Database Schema (`supabase_schema.sql`)
Hosted on Supabase PostgreSQL and accessed through `src/lib/supabase.ts` and `src/lib/performance-service.ts`:

- **`public.employees`**
  - `id` (`uuid`, PK), `name` (`text`), `role` (`text`), `department` (`text`), `avatar_initials` (`text`), `created_at` (`timestamptz`).
  - Seeded with 20 Crystal Cold Chain employees across Operations, Logistics, Engineering, Finance, Sales, HR & Admin, and Quality & Compliance.
- **`public.reviews`**
  - `id` (`uuid`, PK), `employee_id` (`uuid`, FK → `employees.id` `ON DELETE CASCADE`), `review_month` (`text`), `output_quality` (`int` 1–5), `attendance` (`int` 1–5), `teamwork` (`int` 1–5), `comment` (`text`), `created_at` (`timestamptz`).
  - `UNIQUE (employee_id, review_month)` enables idempotent upserts when managers write or update a monthly review.
- **Graceful Degradation:** Missing environment variables or uninitialized tables surface a non-blocking `SetupBanner` explaining how to configure `.env.local` or execute `supabase_schema.sql`.

---

## 3. Server-Side AI Integration (`POST /api/ai-review`)
Uses `@google/genai` (`gemini-3.5-flash-lite`) strictly on the server so `GEMINI_API_KEY` is never exposed to browsers, protected by input validation, length limits, per-IP rate limiting (30 req/min), and `Cache-Control: no-store`:

1. **`enhance_draft` (Manager Review Modal):** Converts terse bullet notes + 1–5 scores into constructive, balanced 2–4 sentence feedback aligned with the ratings (with an **Undo AI edit** option).
2. **`employee_coach` (Employee Dashboard):** Analyzes up to 6 recent monthly reviews into a strict 3-bullet JSON summary covering the employee's top strength, focus area, and one practical next-month habit.
3. **`team_report` (Manager AI Insights Hub):** Generates a 3-bullet executive pulse for the selected month and department scope.

---

## 4. Security Headers, Prototype Caveats & Future Roadmap
- **HTTP Security Headers (`next.config.ts`):** Sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `Content-Security-Policy`.
- **Prototype Auth Caveat:** Demo passcodes (`manager@2026`, `employee@2026` — overridable via `DEMO_MANAGER_PASSWORD` and `DEMO_EMPLOYEE_PASSWORD`) and `localStorage` sessions are designed for internal evaluation. Before production rollout, replace them with **Supabase Auth / corporate SSO**, `HttpOnly` cookies, and per-user Supabase RLS policies.
- **Future Improvements:** Middleware nonce-based CSP, automated Slack/email check-in reminders, goal/OKR tracking between monthly reviews, and automated Playwright E2E tests.
