import { type NextRequest, NextResponse } from "next/server";
import {
  assertSameOrigin,
  checkLoginRateLimit,
  createAdminSession,
  isAdminPasswordConfigured,
  resetLoginRateLimit,
  verifyAdminPassword,
} from "@/lib/auth";
import { getAvailability } from "@/lib/pg-data";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }

  if (!isAdminPasswordConfigured()) {
    return NextResponse.json(
      {
        error:
          "Admin password is not configured yet. Set the ADMIN_PASSWORD environment variable in your hosting settings (e.g. Vercel Environment Variables) and redeploy.",
      },
      { status: 503 },
    );
  }

  const rate = checkLoginRateLimit(request);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Too many login attempts. Please wait ${rate.retryAfterSec} seconds and try again.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSec) },
      },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const password =
    typeof body === "object" && body !== null && "password" in body && typeof body.password === "string"
      ? body.password.trim()
      : "";

  if (!password || password.length > 128) {
    return NextResponse.json({ error: "Enter your admin password." }, { status: 400 });
  }

  if (!verifyAdminPassword(password)) {
    return NextResponse.json({ error: "Incorrect admin password." }, { status: 401 });
  }

  resetLoginRateLimit(request);
  await createAdminSession();
  const data = await getAvailability(true);
  return NextResponse.json({ authenticated: true, data });
}
