import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/users";
import type { User } from "@/types";

export function jsonError(message: string, status: number): NextResponse {
  return NextResponse.json({ error: message }, { status });
}

/**
 * Mutations must be sent as JSON. A cross-site HTML form can't set this
 * content type without a CORS preflight, which we never grant.
 */
export async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return null;
  try {
    const body: unknown = await req.json();
    return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export type AuthResult = { user: User; error?: undefined } | { user?: undefined; error: NextResponse };

export function requireUser(req: Request): AuthResult {
  const user = getSessionUser(req);
  return user ? { user } : { error: jsonError("Not signed in", 401) };
}

export function requireAdmin(req: Request): AuthResult {
  const result = requireUser(req);
  if (result.error) return result;
  return result.user.is_admin ? result : { error: jsonError("Admins only", 403) };
}

export function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}
