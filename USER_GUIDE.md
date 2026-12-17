# Crystal People (Lite) — User Guide & AI Notes

Welcome to **Crystal People (Lite)**, the internal monthly check-in and performance coaching portal for **Crystal Group (Cold Chain Solution Company)**.

---

## 1. Getting Started (Sign In)
1. Open the app (`/login`).
2. Choose your role card:
   - **Login as Manager:** Select a Manager ID (`MGR-001` or `MGR-002`). The demo password (`manager@2026`) is pre-filled with a hint shown below the field. Click **Continue as Manager**.
   - **Login as Employee:** Open the searchable dropdown, type a name/role or filter by **Department** (e.g., *Logistics*, *Operations*, *Engineering*), select your profile, confirm the demo password (`employee@2026`), and click **Continue as employee**.
3. On your first visit, a one-time **Guided Tour** highlights each core feature and where AI is used. Click **Next** through the steps and **Finish** at the end—once completed, it will not pop up automatically on future logins (you can replay it anytime from the sidebar or header).

---

## 2. Manager Guide (`/manager`)

### Navigation & Sidebar
Use the collapsible navy left sidebar (toggleable via the circular `☰` button) to switch views:
- **Overview (Home):**
  - Displays 4 clickable KPI cards (**Total employees**, **Reviews submitted**, **Pending reviews**, **Average score**).
  - Shows **Top 3 Employees · All Departments** and **Top Employee by Department** for the selected month.
- **Team Reviews (`All Staff` / `Pending` / `Reviewed`):**
  - Opens a clean, focused staff list with breadcrumb navigation (`Overview > Team Reviews > ...`), department filter pills, and name search—without extra summary clutter.
  - **Pending** lists staff awaiting a review for the active month; **Reviewed** displays existing scores (`OQ`, `Att`, `TW`), feedback snippets, and an **Update review** button.
- **Charts & Analytics:**
  - View **Monthly Team Performance** trend lines and **Department-Wise Report** bars. Click any department bar to filter the workspace.
- **AI Insights & Usage:**
  - Inspect where Gemini AI operates across the platform and click **Generate AI Month Report** for a 3-bullet executive pulse scoped to the selected month and department.

### Selecting Months & Exporting Reports
- The dashboard automatically selects the current real-world month/year (e.g., **December 2026**, and automatically switches to **January 2027** when January arrives).
- Click the calendar pill (e.g., `December 2026 CURRENT`) to open the **Month & Year Calendar** and switch months or years.
- Click **`<Month> report (CSV)`** in the top-right to download a spreadsheet of the current month and department filter.

### Writing or Updating a Review
1. Click **+ New review** (or **Write review** / **Update review** on an employee card).
2. Use the searchable **Employee** dropdown (filterable by department) and **Review Month** calendar picker.
3. Score **Output Quality**, **Attendance**, and **Teamwork** from **1 to 5**.
4. Enter rough bullet notes (e.g., *"great dock turnaround, arrived late twice, helps new drivers"*) and optionally click **Enhance with AI** to polish them into balanced, constructive prose. Use **Undo AI edit** if you prefer your original draft.
5. Click **Submit Review** (or **Update Review**) to save directly to Supabase.

---

## 3. Employee Guide (`/employee`)
- **Header Card:** Shows your name, role, department, overall average score (`/ 5`), and total reviews completed.
- **Monthly Performance Charts:** Hover over points on **Monthly Performance History** to see how your Output Quality, Attendance, and Teamwork evolved each month alongside **Career Pillar Averages**.
- **AI Performance Coach:** Automatically summarizes your recent reviews into 3 practical bullets—highlighting your biggest strength, your primary growth area, and one concrete action for next month. Click **Refresh summary** anytime after a new review is added.
- **Your Timeline:** Chronological history of monthly reviews. Any dimension scored **3 or below** is highlighted in gold so improvement areas are easy to spot.

---

## 4. Note on AI Use
- **Model & Privacy:** Crystal People uses **Google Gemini (`gemini-3.5-flash-lite`)** exclusively through a server-side Next.js API route (`/api/ai-review`). The API key is never exposed to the browser, and requests are rate-limited.
- **Human-in-the-Loop Design:** AI **never assigns or modifies numerical 1–5 scores**. Managers always choose the scores and review/approve any AI-enhanced wording before saving.
- **Grounded Coaching:** Employee coaching bullets and executive summaries are generated strictly from the scores and manager comments provided in the session—never fabricated outside that context.
- **No Persistent AI Storage:** AI summaries are generated on demand and are not stored separately in the database; refreshing regenerates fresh coaching from the latest Supabase reviews.

---

## 5. Remarks & Operational Notes
- **Prototype Authentication:** This version uses shared demo role passcodes (`manager@2026` / `employee@2026`) and browser `localStorage` session persistence for rapid evaluation. Before company-wide production use, enable **Supabase Auth** (or corporate SSO) and restrict Row-Level Security (RLS) policies to authenticated user identities.
- **Database Prerequisite:** Ensure `supabase_schema.sql` has been executed in the Supabase SQL Editor before first use so the 20 employees and sample historical reviews are available.
- **Monthly Continuity:** Because only one review per `(employee_id, review_month)` is stored via a unique database constraint, editing a past or current month updates that record cleanly without creating duplicates.
