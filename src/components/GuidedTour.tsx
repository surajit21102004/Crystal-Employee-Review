"use client";

import React, { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { ArrowRight, CheckCircle2, Sparkles } from "lucide-react";

export interface TourStep {
  targetId: string;
  title: string;
  description: string;
  aiTag?: string;
}

interface GuidedTourProps {
  storageKey: string;
  steps: TourStep[];
  replayNonce?: number;
}

const TOUR_EVENT = "crystal-tour-change";

function subscribeTour(onChange: () => void): () => void {
  const handler = () => onChange();
  window.addEventListener("storage", handler);
  window.addEventListener(TOUR_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(TOUR_EVENT, handler);
  };
}

export function GuidedTour({
  storageKey,
  steps,
  replayNonce = 0,
}: GuidedTourProps) {
  const isCompleted = useSyncExternalStore(
    subscribeTour,
    () => window.localStorage.getItem(storageKey) === "done",
    () => true
  );

  const [manualReplayActive, setManualReplayActive] = useState(false);
  const [lastReplayNonce, setLastReplayNonce] = useState(replayNonce);
  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState<{
    top: number;
    left: number;
    width: number;
    height: number;
  } | null>(null);

  if (replayNonce !== lastReplayNonce) {
    setLastReplayNonce(replayNonce);
    if (replayNonce > 0) {
      setManualReplayActive(true);
      setStepIndex(0);
    }
  }

  const isVisible = (!isCompleted || manualReplayActive) && steps.length > 0;
  const activeStep = steps[stepIndex];

  const measureTarget = useCallback(() => {
    if (!isVisible || !activeStep) return;
    const el = document.querySelector<HTMLElement>(
      `[data-tour="${activeStep.targetId}"]`
    );
    if (!el) {
      setRect(null);
      return;
    }
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    const box = el.getBoundingClientRect();
    setRect({
      top: box.top,
      left: box.left,
      width: box.width,
      height: box.height,
    });
  }, [isVisible, activeStep]);

  useEffect(() => {
    if (!isVisible) return;
    const timer = setTimeout(measureTarget, 120);
    window.addEventListener("resize", measureTarget);
    window.addEventListener("scroll", measureTarget, true);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", measureTarget);
      window.removeEventListener("scroll", measureTarget, true);
    };
  }, [isVisible, measureTarget]);

  if (!isVisible || !activeStep) return null;

  const isLastStep = stepIndex >= steps.length - 1;

  function handleNextOrFinish() {
    if (!isLastStep) {
      setStepIndex((i) => i + 1);
      return;
    }
    window.localStorage.setItem(storageKey, "done");
    setManualReplayActive(false);
    window.dispatchEvent(new Event(TOUR_EVENT));
  }

  const viewportWidth =
    typeof window !== "undefined" ? window.innerWidth : 1024;
  const viewportHeight =
    typeof window !== "undefined" ? window.innerHeight : 768;

  const cardWidth = Math.min(360, viewportWidth - 32);
  let cardTop = Math.max(24, viewportHeight / 2 - 110);
  let cardLeft = Math.max(16, (viewportWidth - cardWidth) / 2);

  if (rect) {
    const spaceBelow = viewportHeight - (rect.top + rect.height);
    if (spaceBelow >= 230) {
      cardTop = rect.top + rect.height + 14;
    } else if (rect.top >= 230) {
      cardTop = Math.max(16, rect.top - 220);
    } else {
      cardTop = Math.max(16, Math.min(viewportHeight - 230, rect.top + 16));
    }
    cardLeft = Math.max(
      16,
      Math.min(viewportWidth - cardWidth - 16, rect.left)
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Guided walkthrough step ${stepIndex + 1} of ${steps.length}`}
      className="fixed inset-0 z-[90]"
    >
      {/* Dimmed backdrop - intentionally non-dismissible until user clicks Next -> Finish */}
      <div className="fixed inset-0 bg-slate-950/55 backdrop-blur-[1px]" />

      {/* Highlight ring around target section */}
      {rect && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed rounded-2xl border-2 border-[#F5B81C] shadow-[0_0_0_9999px_rgba(2,6,23,0.18)] transition-all duration-300"
          style={{
            top: Math.max(4, rect.top - 6),
            left: Math.max(4, rect.left - 6),
            width: rect.width + 12,
            height: rect.height + 12,
          }}
        />
      )}

      {/* Anchored Tooltip Card */}
      <div
        className="fixed z-[95] rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl transition-all duration-300"
        style={{
          top: cardTop,
          left: cardLeft,
          width: cardWidth,
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full bg-[#0B1F48]/8 px-2.5 py-0.5 text-[11px] font-bold text-[#0B1F48]">
            Quick Tour · {stepIndex + 1} of {steps.length}
          </span>

          {activeStep.aiTag && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F5B81C]/20 px-2.5 py-0.5 text-[11px] font-bold text-[#0B1F48]">
              <Sparkles className="h-3 w-3 text-[#F5B81C]" />
              {activeStep.aiTag}
            </span>
          )}
        </div>

        <h3 className="mt-3 text-base font-extrabold text-[#0B1F48]">
          {activeStep.title}
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          {activeStep.description}
        </p>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
          <div className="flex items-center gap-1.5">
            {steps.map((s, idx) => (
              <span
                key={s.targetId}
                className={`h-1.5 rounded-full transition-all ${
                  idx === stepIndex
                    ? "w-5 bg-[#0B1F48]"
                    : idx < stepIndex
                    ? "w-2 bg-[#F5B81C]"
                    : "w-2 bg-slate-200"
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={handleNextOrFinish}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#F5B81C] px-4 py-2 text-xs font-bold text-[#0B1F48] shadow-xs transition hover:bg-[#e7aa10]"
          >
            {isLastStep ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" />
                Finish
              </>
            ) : (
              <>
                Next
                <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
