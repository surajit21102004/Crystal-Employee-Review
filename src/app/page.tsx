"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export default function HomePage() {
  const { session, isHydrated } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isHydrated) return;
    if (session?.role === "manager") {
      router.replace("/manager");
    } else if (session?.role === "employee") {
      router.replace("/employee");
    } else {
      router.replace("/login");
    }
  }, [session, isHydrated, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC]">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#0B1F48]/20 border-t-[#0B1F48]" />
    </div>
  );
}
