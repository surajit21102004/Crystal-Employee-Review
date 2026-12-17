"use client";

import React from "react";
import { AlertTriangle, Database } from "lucide-react";

interface SetupBannerProps {
  message: string | null;
  configured: boolean;
  schemaReady: boolean;
}

export function SetupBanner({
  message,
  configured,
  schemaReady,
}: SetupBannerProps) {
  if (!message && configured && schemaReady) {
    return null;
  }

  return (
    <div className="mb-6 rounded-xl border border-amber-300/80 bg-amber-50/90 px-4 py-3.5 text-amber-950 shadow-xs">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 rounded-lg bg-amber-100 p-1.5 text-amber-700">
          {configured ? (
            <Database className="h-4 w-4" />
          ) : (
            <AlertTriangle className="h-4 w-4" />
          )}
        </div>
        <div className="text-sm leading-relaxed">
          <p className="font-semibold text-amber-950">
            {configured
              ? "Supabase Schema Setup Required"
              : "Supabase Environment Variables Missing"}
          </p>
          <p className="mt-0.5 text-amber-900/90">
            {message ??
              "Run supabase_schema.sql in your Supabase SQL Editor to create the employees and reviews tables."}
          </p>
        </div>
      </div>
    </div>
  );
}
