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
    size -= 1;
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

function drawVectorQr(
  page: PDFPage,
  qrUrl: string,
  boxX: number,
  boxY: number,
  boxSize: number,
) {
  const qr = QRCode.create(qrUrl, { errorCorrectionLevel: "H" });
  const moduleCount = qr.modules.size;
  const quietModules = 3;
  const totalModules = moduleCount + quietModules * 2;
  const cell = boxSize / totalModules;

  // Crisp pure white background for maximum camera scan speed outdoors
  page.drawRectangle({
    x: boxX,
    y: boxY,
    width: boxSize,
    height: boxSize,
    color: rgb(1, 1, 1),
  });

  const black = rgb(0, 0, 0);
  for (let row = 0; row < moduleCount; row += 1) {
    for (let col = 0; col < moduleCount; col += 1) {
      if (qr.modules.get(row, col)) {
        const x = boxX + (col + quietModules) * cell;
        const y = boxY + boxSize - (row + quietModules + 1) * cell;
        page.drawRectangle({
          x,
          y,
          width: cell + 0.15,
          height: cell + 0.15,
          color: black,
        });
      }
    }
  }
}

function drawPhoneIcon(page: PDFPage, cx: number, cy: number, radius: number, bg: RGB, fg: RGB) {
  page.drawCircle({
    x: cx,
    y: cy,
    size: radius,
    color: bg,
  });
  // Clean geometric handset symbol inside the badge
  const w = radius * 0.95;
  const h = radius * 0.34;
  page.drawRectangle({
    x: cx - w * 0.45,
    y: cy - h * 0.5,
    width: w * 0.9,
    height: h,
    color: fg,
  });
  page.drawCircle({ x: cx - w * 0.38, y: cy, size: h * 0.65, color: fg });
  page.drawCircle({ x: cx + w * 0.38, y: cy, size: h * 0.65, color: fg });
}

function drawEyelets(page: PDFPage, width: number, height: number) {
  const inset = Math.min(width, height) * 0.038;
  const rOuter = Math.min(width, height) * 0.014;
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
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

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
  const shortAmenities = input.amenities
    .slice(0, 5)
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
    // LANDSCAPE LAYOUT (3x2 ft, 4x3 ft, A3)
    const headerH = H * 0.27;
    const ribbonH = H * 0.135;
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

    const headlineSize = fitFontSize(fontBold, headline, W * 0.82, headerH * 0.72, 24);
    drawCenteredText(
      page,
      fontBold,
      headline,
      W / 2,
      H - headerH + (headerH - headlineSize * 0.74) / 2,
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
    const subtitleSize = fitFontSize(fontBold, subtitle, W * 0.88, ribbonH * 0.58, 18);
    drawCenteredText(
      page,
      fontBold,
      subtitle,
      W / 2,
      ribbonY + (ribbonH - subtitleSize * 0.72) / 2,
      subtitleSize,
      cRibbonText,
    );

    // 3. CENTER ACTION SPLIT: PHONE NUMBERS (LEFT 58%) + QR CODE CARD (RIGHT 42%)
    const padX = W * 0.045;
    const qrCardW = W * 0.34;
    const qrCardH = bodyH * 0.86;
    const qrCardX = W - padX - qrCardW;
    const qrCardY = bodyY + (bodyH - qrCardH) / 2;

    const leftX = padX;
    const leftW = qrCardX - leftX - W * 0.03;

    // Call / WhatsApp Label Pill
    const callLabel = "CALL OR WHATSAPP FOR ROOMS";
    const callLabelSize = fitFontSize(fontBold, callLabel, leftW * 0.92, bodyH * 0.095, 12);
    const pillH = callLabelSize * 1.95;
    const pillY = bodyY + bodyH * 0.77;
    page.drawRectangle({
      x: leftX,
      y: pillY,
      width: Math.min(leftW * 0.86, fontBold.widthOfTextAtSize(callLabel, callLabelSize) + padX * 1.1),
      height: pillH,
      color: cPhoneAccent,
    });
    page.drawText(callLabel, {
      x: leftX + padX * 0.45,
      y: pillY + (pillH - callLabelSize * 0.72) / 2,
      size: callLabelSize,
      font: fontBold,
      color: rgb(1, 1, 1),
    });

    // Huge Primary & Secondary Phone Numbers
    const phoneMaxSize = bodyH * 0.23;
    const phoneSize = Math.min(
      fitFontSize(fontBold, phone1, leftW * 0.82, phoneMaxSize, 20),
      fitFontSize(fontBold, phone2, leftW * 0.82, phoneMaxSize, 20),
    );
    const iconRadius = phoneSize * 0.38;
    const phoneTextX = leftX + iconRadius * 2.55;

    const phone1Y = bodyY + bodyH * 0.45;
    drawPhoneIcon(
      page,
      leftX + iconRadius,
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

    const phone2Y = bodyY + bodyH * 0.16;
    drawPhoneIcon(
      page,
      leftX + iconRadius,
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

    // Subtle divider line between phones
    page.drawRectangle({
      x: leftX,
      y: bodyY + bodyH * 0.39,
      width: leftW * 0.92,
      height: Math.max(1.5, H * 0.002),
      color: cFooterBg,
      opacity: 0.16,
    });

    // QR CARD ON RIGHT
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

    const qrBannerH = qrCardH * 0.19;
    page.drawRectangle({
      x: qrCardX,
      y: qrCardY + qrCardH - qrBannerH,
      width: qrCardW,
      height: qrBannerH,
      color: cQrHeaderBg,
    });

    const qrTitle = "SCAN FOR AVAILABILITY";
    const qrTitleSize = fitFontSize(fontBold, qrTitle, qrCardW * 0.88, qrBannerH * 0.48, 10);
    drawCenteredText(
      page,
      fontBold,
      qrTitle,
      qrCardX + qrCardW / 2,
      qrCardY + qrCardH - qrBannerH + (qrBannerH - qrTitleSize * 0.72) / 2,
      qrTitleSize,
      cQrHeaderText,
    );

    const qrBottomH = qrCardH * 0.14;
    const availQrSpaceH = qrCardH - qrBannerH - qrBottomH - qrBorder * 2;
    const availQrSpaceW = qrCardW - qrBorder * 4;
    const qrSize = Math.min(availQrSpaceW, availQrSpaceH) * 0.95;
    const qrX = qrCardX + (qrCardW - qrSize) / 2;
    const qrY = qrCardY + qrBottomH + (availQrSpaceH - qrSize) / 2;

    drawVectorQr(page, input.qrUrl, qrX, qrY, qrSize);

    const qrSub = "CHECK LIVE ROOMS & RENT";
    const qrSubSize = fitFontSize(fontBold, qrSub, qrCardW * 0.9, qrBottomH * 0.5, 9);
    drawCenteredText(
      page,
      fontBold,
      qrSub,
      qrCardX + qrCardW / 2,
      qrCardY + (qrBottomH - qrSubSize * 0.72) / 2 + qrBorder,
      qrSubSize,
      cBodyText,
    );

    // 4. BOTTOM ADDRESS & TRUST FOOTER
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
      outerBorder + footerH * 0.48,
      addrSize,
      cFooterText,
    );

    if (shortAmenities) {
      const amenSize = fitFontSize(fontRegular, shortAmenities, W * 0.9, footerH * 0.2, 9);
      drawCenteredText(
        page,
        fontBold,
        shortAmenities,
        W / 2,
        outerBorder + footerH * 0.17,
        amenSize,
        cFooterAccent,
      );
    }
  } else {
    // PORTRAIT LAYOUT (2x3 ft Standee / Pillar)
    const headerH = H * 0.17;
    const ribbonH = H * 0.085;
    const footerH = H * 0.135;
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
    const headlineSize = fitFontSize(fontBold, headline, W * 0.84, headerH * 0.66, 24);
    drawCenteredText(
      page,
      fontBold,
      headline,
      W / 2,
      H - headerH + (headerH - headlineSize * 0.72) / 2,
      headlineSize,
      cHeaderText,
    );

    // 2. RIBBON
    const ribbonY = H - headerH - ribbonH;
    page.drawRectangle({
      x: outerBorder,
      y: ribbonY,
      width: W - outerBorder * 2,
      height: ribbonH,
      color: cRibbonBg,
    });
    const subtitleSize = fitFontSize(fontBold, subtitle, W * 0.88, ribbonH * 0.52, 16);
    drawCenteredText(
      page,
      fontBold,
      subtitle,
      W / 2,
      ribbonY + (ribbonH - subtitleSize * 0.72) / 2,
      subtitleSize,
      cRibbonText,
    );

    // 3. STACKED BODY: PHONES ON TOP, LARGE QR CARD BELOW
    const phoneSectionTop = bodyY + bodyH;
    const callLabel = "CALL / WHATSAPP";
    const callLabelSize = fitFontSize(fontBold, callLabel, W * 0.7, bodyH * 0.048, 12);
    drawCenteredText(
      page,
      fontBold,
      callLabel,
      W / 2,
      phoneSectionTop - bodyH * 0.08,
      callLabelSize,
      cPhoneAccent,
    );

    const phoneSize = Math.min(
      fitFontSize(fontBold, phone1, W * 0.84, bodyH * 0.115, 22),
      fitFontSize(fontBold, phone2, W * 0.84, bodyH * 0.115, 22),
    );
    drawCenteredText(
      page,
      fontBold,
      phone1,
      W / 2,
      phoneSectionTop - bodyH * 0.21,
      phoneSize,
      cPhoneText,
    );
    drawCenteredText(
      page,
      fontBold,
      phone2,
      W / 2,
      phoneSectionTop - bodyH * 0.34,
      phoneSize,
      cPhoneText,
    );

    // QR CARD
    const qrCardW = W * 0.74;
    const qrCardH = bodyH * 0.56;
    const qrCardX = (W - qrCardW) / 2;
    const qrCardY = bodyY + bodyH * 0.05;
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

    const qrBannerH = qrCardH * 0.16;
    page.drawRectangle({
      x: qrCardX,
      y: qrCardY + qrCardH - qrBannerH,
      width: qrCardW,
      height: qrBannerH,
      color: cQrHeaderBg,
    });
    const qrTitle = "SCAN TO CHECK AVAILABILITY";
    const qrTitleSize = fitFontSize(fontBold, qrTitle, qrCardW * 0.9, qrBannerH * 0.45, 11);
    drawCenteredText(
      page,
      fontBold,
      qrTitle,
      W / 2,
      qrCardY + qrCardH - qrBannerH + (qrBannerH - qrTitleSize * 0.72) / 2,
      qrTitleSize,
      cQrHeaderText,
    );

    const qrBottomH = qrCardH * 0.12;
    const availH = qrCardH - qrBannerH - qrBottomH - qrBorder * 2;
    const qrSize = Math.min(qrCardW - qrBorder * 4, availH) * 0.94;
    drawVectorQr(
      page,
      input.qrUrl,
      qrCardX + (qrCardW - qrSize) / 2,
      qrCardY + qrBottomH + (availH - qrSize) / 2,
      qrSize,
    );

    const qrSub = "LIVE BOYS & GIRLS PG BEDS";
    const qrSubSize = fitFontSize(fontBold, qrSub, qrCardW * 0.88, qrBottomH * 0.48, 10);
    drawCenteredText(
      page,
      fontBold,
      qrSub,
      W / 2,
      qrCardY + (qrBottomH - qrSubSize * 0.72) / 2 + qrBorder,
      qrSubSize,
      cBodyText,
    );

    // 4. FOOTER
    page.drawRectangle({
      x: outerBorder,
      y: outerBorder,
      width: W - outerBorder * 2,
      height: footerH - outerBorder,
      color: cFooterBg,
    });
    const addrSize = fitFontSize(fontBold, address, W * 0.9, footerH * 0.24, 11);
    drawCenteredText(
      page,
      fontBold,
      address,
      W / 2,
      outerBorder + footerH * 0.55,
      addrSize,
      cFooterText,
    );
    if (shortAmenities) {
      const amenSize = fitFontSize(fontBold, shortAmenities, W * 0.9, footerH * 0.14, 9);
      drawCenteredText(
        page,
        fontBold,
        shortAmenities,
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
