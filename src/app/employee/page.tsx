"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { HelpCircle, Loader2, RefreshCw, Sparkles } from "lucide-react";
import { GuidedTour, type TourStep } from "@/components/GuidedTour";
import {
  DimensionBreakdownCard,
  MonthlyTrendChart,
  type MonthlyChartPoint,
} from "@/components/PerformanceCharts";
import { SetupBanner } from "@/components/SetupBanner";
import { TopNav } from "@/components/TopNav";
import { useAuth } from "@/context/AuthContext";
import { fetchEmployeeReviews } from "@/lib/performance-service";
import {
  calcReviewAverage,
  formatScore,
  sortReviewsOldestFirst,
  type Review,
} from "@/types/performance";

const EMPLOYEE_TOUR_STEPS: TourStep[] = [
  {
    targetId: "employee-charts",
    title: "Your Monthly Performance Analytics",
    description:
      "Track how your Output Quality, Attendance, and Teamwork evolve month by month. Hover any month point to inspect detailed scores.",
  },
  {
    targetId: "employee-ai-coach",
    title: "Where AI Works: Performance Coach",
    description:
      "Google Gemini analyzes your recent monthly scores and manager comments to highlight your top strength, focus area, and one practical action for next month.",
    aiTag: "AI Coaching",
  },
  {
    targetId: "employee-timeline",
    title: "Your Monthly Feedback Timeline",
    description:
      "Scroll through every monthly check-in in chronological order. Scores of 3 or below are highlighted in gold so growth priorities stand out immediately.",
  },
];

function ScoreBadge({ label, score }: { label: string; score: number }) {
  const highlightLow = score <= 3;
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ${
        highlightLow
          ? "bg-[#F5B81C] text-[#0B1F48]"
          : "bg-[#0B1F48] text-white"
      }`}
    >
      {label} {score}/5
    </span>
  );
}

interface EmployeeSessionData {
  employeeId: string;
  name: string;
  roleTitle: string;
  department: string;
  avatarInitials: string;
}

function EmployeeDashboardContent({
  employee,
  onReplayTour,
}: {
  employee: EmployeeSessionData;
  onReplayTour: () => void;
}) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isLoadingReviews, setIsLoadingReviews] = useState(true);
  const [setupStatus, setSetupStatus] = useState<{
    configured: boolean;
    schemaReady: boolean;
    error: string | null;
  }>({ configured: true, schemaReady: true, error: null });

  const [coachBullets, setCoachBullets] = useState<string[] | null>(null);
  const [isGeneratingCoach, setIsGeneratingCoach] = useState(false);
  const [coachError, setCoachError] = useState<string | null>(null);

  const generateCoaching = useCallback(
    async (reviewList: Review[]) => {
      if (reviewList.length === 0) return;

      setIsGeneratingCoach(true);
      setCoachError(null);

      try {
        const res = await fetch("/api/ai-review", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "employee_coach",
            employeeName: employee.name,
            employeeRole: employee.roleTitle,
            department: employee.department,
            reviews: reviewList.slice(0, 6).map((r) => ({
              review_month: r.review_month,
              output_quality: r.output_quality,
              attendance: r.attendance,
              teamwork: r.teamwork,
              comment: r.comment,
            })),
          }),
        });

        const data = (await res.json()) as {
          bullets?: string[];
          error?: string;
        };

        if (!res.ok || !data.bullets) {
          setCoachError(data.error ?? "Unable to generate AI coaching right now.");
          return;
        }

        setCoachBullets(data.bullets);
      } catch {
        setCoachError("Network error while reaching AI Performance Coach.");
      } finally {
        setIsGeneratingCoach(false);
      }
    },
    [employee]
  );

  useEffect(() => {
    let active = true;

    fetchEmployeeReviews(employee.employeeId).then((res) => {
      if (!active) return;
      setReviews(res.reviews);
      setSetupStatus({
        configured: res.configured,
        schemaReady: res.schemaReady,
        error: res.error,
      });
      setIsLoadingReviews(false);

      if (res.reviews.length > 0) {
        generateCoaching(res.reviews);
      }
    });

    return () => {
      active = false;
    };
  }, [employee.employeeId, generateCoaching]);

  const overallMetrics = useMemo(() => {
    if (reviews.length === 0) {
      return {
        overallAverage: null,
        avgOutputQuality: null,
        avgAttendance: null,
        avgTeamwork: null,
      };
    }
    let avgSum = 0;
    let oqSum = 0;
    let attSum = 0;
    let twSum = 0;
    for (const r of reviews) {
      avgSum += calcReviewAverage(r);
      oqSum += r.output_quality;
      attSum += r.attendance;
      twSum += r.teamwork;
    }
    return {
      overallAverage: formatScore(avgSum / reviews.length),
      avgOutputQuality: oqSum / reviews.length,
      avgAttendance: attSum / reviews.length,
      avgTeamwork: twSum / reviews.length,
    };
  }, [reviews]);

  const chartData: MonthlyChartPoint[] = useMemo(() => {
    return sortReviewsOldestFirst(reviews).map((r) => ({
      month: r.review_month,
      average: calcReviewAverage(r),
      output_quality: r.output_quality,
      attendance: r.attendance,
      teamwork: r.teamwork,
      reviewCount: 1,
    }));
  }, [reviews]);

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <SetupBanner
        configured={setupStatus.configured}
        schemaReady={setupStatus.schemaReady}
        message={setupStatus.error}
      />

      {/* Personal Header Card */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
        <div className="absolute inset-y-0 left-0 w-1.5 bg-[#F5B81C]" />
        <div className="flex flex-col justify-between gap-4 pl-2 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#0B1F48] text-base font-extrabold text-white">
              {employee.avatarInitials}
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-[#0B1F48] sm:text-2xl">
                {employee.name}
              </h1>
              <p className="text-sm font-medium text-slate-500">
                {employee.roleTitle} · {employee.department}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 sm:justify-end">
            <button
              type="button"
              onClick={onReplayTour}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-[#0B1F48]"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              Guide
            </button>
            <div className="sm:text-right">
              <p className="text-3xl font-extrabold text-[#0B1F48]">
                {overallMetrics.overallAverage ?? "—"}
                <span className="ml-1 text-base font-semibold text-slate-400">
                  / 5
                </span>
              </p>
              <p className="text-xs font-medium text-slate-500">
                Overall average · {reviews.length}{" "}
                {reviews.length === 1 ? "review" : "reviews"}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Detailed Monthly Performance Charts */}
      <section
        data-tour="employee-charts"
        aria-label="Monthly performance charts"
        className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3"
      >
        <div className="lg:col-span-2">
          <MonthlyTrendChart
            data={chartData}
            title="Monthly Performance History"
            subtitle="Month-by-month trend across Output Quality, Attendance, and Teamwork"
          />
        </div>
        <DimensionBreakdownCard
          outputQuality={overallMetrics.avgOutputQuality}
          attendance={overallMetrics.avgAttendance}
          teamwork={overallMetrics.avgTeamwork}
          title="Career Pillar Averages"
          subtitle={`Averaged across ${reviews.length} monthly ${
            reviews.length === 1 ? "review" : "reviews"
          }`}
        />
      </section>

      {/* AI Performance Coach Card */}
      <section
        data-tour="employee-ai-coach"
        aria-label="AI Performance Coach"
        className="mt-6 rounded-2xl bg-[#0B1F48] p-6 text-white shadow-md"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-white">
              <Sparkles className="h-4 w-4 text-[#F5B81C]" />
              AI Performance Coach
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              Based on your last few months of scores and feedback.
            </p>
          </div>

          <button
            type="button"
            onClick={() => generateCoaching(reviews)}
            disabled={isGeneratingCoach || reviews.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#F5B81C] px-4 py-2 text-xs font-bold text-[#0B1F48] shadow-xs transition hover:bg-[#e7aa10] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isGeneratingCoach ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            {coachBullets ? "Refresh summary" : "Generate summary"}
          </button>
        </div>

        <div className="mt-5 space-y-3">
          {isLoadingReviews ? (
            <div className="h-24 animate-pulse rounded-xl bg-white/10" />
          ) : reviews.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-4 text-sm text-slate-200">
              No reviews have been logged for your profile yet. Once your manager
              submits a monthly check-in, your personalized AI coaching summary
              will appear here.
            </div>
          ) : isGeneratingCoach ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-14 animate-pulse rounded-xl bg-white/10"
                />
              ))}
            </div>
          ) : coachError ? (
            <div className="rounded-xl border border-amber-300/30 bg-white/10 px-4 py-3 text-sm text-amber-200">
              {coachError}
            </div>
          ) : coachBullets ? (
            coachBullets.map((bullet, idx) => (
              <div
                key={idx}
                className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/8 px-4 py-3.5 text-sm leading-relaxed text-slate-100"
              >
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F5B81C]" />
                <span>{bullet}</span>
              </div>
            ))
          ) : (
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-4 text-sm text-slate-200">
              Click &ldquo;Generate summary&rdquo; to analyze your recent reviews.
            </div>
          )}
        </div>
      </section>

      {/* Timeline View */}
      <section
        data-tour="employee-timeline"
        className="mt-8"
        aria-label="Monthly review timeline"
      >
        <h2 className="text-lg font-extrabold text-[#0B1F48]">
          Your timeline
        </h2>

        {isLoadingReviews ? (
          <div className="mt-4 space-y-4">
            {[0, 1].map((i) => (
              <div
                key={i}
                className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : reviews.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <p className="text-sm font-semibold text-slate-700">
              Your timeline is empty right now.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Monthly manager scores and feedback comments will appear here once
              submitted.
            </p>
          </div>
        ) : (
          <div className="relative mt-5 space-y-5 pl-7">
            <div
              aria-hidden="true"
              className="absolute top-2 bottom-2 left-2.5 w-px bg-slate-200"
            />

            {reviews.map((rev) => {
              const avg = formatScore(calcReviewAverage(rev));
              return (
                <article key={rev.id} className="relative">
                  <span
                    aria-hidden="true"
                    className="absolute top-5 -left-[23px] flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-[#0B1F48] bg-[#F5B81C]"
                  />

                  <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-base font-extrabold text-[#0B1F48]">
                        {rev.review_month}
                      </h3>
                      <span className="text-xs font-bold text-[#0B1F48]">
                        Average {avg}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <ScoreBadge
                        label="Output Quality"
                        score={rev.output_quality}
                      />
                      <ScoreBadge label="Attendance" score={rev.attendance} />
                      <ScoreBadge label="Teamwork" score={rev.teamwork} />
                    </div>

                    <p className="mt-3.5 text-sm leading-relaxed text-slate-600">
                      {rev.comment}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

export default function EmployeeDashboardPage() {
  const router = useRouter();
  const { session, isHydrated } = useAuth();
  const [replayNonce, setReplayNonce] = useState(0);

  useEffect(() => {
    if (!isHydrated) return;
    if (!session) {
      router.replace("/login");
    } else if (session.role !== "employee") {
      router.replace("/manager");
    }
  }, [session, isHydrated, router]);

  if (!isHydrated || session?.role !== "employee") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC]">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#0B1F48]/20 border-t-[#0B1F48]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <TopNav />
      <EmployeeDashboardContent
        key={session.employeeId}
        employee={session}
        onReplayTour={() => setReplayNonce((n) => n + 1)}
      />
      <GuidedTour
        storageKey="crystal_tour_completed_employee_v1"
        steps={EMPLOYEE_TOUR_STEPS}
        replayNonce={replayNonce}
      />
    </div>
  );
}
