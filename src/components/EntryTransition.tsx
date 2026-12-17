"use client";

import React from "react";
import Image from "next/image";
import { ShieldCheck, Sparkles } from "lucide-react";

interface EntryTransitionProps {
  visible: boolean;
  title: string;
  subtitle: string;
}

export function EntryTransition({
  visible,
  title,
  subtitle,
}: EntryTransitionProps) {
  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#0B1F48] px-6 text-white"
    >
      {/* Subtle radial glow */}
      <div
        aria-hidden="true"
        className="animate-crystal-glow pointer-events-none absolute h-72 w-72 rounded-full bg-[#F5B81C]/15 blur-3xl"
      />

      <div className="animate-crystal-fade-up relative flex w-full max-w-sm flex-col items-center text-center">
        <div className="mb-6 rounded-2xl border border-white/15 bg-white/8 p-5 shadow-2xl backdrop-blur">
          <Image
            src="/crystal-logo.png"
            alt="Crystal Cold Chain Solution Company"
            width={151}
            height={44}
            priority
            className="h-11 w-auto object-contain brightness-0 invert"
          />
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#F5B81C]/35 bg-[#F5B81C]/15 px-3 py-1 text-xs font-bold tracking-wide text-[#F5B81C]">
          <ShieldCheck className="h-3.5 w-3.5" />
          Workspace Verified
        </div>

        <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-white">
          {title}
        </h2>
        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-300">
          <Sparkles className="h-3.5 w-3.5 text-[#F5B81C]" />
          {subtitle}
        </p>

        {/* Animated loading bar */}
        <div className="mt-7 h-1.5 w-56 overflow-hidden rounded-full bg-white/15">
          <div className="animate-crystal-progress h-full w-full rounded-full bg-[#F5B81C]" />
        </div>
      </div>
    </div>
  );
}
