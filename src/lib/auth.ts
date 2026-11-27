import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { sql } from "@/lib/db";

const SESSION_COOKIE_NAME = "house78_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 10;

const globalForRateLimit = globalThis as typeof globalThis & {
  __house78LoginAttempts?: Map<string, { count: number; resetAt: number }>;
};

function getRateMap(): Map<string, { count: number; resetAt: number }> {
  globalForRateLimit.__house78LoginAttempts ??= new Map();
  return globalForRateLimit.__house78LoginAttempts;
}

export function isAdminPasswordConfigured(): boolean {
  const configured = process.env.ADMIN_PASSWORD?.trim() ?? "";
  return configured.length > 0;
}

function sha256(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

function hashToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function verifyAdminPassword(candidate: string): boolean {
  const expected = process.env.ADMIN_PASSWORD?.trim() ?? "";
  if (!expected || !candidate) return false;
  return timingSafeEqual(sha256(candidate), sha256(expected));
}

export function checkLoginRateLimit(request: NextRequest): { allowed: boolean; retryAfterSec: number } {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "local";
  const now = Date.now();
  const map = getRateMap();

  if (map.size > 500) {
    for (const [key, entry] of map.entries()) {
      if (entry.resetAt <= now) map.delete(key);
    }
  }

  const entry = map.get(ip);
  if (!entry || entry.resetAt <= now) {
    map.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (entry.count >= LOGIN_MAX_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }

  entry.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

export function resetLoginRateLimit(request: NextRequest): void {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "local";
  getRateMap().delete(ip);
}

export function assertSameOrigin(request: NextRequest): boolean {
  const expectedHost =
    request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    request.headers.get("host")?.trim() ||
    "";
  if (!expectedHost) return false;

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      const originUrl = new URL(origin);
      return originUrl.host === expectedHost;
    } catch {
      return false;
    }
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      const refUrl = new URL(referer);
      return refUrl.host === expectedHost;
    } catch {
      return false;
    }
  }

  // Allow non-browser same-host API clients only when explicitly signaling fetch
  return request.headers.get("x-requested-with") === "fetch";
}

export async function createAdminSession(): Promise<string> {
  const rawToken = randomBytes(32).toString("base64url");
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000);

  await sql(`DELETE FROM admin_sessions WHERE expires_at <= NOW()`);
  await sql(
    `INSERT INTO admin_sessions (token_hash, expires_at) VALUES ($1, $2)`,
    [tokenHash, expiresAt.toISOString()],
  );

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });

  return rawToken;
}

export async function destroyAdminSession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    await sql(`DELETE FROM admin_sessions WHERE token_hash = $1`, [hashToken(rawToken)]);
  }
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken || rawToken.length > 128) return false;

  const tokenHash = hashToken(rawToken);
  const rows = await sql<{ token_hash: string }>(
    `SELECT token_hash FROM admin_sessions WHERE token_hash = $1 AND expires_at > NOW()`,
    [tokenHash],
  );
  return rows.length > 0;
}
