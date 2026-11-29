import { type NextRequest, NextResponse } from "next/server";
import { generateBoardPdfBytes } from "@/lib/board-pdf";
import { getAvailability } from "@/lib/pg-data";
import {
  BOARD_COLOR_SCHEMES,
  BOARD_SIZE_SPECS,
  type BoardSchemeId,
  type BoardSizeId,
} from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const rawScheme = searchParams.get("scheme") ?? "classic-signal";
    const rawSize = searchParams.get("size") ?? "3x2ft";
    const rawEyelets = searchParams.get("eyelets") ?? "0";

    const schemeId: BoardSchemeId =
      rawScheme in BOARD_COLOR_SCHEMES
        ? (rawScheme as BoardSchemeId)
        : "classic-signal";
    const sizeId: BoardSizeId =
      rawSize in BOARD_SIZE_SPECS ? (rawSize as BoardSizeId) : "3x2ft";
    const showEyelets = rawEyelets === "1" || rawEyelets === "true";

    const { settings } = await getAvailability();
    const pdfBytes = await generateBoardPdfBytes({
      headline: settings.headline,
      subtitle: settings.subtitle,
      isNewlyBuilt: settings.isNewlyBuilt,
      phonePrimary: settings.phonePrimary,
      phoneSecondary: settings.phoneSecondary,
      address: settings.address,
      amenities: settings.amenities,
      schemeId,
      sizeId,
      showEyelets,
    });

    const orientation =
      BOARD_SIZE_SPECS[sizeId].orientation === "portrait" ? "vertical" : "horizontal";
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
