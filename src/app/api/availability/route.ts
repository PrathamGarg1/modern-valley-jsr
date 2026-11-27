import { NextResponse } from "next/server";
import { getAvailability } from "@/lib/pg-data";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getAvailability(false);
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load live availability right now." },
      { status: 500 },
    );
  }
}
