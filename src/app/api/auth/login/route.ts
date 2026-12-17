import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

// TODO(security): Prototype demo authentication using shared role passcodes.
// Replace with Supabase Auth / OIDC + HttpOnly session cookies and per-user hashed passwords before production.
const MANAGER_PASS_HASH = crypto
  .createHash("sha256")
  .update(process.env.DEMO_MANAGER_PASSWORD || "manager@2026")
  .digest();

const EMPLOYEE_PASS_HASH = crypto
  .createHash("sha256")
  .update(process.env.DEMO_EMPLOYEE_PASSWORD || "employee@2026")
  .digest();

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_ATTEMPTS = 25;
const attemptLog = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (attemptLog.get(ip) ?? []).filter(
    (t) => now - t < RATE_WINDOW_MS
  );
  if (recent.length >= RATE_MAX_ATTEMPTS) {
    attemptLog.set(ip, recent);
    return true;
  }
  recent.push(now);
  attemptLog.set(ip, recent);
  return false;
}

function jsonNoStore(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: NextRequest) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (isRateLimited(ip)) {
    return jsonNoStore(
      { error: "Too many sign-in attempts. Please wait a minute." },
      429
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonNoStore({ error: "Invalid request payload." }, 400);
  }

  const role = body.role;
  const password = typeof body.password === "string" ? body.password : "";

  if (!password) {
    return jsonNoStore({ error: "Please enter your password." }, 400);
  }

  const inputHash = crypto.createHash("sha256").update(password).digest();

  if (role === "manager") {
    const managerId =
      typeof body.managerId === "string" && body.managerId.trim()
        ? body.managerId.trim().slice(0, 60)
        : "MGR-001";

    if (!crypto.timingSafeEqual(inputHash, MANAGER_PASS_HASH)) {
      return jsonNoStore(
        { error: "Invalid manager password. Please try again." },
        401
      );
    }

    return jsonNoStore({
      authenticated: true,
      role: "manager",
      managerId,
    });
  }

  if (role === "employee") {
    const employeeId =
      typeof body.employeeId === "string" ? body.employeeId.trim() : "";
    if (!employeeId) {
      return jsonNoStore({ error: "Please select an employee profile." }, 400);
    }

    if (!crypto.timingSafeEqual(inputHash, EMPLOYEE_PASS_HASH)) {
      return jsonNoStore(
        { error: "Invalid employee password. Please try again." },
        401
      );
    }

    return jsonNoStore({
      authenticated: true,
      role: "employee",
      employeeId,
    });
  }

  return jsonNoStore({ error: "Unsupported role." }, 400);
}
