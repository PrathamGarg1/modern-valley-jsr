import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage, type RGB } from "pdf-lib";
import {
  BOARD_COLOR_SCHEMES,
  BOARD_SIZE_SPECS,
  formatIndianPhone,
  type BoardSchemeId,
  type BoardSizeId,
} from "@/lib/types";

export interface BoardPdfInput {
  headline: string;
  subtitle: string;
  isNewlyBuilt: boolean;
  phonePrimary: string;
  phoneSecondary: string;
  address: string;
  amenities: string[];
  schemeId: BoardSchemeId;
  sizeId: BoardSizeId;
  showEyelets: boolean;
}

function hexToRgb(hex: string): RGB {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return rgb(r, g, b);
}

function toWinAnsiSafe(input: string): string {
  return input
    .replaceAll("₹", "Rs.")
    .replaceAll("–", "-")
    .replaceAll("—", "-")
    .replaceAll("•", "|")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function fitFontSize(
  font: PDFFont,
  text: string,
  maxWidth: number,
  maxFontSize: number,
  minFontSize = 10,
): number {
  let size = maxFontSize;
  while (size > minFontSize && font.widthOfTextAtSize(text, size) > maxWidth) {
    size -= 0.5;
  }
  return size;
}

function drawCenteredText(
  page: PDFPage,
  font: PDFFont,
  text: string,
  centerX: number,
  y: number,
  size: number,
  color: RGB,
) {
  const width = font.widthOfTextAtSize(text, size);
  page.drawText(text, {
    x: centerX - width / 2,
    y,
    size,
    font,
    color,
  });
}

function drawPhoneBadge(
  page: PDFPage,
  fontBold: PDFFont,
  cx: number,
  cy: number,
  radius: number,
  bg: RGB,
  fg: RGB,
) {
  page.drawCircle({
    x: cx,
    y: cy,
    size: radius,
    color: bg,
  });
  const scale = (radius * 1.1) / 24;
  const svgPath =
    "M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z";
  try {
    page.drawSvgPath(svgPath, {
      x: cx - 12 * scale,
      y: cy + 12 * scale,
      scale,
      color: fg,
    });
  } catch {
    const s = radius * 1.05;
    drawCenteredText(page, fontBold, "C", cx, cy - s * 0.35, s, fg);
  }
}

function drawEyelets(page: PDFPage, width: number, height: number) {
  const inset = Math.min(width, height) * 0.036;
  const rOuter = Math.min(width, height) * 0.013;
  const rInner = rOuter * 0.55;
  const points: [number, number][] = [
    [inset, inset],
    [width - inset, inset],
    [inset, height - inset],
    [width - inset, height - inset],
    [width / 2, inset],
    [width / 2, height - inset],
  ];

  for (const [x, y] of points) {
    page.drawCircle({
      x,
      y,
      size: rOuter,
      color: rgb(0.92, 0.92, 0.92),
      borderColor: rgb(0.25, 0.25, 0.25),
      borderWidth: Math.max(1.5, rOuter * 0.18),
    });
    page.drawCircle({
      x,
      y,
      size: rInner,
      color: rgb(1, 1, 1),
      borderColor: rgb(0.35, 0.35, 0.35),
      borderWidth: Math.max(1, rOuter * 0.1),
    });
  }
}

export async function generateBoardPdfBytes(input: BoardPdfInput): Promise<Uint8Array> {
  const scheme = BOARD_COLOR_SCHEMES[input.schemeId] ?? BOARD_COLOR_SCHEMES["classic-signal"];
  const spec = BOARD_SIZE_SPECS[input.sizeId] ?? BOARD_SIZE_SPECS["3x2ft"];

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`${toWinAnsiSafe(input.headline)} - ${toWinAnsiSafe(input.subtitle)} Flex Sign Board`);
  pdfDoc.setSubject("Print-Ready Vector Flex Sign Board");
  pdfDoc.setCreator("House No. 78 PG Sign Board Studio");

  const page = pdfDoc.addPage([spec.widthPt, spec.heightPt]);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const W = spec.widthPt;
  const H = spec.heightPt;
  const isPortrait = spec.orientation === "portrait";

  const headline = toWinAnsiSafe(input.headline || "TO-LET").toUpperCase();
  const subtitle = toWinAnsiSafe(input.subtitle || "PG FOR BOYS / GIRLS").toUpperCase();
  const phone1 = toWinAnsiSafe(formatIndianPhone(input.phonePrimary || "7986988970"));
  const phone2 = toWinAnsiSafe(formatIndianPhone(input.phoneSecondary || "9646103945"));
  const address = toWinAnsiSafe(
    input.address || "House No. 78, Modern Valley, Khanpur, Near CU",
  ).toUpperCase();

  const cHeaderBg = hexToRgb(scheme.headerBg);
  const cHeaderText = hexToRgb(scheme.headerText);
  const cHeaderBorder = hexToRgb(scheme.headerBorder);
  const cRibbonBg = hexToRgb(scheme.ribbonBg);
  const cRibbonText = hexToRgb(scheme.ribbonText);
  const cBodyBg = hexToRgb(scheme.bodyBg);
  const cPhoneAccent = hexToRgb(scheme.phoneAccent);
  const cPhoneText = hexToRgb(scheme.phoneText);
  const cQrHeaderBg = hexToRgb(scheme.qrHeaderBg);
  const cFooterBg = hexToRgb(scheme.footerBg);
  const cFooterText = hexToRgb(scheme.footerText);

  // Full background canvas
  page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: cBodyBg });

  // Outer safety frame
  const outerBorder = Math.min(W, H) * 0.012;
  page.drawRectangle({
    x: outerBorder / 2,
    y: outerBorder / 2,
    width: W - outerBorder,
    height: H - outerBorder,
    borderColor: cFooterBg,
    borderWidth: outerBorder,
  });

  if (!isPortrait) {
    // HORIZONTAL 3x2 FT (4x3 FT / A3) — ULTRA-BOLD, MAXIMUM LONG-DISTANCE VISIBILITY
    // Only 4 crisp elements: HUGE TO-LET, PG FOR BOYS / GIRLS, TWO HUGE NUMBERS, ADDRESS
    const headerH = H * 0.34;
    const ribbonH = H * 0.135;
    const footerH = H * 0.135;
    const bodyY = footerH;
    const bodyH = H - headerH - ribbonH - footerH;

    // 1. MASSIVE TO-LET RED HEADER
    page.drawRectangle({
      x: outerBorder,
      y: H - headerH,
      width: W - outerBorder * 2,
      height: headerH - outerBorder,
      color: cHeaderBg,
    });
    const innerPad = H * 0.018;
    page.drawRectangle({
      x: outerBorder + innerPad,
      y: H - headerH + innerPad,
      width: W - (outerBorder + innerPad) * 2,
      height: headerH - outerBorder - innerPad * 2,
      borderColor: cHeaderBorder,
      borderWidth: Math.max(3, H * 0.0045),
    });

    const headlineSize = fitFontSize(fontBold, headline, W * 0.86, headerH * 0.82, 36);
    drawCenteredText(
      page,
      fontBold,
      headline,
      W / 2,
      H - headerH + (headerH - outerBorder - headlineSize * 0.72) / 2,
      headlineSize,
      cHeaderText,
    );

    // 2. BOLD PG FOR BOYS / GIRLS YELLOW RIBBON
    const ribbonY = H - headerH - ribbonH;
    page.drawRectangle({
      x: outerBorder,
      y: ribbonY,
      width: W - outerBorder * 2,
      height: ribbonH,
      color: cRibbonBg,
    });
    const subtitleSize = fitFontSize(fontBold, subtitle, W * 0.9, ribbonH * 0.62, 18);
    drawCenteredText(
      page,
      fontBold,
      subtitle,
      W / 2,
      ribbonY + (ribbonH - subtitleSize * 0.72) / 2,
      subtitleSize,
      cRibbonText,
    );

    // 3. MASSIVE CENTERED PHONE NUMBERS (NO EXTRA CALL/WHATSAPP LINE)
    const phoneMaxSize = bodyH * 0.385;
    const iconRadiusEst = phoneMaxSize * 0.34;
    const availPhoneTextW = W * 0.84 - iconRadiusEst * 2.6;
    const phoneSize = Math.min(
      fitFontSize(fontBold, phone1, availPhoneTextW, phoneMaxSize, 28),
      fitFontSize(fontBold, phone2, availPhoneTextW, phoneMaxSize, 28),
    );
    const iconRadius = phoneSize * 0.34;
    const maxPhoneW = Math.max(
      fontBold.widthOfTextAtSize(phone1, phoneSize),
      fontBold.widthOfTextAtSize(phone2, phoneSize),
    );
    const blockW = iconRadius * 2.5 + maxPhoneW;
    const blockLeft = (W - blockW) / 2;
    const phoneTextX = blockLeft + iconRadius * 2.5;

    // Upper phone number
    const row1CenterY = bodyY + bodyH * 0.73;
    const phone1Y = row1CenterY - phoneSize * 0.36;
    drawPhoneBadge(
      page,
      fontBold,
      blockLeft + iconRadius,
      row1CenterY,
      iconRadius,
      cPhoneAccent,
      rgb(1, 1, 1),
    );
    page.drawText(phone1, {
      x: phoneTextX,
      y: phone1Y,
      size: phoneSize,
      font: fontBold,
      color: cPhoneText,
    });

    // Clean subtle horizontal divider centered vertically in body
    const divW = Math.min(W * 0.78, blockW * 1.06);
    page.drawRectangle({
      x: (W - divW) / 2,
      y: bodyY + bodyH * 0.5,
      width: divW,
      height: Math.max(2, H * 0.0025),
      color: cFooterBg,
      opacity: 0.16,
    });

    // Lower phone number
    const row2CenterY = bodyY + bodyH * 0.27;
    const phone2Y = row2CenterY - phoneSize * 0.36;
    drawPhoneBadge(
      page,
      fontBold,
      blockLeft + iconRadius,
      row2CenterY,
      iconRadius,
      cQrHeaderBg,
      rgb(1, 1, 1),
    );
    page.drawText(phone2, {
      x: phoneTextX,
      y: phone2Y,
      size: phoneSize,
      font: fontBold,
      color: cPhoneText,
    });

    // 4. CLEAN ADDRESS-ONLY NAVY FOOTER (NO FACILITIES LINE)
    page.drawRectangle({
      x: outerBorder,
      y: outerBorder,
      width: W - outerBorder * 2,
      height: footerH - outerBorder,
      color: cFooterBg,
    });

    const addrSize = fitFontSize(fontBold, address, W * 0.92, footerH * 0.48, 14);
    drawCenteredText(
      page,
      fontBold,
      address,
      W / 2,
      outerBorder + (footerH - outerBorder - addrSize * 0.72) / 2,
      addrSize,
      cFooterText,
    );
  } else {
    // VERTICAL / PORTRAIT LAYOUT (2x3 ft) — SAME CLEAN 4-ELEMENT DESIGN
    const headerH = H * 0.28;
    const ribbonH = H * 0.13;
    const footerH = H * 0.17;
    const bodyY = footerH;
    const bodyH = H - headerH - ribbonH - footerH;

    // 1. MASSIVE TO-LET HEADER
    page.drawRectangle({
      x: outerBorder,
      y: H - headerH,
      width: W - outerBorder * 2,
      height: headerH - outerBorder,
      color: cHeaderBg,
    });
    const innerPad = W * 0.025;
    page.drawRectangle({
      x: outerBorder + innerPad,
      y: H - headerH + innerPad,
      width: W - (outerBorder + innerPad) * 2,
      height: headerH - outerBorder - innerPad * 2,
      borderColor: cHeaderBorder,
      borderWidth: Math.max(3, W * 0.005),
    });
    const headlineSize = fitFontSize(fontBold, headline, W * 0.86, headerH * 0.72, 32);
    drawCenteredText(
      page,
      fontBold,
      headline,
      W / 2,
      H - headerH + (headerH - outerBorder - headlineSize * 0.72) / 2,
      headlineSize,
      cHeaderText,
    );

    // 2. PG FOR BOYS / GIRLS RIBBON
    const ribbonY = H - headerH - ribbonH;
    page.drawRectangle({
      x: outerBorder,
      y: ribbonY,
      width: W - outerBorder * 2,
      height: ribbonH,
      color: cRibbonBg,
    });
    const subtitleSize = fitFontSize(fontBold, subtitle, W * 0.9, ribbonH * 0.52, 16);
    drawCenteredText(
      page,
      fontBold,
      subtitle,
      W / 2,
      ribbonY + (ribbonH - subtitleSize * 0.72) / 2,
      subtitleSize,
      cRibbonText,
    );

    // 3. TWO HUGE PHONE NUMBERS
    const phoneSize = Math.min(
      fitFontSize(fontBold, phone1, W * 0.74, bodyH * 0.24, 26),
      fitFontSize(fontBold, phone2, W * 0.74, bodyH * 0.24, 26),
    );
    const iconRadius = phoneSize * 0.35;
    const maxPhoneW = Math.max(
      fontBold.widthOfTextAtSize(phone1, phoneSize),
      fontBold.widthOfTextAtSize(phone2, phoneSize),
    );
    const blockW = maxPhoneW + iconRadius * 2.55;
    const blockLeft = (W - blockW) / 2;
    const phoneTextX = blockLeft + iconRadius * 2.55;

    const row1CenterY = bodyY + bodyH * 0.7;
    drawPhoneBadge(
      page,
      fontBold,
      blockLeft + iconRadius,
      row1CenterY,
      iconRadius,
      cPhoneAccent,
      rgb(1, 1, 1),
    );
    page.drawText(phone1, {
      x: phoneTextX,
      y: row1CenterY - phoneSize * 0.36,
      size: phoneSize,
      font: fontBold,
      color: cPhoneText,
    });

    page.drawRectangle({
      x: W * 0.1,
      y: bodyY + bodyH * 0.5,
      width: W * 0.8,
      height: Math.max(2, H * 0.002),
      color: cFooterBg,
      opacity: 0.16,
    });

    const row2CenterY = bodyY + bodyH * 0.3;
    drawPhoneBadge(
      page,
      fontBold,
      blockLeft + iconRadius,
      row2CenterY,
      iconRadius,
      cQrHeaderBg,
      rgb(1, 1, 1),
    );
    page.drawText(phone2, {
      x: phoneTextX,
      y: row2CenterY - phoneSize * 0.36,
      size: phoneSize,
      font: fontBold,
      color: cPhoneText,
    });

    // 4. ADDRESS-ONLY NAVY FOOTER
    page.drawRectangle({
      x: outerBorder,
      y: outerBorder,
      width: W - outerBorder * 2,
      height: footerH - outerBorder,
      color: cFooterBg,
    });
    const addrParts = address.split(",").map((s) => s.trim()).filter(Boolean);
    if (addrParts.length >= 3) {
      const addrLine1 = addrParts.slice(0, 2).join(", ");
      const addrLine2 = addrParts.slice(2).join(", ");
      const addrSize = Math.min(
        fitFontSize(fontBold, addrLine1, W * 0.88, footerH * 0.28, 16),
        fitFontSize(fontBold, addrLine2, W * 0.88, footerH * 0.28, 16),
      );
      drawCenteredText(
        page,
        fontBold,
        addrLine1,
        W / 2,
        outerBorder + footerH * 0.58,
        addrSize,
        cFooterText,
      );
      drawCenteredText(
        page,
        fontBold,
        addrLine2,
        W / 2,
        outerBorder + footerH * 0.24,
        addrSize,
        cFooterText,
      );
    } else {
      const addrSize = fitFontSize(fontBold, address, W * 0.9, footerH * 0.32, 14);
      drawCenteredText(
        page,
        fontBold,
        address,
        W / 2,
        outerBorder + (footerH - outerBorder - addrSize * 0.72) / 2,
        addrSize,
        cFooterText,
      );
    }
  }

  if (input.showEyelets) {
    drawEyelets(page, W, H);
  }

  return pdfDoc.save();
}
