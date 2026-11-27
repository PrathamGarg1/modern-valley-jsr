import { type NextRequest, NextResponse } from "next/server";
import { assertSameOrigin, isAdminAuthenticated } from "@/lib/auth";
import { createRoom, getAvailability } from "@/lib/pg-data";
import type { AcType, RoomGender } from "@/lib/types";

export const dynamic = "force-dynamic";

const ALLOWED_GENDERS: RoomGender[] = ["boys", "girls"];
const ALLOWED_AC: AcType[] = ["AC", "Non-AC", "Cooler"];

export async function POST(request: NextRequest) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Admin login required." }, { status: 401 });
  }

  let raw: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return NextResponse.json({ error: "Invalid room payload." }, { status: 400 });
    }
    raw = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const title = typeof raw.title === "string" ? raw.title.trim().slice(0, 80) : "";
  const gender = raw.gender as RoomGender;
  const acType = raw.acType as AcType;
  const totalBeds = Number(raw.totalBeds);
  const availableBeds = Number(raw.availableBeds);
  const monthlyRent = Number(raw.monthlyRent);
  const securityDeposit = Number(raw.securityDeposit ?? 0);
  const highlights =
    typeof raw.highlights === "string" ? raw.highlights.trim().slice(0, 220) : "";
  const isActive = typeof raw.isActive === "boolean" ? raw.isActive : true;

  if (!title) {
    return NextResponse.json({ error: "Room title is required." }, { status: 400 });
  }
  if (!ALLOWED_GENDERS.includes(gender)) {
    return NextResponse.json({ error: "Select Boys or Girls." }, { status: 400 });
  }
  if (!ALLOWED_AC.includes(acType)) {
    return NextResponse.json({ error: "Select AC, Cooler, or Non-AC." }, { status: 400 });
  }
  if (!Number.isInteger(totalBeds) || totalBeds < 1 || totalBeds > 50) {
    return NextResponse.json({ error: "Total beds must be between 1 and 50." }, { status: 400 });
  }
  if (!Number.isInteger(availableBeds) || availableBeds < 0 || availableBeds > totalBeds) {
    return NextResponse.json(
      { error: "Available beds must be between 0 and total beds." },
      { status: 400 },
    );
  }
  if (!Number.isInteger(monthlyRent) || monthlyRent < 500 || monthlyRent > 100000) {
    return NextResponse.json(
      { error: "Monthly rent must be between ₹500 and ₹1,00,000." },
      { status: 400 },
    );
  }
  if (!Number.isInteger(securityDeposit) || securityDeposit < 0 || securityDeposit > 100000) {
    return NextResponse.json(
      { error: "Security deposit must be between ₹0 and ₹1,00,000." },
      { status: 400 },
    );
  }

  try {
    const room = await createRoom({
      title,
      gender,
      acType,
      totalBeds,
      availableBeds,
      monthlyRent,
      securityDeposit,
      highlights,
      isActive,
    });
    const data = await getAvailability(true);
    return NextResponse.json({ room, data }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create room.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
