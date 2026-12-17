-- Crystal People (Lite) - Supabase PostgreSQL Schema & Seed Data
-- Run this script in the Supabase SQL Editor.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Employees table
CREATE TABLE IF NOT EXISTS public.employees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  role text NOT NULL,
  department text NOT NULL,
  avatar_initials text NOT NULL CHECK (char_length(avatar_initials) BETWEEN 1 AND 4),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Monthly Reviews table
CREATE TABLE IF NOT EXISTS public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  review_month text NOT NULL,
  output_quality integer NOT NULL CHECK (output_quality BETWEEN 1 AND 5),
  attendance integer NOT NULL CHECK (attendance BETWEEN 1 AND 5),
  teamwork integer NOT NULL CHECK (teamwork BETWEEN 1 AND 5),
  comment text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT reviews_employee_month_unique UNIQUE (employee_id, review_month)
);

CREATE INDEX IF NOT EXISTS idx_reviews_employee_id ON public.reviews (employee_id);
CREATE INDEX IF NOT EXISTS idx_reviews_month ON public.reviews (review_month);

-- 3. Row-Level Security
-- TODO(security): This internal prototype uses open anon access for demo role switching.
-- Before production deployment, enable Supabase Auth and restrict policies to auth.uid() / manager claims.
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Prototype read employees" ON public.employees;
CREATE POLICY "Prototype read employees"
  ON public.employees
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Prototype read reviews" ON public.reviews;
CREATE POLICY "Prototype read reviews"
  ON public.reviews
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Prototype insert reviews" ON public.reviews;
CREATE POLICY "Prototype insert reviews"
  ON public.reviews
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    output_quality BETWEEN 1 AND 5
    AND attendance BETWEEN 1 AND 5
    AND teamwork BETWEEN 1 AND 5
  );

DROP POLICY IF EXISTS "Prototype update reviews" ON public.reviews;
CREATE POLICY "Prototype update reviews"
  ON public.reviews
  FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (
    output_quality BETWEEN 1 AND 5
    AND attendance BETWEEN 1 AND 5
    AND teamwork BETWEEN 1 AND 5
  );

-- 4. Seed 20 realistic Crystal Group (Cold Chain Solution Company) employees
INSERT INTO public.employees (id, name, role, department, avatar_initials)
VALUES
  ('10000000-0000-4000-8000-000000000001', 'Aarav Sharma', 'Warehouse Supervisor', 'Operations', 'AS'),
  ('10000000-0000-4000-8000-000000000002', 'Priya Nair', 'Logistics Coordinator', 'Logistics', 'PN'),
  ('10000000-0000-4000-8000-000000000003', 'Rohan Mehta', 'Refrigeration Engineer', 'Engineering', 'RM'),
  ('10000000-0000-4000-8000-000000000004', 'Sneha Reddy', 'Accounts Executive', 'Finance', 'SR'),
  ('10000000-0000-4000-8000-000000000005', 'Karan Malhotra', 'Sales Executive', 'Sales', 'KM'),
  ('10000000-0000-4000-8000-000000000006', 'Divya Banerjee', 'HR Executive', 'HR & Admin', 'DB'),
  ('10000000-0000-4000-8000-000000000007', 'Arjun Patel', 'Cold Room Technician', 'Engineering', 'AP'),
  ('10000000-0000-4000-8000-000000000008', 'Vikram Singh', 'Fleet Manager', 'Logistics', 'VS'),
  ('10000000-0000-4000-8000-000000000009', 'Meera Joshi', 'Inventory Controller', 'Operations', 'MJ'),
  ('10000000-0000-4000-8000-000000000010', 'Aditya Verma', 'Quality Assurance Lead', 'Quality & Compliance', 'AV'),
  ('10000000-0000-4000-8000-000000000011', 'Neha Kulkarni', 'Dispatch Planner', 'Logistics', 'NK'),
  ('10000000-0000-4000-8000-000000000012', 'Siddharth Rao', 'Maintenance Technician', 'Engineering', 'SR'),
  ('10000000-0000-4000-8000-000000000013', 'Ananya Iyer', 'Procurement Specialist', 'Operations', 'AI'),
  ('10000000-0000-4000-8000-000000000014', 'Rahul Deshmukh', 'Key Account Manager', 'Sales', 'RD'),
  ('10000000-0000-4000-8000-000000000015', 'Pooja Agarwal', 'Compliance Officer', 'Quality & Compliance', 'PA'),
  ('10000000-0000-4000-8000-000000000016', 'Kabir Kapoor', 'Shift Lead', 'Operations', 'KK'),
  ('10000000-0000-4000-8000-000000000017', 'Ishita Chatterjee', 'Payroll Specialist', 'Finance', 'IC'),
  ('10000000-0000-4000-8000-000000000018', 'Varun Menon', 'IoT Telemetry Analyst', 'Engineering', 'VM'),
  ('10000000-0000-4000-8000-000000000019', 'Tanya Bhatia', 'Customer Success Lead', 'Sales', 'TB'),
  ('10000000-0000-4000-8000-000000000020', 'Nikhil Saxena', 'Safety & Audit Coordinator', 'HR & Admin', 'NS')
ON CONFLICT (id) DO NOTHING;

-- 5. Seed sample reviews (4 in December 2026 + rich historical reviews in Oct & Nov 2026)
INSERT INTO public.reviews (employee_id, review_month, output_quality, attendance, teamwork, comment, created_at)
VALUES
  -- December 2026 (4 submitted, 16 pending -> Team Avg 4.3/5)
  ('10000000-0000-4000-8000-000000000001', 'December 2026', 4, 5, 4, 'Consistently maintained cold-storage dock turnaround SLAs during peak winter dispatch. Very reliable shift handovers and strong mentoring of new loaders.', '2026-12-10T09:30:00Z'),
  ('10000000-0000-4000-8000-000000000004', 'December 2026', 5, 4, 4, 'Closed November freight reconciliations ahead of schedule with zero billing discrepancies. Proactively helped operations verify cold-chain vendor invoices.', '2026-12-11T11:15:00Z'),
  ('10000000-0000-4000-8000-000000000005', 'December 2026', 4, 4, 4, 'Onboarded two regional pharma distributors smoothly. Would benefit from updating CRM pipeline notes more promptly after client calls.', '2026-12-12T14:20:00Z'),
  ('10000000-0000-4000-8000-000000000006', 'December 2026', 5, 5, 4, 'Completed Q4 safety training compliance tracking across all 20 staff members and coordinated shift rosters seamlessly.', '2026-12-13T16:00:00Z'),

  -- November 2026 historical reviews
  ('10000000-0000-4000-8000-000000000001', 'November 2026', 4, 4, 5, 'Stepped in to cover an unexpected night-shift gap and kept pallet staging error-free.', '2026-11-28T10:00:00Z'),
  ('10000000-0000-4000-8000-000000000002', 'November 2026', 4, 4, 5, 'Clear improvement in updates to the team. Planning sheets are now shared the evening before, making morning dispatch much smoother.', '2026-11-27T15:30:00Z'),
  ('10000000-0000-4000-8000-000000000003', 'November 2026', 5, 4, 4, 'Resolved the Zone-B compressor pressure drift quickly and documented preventive calibration steps for the junior techs.', '2026-11-26T12:10:00Z'),
  ('10000000-0000-4000-8000-000000000007', 'November 2026', 4, 4, 4, 'Steady preventive maintenance across all six blast chillers. Continue logging sensor checks right after rounds.', '2026-11-25T09:45:00Z'),
  ('10000000-0000-4000-8000-000000000008', 'November 2026', 4, 5, 4, 'Improved reefer vehicle pre-cooling adherence to 98% across outbound routes.', '2026-11-24T17:00:00Z'),
  ('10000000-0000-4000-8000-000000000009', 'November 2026', 5, 4, 5, 'Zero stock variance in the monthly cold-room cycle count and great collaboration with dispatch.', '2026-11-23T11:30:00Z'),
  ('10000000-0000-4000-8000-000000000010', 'November 2026', 5, 5, 4, 'Led the GDP temperature-excursion audit with zero non-conformities.', '2026-11-22T14:00:00Z'),
  ('10000000-0000-4000-8000-000000000018', 'November 2026', 4, 4, 5, 'Built automated alert thresholds for reefer gateway drops and walked operations through the dashboard.', '2026-11-21T16:40:00Z'),

  -- October 2026 historical reviews
  ('10000000-0000-4000-8000-000000000002', 'October 2026', 3, 4, 4, 'Good coordination with drivers during festive volume spikes. Route changes were sometimes communicated late in the morning.', '2026-10-29T13:15:00Z'),
  ('10000000-0000-4000-8000-000000000003', 'October 2026', 4, 3, 4, 'Strong technical diagnostics on condenser units. Arrived late to two morning briefings; align shift start times.', '2026-10-28T10:20:00Z'),
  ('10000000-0000-4000-8000-000000000007', 'October 2026', 4, 4, 3, 'Reliable repair quality on door gaskets. Needs more proactive handoff notes to the incoming shift.', '2026-10-27T11:00:00Z'),
  ('10000000-0000-4000-8000-000000000008', 'October 2026', 4, 4, 4, 'Handled unplanned truck rerouting well during highway delays and kept clients informed.', '2026-10-26T15:00:00Z'),

  -- September 2026 historical review for richer 3-month trend
  ('10000000-0000-4000-8000-000000000002', 'September 2026', 3, 3, 4, 'Friendly and supportive with fleet drivers. Needs tighter morning start-time consistency and earlier route sheet sign-off.', '2026-09-29T12:00:00Z')
ON CONFLICT (employee_id, review_month) DO NOTHING;
