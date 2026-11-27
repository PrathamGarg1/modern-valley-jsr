import { type NextRequest, NextResponse } from "next/server";
import { assertSameOrigin, isAdminAuthenticated } from "@/lib/auth";
import { deleteRoom, getAvailability, updateRoom, type UpdateRoomInput } from "@/lib/pg-data";
import type { AcType, RoomGender } from "@/lib/types";

export const dynamic = "force-dynamic";

const ALLOWED_GENDERS: RoomGender[] = ["boys", "girls"];
const ALLOWED_AC: AcType[] = ["AC", "Non-AC", "Cooler"];

function parseRoomId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const num = Number(raw);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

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

  const { id: rawId } = await context.params;
  const id = parseRoomId(rawId);
  if (id === null) {
    return NextResponse.json({ error: "Invalid room ID." }, { status: 400 });
  }

  let raw: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
    }
    raw = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const patch: UpdateRoomInput = {};

  if (typeof raw.title === "string") {
    const trimmed = raw.title.trim().slice(0, 80);
    if (!trimmed) {
      return NextResponse.json({ error: "Room title cannot be empty." }, { status: 400 });
    }
    patch.title = trimmed;
  }

  if (raw.gender !== undefined) {
    if (!ALLOWED_GENDERS.includes(raw.gender as RoomGender)) {
      return NextResponse.json({ error: "Invalid gender value." }, { status: 400 });
    }
    patch.gender = raw.gender as RoomGender;
  }

  if (raw.acType !== undefined) {
    if (!ALLOWED_AC.includes(raw.acType as AcType)) {
      return NextResponse.json({ error: "Invalid AC type." }, { status: 400 });
    }
    patch.acType = raw.acType as AcType;
  }

  if (raw.totalBeds !== undefined) {
    const totalBeds = Number(raw.totalBeds);
    if (!Number.isInteger(totalBeds) || totalBeds < 1 || totalBeds > 50) {
      return NextResponse.json({ error: "Total beds must be 1 to 50." }, { status: 400 });
    }
    patch.totalBeds = totalBeds;
  }

  if (raw.availableBeds !== undefined) {
    const availableBeds = Number(raw.availableBeds);
    if (!Number.isInteger(availableBeds) || availableBeds < 0 || availableBeds > 50) {
      return NextResponse.json({ error: "Available beds must be 0 to 50." }, { status: 400 });
    }
    patch.availableBeds = availableBeds;
  }

  if (raw.monthlyRent !== undefined) {
    const monthlyRent = Number(raw.monthlyRent);
    if (!Number.isInteger(monthlyRent) || monthlyRent < 500 || monthlyRent > 100000) {
      return NextResponse.json({ error: "Monthly rent must be ₹500 to ₹1,00,000." }, { status: 400 });
    }
    patch.monthlyRent = monthlyRent;
  }

  if (raw.securityDeposit !== undefined) {
    const securityDeposit = Number(raw.securityDeposit);
    if (!Number.isInteger(securityDeposit) || securityDeposit < 0 || securityDeposit > 100000) {
      return NextResponse.json(
        { error: "Security deposit must be ₹0 to ₹1,00,000." },
        { status: 400 },
      );
    }
    patch.securityDeposit = securityDeposit;
  }

  if (typeof raw.highlights === "string") {
    patch.highlights = raw.highlights.trim().slice(0, 220);
  }

  if (typeof raw.isActive === "boolean") {
    patch.isActive = raw.isActive;
  }

  const updated = await updateRoom(id, patch);
  if (!updated) {
    return NextResponse.json({ error: "Room not found." }, { status: 404 });
  }

  const data = await getAvailability(true);
  return NextResponse.json({ room: updated, data });
}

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

  const { id: rawId } = await context.params;
  const id = parseRoomId(rawId);
  if (id === null) {
    return NextResponse.json({ error: "Invalid room ID." }, { status: 400 });
  }

  const deleted = await deleteRoom(id);
  if (!deleted) {
    return NextResponse.json({ error: "Room not found." }, { status: 404 });
  }

  const data = await getAvailability(true);
  return NextResponse.json({ deletedId: id, data });
}
