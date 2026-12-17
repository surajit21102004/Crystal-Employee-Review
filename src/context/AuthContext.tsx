"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useSyncExternalStore,
} from "react";
import { useRouter } from "next/navigation";
import type { Employee, UserSession } from "@/types/performance";

const SESSION_STORAGE_KEY = "crystal_people_demo_session_v1";
const AUTH_CHANGE_EVENT = "crystal-people-auth-change";

interface AuthContextValue {
  session: UserSession | null;
  isHydrated: boolean;
  loginAsManager: (managerId?: string) => void;
  loginAsEmployee: (employee: Employee) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

let cachedRawSession: string | null = null;
let cachedParsedSession: UserSession | null = null;

function parseStoredSession(raw: string | null): UserSession | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<UserSession>;
    if (parsed.role === "manager" && typeof parsed.name === "string") {
      return {
        role: "manager",
        name: parsed.name,
        managerId:
          typeof parsed.managerId === "string" ? parsed.managerId : "MGR-001",
      };
    }
    if (
      parsed.role === "employee" &&
      typeof parsed.employeeId === "string" &&
      typeof parsed.name === "string" &&
      typeof parsed.department === "string" &&
      typeof parsed.roleTitle === "string" &&
      typeof parsed.avatarInitials === "string"
    ) {
      return {
        role: "employee",
        employeeId: parsed.employeeId,
        name: parsed.name,
        department: parsed.department,
        roleTitle: parsed.roleTitle,
        avatarInitials: parsed.avatarInitials,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function subscribeAuth(onStoreChange: () => void): () => void {
  const handler = () => onStoreChange();
  window.addEventListener("storage", handler);
  window.addEventListener(AUTH_CHANGE_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(AUTH_CHANGE_EVENT, handler);
  };
}

function getSessionSnapshot(): UserSession | null {
  const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
  if (raw === cachedRawSession) {
    return cachedParsedSession;
  }
  cachedRawSession = raw;
  cachedParsedSession = parseStoredSession(raw);
  return cachedParsedSession;
}

function getServerSessionSnapshot(): UserSession | null {
  return null;
}

function subscribeHydrated(): () => void {
  return () => {};
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  // TODO(security): This prototype stores demo role selection in localStorage as requested.
  // For production, replace with server-issued HttpOnly, Secure, SameSite=Lax session cookies
  // backed by verified authentication (e.g., Supabase Auth / OIDC).
  const session = useSyncExternalStore(
    subscribeAuth,
    getSessionSnapshot,
    getServerSessionSnapshot
  );
  const isHydrated = useSyncExternalStore(
    subscribeHydrated,
    () => true,
    () => false
  );

  const loginAsManager = useCallback((managerId = "MGR-001") => {
    const nextSession: UserSession = {
      role: "manager",
      name: "Manager",
      managerId,
    };
    window.localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify(nextSession)
    );
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
  }, []);

  const loginAsEmployee = useCallback((employee: Employee) => {
    const nextSession: UserSession = {
      role: "employee",
      employeeId: employee.id,
      name: employee.name,
      department: employee.department,
      roleTitle: employee.role,
      avatarInitials: employee.avatar_initials,
    };
    window.localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify(nextSession)
    );
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
  }, []);

  const logout = useCallback(() => {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
    cachedRawSession = null;
    cachedParsedSession = null;
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
    router.replace("/login");
  }, [router]);

  return (
    <AuthContext.Provider
      value={{
        session,
        isHydrated,
        loginAsManager,
        loginAsEmployee,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
