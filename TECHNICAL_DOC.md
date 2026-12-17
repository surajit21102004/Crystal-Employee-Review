# Crystal People (Lite) — Technical Overview

## 1. Architecture Overview
Crystal People (Lite) is a full-stack internal monthly check-in and performance coaching prototype built for a 20-person team at **Crystal Group (Cold Chain Solution Company)**.

- **Frontend (Next.js App Router + TypeScript + Tailwind CSS):**
  - `/login` (and `/` redirect): Split-screen role selector allowing instant demo sign-in as **Manager** or any of the **20 Crystal Group employees**, persisted via React Context + `localStorage` (`src/context/AuthContext.tsx`).
  - `/manager`: Overview KPI cards (Total Employees, Reviews Submitted, Pending Reviews, Team Average Score), month switcher, status filter tabs (`All`, `Pending`, `Reviewed`), instant search, and a **Review Modal** with interactive 1–5 scoring across Output Quality, Attendance, and Teamwork.
  - `/employee`: Personal summary header, **AI Performance Coach** card, and a chronological **Timeline View** with color-coded dimension badges and manager feedback.
- **Database Layer (`@supabase/supabase-js`):**
  - `src/lib/supabase.ts` and `src/lib/performance-service.ts` handle all employee and review reads/writes directly against Supabase PostgreSQL, with graceful error/setup banners if environment variables or schema tables are missing.
- **Backend-for-Frontend AI Route (`/api/ai-review`):**
  - Calls Google Gemini (`gemini-3.5-flash-lite` via `@google/genai`) exclusively from a server-side Route Handler so `GEMINI_API_KEY` never leaves the server.
  - Validates inputs, applies per-IP sliding-window rate limiting, and sets `Cache-Control: no-store`.

---

## 2. Database Schema (`supabase_schema.sql`)
Two normalized tables with foreign-key integrity and row-level security:

- **`public.employees`**
  - `id` (`uuid`, PK)
  - `name` (`text`), `role` (`text`), `department` (`text`), `avatar_initials` (`text`)
  - `created_at` (`timestamptz`)
  - Seeded with 20 realistic Cold Chain Operations, Logistics, Engineering, Finance, Sales, Quality, and HR staff.
- **`public.reviews`**
  - `id` (`uuid`, PK)
  - `employee_id` (`uuid`, FK → `employees.id` `ON DELETE CASCADE`)
  - `review_month` (`text`, e.g., `"December 2026"`)
  - `output_quality`, `attendance`, `teamwork` (`integer`, `CHECK BETWEEN 1 AND 5`)
  - `comment` (`text`), `created_at` (`timestamptz`)
  - `UNIQUE (employee_id, review_month)` constraint enables clean idempotent upserts when a manager edits an existing monthly check-in.

---

## 3. Why AI Was Used This Way
Rather than replacing human judgment or auto-generating arbitrary scores, Gemini is positioned in two high-leverage assistive workflows:
1. **Manager Draft & Tone Assistant (`enhance_draft`):** Operational managers often jot down terse notes (*"good dispatch accuracy, late twice, helps juniors"*). Sending those rough bullets + 1–5 scores to `/api/ai-review` produces a balanced, constructive 2–4 sentence review aligned with the numerical ratings—reducing manager friction while keeping the human in full control (including an **Undo AI edit** option).
2. **Employee AI Performance Coach (`employee_coach`):** Employees looking at raw monthly numbers can miss cross-month patterns. Summarizing recent reviews into 3 structured bullets—**top strength**, **primary focus area**, and **one concrete next-month action**—turns historical scores into practical coaching.

---

## 4. Security Notes & Future Improvements
- **Authentication & Session Hardening:** Replace the prototype `localStorage` role switcher with **Supabase Auth** (or corporate SSO/OIDC) issuing `HttpOnly`, `Secure`, `SameSite=Lax` cookies, and tighten Supabase RLS policies so employees can only read their own reviews and only managers can write reviews.
- **Strict Nonce CSP:** Move the Content Security Policy in `next.config.ts` to middleware-generated per-request nonces to remove `'unsafe-inline'`.
- **Product Roadmap:** Department-level trend analytics, manager reminders (Slack/email) for pending monthly reviews, goal/OKR tracking between check-ins, and automated Playwright E2E + API integration tests.
