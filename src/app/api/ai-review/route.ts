import { GoogleGenAI } from "@google/genai";
import { NextResponse, type NextRequest } from "next/server";

const MODEL_PRIMARY = "gemini-3.5-flash-lite";
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 30;

const requestLog = new Map<string, number[]>();

function isRateLimited(clientKey: string): boolean {
  const now = Date.now();
  const timestamps = requestLog.get(clientKey) ?? [];
  const recent = timestamps.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    requestLog.set(clientKey, recent);
    return true;
  }
  recent.push(now);
  requestLog.set(clientKey, recent);
  return false;
}

function cleanText(input: unknown, maxLen: number): string {
  if (typeof input !== "string") return "";
  return input.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, maxLen);
}

function isValidScore(val: unknown): val is number {
  return typeof val === "number" && Number.isInteger(val) && val >= 1 && val <= 5;
}

interface ReviewPayloadItem {
  review_month: string;
  output_quality: number;
  attendance: number;
  teamwork: number;
  comment: string;
}

function jsonNoStore(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(request: NextRequest) {
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (isRateLimited(clientIp)) {
    return jsonNoStore(
      { error: "Too many AI requests. Please wait a moment and try again." },
      429
    );
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "your-gemini-api-key") {
    return jsonNoStore(
      {
        error:
          "GEMINI_API_KEY is not configured on the server. Add it to .env.local to enable AI assistance.",
      },
      503
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonNoStore({ error: "Invalid JSON request body." }, 400);
  }

  const mode = body.mode;

  const ai = new GoogleGenAI({ apiKey });

  if (mode === "team_report") {
    const reviewMonth = cleanText(body.reviewMonth, 40) || "Current Month";
    const departmentFilter = cleanText(body.department, 80) || "All Departments";
    const summaryStats = body.stats as Record<string, unknown> | undefined;
    const sampleComments = Array.isArray(body.comments)
      ? body.comments
          .filter((c): c is string => typeof c === "string" && c.trim().length > 0)
          .slice(0, 12)
          .map((c) => cleanText(c, 300))
      : [];

    const total = Number(summaryStats?.total ?? 0);
    const submitted = Number(summaryStats?.submitted ?? 0);
    const avg = cleanText(String(summaryStats?.teamAverage ?? "—"), 12);

    const prompt = [
      "You are an Operations & HR Analytics advisor for Crystal Group (Cold Chain Solution Company).",
      "Write a concise 3-bullet executive monthly check-in summary for the manager.",
      `Month: ${reviewMonth}`,
      `Scope: ${departmentFilter}`,
      `Reviews Submitted: ${submitted} of ${total} (Average Score: ${avg}/5)`,
      sampleComments.length > 0
        ? `Manager Notes Sample:\n${sampleComments.map((c) => `- ${c}`).join("\n")}`
        : "No reviews submitted yet for this scope.",
      "",
      'Return ONLY valid JSON: {"bullets": ["...", "...", "..."]}',
    ].join("\n");

    try {
      const result = await ai.models.generateContent({
        model: MODEL_PRIMARY,
        contents: prompt,
        config: { responseMimeType: "application/json" },
      });

      const rawText = result.text?.trim() ?? "";
      let bullets: string[] = [];
      try {
        const parsed = JSON.parse(rawText) as { bullets?: unknown };
        if (Array.isArray(parsed.bullets)) {
          bullets = parsed.bullets
            .filter((b): b is string => typeof b === "string" && b.trim().length > 0)
            .map((b) => b.trim())
            .slice(0, 3);
        }
      } catch {
        bullets = rawText
          .split(/\r?\n/)
          .map((line) => line.replace(/^[-*•\d.)\s]+/, "").trim())
          .filter(Boolean)
          .slice(0, 3);
      }

      if (bullets.length === 0) {
        return jsonNoStore(
          { error: "AI returned an empty summary. Please try again." },
          502
        );
      }

      return jsonNoStore({ bullets, source: "gemini" });
    } catch (err) {
      console.error("AI team_report error:", err instanceof Error ? err.message : "unknown");
      return jsonNoStore(
        { error: "Unable to generate team AI report right now." },
        502
      );
    }
  }

  const employeeName = cleanText(body.employeeName, 100);
  const employeeRole = cleanText(body.employeeRole, 100);
  const department = cleanText(body.department, 100);

  if (!employeeName) {
    return jsonNoStore({ error: "Employee name is required." }, 400);
  }

  if (mode === "enhance_draft") {
    const reviewMonth = cleanText(body.reviewMonth, 40) || "this month";
    const draftNotes = cleanText(body.draftNotes, 1500);
    const scores = body.scores as Record<string, unknown> | undefined;

    if (
      !scores ||
      !isValidScore(scores.output_quality) ||
      !isValidScore(scores.attendance) ||
      !isValidScore(scores.teamwork)
    ) {
      return jsonNoStore(
        { error: "Scores must be integers between 1 and 5." },
        400
      );
    }

    if (draftNotes.length < 3) {
      return jsonNoStore(
        { error: "Please enter a few rough notes before enhancing with AI." },
        400
      );
    }

    const prompt = [
      "You are an experienced HR & Operations performance coach at Crystal Group (a Cold Chain Solution Company).",
      "Rewrite the manager's rough bullet notes into a polished, constructive, balanced monthly performance review comment.",
      "Rules:",
      "- Keep it concise: 2 to 4 clear, natural sentences (45–85 words).",
      "- Align tone accurately with the 1-5 scores (acknowledge strengths honestly and frame lower scores constructively with clear next-step expectations).",
      "- Do NOT repeat the numerical scores literally like '4/5' unless natural; focus on specific behaviors from the notes.",
      "- Return ONLY the rewritten comment text (no quotes, no markdown headings, no bullet list).",
      "",
      `Employee: ${employeeName} (${employeeRole || "Team Member"}, ${department || "Crystal Group"})`,
      `Review Month: ${reviewMonth}`,
      `Scores (1-5): Output Quality=${scores.output_quality}, Attendance=${scores.attendance}, Teamwork=${scores.teamwork}`,
      `Manager Rough Notes: ${draftNotes}`,
    ].join("\n");

    try {
      const result = await ai.models.generateContent({
        model: MODEL_PRIMARY,
        contents: prompt,
      });

      const comment = result.text?.trim();
      if (!comment) {
        return jsonNoStore(
          { error: "AI returned an empty response. Please try again." },
          502
        );
      }

      return jsonNoStore({ comment, source: "gemini" });
    } catch (err) {
      console.error("AI enhance_draft error:", err instanceof Error ? err.message : "unknown");
      return jsonNoStore(
        { error: "Unable to enhance draft right now. Please try again shortly." },
        502
      );
    }
  }

  if (mode === "employee_coach") {
    const rawReviews = Array.isArray(body.reviews) ? body.reviews : [];
    if (rawReviews.length === 0) {
      return jsonNoStore(
        { error: "At least one past review is needed for AI coaching." },
        400
      );
    }

    const reviews: ReviewPayloadItem[] = rawReviews.slice(0, 12).map((item) => {
      const r = (item ?? {}) as Record<string, unknown>;
      return {
        review_month: cleanText(r.review_month, 40) || "Recent Month",
        output_quality: isValidScore(r.output_quality) ? r.output_quality : 3,
        attendance: isValidScore(r.attendance) ? r.attendance : 3,
        teamwork: isValidScore(r.teamwork) ? r.teamwork : 3,
        comment: cleanText(r.comment, 1000),
      };
    });

    const historyBlock = reviews
      .map(
        (r) =>
          `- ${r.review_month}: Output Quality ${r.output_quality}/5, Attendance ${r.attendance}/5, Teamwork ${r.teamwork}/5. Manager note: "${r.comment}"`
      )
      .join("\n");

    const prompt = [
      "You are the 'AI Performance Coach' inside Crystal People, an internal check-in tool at Crystal Group (a Cold Chain Solution Company).",
      "Analyze this employee's recent monthly performance reviews and return a JSON object with exactly 3 concise, encouraging, actionable second-person ('Your...', 'Focus next month...', 'Try...') bullet points:",
      "1) Bullet 1: Highlight their biggest strength grounded in their highest scores and manager comments.",
      "2) Bullet 2: Highlight the clearest growth opportunity or lowest-scoring area across recent months and why it matters for their team.",
      "3) Bullet 3: Give one concrete, realistic action to focus on next month.",
      "",
      `Employee: ${employeeName} (${employeeRole || "Team Member"}, ${department || "Crystal Group"})`,
      "Recent Reviews (newest first):",
      historyBlock,
      "",
      'Return ONLY valid JSON matching: {"bullets": ["...", "...", "..."]}',
    ].join("\n");

    try {
      const result = await ai.models.generateContent({
        model: MODEL_PRIMARY,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        },
      });

      const rawText = result.text?.trim() ?? "";
      let bullets: string[] = [];
      try {
        const parsed = JSON.parse(rawText) as { bullets?: unknown };
        if (Array.isArray(parsed.bullets)) {
          bullets = parsed.bullets
            .filter((b): b is string => typeof b === "string" && b.trim().length > 0)
            .map((b) => b.trim())
            .slice(0, 3);
        }
      } catch {
        bullets = rawText
          .split(/\r?\n/)
          .map((line) => line.replace(/^[-*•\d.)\s]+/, "").trim())
          .filter(Boolean)
          .slice(0, 3);
      }

      if (bullets.length < 3) {
        return jsonNoStore(
          { error: "AI coaching response was incomplete. Please refresh." },
          502
        );
      }

      return jsonNoStore({ bullets, source: "gemini" });
    } catch (err) {
      console.error("AI employee_coach error:", err instanceof Error ? err.message : "unknown");
      return jsonNoStore(
        { error: "Unable to generate AI coaching summary right now. Please try again." },
        502
      );
    }
  }

  return jsonNoStore({ error: "Unsupported AI mode." }, 400);
}
