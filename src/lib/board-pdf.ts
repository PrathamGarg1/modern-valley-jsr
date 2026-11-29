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
  const cleanAmenities = input.amenities
    .slice(0, 6)
    .map((a) => toWinAnsiSafe(a))
    .filter(Boolean);
  const amenitiesLine = cleanAmenities.join("   |   ");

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
  const cFooterAccent = hexToRgb(scheme.footerAccent);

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
    // HORIZONTAL / LANDSCAPE LAYOUT (3x2 ft, 4x3 ft, A3) — CLEAN CENTERED NO-QR DESIGN
    const headerH = H * 0.245;
    const ribbonH = H * 0.125;
    const footerH = H * 0.185;
    const bodyY = footerH;
    const bodyH = H - headerH - ribbonH - footerH;

    // 1. TOP TO-LET HEADER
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
      borderWidth: Math.max(3, H * 0.004),
    });

    const headlineSize = fitFontSize(fontBold, headline, W * 0.6, headerH * 0.72, 24);
    drawCenteredText(
      page,
      fontBold,
      headline,
      W / 2,
      H - headerH + (headerH - headlineSize * 0.74) / 2,
      headlineSize,
      cHeaderText,
    );

    if (input.isNewlyBuilt) {
      const badgeText = "BRAND NEW";
      const badgeW = W * 0.155;
      const badgeH = headerH * 0.34;
      const badgeX = W - outerBorder - innerPad * 2.2 - badgeW;
      const badgeY = H - headerH + (headerH - badgeH) / 2;
      page.drawRectangle({
        x: badgeX,
        y: badgeY,
        width: badgeW,
        height: badgeH,
        color: cRibbonBg,
        borderColor: cHeaderBorder,
        borderWidth: Math.max(2, H * 0.003),
      });
      const badgeFontSize = fitFontSize(fontBold, badgeText, badgeW * 0.84, badgeH * 0.5, 10);
      drawCenteredText(
        page,
        fontBold,
        badgeText,
        badgeX + badgeW / 2,
        badgeY + (badgeH - badgeFontSize * 0.72) / 2,
        badgeFontSize,
        cRibbonText,
      );
    }

    // 2. PG FOR BOYS / GIRLS RIBBON
    const ribbonY = H - headerH - ribbonH;
    page.drawRectangle({
      x: outerBorder,
      y: ribbonY,
      width: W - outerBorder * 2,
      height: ribbonH,
      color: cRibbonBg,
    });
    const subtitleSize = fitFontSize(fontBold, subtitle, W * 0.9, ribbonH * 0.58, 16);
    drawCenteredText(
      page,
      fontBold,
      subtitle,
      W / 2,
      ribbonY + (ribbonH - subtitleSize * 0.72) / 2,
      subtitleSize,
      cRibbonText,
    );

    // 3. FULL-WIDTH CENTERED CALL / WHATSAPP + HUGE PHONE NUMBERS
    const callLabel = "CALL OR WHATSAPP FOR ROOMS";
    const pillW = W * 0.68;
    const pillX = (W - pillW) / 2;
    const callLabelSize = fitFontSize(fontBold, callLabel, pillW * 0.9, bodyH * 0.1, 14);
    const pillH = callLabelSize * 1.9;
    const pillY = bodyY + bodyH * 0.74;

    page.drawRectangle({
      x: pillX,
      y: pillY,
      width: pillW,
      height: pillH,
      color: cPhoneAccent,
    });
    drawCenteredText(
      page,
      fontBold,
      callLabel,
      W / 2,
      pillY + (pillH - callLabelSize * 0.72) / 2,
      callLabelSize,
      rgb(1, 1, 1),
    );

    // Super-sized centered phone numbers for maximum roadside legibility
    const phoneMaxSize = bodyH * 0.255;
    const iconRadiusEst = phoneMaxSize * 0.35;
    const availPhoneTextW = W * 0.8 - iconRadiusEst * 2.7;
    const phoneSize = Math.min(
      fitFontSize(fontBold, phone1, availPhoneTextW, phoneMaxSize, 24),
      fitFontSize(fontBold, phone2, availPhoneTextW, phoneMaxSize, 24),
    );
    const iconRadius = phoneSize * 0.35;
    const maxPhoneW = Math.max(
      fontBold.widthOfTextAtSize(phone1, phoneSize),
      fontBold.widthOfTextAtSize(phone2, phoneSize),
    );
    const blockW = iconRadius * 2.55 + maxPhoneW;
    const blockLeft = (W - blockW) / 2;
    const phoneTextX = blockLeft + iconRadius * 2.55;

    const phone1Y = bodyY + bodyH * 0.43;
    drawPhoneBadge(
      page,
      fontBold,
      blockLeft + iconRadius,
      phone1Y + phoneSize * 0.36,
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

    // Subtle divider centered between phone numbers
    const divW = Math.max(blockW, pillW * 0.88);
    page.drawRectangle({
      x: (W - divW) / 2,
      y: bodyY + bodyH * 0.365,
      width: divW,
      height: Math.max(1.5, H * 0.0022),
      color: cFooterBg,
      opacity: 0.16,
    });

    const phone2Y = bodyY + bodyH * 0.11;
    drawPhoneBadge(
      page,
      fontBold,
      blockLeft + iconRadius,
      phone2Y + phoneSize * 0.36,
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

    // 4. BOTTOM ADDRESS & FACILITIES FOOTER
    page.drawRectangle({
      x: outerBorder,
      y: outerBorder,
      width: W - outerBorder * 2,
      height: footerH - outerBorder,
      color: cFooterBg,
    });

    const addrSize = fitFontSize(fontBold, address, W * 0.9, footerH * 0.34, 12);
    drawCenteredText(
      page,
      fontBold,
      address,
      W / 2,
      outerBorder + footerH * 0.56,
      addrSize,
      cFooterText,
    );

    if (amenitiesLine) {
      const amenSize = fitFontSize(fontBold, amenitiesLine, W * 0.9, footerH * 0.215, 9);
      drawCenteredText(
        page,
        fontBold,
        amenitiesLine,
        W / 2,
        outerBorder + footerH * 0.22,
        amenSize,
        cFooterAccent,
      );
    }
  } else {
    // VERTICAL / PORTRAIT LAYOUT (2x3 ft Standee / Pillar) — BALANCED NO-QR DESIGN
    const headerH = H * 0.22;
    const ribbonH = H * 0.11;
    const footerH = H * 0.215;
    const bodyY = footerH;
    const bodyH = H - headerH - ribbonH - footerH;

    // 1. HEADER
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

    if (input.isNewlyBuilt) {
      // Crisp BRAND NEW badge centered neatly above TO-LET
      const badgeText = "BRAND NEW";
      const badgeW = W * 0.32;
      const badgeH = headerH * 0.17;
      const badgeX = (W - badgeW) / 2;
      const badgeY = H - outerBorder - innerPad * 1.9 - badgeH;
      page.drawRectangle({
        x: badgeX,
        y: badgeY,
        width: badgeW,
        height: badgeH,
        color: cRibbonBg,
      });
      const badgeFontSize = fitFontSize(fontBold, badgeText, badgeW * 0.84, badgeH * 0.58, 10);
      drawCenteredText(
        page,
        fontBold,
        badgeText,
        W / 2,
        badgeY + (badgeH - badgeFontSize * 0.72) / 2,
        badgeFontSize,
        cRibbonText,
      );

      const headlineSize = fitFontSize(fontBold, headline, W * 0.84, headerH * 0.56, 26);
      drawCenteredText(
        page,
        fontBold,
        headline,
        W / 2,
        H - headerH + innerPad + (badgeY - (H - headerH + innerPad) - headlineSize * 0.72) / 2,
        headlineSize,
        cHeaderText,
      );
    } else {
      const headlineSize = fitFontSize(fontBold, headline, W * 0.84, headerH * 0.62, 26);
      drawCenteredText(
        page,
        fontBold,
        headline,
        W / 2,
        H - headerH + (headerH - headlineSize * 0.72) / 2,
        headlineSize,
        cHeaderText,
      );
    }

    // 2. RIBBON (PG FOR BOYS / GIRLS)
    const ribbonY = H - headerH - ribbonH;
    page.drawRectangle({
      x: outerBorder,
      y: ribbonY,
      width: W - outerBorder * 2,
      height: ribbonH,
      color: cRibbonBg,
    });
    const subtitleSize = fitFontSize(fontBold, subtitle, W * 0.88, ribbonH * 0.48, 16);
    drawCenteredText(
      page,
      fontBold,
      subtitle,
      W / 2,
      ribbonY + (ribbonH - subtitleSize * 0.72) / 2,
      subtitleSize,
      cRibbonText,
    );

    // 3. BALANCED VERTICAL CALL + HUGE PHONE NUMBERS
    const callLabel = "CALL OR WHATSAPP FOR ROOMS";
    const pillW = W * 0.84;
    const pillX = (W - pillW) / 2;
    const callLabelSize = fitFontSize(fontBold, callLabel, pillW * 0.9, bodyH * 0.068, 14);
    const pillH = callLabelSize * 2.1;
    const pillY = bodyY + bodyH * 0.76;

    page.drawRectangle({
      x: pillX,
      y: pillY,
      width: pillW,
      height: pillH,
      color: cPhoneAccent,
    });
    drawCenteredText(
      page,
      fontBold,
      callLabel,
      W / 2,
      pillY + (pillH - callLabelSize * 0.72) / 2,
      callLabelSize,
      rgb(1, 1, 1),
    );

    const phoneSize = Math.min(
      fitFontSize(fontBold, phone1, W * 0.74, bodyH * 0.175, 24),
      fitFontSize(fontBold, phone2, W * 0.74, bodyH * 0.175, 24),
    );
    const iconRadius = phoneSize * 0.35;
    const maxPhoneW = Math.max(
      fontBold.widthOfTextAtSize(phone1, phoneSize),
      fontBold.widthOfTextAtSize(phone2, phoneSize),
    );
    const blockW = maxPhoneW + iconRadius * 2.55;
    const blockLeft = (W - blockW) / 2;
    const phoneTextX = blockLeft + iconRadius * 2.55;

    const phone1Y = bodyY + bodyH * 0.48;
    drawPhoneBadge(
      page,
      fontBold,
      blockLeft + iconRadius,
      phone1Y + phoneSize * 0.35,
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

    // Subtle divider between the two phone numbers
    page.drawRectangle({
      x: pillX,
      y: bodyY + bodyH * 0.39,
      width: pillW,
      height: Math.max(1.8, H * 0.0018),
      color: cFooterBg,
      opacity: 0.16,
    });

    const phone2Y = bodyY + bodyH * 0.17;
    drawPhoneBadge(
      page,
      fontBold,
      blockLeft + iconRadius,
      phone2Y + phoneSize * 0.35,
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

    // 4. FOOTER (LARGE ADDRESS + EXACT 5 FACILITIES)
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
        fitFontSize(fontBold, addrLine1, W * 0.88, footerH * 0.17, 14),
        fitFontSize(fontBold, addrLine2, W * 0.88, footerH * 0.17, 14),
      );
      drawCenteredText(
        page,
        fontBold,
        addrLine1,
        W / 2,
        outerBorder + footerH * 0.74,
        addrSize,
        cFooterText,
      );
      drawCenteredText(
        page,
        fontBold,
        addrLine2,
        W / 2,
        outerBorder + footerH * 0.56,
        addrSize,
        cFooterText,
      );
    } else {
      const addrSize = fitFontSize(fontBold, address, W * 0.88, footerH * 0.2, 12);
      drawCenteredText(
        page,
        fontBold,
        address,
        W / 2,
        outerBorder + footerH * 0.65,
        addrSize,
        cFooterText,
      );
    }

    // Subtle yellow separator inside footer
    page.drawRectangle({
      x: W * 0.12,
      y: outerBorder + footerH * 0.48,
      width: W * 0.76,
      height: Math.max(1.5, H * 0.0012),
      color: cFooterAccent,
      opacity: 0.45,
    });

    if (cleanAmenities.length >= 4) {
      const splitAt = Math.floor(cleanAmenities.length / 2);
      const line1 = cleanAmenities.slice(0, splitAt).join("   |   ");
      const line2 = cleanAmenities.slice(splitAt).join("   |   ");
      const lineSize = Math.min(
        fitFontSize(fontBold, line1, W * 0.88, footerH * 0.125, 10),
        fitFontSize(fontBold, line2, W * 0.88, footerH * 0.125, 10),
      );
      drawCenteredText(
        page,
        fontBold,
        line1,
        W / 2,
        outerBorder + footerH * 0.31,
        lineSize,
        cFooterAccent,
      );
      drawCenteredText(
        page,
        fontBold,
        line2,
        W / 2,
        outerBorder + footerH * 0.14,
        lineSize,
        cFooterAccent,
      );
    } else if (amenitiesLine) {
      const amenSize = fitFontSize(fontBold, amenitiesLine, W * 0.88, footerH * 0.14, 10);
      drawCenteredText(
        page,
        fontBold,
        amenitiesLine,
        W / 2,
        outerBorder + footerH * 0.22,
        amenSize,
        cFooterAccent,
      );
    }
  }

  if (input.showEyelets) {
    drawEyelets(page, W, H);
  }

  return pdfDoc.save();
}
