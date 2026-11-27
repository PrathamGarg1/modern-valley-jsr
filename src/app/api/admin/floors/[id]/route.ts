import { type NextRequest, NextResponse } from "next/server";
import { assertSameOrigin, isAdminAuthenticated } from "@/lib/auth";
import { updateFloor, type UpdateFloorInput } from "@/lib/pg-data";

export const dynamic = "force-dynamic";

const ALLOWED_FLOOR_IDS = new Set(["ground", "first", "second", "third"]);

export async function PATCH(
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
  if (!ALLOWED_FLOOR_IDS.has(id)) {
    return NextResponse.json({ error: "Invalid floor ID." }, { status: 400 });
  }

  let raw: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return NextResponse.json({ error: "Invalid floor update payload." }, { status: 400 });
    }
    raw = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const patch: UpdateFloorInput = {};

  if (typeof raw.name === "string") {
    const name = raw.name.trim().slice(0, 40);
    if (!name) {
      return NextResponse.json({ error: "Floor name cannot be empty." }, { status: 400 });
    }
    patch.name = name;
  }

  if (raw.totalRooms !== undefined) {
    const totalRooms = Number(raw.totalRooms);
    if (!Number.isInteger(totalRooms) || totalRooms < 1 || totalRooms > 30) {
      return NextResponse.json({ error: "Total rooms must be 1 to 30." }, { status: 400 });
    }
    patch.totalRooms = totalRooms;
  }

  if (raw.bookedRooms !== undefined) {
    const bookedRooms = Number(raw.bookedRooms);
    if (!Number.isInteger(bookedRooms) || bookedRooms < 0 || bookedRooms > 30) {
      return NextResponse.json({ error: "Booked rooms must be 0 to 30." }, { status: 400 });
    }
    patch.bookedRooms = bookedRooms;
  }

  const data = await updateFloor(id, patch);
  if (!data) {
    return NextResponse.json({ error: "Floor not found." }, { status: 404 });
  }

  return NextResponse.json({ data });
}
