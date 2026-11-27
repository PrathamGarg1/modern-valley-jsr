import { NextResponse } from "next/server";
import { isAdminAuthenticated, isAdminPasswordConfigured } from "@/lib/auth";
import { getAvailability } from "@/lib/pg-data";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const passwordConfigured = isAdminPasswordConfigured();
    const authenticated = passwordConfigured ? await isAdminAuthenticated() : false;

    if (!authenticated) {
      return NextResponse.json(
        { authenticated: false, passwordConfigured },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    const data = await getAvailability(true);
    return NextResponse.json(
      { authenticated: true, passwordConfigured, data },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to check admin session." },
      { status: 500 },
    );
  }
}
