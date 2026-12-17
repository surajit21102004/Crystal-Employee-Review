import { FALLBACK_EMPLOYEES } from "@/lib/demo-data";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import {
  sortReviewsNewestFirst,
  type Employee,
  type Review,
} from "@/types/performance";

export interface DashboardLoadResult {
  configured: boolean;
  schemaReady: boolean;
  employees: Employee[];
  reviews: Review[];
  error: string | null;
}

export interface UpsertReviewInput {
  employee_id: string;
  review_month: string;
  output_quality: number;
  attendance: number;
  teamwork: number;
  comment: string;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isSchemaMissingError(message: string, code?: string): boolean {
  const lower = message.toLowerCase();
  return (
    code === "42P01" ||
    code === "PGRST205" ||
    lower.includes("schema cache") ||
    lower.includes("does not exist")
  );
}

export async function fetchEmployees(): Promise<{
  configured: boolean;
  schemaReady: boolean;
  employees: Employee[];
  error: string | null;
}> {
  if (!isSupabaseConfigured()) {
    return {
      configured: false,
      schemaReady: false,
      employees: FALLBACK_EMPLOYEES,
      error:
        "Supabase environment variables are missing. Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local.",
    };
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      configured: false,
      schemaReady: false,
      employees: FALLBACK_EMPLOYEES,
      error: "Unable to initialize Supabase client.",
    };
  }

  const { data, error } = await supabase
    .from("employees")
    .select("id, name, role, department, avatar_initials, created_at")
    .order("id", { ascending: true });

  if (error) {
    const schemaMissing = isSchemaMissingError(error.message, error.code);
    return {
      configured: true,
      schemaReady: !schemaMissing,
      employees: FALLBACK_EMPLOYEES,
      error: schemaMissing
        ? "Database tables are not created yet. Run supabase_schema.sql in your Supabase SQL Editor."
        : "Could not load employees from Supabase.",
    };
  }

  if (!data || data.length === 0) {
    return {
      configured: true,
      schemaReady: true,
      employees: FALLBACK_EMPLOYEES,
      error:
        "The employees table is empty. Run the seed INSERT statements in supabase_schema.sql.",
    };
  }

  return {
    configured: true,
    schemaReady: true,
    employees: data as Employee[],
    error: null,
  };
}

export async function fetchDashboardData(): Promise<DashboardLoadResult> {
  const empResult = await fetchEmployees();
  const supabase = getSupabaseClient();

  if (!empResult.configured || !empResult.schemaReady || !supabase) {
    return {
      configured: empResult.configured,
      schemaReady: empResult.schemaReady,
      employees: empResult.employees,
      reviews: [],
      error: empResult.error,
    };
  }

  const { data: reviewsData, error: reviewsError } = await supabase
    .from("reviews")
    .select(
      "id, employee_id, review_month, output_quality, attendance, teamwork, comment, created_at"
    )
    .order("created_at", { ascending: false });

  if (reviewsError) {
    const schemaMissing = isSchemaMissingError(
      reviewsError.message,
      reviewsError.code
    );
    return {
      configured: true,
      schemaReady: !schemaMissing,
      employees: empResult.employees,
      reviews: [],
      error: schemaMissing
        ? "The reviews table was not found. Run supabase_schema.sql in your Supabase SQL Editor."
        : "Could not load reviews from Supabase.",
    };
  }

  return {
    configured: true,
    schemaReady: true,
    employees: empResult.employees,
    reviews: sortReviewsNewestFirst((reviewsData ?? []) as Review[]),
    error: empResult.error,
  };
}

export async function fetchEmployeeReviews(employeeId: string): Promise<{
  configured: boolean;
  schemaReady: boolean;
  reviews: Review[];
  error: string | null;
}> {
  if (!UUID_REGEX.test(employeeId)) {
    return {
      configured: isSupabaseConfigured(),
      schemaReady: false,
      reviews: [],
      error: "Invalid employee identifier.",
    };
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      configured: false,
      schemaReady: false,
      reviews: [],
      error:
        "Supabase environment variables are missing. Configure .env.local to view persisted reviews.",
    };
  }

  const { data, error } = await supabase
    .from("reviews")
    .select(
      "id, employee_id, review_month, output_quality, attendance, teamwork, comment, created_at"
    )
    .eq("employee_id", employeeId)
    .order("created_at", { ascending: false });

  if (error) {
    const schemaMissing = isSchemaMissingError(error.message, error.code);
    return {
      configured: true,
      schemaReady: !schemaMissing,
      reviews: [],
      error: schemaMissing
        ? "Database tables are not created yet. Run supabase_schema.sql in your Supabase SQL Editor."
        : "Could not load your review history from Supabase.",
    };
  }

  return {
    configured: true,
    schemaReady: true,
    reviews: sortReviewsNewestFirst((data ?? []) as Review[]),
    error: null,
  };
}

export async function upsertReview(input: UpsertReviewInput): Promise<{
  review: Review | null;
  error: string | null;
}> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      review: null,
      error:
        "Supabase is not configured. Check NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    };
  }

  if (!UUID_REGEX.test(input.employee_id)) {
    return { review: null, error: "Please select a valid employee." };
  }

  const scores = [input.output_quality, input.attendance, input.teamwork];
  if (scores.some((s) => !Number.isInteger(s) || s < 1 || s > 5)) {
    return { review: null, error: "All scores must be whole numbers from 1 to 5." };
  }

  const trimmedComment = input.comment.trim();
  if (trimmedComment.length < 3 || trimmedComment.length > 2000) {
    return {
      review: null,
      error: "Please write a review comment between 3 and 2,000 characters.",
    };
  }

  const { data, error } = await supabase
    .from("reviews")
    .upsert(
      {
        employee_id: input.employee_id,
        review_month: input.review_month.trim(),
        output_quality: input.output_quality,
        attendance: input.attendance,
        teamwork: input.teamwork,
        comment: trimmedComment,
      },
      { onConflict: "employee_id,review_month" }
    )
    .select(
      "id, employee_id, review_month, output_quality, attendance, teamwork, comment, created_at"
    )
    .single();

  if (error) {
    const schemaMissing = isSchemaMissingError(error.message, error.code);
    return {
      review: null,
      error: schemaMissing
        ? "Database tables are missing. Run supabase_schema.sql in your Supabase SQL Editor first."
        : "Failed to save review to Supabase. Please check your RLS policies and try again.",
    };
  }

  return { review: data as Review, error: null };
}
