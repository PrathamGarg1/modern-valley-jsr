import { NextResponse } from "next/server";
import { isAdminAuthenticated, isAdminPasswordConfigured } from "@/lib/auth";
import { isPersistentDatabaseConfigured } from "@/lib/db";
import { getAvailability } from "@/lib/pg-data";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const passwordConfigured = isAdminPasswordConfigured();
    const databasePersistent = isPersistentDatabaseConfigured();
    const isProductionServerless = process.env.VERCEL === "1";
    const authenticated = passwordConfigured ? await isAdminAuthenticated() : false;

    if (!authenticated) {
      return NextResponse.json(
        {
          authenticated: false,
          passwordConfigured,
          databasePersistent,
          isProductionServerless,
        },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    const data = await getAvailability(true);
    return NextResponse.json(
      {
        authenticated: true,
        passwordConfigured,
        databasePersistent,
        isProductionServerless,
        data,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to check admin session." },
      { status: 500 },
    );
  }
}
