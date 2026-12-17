"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { CrystalLogo } from "@/components/CrystalLogo";
import { EmployeeSelect } from "@/components/EmployeeSelect";
import { EntryTransition } from "@/components/EntryTransition";
import { SetupBanner } from "@/components/SetupBanner";
import { useAuth } from "@/context/AuthContext";
import { FALLBACK_EMPLOYEES } from "@/lib/demo-data";
import { fetchEmployees } from "@/lib/performance-service";
import { MANAGER_PROFILES, type Employee } from "@/types/performance";

type SelectedRole = "manager" | "employee" | null;

// TODO(security): Prototype demo autofill hints for quick evaluation; remove in production.
const DEMO_MANAGER_PASS = "manager@2026";
const DEMO_EMPLOYEE_PASS = "employee@2026";

export default function LoginPage() {
  const router = useRouter();
  const { session, isHydrated, loginAsManager, loginAsEmployee } = useAuth();

  const [selectedRole, setSelectedRole] = useState<SelectedRole>(null);
  const [employees, setEmployees] = useState<Employee[]>(FALLBACK_EMPLOYEES);

  const [selectedManagerId, setSelectedManagerId] = useState<string>(
    MANAGER_PROFILES[0].id
  );
  const [managerPassword, setManagerPassword] = useState("");
  const [showManagerPwd, setShowManagerPwd] = useState(false);
  const [managerError, setManagerError] = useState<string | null>(null);
  const [isManagerLoading, setIsManagerLoading] = useState(false);

  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>("");
  const [employeePassword, setEmployeePassword] = useState("");
  const [showEmployeePwd, setShowEmployeePwd] = useState(false);
  const [employeeError, setEmployeeError] = useState<string | null>(null);
  const [isEmployeeLoading, setIsEmployeeLoading] = useState(false);

  const [entryAnim, setEntryAnim] = useState<{
    visible: boolean;
    title: string;
    subtitle: string;
  }>({ visible: false, title: "", subtitle: "" });

  const [setupState, setSetupState] = useState<{
    configured: boolean;
    schemaReady: boolean;
    error: string | null;
  }>({ configured: true, schemaReady: true, error: null });

  useEffect(() => {
    if (!isHydrated || entryAnim.visible) return;
    if (session?.role === "manager") {
      router.replace("/manager");
    } else if (session?.role === "employee") {
      router.replace("/employee");
    }
  }, [session, isHydrated, entryAnim.visible, router]);

  useEffect(() => {
    let active = true;
    fetchEmployees().then((res) => {
      if (!active) return;
      setEmployees(res.employees);
      setSetupState({
        configured: res.configured,
        schemaReady: res.schemaReady,
        error: res.error,
      });
    });
    return () => {
      active = false;
    };
  }, []);

  async function handleManagerLogin(e: React.FormEvent) {
    e.preventDefault();
    setManagerError(null);
    if (!managerPassword) {
      setManagerError("Please enter the manager password.");
      return;
    }

    setIsManagerLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: "manager",
          managerId: selectedManagerId,
          password: managerPassword,
        }),
      });
      const data = (await res.json()) as {
        authenticated?: boolean;
        error?: string;
      };
      if (!res.ok || !data.authenticated) {
        setManagerError(data.error ?? "Authentication failed.");
        setIsManagerLoading(false);
        return;
      }

      setEntryAnim({
        visible: true,
        title: `Welcome, Manager (${selectedManagerId})`,
        subtitle: "Loading team check-ins & department analytics...",
      });
      loginAsManager(selectedManagerId);
      setTimeout(() => {
        router.push("/manager");
      }, 1050);
    } catch {
      setManagerError("Network error while signing in.");
      setIsManagerLoading(false);
    }
  }

  async function handleEmployeeLogin(e: React.FormEvent) {
    e.preventDefault();
    setEmployeeError(null);
    const chosen = employees.find((emp) => emp.id === selectedEmployeeId);
    if (!chosen) {
      setEmployeeError("Please select your name from the employee list.");
      return;
    }
    if (!employeePassword) {
      setEmployeeError("Please enter the employee password.");
      return;
    }

    setIsEmployeeLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: "employee",
          employeeId: chosen.id,
          password: employeePassword,
        }),
      });
      const data = (await res.json()) as {
        authenticated?: boolean;
        error?: string;
      };
      if (!res.ok || !data.authenticated) {
        setEmployeeError(data.error ?? "Authentication failed.");
        setIsEmployeeLoading(false);
        return;
      }

      setEntryAnim({
        visible: true,
        title: `Welcome, ${chosen.name}`,
        subtitle: "Preparing your performance trends & AI coach...",
      });
      loginAsEmployee(chosen);
      setTimeout(() => {
        router.push("/employee");
      }, 1050);
    } catch {
      setEmployeeError("Network error while signing in.");
      setIsEmployeeLoading(false);
    }
  }

  function resetSelection() {
    setSelectedRole(null);
    setManagerError(null);
    setEmployeeError(null);
    setManagerPassword("");
    setEmployeePassword("");
  }

  return (
    <>
      <EntryTransition
        visible={entryAnim.visible}
        title={entryAnim.title}
        subtitle={entryAnim.subtitle}
      />

      <main className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
        {/* Left Hero Brand Panel */}
        <section className="flex flex-col justify-between bg-[#0B1F48] px-8 py-10 text-white sm:px-14 sm:py-14">
          <div>
            <CrystalLogo variant="dark" />
          </div>

          <div className="my-12 max-w-md">
            <h1 className="text-4xl font-extrabold leading-[1.12] tracking-tight sm:text-5xl">
              People check-ins,
              <span className="mt-1 block text-[#F5B81C]">simplified.</span>
            </h1>
            <p className="mt-5 text-base leading-relaxed text-slate-300">
              One short review per person, every month. Managers score and give
              feedback; employees see their growth and what to focus on next.
            </p>
          </div>

          <p className="text-xs font-medium text-slate-400">
            Crystal Group internal prototype
          </p>
        </section>

        {/* Right Two-Step Sign-in Panel */}
        <section className="flex items-center justify-center bg-[#F8FAFC] px-6 py-12 sm:px-12">
          <div className="w-full max-w-md">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#0B1F48]">
              Sign in
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {selectedRole === null
                ? "Choose how you want to sign in to Crystal People."
                : selectedRole === "manager"
                ? "Select your Manager ID and enter your password."
                : "Search or select your name and enter your password."}
            </p>

            <div className="mt-5">
              <SetupBanner
                configured={setupState.configured}
                schemaReady={setupState.schemaReady}
                message={setupState.error}
              />
            </div>

            {/* STEP 1: Role Selection Cards */}
            {selectedRole === null && (
              <div className="animate-crystal-fade-up mt-6 space-y-4">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRole("manager");
                    setManagerPassword(DEMO_MANAGER_PASS);
                    setManagerError(null);
                  }}
                  className="group flex w-full items-center justify-between rounded-2xl border border-slate-200/90 bg-white p-6 text-left shadow-sm transition hover:border-[#0B1F48] hover:shadow-md"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0B1F48] text-white transition group-hover:scale-105">
                      <ShieldCheck className="h-5 w-5 text-[#F5B81C]" />
                    </div>
                    <div>
                      <span className="inline-block rounded-full bg-[#0B1F48]/8 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#0B1F48]">
                        Admin Portal
                      </span>
                      <h3 className="mt-1 text-base font-extrabold text-[#0B1F48]">
                        Login as Manager
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">
                        Review the team, inspect department charts, and write monthly feedback.
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-5 w-5 shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-[#0B1F48]" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedRole("employee");
                    setEmployeePassword(DEMO_EMPLOYEE_PASS);
                    setEmployeeError(null);
                  }}
                  className="group flex w-full items-center justify-between rounded-2xl border border-slate-200/90 bg-white p-6 text-left shadow-sm transition hover:border-[#F5B81C] hover:shadow-md"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F5B81C] text-[#0B1F48] transition group-hover:scale-105">
                      <UserCheck className="h-5 w-5" />
                    </div>
                    <div>
                      <span className="inline-block rounded-full bg-[#F5B81C]/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-900">
                        Team Member
                      </span>
                      <h3 className="mt-1 text-base font-extrabold text-[#0B1F48]">
                        Login as Employee
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">
                        See your monthly charts, feedback timeline, and AI performance coach.
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-5 w-5 shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-[#0B1F48]" />
                </button>
              </div>
            )}

            {/* STEP 2A: Manager ID + Password */}
            {selectedRole === "manager" && (
              <form
                onSubmit={handleManagerLogin}
                className="animate-crystal-fade-up mt-6 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm"
              >
                <button
                  type="button"
                  onClick={resetSelection}
                  className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 transition hover:text-[#0B1F48]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to role selection
                </button>

                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-extrabold text-[#0B1F48]">
                    Manager Sign In
                  </h3>
                  <span className="rounded-full bg-[#0B1F48]/8 px-2.5 py-0.5 text-[11px] font-bold text-[#0B1F48]">
                    Admin Portal
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Choose your Manager ID and enter your portal password.
                </p>

                <div className="mt-5 space-y-4">
                  <div>
                    <label
                      htmlFor="manager-id-select"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500"
                    >
                      Manager ID
                    </label>
                    <div className="relative">
                      <select
                        id="manager-id-select"
                        value={selectedManagerId}
                        onChange={(e) => {
                          setSelectedManagerId(e.target.value);
                          setManagerError(null);
                        }}
                        className="w-full appearance-none rounded-xl border border-slate-300 bg-white py-2.5 pr-10 pl-3.5 text-sm font-semibold text-[#0B1F48] transition focus:border-[#0B1F48] focus:outline-none focus:ring-2 focus:ring-[#0B1F48]/15"
                      >
                        {MANAGER_PROFILES.map((mgr) => (
                          <option key={mgr.id} value={mgr.id}>
                            {mgr.label}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="manager-password-input"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="manager-password-input"
                        type={showManagerPwd ? "text" : "password"}
                        value={managerPassword}
                        onChange={(e) => {
                          setManagerPassword(e.target.value);
                          setManagerError(null);
                        }}
                        placeholder="Enter manager password"
                        autoFocus
                        autoComplete="current-password"
                        className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-10 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B1F48] focus:outline-none focus:ring-2 focus:ring-[#0B1F48]/15"
                      />
                      <button
                        type="button"
                        onClick={() => setShowManagerPwd((v) => !v)}
                        aria-label={
                          showManagerPwd
                            ? "Hide manager password"
                            : "Show manager password"
                        }
                        className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showManagerPwd ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                      <span>
                        Hint:{" "}
                        <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-semibold text-[#0B1F48]">
                          {DEMO_MANAGER_PASS}
                        </code>
                      </span>
                      {managerPassword !== DEMO_MANAGER_PASS && (
                        <button
                          type="button"
                          onClick={() => {
                            setManagerPassword(DEMO_MANAGER_PASS);
                            setManagerError(null);
                          }}
                          className="font-bold text-[#0B1F48] underline underline-offset-2"
                        >
                          Autofill
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {managerError && (
                  <p className="mt-3 text-xs font-medium text-red-600">
                    {managerError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isManagerLoading}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B1F48] px-4 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-[#132f69] active:scale-[0.99] disabled:opacity-60"
                >
                  {isManagerLoading && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  Continue as Manager
                </button>
              </form>
            )}

            {/* STEP 2B: Employee Searchable Select + Password */}
            {selectedRole === "employee" && (
              <form
                onSubmit={handleEmployeeLogin}
                className="animate-crystal-fade-up mt-6 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm"
              >
                <button
                  type="button"
                  onClick={resetSelection}
                  className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 transition hover:text-[#0B1F48]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to role selection
                </button>

                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-extrabold text-[#0B1F48]">
                    Employee Sign In
                  </h3>
                  <span className="rounded-full bg-[#F5B81C]/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                    Team Member
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Search by name or filter by department, then enter your password.
                </p>

                <div className="mt-5 space-y-4">
                  <div>
                    <label
                      htmlFor="employee-login-select"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500"
                    >
                      Employee Profile
                    </label>
                    <EmployeeSelect
                      id="employee-login-select"
                      employees={employees}
                      value={selectedEmployeeId}
                      onChange={(empId) => {
                        setSelectedEmployeeId(empId);
                        setEmployeeError(null);
                      }}
                      placeholder="Select or search your name"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="employee-password-input"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="employee-password-input"
                        type={showEmployeePwd ? "text" : "password"}
                        value={employeePassword}
                        onChange={(e) => {
                          setEmployeePassword(e.target.value);
                          setEmployeeError(null);
                        }}
                        placeholder="Enter employee password"
                        autoComplete="current-password"
                        className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-10 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B1F48] focus:outline-none focus:ring-2 focus:ring-[#0B1F48]/15"
                      />
                      <button
                        type="button"
                        onClick={() => setShowEmployeePwd((v) => !v)}
                        aria-label={
                          showEmployeePwd
                            ? "Hide employee password"
                            : "Show employee password"
                        }
                        className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showEmployeePwd ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                      <span>
                        Hint:{" "}
                        <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-semibold text-[#0B1F48]">
                          {DEMO_EMPLOYEE_PASS}
                        </code>
                      </span>
                      {employeePassword !== DEMO_EMPLOYEE_PASS && (
                        <button
                          type="button"
                          onClick={() => {
                            setEmployeePassword(DEMO_EMPLOYEE_PASS);
                            setEmployeeError(null);
                          }}
                          className="font-bold text-[#0B1F48] underline underline-offset-2"
                        >
                          Autofill
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {employeeError && (
                  <p className="mt-3 text-xs font-medium text-red-600">
                    {employeeError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isEmployeeLoading}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#F5B81C] px-4 py-3 text-sm font-bold text-[#0B1F48] shadow-xs transition hover:bg-[#e7aa10] active:scale-[0.99] disabled:opacity-60"
                >
                  {isEmployeeLoading && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  Continue as employee
                </button>
              </form>
            )}
          </div>
        </section>
      </main>
    </>
  );
}
