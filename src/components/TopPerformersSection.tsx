"use client";

import React from "react";
import { Award, Building2, Crown, Medal, Trophy } from "lucide-react";
import {
  calcReviewAverage,
  formatScore,
  type Employee,
  type Review,
} from "@/types/performance";

export interface RankedEmployee {
  employee: Employee;
  review: Review;
  average: number;
}

interface TopPerformersSectionProps {
  employees: Employee[];
  monthReviewByEmployee: Map<string, Review>;
  selectedMonth: string;
  selectedDepartment: string;
  onSelectDepartment: (dept: string) => void;
  onInspectReview: (employeeId: string) => void;
}

function compareRanked(a: RankedEmployee, b: RankedEmployee): number {
  if (b.average !== a.average) return b.average - a.average;
  if (b.review.output_quality !== a.review.output_quality) {
    return b.review.output_quality - a.review.output_quality;
  }
  if (b.review.teamwork !== a.review.teamwork) {
    return b.review.teamwork - a.review.teamwork;
  }
  return a.employee.name.localeCompare(b.employee.name);
}

const RANK_BADGE_STYLES = [
  {
    bg: "bg-[#F5B81C] text-[#0B1F48]",
    icon: Crown,
    label: "#1",
  },
  {
    bg: "bg-slate-200 text-slate-800",
    icon: Medal,
    label: "#2",
  },
  {
    bg: "bg-amber-100 text-amber-900",
    icon: Award,
    label: "#3",
  },
] as const;

export function TopPerformersSection({
  employees,
  monthReviewByEmployee,
  selectedMonth,
  selectedDepartment,
  onSelectDepartment,
  onInspectReview,
}: TopPerformersSectionProps) {
  const allRanked: RankedEmployee[] = [];
  for (const emp of employees) {
    const rev = monthReviewByEmployee.get(emp.id);
    if (rev) {
      allRanked.push({
        employee: emp,
        review: rev,
        average: calcReviewAverage(rev),
      });
    }
  }
  allRanked.sort(compareRanked);

  const top3All = allRanked.slice(0, 3);

  const departments = Array.from(new Set(employees.map((e) => e.department))).sort();

  const topByDepartment = departments.map((dept) => {
    const deptRanked = allRanked.filter(
      (item) => item.employee.department === dept
    );
    return {
      department: dept,
      top: deptRanked[0] ?? null,
      countReviewed: deptRanked.length,
    };
  });

  const filteredDeptRanked =
    selectedDepartment === "All"
      ? []
      : allRanked.filter(
          (item) => item.employee.department === selectedDepartment
        );

  return (
    <section
      aria-label="Top performers leaderboard"
      className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2"
    >
      {/* Card 1: Top 3 Employees Across All Departments */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0B1F48] text-[#F5B81C]">
              <Trophy className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-extrabold text-[#0B1F48]">
                Top 3 Employees · All Departments
              </h2>
              <p className="text-[11px] font-medium text-slate-500">
                Highest overall averages for {selectedMonth}
              </p>
            </div>
          </div>

          <span className="rounded-full bg-[#F5B81C]/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
            Company-wide
          </span>
        </div>

        {top3All.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center text-xs font-medium text-slate-500">
            No reviews submitted for {selectedMonth} yet. Submit reviews to
            rank the top 3 performers.
          </div>
        ) : (
          <div className="mt-4 space-y-2.5">
            {top3All.map((item, idx) => {
              const badge = RANK_BADGE_STYLES[idx] ?? RANK_BADGE_STYLES[2];
              const RankIcon = badge.icon;
              return (
                <button
                  key={item.employee.id}
                  type="button"
                  onClick={() => onInspectReview(item.employee.id)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-left transition hover:border-[#0B1F48]/30 hover:bg-white hover:shadow-xs"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold ${badge.bg}`}
                    >
                      <RankIcon className="h-3.5 w-3.5" />
                    </span>

                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0B1F48] text-xs font-bold text-white">
                      {item.employee.avatar_initials}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#0B1F48]">
                        {item.employee.name}
                      </p>
                      <p className="truncate text-[11px] text-slate-500">
                        {item.employee.role} · {item.employee.department}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-sm font-extrabold text-[#0B1F48]">
                      {formatScore(item.average)}
                      <span className="ml-0.5 text-[11px] font-semibold text-slate-400">
                        /5
                      </span>
                    </p>
                    <p className="text-[10px] font-semibold text-slate-500">
                      OQ {item.review.output_quality} · Att{" "}
                      {item.review.attendance} · TW {item.review.teamwork}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Card 2: Top Employee by Filtered Department (or All-Department Leaders) */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F5B81C]/20 text-[#0B1F48]">
              <Building2 className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-extrabold text-[#0B1F48]">
                {selectedDepartment === "All"
                  ? "Top Employee by Department"
                  : `Top in ${selectedDepartment}`}
              </h2>
              <p className="text-[11px] font-medium text-slate-500">
                {selectedDepartment === "All"
                  ? `Department leaders for ${selectedMonth} (click to filter)`
                  : `Ranked performers in ${selectedDepartment} · ${selectedMonth}`}
              </p>
            </div>
          </div>

          {selectedDepartment !== "All" && (
            <button
              type="button"
              onClick={() => onSelectDepartment("All")}
              className="text-xs font-bold text-[#0B1F48] underline underline-offset-4"
            >
              All depts
            </button>
          )}
        </div>

        {selectedDepartment === "All" ? (
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {topByDepartment.map(({ department, top }) => (
              <button
                key={department}
                type="button"
                onClick={() => onSelectDepartment(department)}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5 text-left transition hover:border-[#0B1F48]/30 hover:bg-white"
              >
                <div className="min-w-0">
                  <p className="truncate text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {department}
                  </p>
                  {top ? (
                    <p className="mt-0.5 truncate text-xs font-bold text-[#0B1F48]">
                      {top.employee.name}
                    </p>
                  ) : (
                    <p className="mt-0.5 text-xs font-medium text-slate-400">
                      No review yet
                    </p>
                  )}
                </div>

                {top ? (
                  <span className="shrink-0 rounded-full bg-[#0B1F48] px-2 py-0.5 text-[11px] font-bold text-[#F5B81C]">
                    {formatScore(top.average)}
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full bg-slate-200/70 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                    —
                  </span>
                )}
              </button>
            ))}
          </div>
        ) : filteredDeptRanked.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center text-xs font-medium text-slate-500">
            No reviews submitted for {selectedDepartment} in {selectedMonth} yet.
          </div>
        ) : (
          <div className="mt-4 space-y-2.5">
            {filteredDeptRanked.slice(0, 3).map((item, idx) => (
              <button
                key={item.employee.id}
                type="button"
                onClick={() => onInspectReview(item.employee.id)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition ${
                  idx === 0
                    ? "border-[#F5B81C]/70 bg-[#F5B81C]/10 hover:bg-[#F5B81C]/15"
                    : "border-slate-100 bg-slate-50/70 hover:border-slate-300 hover:bg-white"
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold ${
                      idx === 0
                        ? "bg-[#F5B81C] text-[#0B1F48]"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    #{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#0B1F48]">
                      {item.employee.name}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      {item.employee.role}
                    </p>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <p className="text-sm font-extrabold text-[#0B1F48]">
                    {formatScore(item.average)}
                    <span className="ml-0.5 text-[11px] font-semibold text-slate-400">
                      /5
                    </span>
                  </p>
                  <p className="text-[10px] font-semibold text-slate-500">
                    {idx === 0 ? "Department Top" : "Runner-up"}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
