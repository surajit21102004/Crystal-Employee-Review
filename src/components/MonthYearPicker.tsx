"use client";

import React, { useEffect, useRef, useState } from "react";
import { Calendar, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import {
  SHORT_MONTH_NAMES,
  formatMonthYear,
  getCurrentReviewMonth,
  parseMonthYearParts,
} from "@/types/performance";

interface MonthYearPickerProps {
  value: string;
  onChange: (nextMonthYear: string) => void;
  id?: string;
  label?: string;
  size?: "sm" | "md";
  align?: "left" | "right";
}

export function MonthYearPicker({
  value,
  onChange,
  id,
  label = "Select month and year",
  size = "md",
  align = "left",
}: MonthYearPickerProps) {
  const { monthIndex: selectedMonthIdx, year: selectedYear } =
    parseMonthYearParts(value);
  const currentMonthStr = getCurrentReviewMonth();
  const { monthIndex: currentMonthIdx, year: currentYear } =
    parseMonthYearParts(currentMonthStr);

  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(selectedYear);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function handleToggle() {
    if (!open) {
      setViewYear(selectedYear);
    }
    setOpen((prev) => !prev);
  }

  function handleSelectMonth(monthIdx: number) {
    onChange(formatMonthYear(monthIdx, viewYear));
    setOpen(false);
  }

  const isCurrentSelected = value === currentMonthStr;

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        id={id}
        type="button"
        onClick={handleToggle}
        aria-label={label}
        aria-expanded={open}
        className={`inline-flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white font-semibold text-[#0B1F48] shadow-xs transition hover:border-[#0B1F48]/40 hover:bg-slate-50 focus:border-[#0B1F48] focus:outline-none focus:ring-2 focus:ring-[#0B1F48]/15 ${
          size === "sm" ? "px-3 py-1.5 text-xs" : "w-full px-3.5 py-2.5 text-sm"
        }`}
      >
        <span className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-[#F5B81C]" />
          <span>{value}</span>
          {isCurrentSelected && (
            <span className="rounded-full bg-[#0B1F48]/8 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#0B1F48]">
              Current
            </span>
          )}
        </span>
        <ChevronDown
          className={`h-4 w-4 text-slate-400 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Month and year selector"
          className={`absolute z-50 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          {/* Year Stepper */}
          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-2 py-1.5">
            <button
              type="button"
              onClick={() => setViewYear((y) => y - 1)}
              aria-label="Previous year"
              className="rounded-lg p-1.5 text-slate-600 transition hover:bg-white hover:text-[#0B1F48] hover:shadow-xs"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-sm font-extrabold tracking-wide text-[#0B1F48]">
              {viewYear}
            </span>
            <button
              type="button"
              onClick={() => setViewYear((y) => y + 1)}
              aria-label="Next year"
              className="rounded-lg p-1.5 text-slate-600 transition hover:bg-white hover:text-[#0B1F48] hover:shadow-xs"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* 4x3 Month Grid (no days) */}
          <div className="mt-3 grid grid-cols-3 gap-2">
            {SHORT_MONTH_NAMES.map((shortName, idx) => {
              const isSelected =
                viewYear === selectedYear && idx === selectedMonthIdx;
              const isNow = viewYear === currentYear && idx === currentMonthIdx;

              return (
                <button
                  key={shortName}
                  type="button"
                  onClick={() => handleSelectMonth(idx)}
                  className={`relative rounded-xl py-2.5 text-xs font-bold transition ${
                    isSelected
                      ? "bg-[#0B1F48] text-white shadow-xs"
                      : isNow
                      ? "border border-[#F5B81C] bg-[#F5B81C]/15 text-[#0B1F48] hover:bg-[#F5B81C]/25"
                      : "border border-slate-100 bg-slate-50/70 text-slate-700 hover:border-slate-300 hover:bg-slate-100"
                  }`}
                >
                  {shortName}
                  {isNow && (
                    <span
                      aria-label="Current month"
                      className={`absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full ${
                        isSelected ? "bg-[#F5B81C]" : "bg-[#0B1F48]"
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Jump to live current month */}
          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
            <span className="text-[11px] font-medium text-slate-400">
              Month &amp; Year only
            </span>
            <button
              type="button"
              onClick={() => {
                onChange(currentMonthStr);
                setOpen(false);
              }}
              className="text-xs font-bold text-[#0B1F48] hover:text-[#F5B81C]"
            >
              Today ({SHORT_MONTH_NAMES[currentMonthIdx]} {currentYear})
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
