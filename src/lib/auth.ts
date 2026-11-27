import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";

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

function getConfiguredPassword(): string {
  return process.env.ADMIN_PASSWORD?.trim() ?? "";
}

export function isAdminPasswordConfigured(): boolean {
  return getConfiguredPassword().length > 0;
}

function sha256(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

function deriveSigningKey(secret: string): Buffer {
  return createHmac("sha256", secret).update("house78-admin-session-v1").digest();
}

function signSessionToken(expUnixSec: number, secret: string): string {
  const nonce = randomBytes(16).toString("base64url");
  const payload = `${expUnixSec}.${nonce}`;
  const sig = createHmac("sha256", deriveSigningKey(secret))
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string, secret: string): boolean {
  if (!token || token.length > 180) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [expStr, nonce, providedSig] = parts;
  if (!/^\d+$/.test(expStr) || !nonce || !providedSig) return false;

  const exp = Number(expStr);
  if (!Number.isSafeInteger(exp) || exp <= Math.floor(Date.now() / 1000)) {
    return false;
  }

  const expectedSig = createHmac("sha256", deriveSigningKey(secret))
    .update(`${expStr}.${nonce}`)
    .digest("base64url");

  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function verifyAdminPassword(candidate: string): boolean {
  const expected = getConfiguredPassword();
  if (!expected || !candidate) return false;
  return timingSafeEqual(sha256(candidate), sha256(expected));
}

export function checkLoginRateLimit(request: NextRequest): {
  allowed: boolean;
  retryAfterSec: number;
} {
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

  return request.headers.get("x-requested-with") === "fetch";
}

export async function createAdminSession(): Promise<string> {
  const secret = getConfiguredPassword();
  const expUnixSec = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const token = signSessionToken(expUnixSec, secret);

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });

  return token;
}

export async function destroyAdminSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const secret = getConfiguredPassword();
  if (!secret) return false;

  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value ?? "";
  return verifySessionToken(rawToken, secret);
}
