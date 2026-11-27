import { type NextRequest, NextResponse } from "next/server";
import { assertSameOrigin, destroyAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  await destroyAdminSession();
  return NextResponse.json({ ok: true });
}
