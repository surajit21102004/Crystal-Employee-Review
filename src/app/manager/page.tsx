"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  HelpCircle,
  Home,
  LayoutGrid,
  Loader2,
  LogOut,
  Menu,
  Plus,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { CrystalLogo } from "@/components/CrystalLogo";
import { GuidedTour, type TourStep } from "@/components/GuidedTour";
import { MonthYearPicker } from "@/components/MonthYearPicker";
import {
  DepartmentBarChart,
  DimensionBreakdownCard,
  MonthlyTrendChart,
  type DepartmentChartPoint,
  type MonthlyChartPoint,
} from "@/components/PerformanceCharts";
import { ReviewModal } from "@/components/ReviewModal";
import { SetupBanner } from "@/components/SetupBanner";
import { TopPerformersSection } from "@/components/TopPerformersSection";
import { useAuth } from "@/context/AuthContext";
import { fetchDashboardData } from "@/lib/performance-service";
import {
  calcReviewAverage,
  formatScore,
  getCurrentReviewMonth,
  sortReviewsNewestFirst,
  sortReviewsOldestFirst,
  type Employee,
  type Review,
} from "@/types/performance";

type StaffListMode = "all" | "pending" | "reviewed";
type ActiveView = "overview" | "staff" | "analytics" | "ai";

const MANAGER_TOUR_STEPS: TourStep[] = [
  {
    targetId: "manager-month-kpis",
    title: "Live Monthly Cycle & Overview",
    description:
      "Crystal People automatically selects the active month (and advances when January arrives). Click the calendar pill anytime to jump to any Month & Year and inspect KPI metrics.",
  },
  {
    targetId: "manager-filters",
    title: "Department & Top Performers",
    description:
      "Filter the 20-person Crystal team by Department (Operations, Logistics, Engineering, etc.) and view Top 3 Employees across all departments as well as each department's leader.",
  },
  {
    targetId: "manager-new-review",
    title: "AI Draft & Tone Assistant",
    description:
      "Click '+ New review' or 'Write review' on any employee card to score 1–5 across Output Quality, Attendance, and Teamwork. Inside the modal, use 'Enhance with AI' to turn rough bullet notes into balanced feedback.",
    aiTag: "Where AI is Used",
  },
  {
    targetId: "manager-sidebar",
    title: "Sidebar: Focused Lists, Charts & AI Hub",
    description:
      "Use the collapsible left sidebar to open focused All Staff, Pending, or Reviewed lists, inspect Overall & Department Charts, or open AI Insights & Usage.",
    aiTag: "Analytics & AI",
  },
];

function sanitizeCsvCell(value: string | number): string {
  const str = String(value);
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export default function ManagerDashboardPage() {
  const router = useRouter();
  const { session, isHydrated, logout } = useAuth();

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    getCurrentReviewMonth()
  );
  const [activeView, setActiveView] = useState<ActiveView>("overview");
  const [staffListMode, setStaffListMode] = useState<StaffListMode>("all");
  const [selectedDepartment, setSelectedDepartment] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");

  // Sidebar #02 collapse & accordion states
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<{
    reviews: boolean;
    analytics: boolean;
    departments: boolean;
  }>({
    reviews: true,
    analytics: false,
    departments: false,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [setupStatus, setSetupStatus] = useState<{
    configured: boolean;
    schemaReady: boolean;
    error: string | null;
  }>({ configured: true, schemaReady: true, error: null });

  const [modalOpen, setModalOpen] = useState(false);
  const [modalEmployeeId, setModalEmployeeId] = useState<string | undefined>(
    undefined
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [replayNonce, setReplayNonce] = useState(0);

  // AI Hub live team summary state
  const [aiEnhanceCount, setAiEnhanceCount] = useState(0);
  const [teamAiBullets, setTeamAiBullets] = useState<string[] | null>(null);
  const [isGeneratingTeamAi, setIsGeneratingTeamAi] = useState(false);
  const [teamAiError, setTeamAiError] = useState<string | null>(null);

  useEffect(() => {
    if (!isHydrated) return;
    if (!session) {
      router.replace("/login");
    } else if (session.role !== "manager") {
      router.replace("/employee");
    }
  }, [session, isHydrated, router]);

  useEffect(() => {
    if (!isHydrated || session?.role !== "manager") return;
    let active = true;
    fetchDashboardData().then((res) => {
      if (!active) return;
      setEmployees(res.employees);
      setReviews(res.reviews);
      setSetupStatus({
        configured: res.configured,
        schemaReady: res.schemaReady,
        error: res.error,
      });
      setIsLoading(false);
    });
    return () => {
      active = false;
    };
  }, [isHydrated, session]);

  const departments = useMemo(() => {
    const set = new Set(employees.map((e) => e.department));
    return ["All", ...Array.from(set).sort()];
  }, [employees]);

  const scopedEmployees = useMemo(() => {
    if (selectedDepartment === "All") return employees;
    return employees.filter((e) => e.department === selectedDepartment);
  }, [employees, selectedDepartment]);

  const scopedEmployeeIds = useMemo(
    () => new Set(scopedEmployees.map((e) => e.id)),
    [scopedEmployees]
  );

  const monthReviewByEmployee = useMemo(() => {
    const map = new Map<string, Review>();
    for (const review of reviews) {
      if (review.review_month === selectedMonth) {
        map.set(review.employee_id, review);
      }
    }
    return map;
  }, [reviews, selectedMonth]);

  const stats = useMemo(() => {
    const total = scopedEmployees.length;
    let submitted = 0;
    let avgSum = 0;
    let oqSum = 0;
    let attSum = 0;
    let twSum = 0;

    for (const emp of scopedEmployees) {
      const rev = monthReviewByEmployee.get(emp.id);
      if (rev) {
        submitted += 1;
        avgSum += calcReviewAverage(rev);
        oqSum += rev.output_quality;
        attSum += rev.attendance;
        twSum += rev.teamwork;
      }
    }

    const pending = Math.max(0, total - submitted);
    const teamAverage = submitted > 0 ? formatScore(avgSum / submitted) : "—";

    return {
      total,
      submitted,
      pending,
      teamAverage,
      avgOutputQuality: submitted > 0 ? oqSum / submitted : null,
      avgAttendance: submitted > 0 ? attSum / submitted : null,
      avgTeamwork: submitted > 0 ? twSum / submitted : null,
    };
  }, [scopedEmployees, monthReviewByEmployee]);

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedEmployees.filter((emp) => {
      const hasReview = monthReviewByEmployee.has(emp.id);
      if (activeView === "staff") {
        if (staffListMode === "pending" && hasReview) return false;
        if (staffListMode === "reviewed" && !hasReview) return false;
      }
      if (!q) return true;
      return (
        emp.name.toLowerCase().includes(q) ||
        emp.role.toLowerCase().includes(q) ||
        emp.department.toLowerCase().includes(q)
      );
    });
  }, [scopedEmployees, monthReviewByEmployee, activeView, staffListMode, searchQuery]);

  const monthlyTrendData: MonthlyChartPoint[] = useMemo(() => {
    const ordered = sortReviewsOldestFirst(
      reviews.filter((r) => scopedEmployeeIds.has(r.employee_id))
    );
    const byMonth = new Map<
      string,
      { oq: number; att: number; tw: number; count: number }
    >();

    for (const r of ordered) {
      const prev = byMonth.get(r.review_month) ?? {
        oq: 0,
        att: 0,
        tw: 0,
        count: 0,
      };
      prev.oq += r.output_quality;
      prev.att += r.attendance;
      prev.tw += r.teamwork;
      prev.count += 1;
      byMonth.set(r.review_month, prev);
    }

    return Array.from(byMonth.entries()).map(([month, agg]) => ({
      month,
      output_quality: agg.oq / agg.count,
      attendance: agg.att / agg.count,
      teamwork: agg.tw / agg.count,
      average: (agg.oq + agg.att + agg.tw) / (agg.count * 3),
      reviewCount: agg.count,
    }));
  }, [reviews, scopedEmployeeIds]);

  const departmentChartData: DepartmentChartPoint[] = useMemo(() => {
    const deptGroups = new Map<string, Employee[]>();
    for (const emp of employees) {
      const list = deptGroups.get(emp.department) ?? [];
      list.push(emp);
      deptGroups.set(emp.department, list);
    }

    return Array.from(deptGroups.entries())
      .map(([department, members]) => {
        let reviewedCount = 0;
        let oq = 0;
        let att = 0;
        let tw = 0;
        for (const m of members) {
          const rev = monthReviewByEmployee.get(m.id);
          if (rev) {
            reviewedCount += 1;
            oq += rev.output_quality;
            att += rev.attendance;
            tw += rev.teamwork;
          }
        }
        return {
          department,
          employeeCount: members.length,
          reviewedCount,
          average:
            reviewedCount > 0 ? (oq + att + tw) / (reviewedCount * 3) : null,
          output_quality: reviewedCount > 0 ? oq / reviewedCount : null,
          attendance: reviewedCount > 0 ? att / reviewedCount : null,
          teamwork: reviewedCount > 0 ? tw / reviewedCount : null,
        };
      })
      .sort((a, b) => (b.average ?? -1) - (a.average ?? -1));
  }, [employees, monthReviewByEmployee]);

  function openNewReview(employeeId?: string) {
    setModalEmployeeId(employeeId ?? scopedEmployees[0]?.id ?? employees[0]?.id);
    setModalOpen(true);
  }

  function handleReviewSaved(saved: Review) {
    setReviews((prev) => {
      const without = prev.filter(
        (r) =>
          !(
            r.employee_id === saved.employee_id &&
            r.review_month === saved.review_month
          )
      );
      return sortReviewsNewestFirst([saved, ...without]);
    });
    const empName =
      employees.find((e) => e.id === saved.employee_id)?.name ?? "Employee";
    setToastMessage(`Saved ${saved.review_month} review for ${empName}.`);
    setTimeout(() => setToastMessage(null), 4000);
  }

  function handleDownloadMonthlyReport() {
    const header = [
      "Month",
      "Employee",
      "Role",
      "Department",
      "Status",
      "Output Quality",
      "Attendance",
      "Teamwork",
      "Average",
      "Manager Comment",
    ];
    const rows = scopedEmployees.map((emp) => {
      const rev = monthReviewByEmployee.get(emp.id);
      if (!rev) {
        return [
          selectedMonth,
          emp.name,
          emp.role,
          emp.department,
          "Pending",
          "",
          "",
          "",
          "",
          "",
        ];
      }
      return [
        selectedMonth,
        emp.name,
        emp.role,
        emp.department,
        "Reviewed",
        rev.output_quality,
        rev.attendance,
        rev.teamwork,
        formatScore(calcReviewAverage(rev)),
        rev.comment,
      ];
    });

    const csv = [header, ...rows]
      .map((row) => row.map(sanitizeCsvCell).join(","))
      .join("\r\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `crystal-people-${selectedMonth.toLowerCase().replace(/\s+/g, "-")}-${selectedDepartment.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  async function handleGenerateTeamReport() {
    setIsGeneratingTeamAi(true);
    setTeamAiError(null);
    const comments: string[] = [];
    for (const emp of scopedEmployees) {
      const rev = monthReviewByEmployee.get(emp.id);
      if (rev?.comment) {
        comments.push(`${emp.name} (${emp.department}): ${rev.comment}`);
      }
    }

    try {
      const res = await fetch("/api/ai-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "team_report",
          reviewMonth: selectedMonth,
          department:
            selectedDepartment === "All"
              ? "All Departments"
              : selectedDepartment,
          stats: {
            total: stats.total,
            submitted: stats.submitted,
            teamAverage: stats.teamAverage,
          },
          comments,
        }),
      });
      const data = (await res.json()) as { bullets?: string[]; error?: string };
      if (!res.ok || !data.bullets) {
        setTeamAiError(data.error ?? "Unable to generate AI executive summary.");
        return;
      }
      setTeamAiBullets(data.bullets);
      setAiEnhanceCount((c) => c + 1);
    } catch {
      setTeamAiError("Network error while reaching AI service.");
    } finally {
      setIsGeneratingTeamAi(false);
    }
  }

  function navigateToStaffList(mode: StaffListMode) {
    setActiveView("staff");
    setStaffListMode(mode);
    setMobileMenuOpen(false);
  }

  function navigateToView(view: ActiveView) {
    setActiveView(view);
    setMobileMenuOpen(false);
  }

  if (!isHydrated || session?.role !== "manager") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC]">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#0B1F48]/20 border-t-[#0B1F48]" />
      </div>
    );
  }

  const pageTitle =
    activeView === "overview"
      ? "Manager overview"
      : activeView === "staff"
      ? staffListMode === "pending"
        ? "Pending reviews"
        : staffListMode === "reviewed"
        ? "Reviewed staff"
        : "All staff"
      : activeView === "analytics"
      ? "Overall & department analytics"
      : "AI insights & usage";

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between px-6 py-7 text-white">
      <div>
        <div className="pb-6">
          <CrystalLogo variant="dark" />
          <p className="mt-2 text-xs font-medium text-slate-300">
            {session.managerId ?? "MGR-001"} · Cold Chain People
          </p>
        </div>

        <nav aria-label="Manager sidebar navigation" className="divide-y divide-white/10">
          {/* Home / Overview */}
          <div className="py-2.5">
            <button
              type="button"
              onClick={() => navigateToView("overview")}
              className={`flex w-full items-center gap-2.5 py-1 text-left text-sm font-semibold transition ${
                activeView === "overview"
                  ? "text-[#F5B81C]"
                  : "text-white hover:text-[#F5B81C]"
              }`}
            >
              <Home className="h-4 w-4 text-[#F5B81C]" />
              Overview
            </button>
          </div>

          {/* Team Reviews Accordion -> Dedicated Sub-pages */}
          <div className="py-2.5">
            <button
              type="button"
              onClick={() =>
                setOpenGroups((g) => ({ ...g, reviews: !g.reviews }))
              }
              className="flex w-full items-center justify-between py-1 text-left text-sm font-semibold text-white transition hover:text-[#F5B81C]"
            >
              <span className="flex items-center gap-2.5">
                <LayoutGrid className="h-4 w-4 text-[#F5B81C]" />
                Team Reviews
              </span>
              <ChevronDown
                className={`h-4 w-4 text-slate-300 transition-transform ${
                  openGroups.reviews ? "rotate-180" : ""
                }`}
              />
            </button>

            {openGroups.reviews && (
              <div className="mt-2 space-y-1 pl-6">
                {(
                  [
                    { id: "all", label: `All Staff (${stats.total})` },
                    { id: "pending", label: `Pending (${stats.pending})` },
                    { id: "reviewed", label: `Reviewed (${stats.submitted})` },
                  ] as const
                ).map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => navigateToStaffList(sub.id)}
                    className={`block w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition ${
                      activeView === "staff" && staffListMode === sub.id
                        ? "bg-white/15 font-bold text-[#F5B81C]"
                        : "text-slate-300 hover:bg-white/8 hover:text-white"
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Charts & Analytics Accordion */}
          <div className="py-2.5">
            <button
              type="button"
              onClick={() => {
                setActiveView("analytics");
                setOpenGroups((g) => ({ ...g, analytics: !g.analytics }));
              }}
              className="flex w-full items-center justify-between py-1 text-left text-sm font-semibold text-white transition hover:text-[#F5B81C]"
            >
              <span className="flex items-center gap-2.5">
                <BarChart3 className="h-4 w-4 text-[#F5B81C]" />
                Charts &amp; Analytics
              </span>
              <ChevronDown
                className={`h-4 w-4 text-slate-300 transition-transform ${
                  openGroups.analytics ? "rotate-180" : ""
                }`}
              />
            </button>

            {openGroups.analytics && (
              <div className="mt-2 space-y-1 pl-6">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDepartment("All");
                    navigateToView("analytics");
                  }}
                  className={`block w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition ${
                    activeView === "analytics" && selectedDepartment === "All"
                      ? "bg-white/15 font-bold text-[#F5B81C]"
                      : "text-slate-300 hover:bg-white/8 hover:text-white"
                  }`}
                >
                  Overall Monthly Trends
                </button>
                <button
                  type="button"
                  onClick={() => navigateToView("analytics")}
                  className={`block w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition ${
                    activeView === "analytics" && selectedDepartment !== "All"
                      ? "bg-white/15 font-bold text-[#F5B81C]"
                      : "text-slate-300 hover:bg-white/8 hover:text-white"
                  }`}
                >
                  Department-Wise Charts
                </button>
              </div>
            )}
          </div>

          {/* Departments Accordion */}
          <div className="py-2.5">
            <button
              type="button"
              onClick={() =>
                setOpenGroups((g) => ({ ...g, departments: !g.departments }))
              }
              className="flex w-full items-center justify-between py-1 text-left text-sm font-semibold text-white transition hover:text-[#F5B81C]"
            >
              <span>Departments</span>
              <ChevronDown
                className={`h-4 w-4 text-slate-300 transition-transform ${
                  openGroups.departments ? "rotate-180" : ""
                }`}
              />
            </button>

            {openGroups.departments && (
              <div className="crystal-scrollbar-dark mt-2 max-h-44 space-y-1 overflow-y-auto pl-4">
                {departments.map((dept) => (
                  <button
                    key={dept}
                    type="button"
                    onClick={() => {
                      setSelectedDepartment(dept);
                      setMobileMenuOpen(false);
                    }}
                    className={`block w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition ${
                      selectedDepartment === dept
                        ? "bg-white/15 font-bold text-[#F5B81C]"
                        : "text-slate-300 hover:bg-white/8 hover:text-white"
                    }`}
                  >
                    {dept}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* AI Insights & Usage */}
          <div className="py-2.5">
            <button
              type="button"
              onClick={() => navigateToView("ai")}
              className={`flex w-full items-center justify-between py-1 text-left text-sm font-semibold transition ${
                activeView === "ai"
                  ? "text-[#F5B81C]"
                  : "text-white hover:text-[#F5B81C]"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Bot className="h-4 w-4 text-[#F5B81C]" />
                AI Insights &amp; Usage
              </span>
              <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold text-[#F5B81C]">
                Gemini
              </span>
            </button>
          </div>

          {/* Guided Tour Trigger */}
          <div className="py-2.5">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setReplayNonce((n) => n + 1);
              }}
              className="flex w-full items-center gap-2.5 py-1 text-left text-sm font-medium text-slate-200 transition hover:text-[#F5B81C]"
            >
              <HelpCircle className="h-4 w-4 text-slate-300" />
              Guided Tour
            </button>
          </div>
        </nav>

        {/* Quick Find Input */}
        <div className="mt-6">
          <label
            htmlFor="sidebar-quick-search"
            className="mb-2 block text-xs font-semibold text-white"
          >
            Quick find employee
          </label>
          <input
            id="sidebar-quick-search"
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              if (activeView !== "staff") {
                setActiveView("staff");
                setStaffListMode("all");
              }
            }}
            placeholder="Search name or role..."
            className="w-full rounded-md bg-white px-3 py-2 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#F5B81C]"
          />
        </div>
      </div>

      <div className="mt-8 border-t border-white/10 pt-4 text-[11px] leading-relaxed text-slate-300/80">
        <p className="font-semibold text-white/90">Crystal Group Prototype</p>
        <p>Cold Chain Solution Company</p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      {/* Desktop Full-Height Left Sidebar */}
      <aside
        data-tour="manager-sidebar"
        aria-label="Manager primary sidebar"
        className={`relative hidden shrink-0 bg-[#0B1F48] transition-all duration-300 lg:block ${
          sidebarOpen ? "w-68" : "w-0"
        }`}
      >
        <div
          className={`crystal-scrollbar-dark h-full overflow-y-auto transition-opacity duration-200 ${
            sidebarOpen ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
        >
          {sidebarContent}
        </div>

        <button
          type="button"
          onClick={() => setSidebarOpen((open) => !open)}
          aria-label={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
          className="fixed top-6 z-40 flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-[#0B1F48] text-white shadow-lg transition-all duration-300 hover:bg-[#132f69]"
          style={{
            left: sidebarOpen ? "calc(17rem - 20px)" : "16px",
          }}
        >
          <Menu className="h-4 w-4" />
        </button>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="crystal-scrollbar-dark relative z-10 h-full w-72 overflow-y-auto bg-[#0B1F48] shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close sidebar menu"
              className="absolute top-4 right-4 rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Right Main Content Pane */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
          <div
            className={`mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8 ${
              !sidebarOpen ? "lg:pl-16" : ""
            }`}
          >
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open sidebar navigation"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0B1F48] text-white shadow-xs lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Crystal People · Manager Workspace
              </span>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right leading-tight">
                <p className="text-sm font-bold text-[#0B1F48]">
                  {session.name} ({session.managerId ?? "MGR-001"})
                </p>
                <p className="text-xs font-medium text-slate-500">Manager</p>
              </div>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-slate-400 hover:bg-slate-50"
              >
                <LogOut className="h-3.5 w-3.5 text-slate-500" />
                Log out
              </button>
            </div>
          </div>
        </header>

        <main
          className={`mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-6 lg:px-8 ${
            !sidebarOpen ? "lg:pl-16" : ""
          }`}
        >
          <SetupBanner
            configured={setupStatus.configured}
            schemaReady={setupStatus.schemaReady}
            message={setupStatus.error}
          />

          {toastMessage && (
            <div className="mb-6 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 shadow-xs">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>{toastMessage}</span>
            </div>
          )}

          {/* Breadcrumbs */}
          <nav
            aria-label="Breadcrumb"
            className="mb-3 flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-500"
          >
            <button
              type="button"
              onClick={() => navigateToView("overview")}
              className={`inline-flex items-center gap-1 transition hover:text-[#0B1F48] ${
                activeView === "overview" ? "font-bold text-[#0B1F48]" : ""
              }`}
            >
              <Home className="h-3.5 w-3.5" />
              Overview
            </button>

            {activeView === "staff" && (
              <>
                <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                <span>Team Reviews</span>
                <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                <span className="font-bold text-[#0B1F48]">
                  {staffListMode === "pending"
                    ? "Pending"
                    : staffListMode === "reviewed"
                    ? "Reviewed"
                    : "All Staff"}
                </span>
              </>
            )}

            {activeView === "analytics" && (
              <>
                <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                <span className="font-bold text-[#0B1F48]">
                  Charts &amp; Analytics
                </span>
              </>
            )}

            {activeView === "ai" && (
              <>
                <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                <span className="font-bold text-[#0B1F48]">
                  AI Insights &amp; Usage
                </span>
              </>
            )}
          </nav>

          {/* Header Row + Month-Year Calendar Picker */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#0B1F48] sm:text-3xl">
                {pageTitle}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <MonthYearPicker
                  id="manager-month-picker"
                  value={selectedMonth}
                  onChange={setSelectedMonth}
                  size="sm"
                />
                <span className="text-xs font-medium text-slate-500">
                  {activeView === "staff"
                    ? `${filteredEmployees.length} ${
                        staffListMode === "pending"
                          ? "pending"
                          : staffListMode === "reviewed"
                          ? "reviewed"
                          : "total"
                      } in ${
                        selectedDepartment === "All"
                          ? "All Departments"
                          : selectedDepartment
                      }`
                    : selectedDepartment === "All"
                    ? `Showing all ${employees.length} team members`
                    : `Showing ${scopedEmployees.length} in ${selectedDepartment}`}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleDownloadMonthlyReport}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-[#0B1F48] shadow-xs transition hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                {selectedMonth.split(" ")[0]} report (CSV)
              </button>

              <button
                data-tour="manager-new-review"
                type="button"
                onClick={() => openNewReview()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#F5B81C] px-4 py-2.5 text-sm font-bold text-[#0B1F48] shadow-xs transition hover:bg-[#e7aa10] active:scale-[0.99]"
              >
                <Plus className="h-4 w-4 stroke-[2.5]" />
                New review
              </button>
            </div>
          </div>

          {/* VIEW 1: OVERVIEW (Home Dashboard with KPIs, Top Performers, and All Staff Grid) */}
          {activeView === "overview" && (
            <>
              {/* 4 KPI Stat Cards */}
              <section
                data-tour="manager-month-kpis"
                aria-label="Monthly review overview"
                className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
              >
                <button
                  type="button"
                  onClick={() => navigateToStaffList("all")}
                  className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white text-left shadow-xs transition hover:border-[#0B1F48]/40 hover:shadow-sm"
                >
                  <div className="h-1 w-full bg-[#0B1F48]" />
                  <div className="p-5">
                    <p className="text-3xl font-extrabold text-[#0B1F48]">
                      {stats.total}
                    </p>
                    <p className="mt-1 text-xs font-medium text-slate-500">
                      {selectedDepartment === "All"
                        ? "Total employees"
                        : `${selectedDepartment} staff`}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => navigateToStaffList("reviewed")}
                  className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white text-left shadow-xs transition hover:border-[#0B1F48]/40 hover:shadow-sm"
                >
                  <div className="h-1 w-full bg-[#0B1F48]" />
                  <div className="p-5">
                    <p className="text-3xl font-extrabold text-[#0B1F48]">
                      {stats.submitted}
                    </p>
                    <p className="mt-1 text-xs font-medium text-slate-500">
                      Reviews submitted ({selectedMonth.split(" ")[0]})
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => navigateToStaffList("pending")}
                  className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white text-left shadow-xs transition hover:border-[#F5B81C] hover:shadow-sm"
                >
                  <div className="h-1 w-full bg-[#F5B81C]" />
                  <div className="p-5">
                    <p className="text-3xl font-extrabold text-[#0B1F48]">
                      {stats.pending}
                    </p>
                    <p className="mt-1 text-xs font-medium text-slate-500">
                      Pending reviews
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => navigateToView("analytics")}
                  className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white text-left shadow-xs transition hover:border-[#0B1F48]/40 hover:shadow-sm"
                >
                  <div className="h-1 w-full bg-[#0B1F48]" />
                  <div className="p-5">
                    <p className="text-3xl font-extrabold text-[#0B1F48]">
                      {stats.teamAverage}
                      <span className="ml-1 text-sm font-semibold text-slate-400">
                        / 5
                      </span>
                    </p>
                    <p className="mt-1 text-xs font-medium text-slate-500">
                      Average score ({selectedMonth.split(" ")[0]})
                    </p>
                  </div>
                </button>
              </section>

              {/* Department Filter Chips */}
              <section
                data-tour="manager-filters"
                className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-xs font-bold uppercase tracking-wide text-slate-400">
                    Department:
                  </span>
                  {departments.map((dept) => {
                    const active = selectedDepartment === dept;
                    return (
                      <button
                        key={dept}
                        type="button"
                        onClick={() => setSelectedDepartment(dept)}
                        className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                          active
                            ? "bg-[#0B1F48] text-white shadow-xs"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-[#0B1F48]"
                        }`}
                      >
                        {dept}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Top 3 Overall & Top by Department */}
              {!isLoading && (
                <TopPerformersSection
                  employees={employees}
                  monthReviewByEmployee={monthReviewByEmployee}
                  selectedMonth={selectedMonth}
                  selectedDepartment={selectedDepartment}
                  onSelectDepartment={setSelectedDepartment}
                  onInspectReview={(empId) => openNewReview(empId)}
                />
              )}
            </>
          )}

          {/* VIEW 2: FOCUSED STAFF LIST PAGE (All Staff / Pending / Reviewed — NO KPI or Top cards) */}
          {activeView === "staff" && (
            <>
              <section
                data-tour="manager-filters"
                className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-xs font-bold uppercase tracking-wide text-slate-400">
                    Department:
                  </span>
                  {departments.map((dept) => {
                    const active = selectedDepartment === dept;
                    return (
                      <button
                        key={dept}
                        type="button"
                        onClick={() => setSelectedDepartment(dept)}
                        className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                          active
                            ? "bg-[#0B1F48] text-white shadow-xs"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-[#0B1F48]"
                        }`}
                      >
                        {dept}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-3.5 flex flex-col justify-between gap-3 border-t border-slate-100 pt-3.5 sm:flex-row sm:items-center">
                  <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
                    {(
                      [
                        { id: "all", label: `All Staff (${stats.total})` },
                        { id: "pending", label: `Pending (${stats.pending})` },
                        { id: "reviewed", label: `Reviewed (${stats.submitted})` },
                      ] as const
                    ).map((tab) => {
                      const active = staffListMode === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setStaffListMode(tab.id)}
                          className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
                            active
                              ? "bg-white text-[#0B1F48] shadow-xs"
                              : "text-slate-600 hover:text-[#0B1F48]"
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="relative w-full sm:w-64">
                    <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search by name"
                      aria-label="Search employees by name, role, or department"
                      className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3.5 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B1F48] focus:outline-none focus:ring-2 focus:ring-[#0B1F48]/15"
                    />
                  </div>
                </div>
              </section>

              {isLoading ? (
                <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
                    />
                  ))}
                </div>
              ) : filteredEmployees.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                  <p className="text-sm font-semibold text-slate-700">
                    {staffListMode === "pending"
                      ? `All employees in ${
                          selectedDepartment === "All"
                            ? "this view"
                            : selectedDepartment
                        } have been reviewed for ${selectedMonth}.`
                      : "No employees match your current filter."}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDepartment("All");
                      setSearchQuery("");
                    }}
                    className="mt-3 text-xs font-bold text-[#0B1F48] underline underline-offset-4"
                  >
                    Reset department &amp; search filters
                  </button>
                </div>
              ) : (
                <section
                  aria-label="Focused employee list"
                  className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
                >
                  {filteredEmployees.map((emp) => {
                    const review = monthReviewByEmployee.get(emp.id);
                    const avg = review
                      ? formatScore(calcReviewAverage(review))
                      : null;

                    return (
                      <article
                        key={emp.id}
                        className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition hover:border-slate-300 hover:shadow-sm"
                      >
                        <div>
                          <div className="flex items-center gap-3.5">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0B1F48] text-xs font-bold text-white">
                              {emp.avatar_initials}
                            </div>
                            <div className="min-w-0">
                              <h2 className="truncate text-sm font-bold text-[#0B1F48]">
                                {emp.name}
                              </h2>
                              <p className="truncate text-xs text-slate-500">
                                {emp.role} · {emp.department}
                              </p>
                            </div>
                          </div>

                          {/* Show score breakdown & feedback snippet on Reviewed view */}
                          {staffListMode === "reviewed" && review && (
                            <div className="mt-3.5 space-y-2 border-t border-slate-100 pt-3">
                              <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[#0B1F48]">
                                  OQ {review.output_quality}/5
                                </span>
                                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[#0B1F48]">
                                  Att {review.attendance}/5
                                </span>
                                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[#0B1F48]">
                                  TW {review.teamwork}/5
                                </span>
                              </div>
                              <p className="line-clamp-2 text-xs leading-relaxed text-slate-600">
                                {review.comment}
                              </p>
                            </div>
                          )}
                        </div>

                        <div className="mt-5 flex items-center justify-between gap-3">
                          {review && avg ? (
                            <span className="inline-flex items-center rounded-full bg-[#0B1F48]/8 px-2.5 py-1 text-xs font-bold text-[#0B1F48]">
                              Reviewed · {avg}/5
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full bg-[#F5B81C]/20 px-2.5 py-1 text-xs font-bold text-amber-900">
                              Pending
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => openNewReview(emp.id)}
                            className="text-xs font-bold text-[#0B1F48] underline decoration-slate-300 underline-offset-4 transition hover:decoration-[#0B1F48]"
                          >
                            {review ? "Update review" : "Write review"}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </section>
              )}
            </>
          )}

          {/* VIEW 3: ANALYTICS & CHARTS */}
          {activeView === "analytics" && (
            <section className="mt-6 space-y-6">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-xs font-bold uppercase tracking-wide text-slate-400">
                    Department:
                  </span>
                  {departments.map((dept) => {
                    const active = selectedDepartment === dept;
                    return (
                      <button
                        key={dept}
                        type="button"
                        onClick={() => setSelectedDepartment(dept)}
                        className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                          active
                            ? "bg-[#0B1F48] text-white shadow-xs"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-[#0B1F48]"
                        }`}
                      >
                        {dept}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                <div className="xl:col-span-2">
                  <MonthlyTrendChart
                    data={monthlyTrendData}
                    title={`Monthly Team Performance (${selectedDepartment})`}
                    subtitle="Hover any month to inspect Output Quality, Attendance, and Teamwork averages"
                  />
                </div>
                <DimensionBreakdownCard
                  outputQuality={stats.avgOutputQuality}
                  attendance={stats.avgAttendance}
                  teamwork={stats.avgTeamwork}
                  title={`${selectedMonth} Pillars`}
                  subtitle={
                    selectedDepartment === "All"
                      ? "Team averages across all reviewed staff"
                      : `${selectedDepartment} department pillar breakdown`
                  }
                />
              </div>

              <DepartmentBarChart
                data={departmentChartData}
                selectedDepartment={selectedDepartment}
                onSelectDepartment={setSelectedDepartment}
                title={`Department-Wise Report (${selectedMonth})`}
                subtitle="Click any department bar to filter dashboard trends"
              />
            </section>
          )}

          {/* VIEW 4: AI INSIGHTS & USAGE */}
          {activeView === "ai" && (
            <section className="mt-6 space-y-6">
              <div className="rounded-2xl bg-[#0B1F48] p-6 text-white shadow-md">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-[#F5B81C]">
                      <Sparkles className="h-3 w-3" />
                      Powered by Google Gemini (gemini-3.5-flash-lite)
                    </span>
                    <h2 className="mt-2 text-lg font-extrabold">
                      AI Monthly Executive Report · {selectedMonth}
                    </h2>
                    <p className="mt-1 text-xs text-slate-300">
                      Synthesizes scores and manager feedback for{" "}
                      {selectedDepartment === "All"
                        ? "all departments"
                        : selectedDepartment}
                      .
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleGenerateTeamReport}
                    disabled={isGeneratingTeamAi}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#F5B81C] px-4 py-2.5 text-xs font-bold text-[#0B1F48] shadow-xs transition hover:bg-[#e7aa10] disabled:opacity-60"
                  >
                    {isGeneratingTeamAi ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    {teamAiBullets
                      ? "Refresh AI Month Report"
                      : "Generate AI Month Report"}
                  </button>
                </div>

                <div className="mt-5 space-y-3">
                  {teamAiError && (
                    <div className="rounded-xl border border-amber-300/30 bg-white/10 px-4 py-3 text-sm text-amber-200">
                      {teamAiError}
                    </div>
                  )}

                  {teamAiBullets ? (
                    teamAiBullets.map((b, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/8 px-4 py-3.5 text-sm leading-relaxed text-slate-100"
                      >
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F5B81C]" />
                        <span>{b}</span>
                      </div>
                    ))
                  ) : (
                    <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-4 text-sm text-slate-200">
                      Click &ldquo;Generate AI Month Report&rdquo; to produce a
                      3-bullet executive pulse for {selectedMonth}.
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <span className="rounded-full bg-[#0B1F48]/8 px-2.5 py-1 text-[11px] font-bold text-[#0B1F48]">
                    1 · Manager Review Modal
                  </span>
                  <h3 className="mt-3 text-sm font-extrabold text-[#0B1F48]">
                    Draft &amp; Tone Assistant
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    When you enter rough bullet points (e.g., &ldquo;good dock
                    SLA, late twice&rdquo;), clicking{" "}
                    <strong>Enhance with AI</strong> rewrites them into balanced,
                    constructive feedback aligned to your 1–5 scores.
                  </p>
                  <p className="mt-3 text-[11px] font-bold text-slate-500">
                    Session enhancements: {aiEnhanceCount}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <span className="rounded-full bg-[#F5B81C]/20 px-2.5 py-1 text-[11px] font-bold text-amber-900">
                    2 · Employee Dashboard
                  </span>
                  <h3 className="mt-3 text-sm font-extrabold text-[#0B1F48]">
                    AI Performance Coach
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    Analyzes an employee&apos;s multi-month score history and
                    manager notes to surface their top strength, growth priority,
                    and one concrete next-month action.
                  </p>
                  <p className="mt-3 text-[11px] font-bold text-slate-500">
                    Endpoint: POST /api/ai-review
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800">
                    3 · Security &amp; Guardrails
                  </span>
                  <h3 className="mt-3 text-sm font-extrabold text-[#0B1F48]">
                    Server-Side BFF Isolation
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    The Gemini API key never leaves the server. Every request is
                    schema-validated, rate-limited per IP, and never alters
                    numerical 1–5 scores automatically.
                  </p>
                  <p className="mt-3 text-[11px] font-bold text-slate-500">
                    Status: Active &amp; Protected
                  </p>
                </div>
              </div>
            </section>
          )}
        </main>
      </div>

      <ReviewModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        employees={employees}
        existingReviews={reviews}
        initialEmployeeId={modalEmployeeId}
        initialMonth={selectedMonth}
        onSaved={handleReviewSaved}
        onAiEnhanced={() => setAiEnhanceCount((c) => c + 1)}
      />

      <GuidedTour
        storageKey="crystal_tour_completed_manager_v1"
        steps={MANAGER_TOUR_STEPS}
        replayNonce={replayNonce}
      />
    </div>
  );
}
