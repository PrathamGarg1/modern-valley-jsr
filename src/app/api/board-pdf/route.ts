import { type NextRequest, NextResponse } from "next/server";
import { generateBoardPdfBytes } from "@/lib/board-pdf";
import { getAvailability } from "@/lib/pg-data";
import {
  BOARD_COLOR_SCHEMES,
  BOARD_SIZE_SPECS,
  sanitizeHttpUrl,
  type BoardSchemeId,
  type BoardSizeId,
} from "@/lib/types";

export const dynamic = "force-dynamic";

function resolveOrigin(request: NextRequest): string {
  const host =
    request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    request.headers.get("host")?.trim();
  const proto =
    request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
    (host?.startsWith("localhost") || host?.startsWith("127.0.0.1") ? "http" : "https");
  if (host) {
    return `${proto}://${host}`;
  }
  return request.nextUrl.origin;
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const rawScheme = searchParams.get("scheme") ?? "classic-signal";
    const rawSize = searchParams.get("size") ?? "3x2ft";
    const rawEyelets = searchParams.get("eyelets") ?? "1";
    const rawUrl = searchParams.get("url");

    const schemeId: BoardSchemeId =
      rawScheme in BOARD_COLOR_SCHEMES
        ? (rawScheme as BoardSchemeId)
        : "classic-signal";
    const sizeId: BoardSizeId =
      rawSize in BOARD_SIZE_SPECS ? (rawSize as BoardSizeId) : "3x2ft";
    const showEyelets = rawEyelets !== "0" && rawEyelets !== "false";

    let qrUrl = resolveOrigin(request);
    if (rawUrl && rawUrl.trim().length > 0) {
      if (rawUrl.length > 256) {
        return NextResponse.json(
          { error: "QR URL must be 256 characters or fewer." },
          { status: 400 },
        );
      }
      const validated = sanitizeHttpUrl(rawUrl);
      if (!validated) {
        return NextResponse.json(
          { error: "QR URL must be a valid http:// or https:// web address." },
          { status: 400 },
        );
      }
      qrUrl = validated;
    }

    const { settings } = await getAvailability();
    const pdfBytes = await generateBoardPdfBytes({
      headline: settings.headline,
      subtitle: settings.subtitle,
      isNewlyBuilt: settings.isNewlyBuilt,
      phonePrimary: settings.phonePrimary,
      phoneSecondary: settings.phoneSecondary,
      address: settings.address,
      amenities: settings.amenities,
      qrUrl,
      schemeId,
      sizeId,
      showEyelets,
    });

    const orientation = BOARD_SIZE_SPECS[sizeId].orientation === "portrait" ? "vertical" : "horizontal";
    const filename = `house78-tolet-${orientation}-${sizeId}-${schemeId}.pdf`;
    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Could not generate sign board PDF." },
      { status: 500 },
    );
  }
}
