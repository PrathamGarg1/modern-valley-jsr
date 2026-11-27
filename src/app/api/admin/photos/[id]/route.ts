import { type NextRequest, NextResponse } from "next/server";
import { assertSameOrigin, isAdminAuthenticated } from "@/lib/auth";
import { deletePhoto } from "@/lib/pg-data";

export const dynamic = "force-dynamic";

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Admin login required." }, { status: 401 });
  }

  const { id } = await context.params;
  if (!/^[a-f0-9]{16,40}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid photo ID." }, { status: 400 });
  }

  const data = await deletePhoto(id);
  if (!data) {
    return NextResponse.json({ error: "Photo not found." }, { status: 404 });
  }

  return NextResponse.json({ data });
}
