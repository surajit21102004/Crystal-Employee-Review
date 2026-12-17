"use client";

import React, { useMemo, useState } from "react";
import { Loader2, RotateCcw, Sparkles, Star, X } from "lucide-react";
import { EmployeeSelect } from "@/components/EmployeeSelect";
import { MonthYearPicker } from "@/components/MonthYearPicker";
import { upsertReview } from "@/lib/performance-service";
import {
  calcReviewAverage,
  formatScore,
  type Employee,
  type Review,
} from "@/types/performance";

interface ReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  employees: Employee[];
  existingReviews: Review[];
  initialEmployeeId?: string;
  initialMonth: string;
  onSaved: (saved: Review) => void;
  onAiEnhanced?: () => void;
}

interface ScoreRowProps {
  label: string;
  helper: string;
  value: number;
  onChange: (score: number) => void;
}

const SCORE_LABELS: Record<number, string> = {
  1: "Needs urgent attention",
  2: "Below expectations",
  3: "Meets expectations",
  4: "Exceeds expectations",
  5: "Outstanding",
};

function ScoreSelector({ label, helper, value, onChange }: ScoreRowProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-[#0B1F48]">{label}</p>
          <p className="text-xs text-slate-500">{helper}</p>
        </div>
        <span className="text-xs font-semibold text-slate-600">
          {SCORE_LABELS[value]}
        </span>
      </div>
      <div className="mt-2.5 flex items-center gap-2">
        {[1, 2, 3, 4, 5].map((num) => {
          const active = value === num;
          const filled = num <= value;
          return (
            <button
              key={num}
              type="button"
              onClick={() => onChange(num)}
              aria-label={`${label} score ${num} of 5`}
              className={`flex flex-1 items-center justify-center gap-1 rounded-lg border py-2 text-sm font-bold transition ${
                active
                  ? "border-[#0B1F48] bg-[#0B1F48] text-white shadow-xs"
                  : filled
                  ? "border-[#F5B81C]/60 bg-[#F5B81C]/15 text-[#0B1F48] hover:bg-[#F5B81C]/25"
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-100"
              }`}
            >
              <Star
                className={`h-3.5 w-3.5 ${
                  active || filled
                    ? "fill-[#F5B81C] text-[#F5B81C]"
                    : "text-slate-300"
                }`}
              />
              <span>{num}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ReviewModalContent({
  onClose,
  employees,
  existingReviews,
  initialEmployeeId,
  initialMonth,
  onSaved,
  onAiEnhanced,
}: Omit<ReviewModalProps, "isOpen">) {
  const defaultEmpId = initialEmployeeId ?? employees[0]?.id ?? "";
  const initialMatch = existingReviews.find(
    (r) => r.employee_id === defaultEmpId && r.review_month === initialMonth
  );

  const [employeeId, setEmployeeId] = useState(defaultEmpId);
  const [reviewMonth, setReviewMonth] = useState(initialMonth);
  const [outputQuality, setOutputQuality] = useState(
    initialMatch?.output_quality ?? 4
  );
  const [attendance, setAttendance] = useState(initialMatch?.attendance ?? 4);
  const [teamwork, setTeamwork] = useState(initialMatch?.teamwork ?? 4);
  const [comment, setComment] = useState(initialMatch?.comment ?? "");
  const [originalDraft, setOriginalDraft] = useState<string | null>(null);

  const [isEnhancing, setIsEnhancing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const matchingReview = useMemo(
    () =>
      existingReviews.find(
        (r) => r.employee_id === employeeId && r.review_month === reviewMonth
      ),
    [existingReviews, employeeId, reviewMonth]
  );

  function syncFieldsForSelection(nextEmpId: string, nextMonth: string) {
    const found = existingReviews.find(
      (r) => r.employee_id === nextEmpId && r.review_month === nextMonth
    );
    if (found) {
      setOutputQuality(found.output_quality);
      setAttendance(found.attendance);
      setTeamwork(found.teamwork);
      setComment(found.comment);
    } else {
      setOutputQuality(4);
      setAttendance(4);
      setTeamwork(4);
      setComment("");
    }
    setOriginalDraft(null);
    setErrorMsg(null);
  }

  const selectedEmployee = employees.find((e) => e.id === employeeId);
  const averageScore = calcReviewAverage({
    output_quality: outputQuality,
    attendance,
    teamwork,
  });

  async function handleEnhanceWithAI() {
    if (!selectedEmployee) {
      setErrorMsg("Please select an employee first.");
      return;
    }
    if (comment.trim().length < 3) {
      setErrorMsg(
        "Type a few rough bullet points first (e.g., 'good cold-room audits, late twice, helps juniors') before clicking Enhance with AI."
      );
      return;
    }

    setErrorMsg(null);
    setIsEnhancing(true);
    const savedRaw = comment;

    try {
      const response = await fetch("/api/ai-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "enhance_draft",
          employeeName: selectedEmployee.name,
          employeeRole: selectedEmployee.role,
          department: selectedEmployee.department,
          reviewMonth,
          scores: {
            output_quality: outputQuality,
            attendance,
            teamwork,
          },
          draftNotes: comment,
        }),
      });

      const data = (await response.json()) as {
        comment?: string;
        error?: string;
      };

      if (!response.ok || !data.comment) {
        setErrorMsg(data.error ?? "Unable to enhance comment right now.");
        return;
      }

      setOriginalDraft(savedRaw);
      setComment(data.comment);
      onAiEnhanced?.();
    } catch {
      setErrorMsg("Network error while reaching the AI assistant.");
    } finally {
      setIsEnhancing(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setIsSaving(true);

    const { review, error } = await upsertReview({
      employee_id: employeeId,
      review_month: reviewMonth,
      output_quality: outputQuality,
      attendance,
      teamwork,
      comment,
    });

    setIsSaving(false);

    if (error || !review) {
      setErrorMsg(error ?? "Unable to save review.");
      return;
    }

    onSaved(review);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-modal-title"
    >
      <div className="crystal-scrollbar max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {matchingReview ? "Edit Monthly Review" : "New Monthly Review"}
            </p>
            <h2
              id="review-modal-title"
              className="mt-0.5 text-xl font-bold text-[#0B1F48]"
            >
              {selectedEmployee ? selectedEmployee.name : "Select Team Member"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close review modal"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {errorMsg && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="modal-employee"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Employee
              </label>
              <EmployeeSelect
                id="modal-employee"
                employees={employees}
                value={employeeId}
                onChange={(nextEmp) => {
                  setEmployeeId(nextEmp);
                  syncFieldsForSelection(nextEmp, reviewMonth);
                }}
              />
            </div>

            <div>
              <label
                htmlFor="modal-month"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Review Month
              </label>
              <MonthYearPicker
                id="modal-month"
                value={reviewMonth}
                onChange={(nextMonth) => {
                  setReviewMonth(nextMonth);
                  syncFieldsForSelection(employeeId, nextMonth);
                }}
                align="right"
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Performance Dimensions (1–5)
              </p>
              <span className="rounded-full bg-[#0B1F48] px-3 py-1 text-xs font-bold text-white">
                Average: {formatScore(averageScore)} / 5
              </span>
            </div>

            <ScoreSelector
              label="Output Quality"
              helper="Accuracy, cold-chain SLA adherence, and thoroughness"
              value={outputQuality}
              onChange={setOutputQuality}
            />
            <ScoreSelector
              label="Attendance"
              helper="Punctuality, shift reliability, and timely check-ins"
              value={attendance}
              onChange={setAttendance}
            />
            <ScoreSelector
              label="Teamwork"
              helper="Collaboration, communication, and supporting peers"
              value={teamwork}
              onChange={setTeamwork}
            />
          </div>

          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="modal-comment"
                className="text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Manager Feedback &amp; Notes
              </label>

              <div className="flex items-center gap-2">
                {originalDraft !== null && (
                  <button
                    type="button"
                    onClick={() => {
                      setComment(originalDraft);
                      setOriginalDraft(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Undo AI edit
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleEnhanceWithAI}
                  disabled={isEnhancing}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F48] px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#132f69] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isEnhancing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#F5B81C]" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 text-[#F5B81C]" />
                  )}
                  {isEnhancing ? "Enhancing..." : "Enhance with AI"}
                </button>
              </div>
            </div>

            <textarea
              id="modal-comment"
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Write rough notes (e.g., 'good dispatch accuracy, late twice to briefing, helps new drivers') and click Enhance with AI..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-[#0B1F48] focus:outline-none focus:ring-2 focus:ring-[#0B1F48]/15"
              required
            />
            <p className="mt-1 text-xs text-slate-400">
              Tip: Enter quick bullet notes, then use &ldquo;Enhance with AI&rdquo; to
              polish the tone to match the 1–5 scores.
            </p>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving || isEnhancing}
              className="inline-flex items-center gap-2 rounded-xl bg-[#F5B81C] px-5 py-2.5 text-sm font-bold text-[#0B1F48] shadow-xs transition hover:bg-[#e7aa10] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
              {matchingReview ? "Update Review" : "Submit Review"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ReviewModal({
  isOpen,
  initialEmployeeId,
  initialMonth,
  ...rest
}: ReviewModalProps) {
  if (!isOpen) return null;

  return (
    <ReviewModalContent
      key={`${initialEmployeeId ?? "default"}-${initialMonth}`}
      initialEmployeeId={initialEmployeeId}
      initialMonth={initialMonth}
      {...rest}
    />
  );
}
