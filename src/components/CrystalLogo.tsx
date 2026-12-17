import React from "react";

interface CrystalLogoProps {
  variant?: "light" | "dark";
}

export function CrystalLogo({ variant = "light" }: CrystalLogoProps) {
  if (variant === "dark") {
    return (
      <div className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/crystal-logo.png"
          alt="Crystal Cold Chain Solution Company"
          className="h-9 w-auto object-contain brightness-0 invert"
        />
        <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-xs font-semibold tracking-wide text-[#F5B81C]">
          People
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/crystal-logo.png"
        alt="Crystal Cold Chain Solution Company"
        className="h-9 w-auto object-contain"
      />
      <span className="hidden sm:inline-flex items-center rounded-full bg-[#0B1F48]/8 px-2.5 py-0.5 text-xs font-semibold text-[#0B1F48]">
        People
      </span>
    </div>
  );
}
