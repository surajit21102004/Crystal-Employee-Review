export interface Employee {
  id: string;
  name: string;
  role: string;
  department: string;
  avatar_initials: string;
  created_at?: string;
}

export interface Review {
  id: string;
  employee_id: string;
  review_month: string;
  output_quality: number;
  attendance: number;
  teamwork: number;
  comment: string;
  created_at: string;
}

export type UserSession =
  | {
      role: "manager";
      name: string;
      managerId?: string;
    }
  | {
      role: "employee";
      employeeId: string;
      name: string;
      department: string;
      roleTitle: string;
      avatarInitials: string;
    };

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export const SHORT_MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export const MANAGER_PROFILES = [
  { id: "MGR-001", label: "MGR-001 · Operations & People Manager" },
  { id: "MGR-002", label: "MGR-002 · Regional Cold Chain Lead" },
] as const;

export function getCurrentReviewMonth(date: Date = new Date()): string {
  const monthName = MONTH_NAMES[date.getMonth()];
  const year = date.getFullYear();
  return `${monthName} ${year}`;
}

export function formatMonthYear(monthIndex: number, year: number): string {
  const safeIndex = Math.max(0, Math.min(11, monthIndex));
  return `${MONTH_NAMES[safeIndex]} ${year}`;
}

export function parseMonthYearParts(monthStr: string): {
  monthIndex: number;
  year: number;
} {
  const parts = monthStr.trim().split(/\s+/);
  const now = new Date();
  if (parts.length !== 2) {
    return { monthIndex: now.getMonth(), year: now.getFullYear() };
  }
  const idx = MONTH_NAMES.findIndex(
    (m) => m.toLowerCase() === parts[0].toLowerCase()
  );
  const year = Number.parseInt(parts[1], 10);
  if (idx === -1 || Number.isNaN(year)) {
    return { monthIndex: now.getMonth(), year: now.getFullYear() };
  }
  return { monthIndex: idx, year };
}

export function formatShortMonthLabel(monthStr: string): string {
  const { monthIndex, year } = parseMonthYearParts(monthStr);
  return `${SHORT_MONTH_NAMES[monthIndex]} '${String(year).slice(-2)}`;
}

export function parseReviewMonthValue(monthStr: string): number {
  const { monthIndex, year } = parseMonthYearParts(monthStr);
  return year * 12 + monthIndex;
}

export function sortReviewsNewestFirst(reviews: Review[]): Review[] {
  return [...reviews].sort((a, b) => {
    const monthDiff =
      parseReviewMonthValue(b.review_month) - parseReviewMonthValue(a.review_month);
    if (monthDiff !== 0) return monthDiff;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });
}

export function sortReviewsOldestFirst(reviews: Review[]): Review[] {
  return [...reviews].sort((a, b) => {
    const monthDiff =
      parseReviewMonthValue(a.review_month) - parseReviewMonthValue(b.review_month);
    if (monthDiff !== 0) return monthDiff;
    return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
  });
}

export function calcReviewAverage(
  review: Pick<Review, "output_quality" | "attendance" | "teamwork">
): number {
  return (review.output_quality + review.attendance + review.teamwork) / 3;
}

export function formatScore(value: number): string {
  return value.toFixed(1);
}
