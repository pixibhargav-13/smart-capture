// Server-only: uses the Supabase secret key. Never import this from a page or component.
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

/** An error whose message is safe to show to the user */
export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

let client: SupabaseClient | null = null;

export function db(): SupabaseClient {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    throw new ApiError(500, "Database is not set up: SUPABASE_URL or SUPABASE_SECRET_KEY is missing on the server.");
  }
  client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    // Next.js 14 caches fetch() by default, which would serve stale data
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
  return client;
}

type Row = Record<string, unknown>;

/** snake_case row -> camelCase object */
export function toCamel(row: Row): Row {
  return Object.fromEntries(
    Object.entries(row).map(([k, v]) => [k.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase()), v])
  );
}

/** Pick known fields from a request body, clean them, and convert to snake_case */
export function toRow(body: unknown, fields: Record<string, (v: unknown) => unknown>): Row {
  if (!body || typeof body !== "object") throw new ApiError(400, "Invalid request body");
  const row: Row = {};
  for (const [key, clean] of Object.entries(fields)) {
    const value = (body as Row)[key];
    if (value !== undefined) row[key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)] = clean(value);
  }
  return row;
}

export const text = (v: unknown) => (v == null ? "" : String(v).trim());
export const textOrNull = (v: unknown) => text(v) || null;
export const numberOrNull = (v: unknown) => {
  if (v == null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
export const list = (v: unknown) => (Array.isArray(v) ? v : []);

/** Return the data from a Supabase reply, or throw a suitable error */
export function unwrap<T>({ data, error }: { data: T; error: { code?: string; message: string } | null }): NonNullable<T> {
  if (error) {
    if (error.code === "PGRST116") throw new ApiError(404, "Not found");
    // Bad input: missing value, failed check, malformed id/date, unknown reference, out of range
    if (["23502", "23514", "22P02", "22007", "22008", "22003", "23503"].includes(error.code ?? "")) {
      throw new ApiError(400, `Invalid data: ${error.message}`);
    }
    throw error;
  }
  return data as NonNullable<T>;
}

/** Run a route handler and turn its result, or any thrown error, into a reply */
export async function handle(fn: () => Promise<unknown>, status = 200): Promise<NextResponse> {
  try {
    const result = await fn();
    return result instanceof NextResponse ? result : NextResponse.json(result, { status });
  } catch (err) {
    if (err instanceof ApiError) return NextResponse.json({ error: err.message }, { status: err.status });
    if (err instanceof SyntaxError) return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    console.error("Database error:", err);
    return NextResponse.json({ error: "The database is unavailable. Please try again." }, { status: 500 });
  }
}
