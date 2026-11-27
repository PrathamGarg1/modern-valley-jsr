import { type NextRequest, NextResponse } from "next/server";
import { readPhotoBinary } from "@/lib/pg-data";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!/^[a-f0-9]{16,40}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid photo ID." }, { status: 400 });
  }

  const result = await readPhotoBinary(id);
  if (!result) {
    return NextResponse.json({ error: "Photo not found." }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(result.buffer), {
    status: 200,
    headers: {
      "Content-Type": result.contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
