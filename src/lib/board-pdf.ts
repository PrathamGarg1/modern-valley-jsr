import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage, type RGB } from "pdf-lib";
import QRCode from "qrcode";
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
  qrUrl: string;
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

function buildOptimalQrInput(
  rawUrl: string,
): string | QRCode.QRCodeSegment[] {
  // Strip trailing slash on bare root URLs so the QR stays minimal
  const cleaned = rawUrl.trim().replace(/\/+$/, "");
  try {
    const parsed = new URL(cleaned);
    const hasPathOrQuery =
      (parsed.pathname && parsed.pathname !== "/") ||
      Boolean(parsed.search) ||
      Boolean(parsed.hash);
    const upperHost = parsed.host.toUpperCase();
    // QR Alphanumeric charset: 0-9 A-Z $ % * + - . / : and space
    const isAlphanumericSafe = /^[0-9A-Z.\-:]+$/.test(upperHost);
    if (!hasPathOrQuery && isAlphanumericSafe) {
      // Lowercase protocol ensures 100% instant link recognition on every camera app,
      // while uppercase hostname (RFC 3986 case-insensitive) uses QR Alphanumeric mode
      // to shrink the matrix from 33x33 down to chunky 25x25 modules for long-range scanning!
      return [
        { data: new TextEncoder().encode(`${parsed.protocol.toLowerCase()}//`), mode: "byte" },
        { data: upperHost, mode: "alphanumeric" },
      ];
    }
  } catch {
    // Fall back to raw string
  }
  return cleaned;
}

function drawVectorQr(
  page: PDFPage,
  qrUrl: string,
  boxX: number,
  boxY: number,
  boxSize: number,
) {
  // Error correction M (15%) with optimized segments produces a chunky 25x25 Version 2 QR
  // instead of a dense 33x33 Version 4 QR — making each module ~32% wider (74% larger area)
  // for effortless long-distance scanning on outdoor flex boards.
  const qr = QRCode.create(buildOptimalQrInput(qrUrl), {
    errorCorrectionLevel: "M",
  });
  const moduleCount = qr.modules.size;
  // Clean 3-module internal quiet zone (card interior adds extra white padding around it)
  const quietModules = 3;
  const totalModules = moduleCount + quietModules * 2;
  const cell = boxSize / totalModules;

  // Pure #FFFFFF background behind full quiet zone
  page.drawRectangle({
    x: boxX,
    y: boxY,
    width: boxSize,
    height: boxSize,
    color: rgb(1, 1, 1),
  });

  // Pure #000000 modules with slight overlap so flex RIP printers never leave white seams
  const black = rgb(0, 0, 0);
  const overlap = Math.min(cell * 0.04, 0.35);
  for (let row = 0; row < moduleCount; row += 1) {
    for (let col = 0; col < moduleCount; col += 1) {
      if (qr.modules.get(row, col)) {
        const x = boxX + (col + quietModules) * cell;
        const y = boxY + boxSize - (row + quietModules + 1) * cell;
        page.drawRectangle({
          x,
          y,
          width: cell + overlap,
          height: cell + overlap,
          color: black,
        });
      }
    }
  }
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
  // Crisp clean telephone handset SVG path centered in the circle
  // Standard Lucide phone path in 24x24 viewBox, scaled to circle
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
    const label = "C";
    const s = radius * 1.05;
    drawCenteredText(page, fontBold, label, cx, cy - s * 0.35, s, fg);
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
  pdfDoc.setSubject("Print-Ready Vector Flex Sign Board with Live Availability QR Code");
  pdfDoc.setCreator("House No. 78 PG Sign Board Studio");

  const page = pdfDoc.addPage([spec.widthPt, spec.heightPt]);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const W = spec.widthPt;
  const H = spec.heightPt;
  const isPortrait = spec.orientation === "portrait";

  const headline = toWinAnsiSafe(input.headline || "TO-LET").toUpperCase();
  const baseSubtitle = toWinAnsiSafe(input.subtitle || "PG FOR BOYS / GIRLS").toUpperCase();
  const subtitle = input.isNewlyBuilt ? `NEWLY BUILT  |  ${baseSubtitle}` : baseSubtitle;
  const phone1 = toWinAnsiSafe(formatIndianPhone(input.phonePrimary || "7986988970"));
  const phone2 = toWinAnsiSafe(formatIndianPhone(input.phoneSecondary || "9646103945"));
  const address = toWinAnsiSafe(
    input.address || "House No. 78, Modern Valley, Khanpur, Near CU",
  ).toUpperCase();
  const amenitiesLine = input.amenities
    .slice(0, 6)
    .map((a) => toWinAnsiSafe(a))
    .filter(Boolean)
    .join("   |   ");

  const cHeaderBg = hexToRgb(scheme.headerBg);
  const cHeaderText = hexToRgb(scheme.headerText);
  const cHeaderBorder = hexToRgb(scheme.headerBorder);
  const cRibbonBg = hexToRgb(scheme.ribbonBg);
  const cRibbonText = hexToRgb(scheme.ribbonText);
  const cBodyBg = hexToRgb(scheme.bodyBg);
  const cBodyText = hexToRgb(scheme.bodyText);
  const cPhoneAccent = hexToRgb(scheme.phoneAccent);
  const cPhoneText = hexToRgb(scheme.phoneText);
  const cQrHeaderBg = hexToRgb(scheme.qrHeaderBg);
  const cQrHeaderText = hexToRgb(scheme.qrHeaderText);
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
    // HORIZONTAL / LANDSCAPE LAYOUT (3x2 ft, 4x3 ft, A3)
    // Maximize middle body height so the QR code is large & scannable from 15-20+ ft away
    const headerH = H * 0.225;
    const ribbonH = H * 0.115;
    const footerH = H * 0.175;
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

    const headlineSize = fitFontSize(fontBold, headline, W * 0.62, headerH * 0.72, 24);
    drawCenteredText(
      page,
      fontBold,
      headline,
      W / 2,
      H - headerH + (headerH - headlineSize * 0.74) / 2,
      headlineSize,
      cHeaderText,
    );

    // Crisp "NEW" stamp pill inside top-right of header when newly built
    if (input.isNewlyBuilt) {
      const badgeText = "BRAND NEW";
      const badgeW = W * 0.155;
      const badgeH = headerH * 0.32;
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
      const badgeFontSize = fitFontSize(fontBold, badgeText, badgeW * 0.84, badgeH * 0.52, 10);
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

    // 2. NEWLY BUILT | PG FOR BOYS / GIRLS RIBBON
    const ribbonY = H - headerH - ribbonH;
    page.drawRectangle({
      x: outerBorder,
      y: ribbonY,
      width: W - outerBorder * 2,
      height: ribbonH,
      color: cRibbonBg,
    });
    const subtitleSize = fitFontSize(fontBold, subtitle, W * 0.9, ribbonH * 0.56, 16);
    drawCenteredText(
      page,
      fontBold,
      subtitle,
      W / 2,
      ribbonY + (ribbonH - subtitleSize * 0.72) / 2,
      subtitleSize,
      cRibbonText,
    );

    // 3. CENTER ACTION SPLIT: PHONE NUMBERS (LEFT) + LARGE DISTANCE-SCANNABLE QR CARD (RIGHT)
    const padX = W * 0.036;
    const qrCardW = W * 0.375;
    const qrCardH = bodyH * 0.92;
    const qrCardX = W - padX - qrCardW;
    const qrCardY = bodyY + (bodyH - qrCardH) / 2;

    const leftX = padX;
    const leftW = qrCardX - leftX - W * 0.03;

    // Call / WhatsApp Label Pill — STRICTLY FITTED INSIDE PILL BOX WITH ZERO CLIPPING
    const callLabel = "CALL OR WHATSAPP FOR ROOMS";
    const pillW = leftW * 0.96;
    const pillPadX = pillW * 0.05;
    const callLabelSize = fitFontSize(
      fontBold,
      callLabel,
      pillW - pillPadX * 2,
      bodyH * 0.095,
      12,
    );
    const pillH = callLabelSize * 1.95;
    const pillY = bodyY + bodyH * 0.76;

    page.drawRectangle({
      x: leftX,
      y: pillY,
      width: pillW,
      height: pillH,
      color: cPhoneAccent,
    });
    drawCenteredText(
      page,
      fontBold,
      callLabel,
      leftX + pillW / 2,
      pillY + (pillH - callLabelSize * 0.72) / 2,
      callLabelSize,
      rgb(1, 1, 1),
    );

    // Huge Primary & Secondary Phone Numbers
    const phoneMaxSize = bodyH * 0.235;
    const iconRadiusEst = phoneMaxSize * 0.36;
    const availPhoneTextW = leftW - iconRadiusEst * 2.7;
    const phoneSize = Math.min(
      fitFontSize(fontBold, phone1, availPhoneTextW, phoneMaxSize, 20),
      fitFontSize(fontBold, phone2, availPhoneTextW, phoneMaxSize, 20),
    );
    const iconRadius = phoneSize * 0.36;
    const phoneTextX = leftX + iconRadius * 2.55;

    const phone1Y = bodyY + bodyH * 0.44;
    drawPhoneBadge(
      page,
      fontBold,
      leftX + iconRadius,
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

    const phone2Y = bodyY + bodyH * 0.14;
    drawPhoneBadge(
      page,
      fontBold,
      leftX + iconRadius,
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

    // Subtle divider line between phones
    page.drawRectangle({
      x: leftX,
      y: bodyY + bodyH * 0.375,
      width: pillW,
      height: Math.max(1.5, H * 0.002),
      color: cFooterBg,
      opacity: 0.16,
    });

    // QR CARD ON RIGHT (Larger, razor-sharp QR!)
    const qrBorder = Math.max(4, Math.min(W, H) * 0.006);
    page.drawRectangle({
      x: qrCardX,
      y: qrCardY,
      width: qrCardW,
      height: qrCardH,
      color: rgb(1, 1, 1),
      borderColor: cQrHeaderBg,
      borderWidth: qrBorder,
    });

    const qrBannerH = qrCardH * 0.135;
    page.drawRectangle({
      x: qrCardX,
      y: qrCardY + qrCardH - qrBannerH,
      width: qrCardW,
      height: qrBannerH,
      color: cQrHeaderBg,
    });

    const qrTitle = "SCAN FOR AVAILABILITY";
    const qrTitleSize = fitFontSize(fontBold, qrTitle, qrCardW * 0.9, qrBannerH * 0.52, 10);
    drawCenteredText(
      page,
      fontBold,
      qrTitle,
      qrCardX + qrCardW / 2,
      qrCardY + qrCardH - qrBannerH + (qrBannerH - qrTitleSize * 0.72) / 2,
      qrTitleSize,
      cQrHeaderText,
    );

    const qrBottomH = qrCardH * 0.1;
    const availQrSpaceH = qrCardH - qrBannerH - qrBottomH - qrBorder;
    const availQrSpaceW = qrCardW - qrBorder * 2;
    const qrSize = Math.min(availQrSpaceW, availQrSpaceH);
    const qrX = qrCardX + (qrCardW - qrSize) / 2;
    const qrY = qrCardY + qrBottomH + (availQrSpaceH - qrSize) / 2;

    drawVectorQr(page, input.qrUrl, qrX, qrY, qrSize);

    const qrSub = "CHECK LIVE ROOMS & RENT";
    const qrSubSize = fitFontSize(fontBold, qrSub, qrCardW * 0.9, qrBottomH * 0.54, 9);
    drawCenteredText(
      page,
      fontBold,
      qrSub,
      qrCardX + qrCardW / 2,
      qrCardY + (qrBottomH - qrSubSize * 0.72) / 2 + qrBorder * 0.7,
      qrSubSize,
      cBodyText,
    );

    // 4. BOTTOM ADDRESS & FACILITIES FOOTER (safe above bottom eyelets)
    page.drawRectangle({
      x: outerBorder,
      y: outerBorder,
      width: W - outerBorder * 2,
      height: footerH - outerBorder,
      color: cFooterBg,
    });

    const addrSize = fitFontSize(fontBold, address, W * 0.88, footerH * 0.31, 12);
    drawCenteredText(
      page,
      fontBold,
      address,
      W / 2,
      outerBorder + footerH * 0.61,
      addrSize,
      cFooterText,
    );

    if (amenitiesLine) {
      const amenSize = fitFontSize(fontBold, amenitiesLine, W * 0.86, footerH * 0.195, 9);
      drawCenteredText(
        page,
        fontBold,
        amenitiesLine,
        W / 2,
        outerBorder + footerH * 0.32,
        amenSize,
        cFooterAccent,
      );
    }
  } else {
    // VERTICAL / PORTRAIT LAYOUT (2x3 ft Standee / Pillar)
    const headerH = H * 0.16;
    const ribbonH = H * 0.082;
    const footerH = H * 0.165;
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
    const headlineSize = fitFontSize(fontBold, headline, W * 0.82, headerH * 0.66, 24);
    drawCenteredText(
      page,
      fontBold,
      headline,
      W / 2,
      H - headerH + (headerH - headlineSize * 0.72) / 2,
      headlineSize,
      cHeaderText,
    );

    // 2. RIBBON (NEWLY BUILT | PG FOR BOYS / GIRLS)
    const ribbonY = H - headerH - ribbonH;
    page.drawRectangle({
      x: outerBorder,
      y: ribbonY,
      width: W - outerBorder * 2,
      height: ribbonH,
      color: cRibbonBg,
    });
    const subtitleSize = fitFontSize(fontBold, subtitle, W * 0.9, ribbonH * 0.48, 14);
    drawCenteredText(
      page,
      fontBold,
      subtitle,
      W / 2,
      ribbonY + (ribbonH - subtitleSize * 0.72) / 2,
      subtitleSize,
      cRibbonText,
    );

    // 3. STACKED BODY: CALL PILL + HUGE PHONES ON TOP, LARGE QR CARD BELOW
    const phoneSectionTop = bodyY + bodyH;
    const callLabel = "CALL OR WHATSAPP FOR ROOMS";
    const pillW = W * 0.84;
    const pillX = (W - pillW) / 2;
    const callLabelSize = fitFontSize(fontBold, callLabel, pillW * 0.9, bodyH * 0.044, 12);
    const pillH = callLabelSize * 1.95;
    const pillY = phoneSectionTop - bodyH * 0.04 - pillH;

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
      fitFontSize(fontBold, phone1, W * 0.72, bodyH * 0.115, 22),
      fitFontSize(fontBold, phone2, W * 0.72, bodyH * 0.115, 22),
    );
    const iconRadius = phoneSize * 0.34;
    const phone1W = fontBold.widthOfTextAtSize(phone1, phoneSize);
    const phone2W = fontBold.widthOfTextAtSize(phone2, phoneSize);
    const blockW = Math.max(phone1W, phone2W) + iconRadius * 2.6;
    const blockLeft = (W - blockW) / 2;
    const phoneTextX = blockLeft + iconRadius * 2.5;

    const phone1Y = pillY - bodyH * 0.115;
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

    const phone2Y = phone1Y - bodyH * 0.112;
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

    // MASSIVE DISTANCE-SCANNABLE QR CARD
    const qrCardW = W * 0.84;
    const qrCardH = bodyH * 0.555;
    const qrCardX = (W - qrCardW) / 2;
    const qrCardY = bodyY + bodyH * 0.032;
    const qrBorder = Math.max(4, W * 0.008);

    page.drawRectangle({
      x: qrCardX,
      y: qrCardY,
      width: qrCardW,
      height: qrCardH,
      color: rgb(1, 1, 1),
      borderColor: cQrHeaderBg,
      borderWidth: qrBorder,
    });

    const qrBannerH = qrCardH * 0.13;
    page.drawRectangle({
      x: qrCardX,
      y: qrCardY + qrCardH - qrBannerH,
      width: qrCardW,
      height: qrBannerH,
      color: cQrHeaderBg,
    });
    const qrTitle = "SCAN FOR AVAILABILITY";
    const qrTitleSize = fitFontSize(fontBold, qrTitle, qrCardW * 0.9, qrBannerH * 0.5, 11);
    drawCenteredText(
      page,
      fontBold,
      qrTitle,
      W / 2,
      qrCardY + qrCardH - qrBannerH + (qrBannerH - qrTitleSize * 0.72) / 2,
      qrTitleSize,
      cQrHeaderText,
    );

    const qrBottomH = qrCardH * 0.1;
    const availH = qrCardH - qrBannerH - qrBottomH - qrBorder;
    const qrSize = Math.min(qrCardW - qrBorder * 2, availH);
    drawVectorQr(
      page,
      input.qrUrl,
      qrCardX + (qrCardW - qrSize) / 2,
      qrCardY + qrBottomH + (availH - qrSize) / 2,
      qrSize,
    );

    const qrSub = "CHECK LIVE ROOMS & RENT";
    const qrSubSize = fitFontSize(fontBold, qrSub, qrCardW * 0.88, qrBottomH * 0.52, 10);
    drawCenteredText(
      page,
      fontBold,
      qrSub,
      W / 2,
      qrCardY + (qrBottomH - qrSubSize * 0.72) / 2 + qrBorder * 0.7,
      qrSubSize,
      cBodyText,
    );

    // 4. FOOTER (ADDRESS + EXACT 5 FACILITIES — SAFE ABOVE BOTTOM EYELETS)
    page.drawRectangle({
      x: outerBorder,
      y: outerBorder,
      width: W - outerBorder * 2,
      height: footerH - outerBorder,
      color: cFooterBg,
    });
    const addrSize = fitFontSize(fontBold, address, W * 0.88, footerH * 0.21, 11);
    drawCenteredText(
      page,
      fontBold,
      address,
      W / 2,
      outerBorder + footerH * 0.68,
      addrSize,
      cFooterText,
    );
    const cleanAmenities = input.amenities
      .slice(0, 6)
      .map((a) => toWinAnsiSafe(a))
      .filter(Boolean);
    if (cleanAmenities.length >= 4) {
      const splitAt = Math.floor(cleanAmenities.length / 2);
      const line1 = cleanAmenities.slice(0, splitAt).join("   |   ");
      const line2 = cleanAmenities.slice(splitAt).join("   |   ");
      const lineSize = Math.min(
        fitFontSize(fontBold, line1, W * 0.84, footerH * 0.145, 9),
        fitFontSize(fontBold, line2, W * 0.84, footerH * 0.145, 9),
      );
      drawCenteredText(
        page,
        fontBold,
        line1,
        W / 2,
        outerBorder + footerH * 0.44,
        lineSize,
        cFooterAccent,
      );
      drawCenteredText(
        page,
        fontBold,
        line2,
        W / 2,
        outerBorder + footerH * 0.24,
        lineSize,
        cFooterAccent,
      );
    } else if (amenitiesLine) {
      const amenSize = fitFontSize(fontBold, amenitiesLine, W * 0.84, footerH * 0.15, 9);
      drawCenteredText(
        page,
        fontBold,
        amenitiesLine,
        W / 2,
        outerBorder + footerH * 0.34,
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
