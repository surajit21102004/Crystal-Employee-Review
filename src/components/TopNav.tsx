"use client";

import React from "react";
import { LogOut } from "lucide-react";
import { CrystalLogo } from "@/components/CrystalLogo";
import { useAuth } from "@/context/AuthContext";

export function TopNav() {
  const { session, logout } = useAuth();

  const displayName = session?.name ?? "Guest";
  const displayRole = session?.role === "manager" ? "Manager" : "Employee";

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <CrystalLogo variant="light" />

        <div className="flex items-center gap-4">
          <div className="text-right leading-tight">
            <p className="text-sm font-bold text-[#0B1F48]">{displayName}</p>
            <p className="text-xs font-medium text-slate-500">{displayRole}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-slate-400 hover:bg-slate-50 active:scale-[0.99]"
          >
            <LogOut className="h-3.5 w-3.5 text-slate-500" />
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}
