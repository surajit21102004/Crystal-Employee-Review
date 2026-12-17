"use client";

import React, { useState } from "react";
import { formatShortMonthLabel, formatScore } from "@/types/performance";

export interface MonthlyChartPoint {
  month: string;
  average: number;
  output_quality: number;
  attendance: number;
  teamwork: number;
  reviewCount: number;
}

export interface DepartmentChartPoint {
  department: string;
  employeeCount: number;
  reviewedCount: number;
  average: number | null;
  output_quality: number | null;
  attendance: number | null;
  teamwork: number | null;
}

export function MonthlyTrendChart({
  data,
  title = "Monthly Performance Trend",
  subtitle = "Overall average and dimension scores across months",
}: {
  data: MonthlyChartPoint[];
  title?: string;
  subtitle?: string;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
        <h3 className="text-base font-extrabold text-[#0B1F48]">{title}</h3>
        <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
        <div className="mt-6 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 py-10 text-center text-xs font-medium text-slate-500">
          Not enough monthly reviews yet to plot a trend line.
        </div>
      </div>
    );
  }

  const width = 620;
  const height = 220;
  const padLeft = 36;
  const padRight = 20;
  const padTop = 18;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const getX = (idx: number) =>
    data.length === 1
      ? padLeft + plotW / 2
      : padLeft + (idx / (data.length - 1)) * plotW;

  const getY = (score: number) => {
    const clamped = Math.max(1, Math.min(5, score));
    return padTop + ((5 - clamped) / 4) * plotH;
  };

  const buildPath = (extractor: (p: MonthlyChartPoint) => number) =>
    data
      .map(
        (p, i) =>
          `${i === 0 ? "M" : "L"} ${getX(i).toFixed(1)} ${getY(extractor(p)).toFixed(1)}`
      )
      .join(" ");

  const avgPath = buildPath((p) => p.average);
  const areaPath =
    data.length > 1
      ? `${avgPath} L ${getX(data.length - 1).toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${getX(0).toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : "";

  const activePoint =
    hoveredIdx !== null && data[hoveredIdx]
      ? data[hoveredIdx]
      : data[data.length - 1];

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-[#0B1F48]">{title}</h3>
          <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
        </div>

        {/* Active / hovered summary pill */}
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs">
          <span className="font-bold text-[#0B1F48]">
            {activePoint.month}
          </span>
          <span className="font-extrabold text-[#0B1F48]">
            Avg {formatScore(activePoint.average)}
          </span>
          <span className="text-slate-500">
            OQ {formatScore(activePoint.output_quality)} · Att{" "}
            {formatScore(activePoint.attendance)} · TW{" "}
            {formatScore(activePoint.teamwork)}
          </span>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] font-semibold text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#0B1F48]" />
          Overall Avg
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#F5B81C]" />
          Output Quality
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          Attendance
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-sky-500" />
          Teamwork
        </span>
      </div>

      <div className="mt-3 w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-56 w-full min-w-[380px]"
          role="img"
          aria-label={title}
        >
          <defs>
            <linearGradient id="crystalAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0B1F48" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#0B1F48" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid Lines 1..5 */}
          {[1, 2, 3, 4, 5].map((tick) => {
            const y = getY(tick);
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeDasharray={tick === 1 ? undefined : "4 4"}
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 text-[10px] font-semibold"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {areaPath && <path d={areaPath} fill="url(#crystalAreaGrad)" />}

          {/* Dimension subtle lines */}
          {data.length > 1 && (
            <>
              <path
                d={buildPath((p) => p.output_quality)}
                fill="none"
                stroke="#F5B81C"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.85"
              />
              <path
                d={buildPath((p) => p.attendance)}
                fill="none"
                stroke="#10B981"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.75"
              />
              <path
                d={buildPath((p) => p.teamwork)}
                fill="none"
                stroke="#0EA5E9"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.75"
              />
              <path
                d={avgPath}
                fill="none"
                stroke="#0B1F48"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          )}

          {/* Data Points & Hover Columns */}
          {data.map((point, idx) => {
            const x = getX(idx);
            const yAvg = getY(point.average);
            const isHovered = hoveredIdx === idx;
            return (
              <g
                key={point.month}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <rect
                  x={x - 24}
                  y={padTop}
                  width={48}
                  height={plotH + padBottom}
                  fill="transparent"
                />
                {isHovered && (
                  <line
                    x1={x}
                    y1={padTop}
                    x2={x}
                    y2={padTop + plotH}
                    stroke="#0B1F48"
                    strokeOpacity="0.2"
                    strokeWidth="1.5"
                  />
                )}
                <circle
                  cx={x}
                  cy={getY(point.output_quality)}
                  r={isHovered ? 4 : 3}
                  fill="#F5B81C"
                />
                <circle
                  cx={x}
                  cy={getY(point.attendance)}
                  r={isHovered ? 4 : 3}
                  fill="#10B981"
                />
                <circle
                  cx={x}
                  cy={getY(point.teamwork)}
                  r={isHovered ? 4 : 3}
                  fill="#0EA5E9"
                />
                <circle
                  cx={x}
                  cy={yAvg}
                  r={isHovered ? 6 : 4.5}
                  fill="#0B1F48"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
                <text
                  x={x}
                  y={height - 10}
                  textAnchor="middle"
                  className={`text-[10px] font-bold ${
                    isHovered ? "fill-[#0B1F48]" : "fill-slate-500"
                  }`}
                >
                  {formatShortMonthLabel(point.month)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export function DepartmentBarChart({
  data,
  selectedDepartment,
  onSelectDepartment,
  title = "Department-Wise Performance",
  subtitle = "Compare average score and review completion across Crystal Group teams",
}: {
  data: DepartmentChartPoint[];
  selectedDepartment?: string;
  onSelectDepartment?: (dept: string) => void;
  title?: string;
  subtitle?: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-extrabold text-[#0B1F48]">{title}</h3>
          <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
        </div>
        {selectedDepartment && selectedDepartment !== "All" && onSelectDepartment && (
          <button
            type="button"
            onClick={() => onSelectDepartment("All")}
            className="text-xs font-bold text-[#0B1F48] underline underline-offset-4"
          >
            Show all departments
          </button>
        )}
      </div>

      <div className="mt-5 space-y-3.5">
        {data.map((dept) => {
          const pct = dept.average !== null ? (dept.average / 5) * 100 : 0;
          const isSelected = selectedDepartment === dept.department;

          return (
            <button
              key={dept.department}
              type="button"
              onClick={() =>
                onSelectDepartment &&
                onSelectDepartment(
                  isSelected ? "All" : dept.department
                )
              }
              className={`w-full rounded-xl border p-3 text-left transition ${
                isSelected
                  ? "border-[#0B1F48] bg-[#0B1F48]/4 shadow-xs"
                  : "border-slate-100 bg-slate-50/60 hover:border-slate-300"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-[#0B1F48]">
                    {dept.department}
                  </span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-500 ring-1 ring-slate-200">
                    {dept.reviewedCount}/{dept.employeeCount} reviewed
                  </span>
                </div>

                <span className="text-sm font-extrabold text-[#0B1F48]">
                  {dept.average !== null ? `${formatScore(dept.average)} / 5` : "Pending"}
                </span>
              </div>

              <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    dept.average !== null && dept.average < 3.8
                      ? "bg-[#F5B81C]"
                      : "bg-[#0B1F48]"
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>

              {dept.average !== null && (
                <div className="mt-2 flex flex-wrap gap-3 text-[11px] font-medium text-slate-500">
                  <span>
                    Output Quality:{" "}
                    <strong className="text-slate-700">
                      {formatScore(dept.output_quality ?? 0)}
                    </strong>
                  </span>
                  <span>
                    Attendance:{" "}
                    <strong className="text-slate-700">
                      {formatScore(dept.attendance ?? 0)}
                    </strong>
                  </span>
                  <span>
                    Teamwork:{" "}
                    <strong className="text-slate-700">
                      {formatScore(dept.teamwork ?? 0)}
                    </strong>
                  </span>
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function DimensionBreakdownCard({
  outputQuality,
  attendance,
  teamwork,
  title = "Dimension Averages",
  subtitle = "Score breakdown across core performance pillars",
}: {
  outputQuality: number | null;
  attendance: number | null;
  teamwork: number | null;
  title?: string;
  subtitle?: string;
}) {
  const rows = [
    {
      label: "Output Quality",
      value: outputQuality,
      barColor: "bg-[#0B1F48]",
    },
    {
      label: "Attendance",
      value: attendance,
      barColor: "bg-[#F5B81C]",
    },
    {
      label: "Teamwork",
      value: teamwork,
      barColor: "bg-sky-600",
    },
  ];

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
      <h3 className="text-base font-extrabold text-[#0B1F48]">{title}</h3>
      <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>

      <div className="mt-5 space-y-4">
        {rows.map((row) => {
          const pct = row.value !== null ? (row.value / 5) * 100 : 0;
          return (
            <div key={row.label}>
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-700">{row.label}</span>
                <span className="text-[#0B1F48]">
                  {row.value !== null ? `${formatScore(row.value)} / 5` : "—"}
                </span>
              </div>
              <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${row.barColor}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
