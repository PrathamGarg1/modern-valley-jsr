import { type NextRequest, NextResponse } from "next/server";
import { assertSameOrigin, isAdminAuthenticated } from "@/lib/auth";
import { updateSettings, type UpdateSettingsInput } from "@/lib/pg-data";
import { sanitizeHttpUrl, type OverallStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

const ALLOWED_STATUSES: OverallStatus[] = ["available", "limited", "full"];

function boundedText(value: unknown, maxLen: number): string | undefined {
  if (typeof value !== "string") return undefined;
  return value.trim().slice(0, maxLen);
}

export async function PATCH(request: NextRequest) {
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
      return NextResponse.json({ error: "Invalid settings payload." }, { status: 400 });
    }
    raw = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const patch: UpdateSettingsInput = {};

  const headline = boundedText(raw.headline, 40);
  if (headline !== undefined && headline.length > 0) patch.headline = headline;

  const propertyName = boundedText(raw.propertyName, 80);
  if (propertyName !== undefined && propertyName.length > 0) patch.propertyName = propertyName;

  const subtitle = boundedText(raw.subtitle, 80);
  if (subtitle !== undefined && subtitle.length > 0) patch.subtitle = subtitle;

  if (typeof raw.isNewlyBuilt === "boolean") {
    patch.isNewlyBuilt = raw.isNewlyBuilt;
  }

  const address = boundedText(raw.address, 200);
  if (address !== undefined && address.length > 0) patch.address = address;

  const landmark = boundedText(raw.landmark, 200);
  if (landmark !== undefined) patch.landmark = landmark;

  const announcement = boundedText(raw.announcement, 260);
  if (announcement !== undefined) patch.announcement = announcement;

  if (typeof raw.mapsUrl === "string" && raw.mapsUrl.trim().length > 0) {
    const validUrl = sanitizeHttpUrl(raw.mapsUrl);
    if (!validUrl) {
      return NextResponse.json(
        { error: "Google Maps link must start with http:// or https://." },
        { status: 400 },
      );
    }
    patch.mapsUrl = validUrl;
  }

  const phonePrimary = boundedText(raw.phonePrimary, 20);
  if (phonePrimary !== undefined) {
    const digits = phonePrimary.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 15) {
      return NextResponse.json(
        { error: "Primary phone number must contain 10 to 15 digits." },
        { status: 400 },
      );
    }
    patch.phonePrimary = digits;
  }

  const phoneSecondary = boundedText(raw.phoneSecondary, 20);
  if (phoneSecondary !== undefined) {
    const digits = phoneSecondary.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 15) {
      return NextResponse.json(
        { error: "Secondary phone number must contain 10 to 15 digits." },
        { status: 400 },
      );
    }
    patch.phoneSecondary = digits;
  }

  if (raw.rentMin !== undefined) {
    const rentMin = Number(raw.rentMin);
    if (!Number.isInteger(rentMin) || rentMin < 500 || rentMin > 100000) {
      return NextResponse.json(
        { error: "Minimum rent must be between ₹500 and ₹1,00,000." },
        { status: 400 },
      );
    }
    patch.rentMin = rentMin;
  }

  if (raw.rentMax !== undefined) {
    const rentMax = Number(raw.rentMax);
    if (!Number.isInteger(rentMax) || rentMax < 500 || rentMax > 100000) {
      return NextResponse.json(
        { error: "Maximum rent must be between ₹500 and ₹1,00,000." },
        { status: 400 },
      );
    }
    patch.rentMax = rentMax;
  }

  if (typeof raw.overallStatus === "string") {
    if (!ALLOWED_STATUSES.includes(raw.overallStatus as OverallStatus)) {
      return NextResponse.json({ error: "Invalid overall status value." }, { status: 400 });
    }
    patch.overallStatus = raw.overallStatus as OverallStatus;
  }

  if (Array.isArray(raw.amenities)) {
    const cleaned = raw.amenities
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim().slice(0, 50))
      .filter(Boolean)
      .slice(0, 12);
    patch.amenities = cleaned;
  }

  try {
    const data = await updateSettings(patch);
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: "Failed to save settings." }, { status: 500 });
  }
}
