"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  Check,
  Copy,
  Download,
  Eye,
  Info,
  Phone,
  Printer,
  QrCode,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  BOARD_COLOR_SCHEMES,
  BOARD_SIZE_SPECS,
  formatIndianPhone,
  type BoardSchemeId,
  type BoardSizeId,
  type PgSettings,
} from "@/lib/types";

interface BoardStudioProps {
  settings: PgSettings;
  defaultOrigin: string;
}

export function BoardStudio({ settings, defaultOrigin }: BoardStudioProps) {
  const [schemeId, setSchemeId] = useState<BoardSchemeId>("classic-signal");
  const [sizeId, setSizeId] = useState<BoardSizeId>("3x2ft");
  const [showEyelets, setShowEyelets] = useState(true);
  const [qrUrl, setQrUrl] = useState(defaultOrigin);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [qrRenderError, setQrRenderError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const scheme = BOARD_COLOR_SCHEMES[schemeId];
  const sizeSpec = BOARD_SIZE_SPECS[sizeId];
  const isPortrait = sizeSpec.orientation === "portrait";

  const trimmedQrUrl = qrUrl.trim();
  const qrValidationError = (() => {
    if (!trimmedQrUrl) return "Enter the website URL you want the QR code to open.";
    try {
      const parsed = new URL(trimmedQrUrl);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        return "URL must start with https:// or http://";
      }
      return null;
    } catch {
      return "Enter a valid URL starting with https://";
    }
  })();

  const qrError = qrValidationError ?? qrRenderError;

  useEffect(() => {
    if (qrValidationError) return;
    let cancelled = false;
    QRCode.toDataURL(trimmedQrUrl, {
      errorCorrectionLevel: "H",
      margin: 2,
      width: 480,
      color: {
        dark: "#000000",
        light: "#FFFFFF",
      },
    })
      .then((dataUrl) => {
        if (!cancelled) {
          setQrRenderError(null);
          setQrDataUrl(dataUrl);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setQrRenderError("Unable to render QR preview.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [trimmedQrUrl, qrValidationError]);

  const effectiveQrDataUrl = qrValidationError ? "" : qrDataUrl;

  const pdfHref = `/api/board-pdf?scheme=${encodeURIComponent(schemeId)}&size=${encodeURIComponent(sizeId)}&eyelets=${showEyelets ? "1" : "0"}&url=${encodeURIComponent(qrUrl.trim())}`;

  async function handleCopyUrl() {
    if (!qrUrl.trim()) return;
    try {
      await navigator.clipboard.writeText(qrUrl.trim());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure in restricted iframes
    }
  }

  const amenitiesStrip = settings.amenities.slice(0, 5).join("  •  ");

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFD400] px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-[#0B1F3A]">
            <Printer className="h-3.5 w-3.5" />
            <span>1:1 Print-Ready Vector Flex PDF</span>
          </div>
          <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight text-[#0B1F3A]">
            TO-LET Outdoor Sign Board Studio
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Designed with high-visibility Indian street signage contrast rules. Download the crisp
            1:1 vector PDF and send it directly to your local flex print shop on WhatsApp or USB.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={handleCopyUrl} disabled={Boolean(qrError)}>
            {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? "Website Link Copied" : "Copy QR Link"}</span>
          </Button>
          <a
            href={qrError ? undefined : pdfHref}
            aria-disabled={Boolean(qrError)}
            className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-extrabold shadow-sm transition-colors ${
              qrError
                ? "pointer-events-none bg-slate-300 text-slate-500"
                : "bg-[#D90429] text-white hover:bg-[#b80322]"
            }`}
          >
            <Download className="h-4 w-4" />
            <span>Download Print PDF ({sizeSpec.label})</span>
          </a>
        </div>
      </div>

      <div className="mt-7 grid gap-6 lg:grid-cols-12">
        {/* LIVE SIGN BOARD PREVIEW */}
        <div className="lg:col-span-7">
          <Card className="border-[#DBE3EE] bg-white overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3">
              <div className="flex items-center gap-2 text-xs font-bold text-[#0B1F3A]">
                <Eye className="h-4 w-4 text-[#D90429]" />
                <span>Live Flex Print Preview</span>
              </div>
              <Badge variant="outline" className="font-mono-num text-[11px]">
                {sizeSpec.dimensionsLabel}
              </Badge>
            </div>

            <CardContent className="p-4 sm:p-6 bg-slate-100/80 flex items-center justify-center">
              <div
                className={`relative w-full overflow-hidden shadow-2xl transition-all ${
                  isPortrait ? "max-w-[390px]" : "max-w-[660px]"
                }`}
                style={{
                  aspectRatio: sizeSpec.aspectRatio,
                  backgroundColor: scheme.bodyBg,
                  border: `6px solid ${scheme.footerBg}`,
                }}
              >
                {/* Eyelet Marks Overlay */}
                {showEyelets && (
                  <>
                    {[
                      "top-2 left-2",
                      "top-2 right-2",
                      "bottom-2 left-2",
                      "bottom-2 right-2",
                      "top-2 left-1/2 -translate-x-1/2",
                      "bottom-2 left-1/2 -translate-x-1/2",
                    ].map((pos) => (
                      <span
                        key={pos}
                        title="Flex grommet eyelet mark"
                        className={`pointer-events-none absolute z-20 h-3 w-3 rounded-full border-2 border-slate-700 bg-white/95 shadow-xs ${pos}`}
                      />
                    ))}
                  </>
                )}

                {!isPortrait ? (
                  /* LANDSCAPE FLEX BOARD PREVIEW */
                  <div className="flex h-full w-full flex-col">
                    {/* 1. TO-LET HEADER */}
                    <div
                      className="flex h-[27%] items-center justify-center p-1.5 sm:p-2"
                      style={{ backgroundColor: scheme.headerBg }}
                    >
                      <div
                        className="flex h-full w-full items-center justify-center"
                        style={{ border: `2px solid ${scheme.headerBorder}` }}
                      >
                        <span
                          className="font-display font-extrabold tracking-[0.14em] uppercase leading-none text-center"
                          style={{
                            color: scheme.headerText,
                            fontSize: "clamp(2rem, 7.5vw, 4.75rem)",
                          }}
                        >
                          {settings.headline}
                        </span>
                      </div>
                    </div>

                    {/* 2. PG FOR BOYS / GIRLS RIBBON */}
                    <div
                      className="flex h-[13.5%] items-center justify-center px-3"
                      style={{ backgroundColor: scheme.ribbonBg }}
                    >
                      <span
                        className="font-display font-extrabold tracking-wider uppercase truncate"
                        style={{
                          color: scheme.ribbonText,
                          fontSize: "clamp(0.95rem, 2.7vw, 1.85rem)",
                        }}
                      >
                        {settings.subtitle}
                      </span>
                    </div>

                    {/* 3. SPLIT ACTION AREA: PHONES + QR */}
                    <div className="grid h-[42%] grid-cols-12 items-center gap-2 px-3 py-2 sm:px-5 sm:py-3">
                      <div className="col-span-7 flex flex-col justify-center gap-1.5 sm:gap-2">
                        <div
                          className="inline-block w-fit rounded-xs px-2 py-0.5 font-extrabold uppercase tracking-wider text-white"
                          style={{
                            backgroundColor: scheme.phoneAccent,
                            fontSize: "clamp(0.5rem, 1.15vw, 0.72rem)",
                          }}
                        >
                          Call or WhatsApp for Rooms
                        </div>

                        <div className="flex items-center gap-1.5 sm:gap-2.5">
                          <span
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white sm:h-8 sm:w-8"
                            style={{ backgroundColor: scheme.phoneAccent }}
                          >
                            <Phone className="h-3 w-3 sm:h-4 sm:w-4" />
                          </span>
                          <span
                            className="font-display font-extrabold tracking-tight font-mono-num leading-none"
                            style={{
                              color: scheme.phoneText,
                              fontSize: "clamp(1.2rem, 3.6vw, 2.5rem)",
                            }}
                          >
                            {formatIndianPhone(settings.phonePrimary)}
                          </span>
                        </div>

                        <div className="h-px w-11/12 bg-slate-900/15" />

                        <div className="flex items-center gap-1.5 sm:gap-2.5">
                          <span
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white sm:h-8 sm:w-8"
                            style={{ backgroundColor: scheme.qrHeaderBg }}
                          >
                            <Phone className="h-3 w-3 sm:h-4 sm:w-4" />
                          </span>
                          <span
                            className="font-display font-extrabold tracking-tight font-mono-num leading-none"
                            style={{
                              color: scheme.phoneText,
                              fontSize: "clamp(1.2rem, 3.6vw, 2.5rem)",
                            }}
                          >
                            {formatIndianPhone(settings.phoneSecondary)}
                          </span>
                        </div>
                      </div>

                      {/* QR CARD */}
                      <div className="col-span-5 flex h-full items-center justify-end">
                        <div
                          className="flex h-full w-full max-w-[195px] flex-col overflow-hidden bg-white shadow-sm"
                          style={{ border: `3px solid ${scheme.qrHeaderBg}` }}
                        >
                          <div
                            className="px-1 py-1 text-center font-extrabold uppercase tracking-wide leading-tight"
                            style={{
                              backgroundColor: scheme.qrHeaderBg,
                              color: scheme.qrHeaderText,
                              fontSize: "clamp(0.45rem, 1.0vw, 0.68rem)",
                            }}
                          >
                            Scan for Availability
                          </div>
                          <div className="flex flex-1 items-center justify-center bg-white p-1">
                            {effectiveQrDataUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={effectiveQrDataUrl}
                                alt="Live Availability QR Code"
                                className="h-full max-h-[115px] w-auto object-contain"
                              />
                            ) : (
                              <QrCode className="h-12 w-12 text-slate-300" />
                            )}
                          </div>
                          <div
                            className="pb-1 text-center font-extrabold uppercase tracking-tight"
                            style={{
                              color: scheme.bodyText,
                              fontSize: "clamp(0.42rem, 0.85vw, 0.6rem)",
                            }}
                          >
                            Check Live Rooms &amp; Rent
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 4. ADDRESS & AMENITIES FOOTER */}
                    <div
                      className="flex h-[17.5%] flex-col items-center justify-center px-3 text-center"
                      style={{ backgroundColor: scheme.footerBg }}
                    >
                      <p
                        className="font-display font-extrabold tracking-wide uppercase truncate max-w-full"
                        style={{
                          color: scheme.footerText,
                          fontSize: "clamp(0.65rem, 1.75vw, 1.15rem)",
                        }}
                      >
                        {settings.address}
                      </p>
                      {amenitiesStrip && (
                        <p
                          className="mt-0.5 font-bold uppercase tracking-wider truncate max-w-full"
                          style={{
                            color: scheme.footerAccent,
                            fontSize: "clamp(0.44rem, 0.95vw, 0.68rem)",
                          }}
                        >
                          {amenitiesStrip}
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  /* PORTRAIT 2x3 FT FLEX BOARD PREVIEW */
                  <div className="flex h-full w-full flex-col">
                    <div
                      className="flex h-[17%] items-center justify-center p-2"
                      style={{ backgroundColor: scheme.headerBg }}
                    >
                      <div
                        className="flex h-full w-full items-center justify-center"
                        style={{ border: `2px solid ${scheme.headerBorder}` }}
                      >
                        <span
                          className="font-display text-5xl font-extrabold tracking-[0.14em] uppercase leading-none"
                          style={{ color: scheme.headerText }}
                        >
                          {settings.headline}
                        </span>
                      </div>
                    </div>
                    <div
                      className="flex h-[8.5%] items-center justify-center px-2"
                      style={{ backgroundColor: scheme.ribbonBg }}
                    >
                      <span
                        className="font-display text-xl font-extrabold tracking-wider uppercase"
                        style={{ color: scheme.ribbonText }}
                      >
                        {settings.subtitle}
                      </span>
                    </div>
                    <div className="flex h-[61%] flex-col items-center justify-between px-4 py-3 text-center">
                      <div>
                        <p
                          className="text-[11px] font-extrabold uppercase tracking-widest"
                          style={{ color: scheme.phoneAccent }}
                        >
                          Call / WhatsApp
                        </p>
                        <p
                          className="mt-1 font-display text-3xl font-extrabold font-mono-num leading-none"
                          style={{ color: scheme.phoneText }}
                        >
                          {formatIndianPhone(settings.phonePrimary)}
                        </p>
                        <p
                          className="mt-1 font-display text-3xl font-extrabold font-mono-num leading-none"
                          style={{ color: scheme.phoneText }}
                        >
                          {formatIndianPhone(settings.phoneSecondary)}
                        </p>
                      </div>

                      <div
                        className="flex w-[74%] flex-col overflow-hidden bg-white shadow-sm"
                        style={{ border: `3px solid ${scheme.qrHeaderBg}` }}
                      >
                        <div
                          className="px-2 py-1.5 text-[11px] font-extrabold uppercase tracking-wider"
                          style={{
                            backgroundColor: scheme.qrHeaderBg,
                            color: scheme.qrHeaderText,
                          }}
                        >
                          Scan to Check Availability
                        </div>
                        <div className="flex items-center justify-center p-2">
                          {effectiveQrDataUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={effectiveQrDataUrl}
                              alt="Live Availability QR Code"
                              className="h-36 w-36 object-contain"
                            />
                          ) : (
                            <QrCode className="h-24 w-24 text-slate-300" />
                          )}
                        </div>
                        <div
                          className="pb-1.5 text-[10px] font-extrabold uppercase tracking-wide"
                          style={{ color: scheme.bodyText }}
                        >
                          Live Boys &amp; Girls PG Beds
                        </div>
                      </div>
                    </div>
                    <div
                      className="flex h-[13.5%] flex-col items-center justify-center px-3 text-center"
                      style={{ backgroundColor: scheme.footerBg }}
                    >
                      <p
                        className="font-display text-sm font-extrabold uppercase tracking-wide leading-tight"
                        style={{ color: scheme.footerText }}
                      >
                        {settings.address}
                      </p>
                      {amenitiesStrip && (
                        <p
                          className="mt-0.5 text-[9px] font-bold uppercase tracking-wide truncate max-w-full"
                          style={{ color: scheme.footerAccent }}
                        >
                          {amenitiesStrip}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* WHY THIS COLOR STRATEGY WORKS */}
          <Card className="mt-5 border-[#DBE3EE] bg-white">
            <CardContent className="p-5">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#D90429]" />
                <h2 className="font-display text-xl font-extrabold text-[#0B1F3A]">
                  Why This Outdoor Color &amp; Layout Strategy Wins Rentals
                </h2>
              </div>
              <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">{scheme.whyItWorks}</p>

              <div className="mt-4 grid gap-3 sm:grid-cols-3 text-xs text-slate-600">
                <div className="rounded-xl bg-slate-50 p-3 border border-slate-200/80">
                  <p className="font-extrabold text-[#0B1F3A]">1. 3-Second Scooter Read</p>
                  <p className="mt-1">
                    Bold red TO-LET + 5-5 Indian mobile number spacing lets riders read and remember
                    the contact without stopping.
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 border border-slate-200/80">
                  <p className="font-extrabold text-[#0B1F3A]">2. Weather-Proof Level H QR</p>
                  <p className="mt-1">
                    High error-correction (30% damage tolerance) + pure white quiet zone scans even
                    in harsh noon sun or dust.
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 border border-slate-200/80">
                  <p className="font-extrabold text-[#0B1F3A]">3. Flex Print Shop Ready</p>
                  <p className="mt-1">
                    Ask your printer for <strong>340 GSM Star Flex</strong> (matte reduces glare for
                    QR scanning) &amp; mount at 5 ft eye height.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* CONFIGURATION CONTROLS */}
        <div className="lg:col-span-5 space-y-5">
          {/* Color Scheme Picker */}
          <Card className="border-[#DBE3EE] bg-white">
            <CardContent className="p-5 space-y-3">
              <Label className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                1. High-Contrast Color Scheme
              </Label>

              <div className="space-y-2.5">
                {(Object.keys(BOARD_COLOR_SCHEMES) as BoardSchemeId[]).map((id) => {
                  const item = BOARD_COLOR_SCHEMES[id];
                  const active = schemeId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setSchemeId(id)}
                      className={`w-full rounded-xl border p-3 text-left transition-all ${
                        active
                          ? "border-[#0B1F3A] bg-slate-50 ring-2 ring-[#0B1F3A]/15"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[#0B1F3A]">{item.name}</span>
                        <Badge
                          variant={active ? "default" : "secondary"}
                          className="text-[10px] shrink-0"
                        >
                          {item.badge}
                        </Badge>
                      </div>
                      <div className="mt-2 flex items-center gap-1.5">
                        {[item.headerBg, item.ribbonBg, item.bodyBg, item.footerBg].map(
                          (color, idx) => (
                            <span
                              key={`${id}-${idx}`}
                              className="h-4 w-8 rounded border border-black/15"
                              style={{ backgroundColor: color }}
                            />
                          ),
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Board Size Picker */}
          <Card className="border-[#DBE3EE] bg-white">
            <CardContent className="p-5 space-y-3">
              <Label className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                2. Flex Print Size (1:1 Vector Scale)
              </Label>
              <div className="grid grid-cols-2 gap-2.5">
                {(Object.keys(BOARD_SIZE_SPECS) as BoardSizeId[]).map((id) => {
                  const item = BOARD_SIZE_SPECS[id];
                  const active = sizeId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setSizeId(id)}
                      className={`rounded-xl border p-3 text-left transition-all ${
                        active
                          ? "border-[#0B1F3A] bg-[#0B1F3A] text-white"
                          : "border-slate-200 bg-white text-[#0B1F3A] hover:border-slate-300"
                      }`}
                    >
                      <p className="text-sm font-extrabold">{item.label}</p>
                      <p
                        className={`mt-0.5 text-[11px] leading-snug ${
                          active ? "text-slate-300" : "text-slate-500"
                        }`}
                      >
                        {item.useCase}
                      </p>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* QR URL & Grommets */}
          <Card className="border-[#DBE3EE] bg-white">
            <CardContent className="p-5 space-y-4">
              <div>
                <Label
                  htmlFor="qr-url-input"
                  className="text-xs font-extrabold uppercase tracking-wider text-slate-500"
                >
                  3. Permanent Website URL Inside QR
                </Label>
                <Input
                  id="qr-url-input"
                  type="url"
                  value={qrUrl}
                  onChange={(e) => setQrUrl(e.target.value)}
                  placeholder="https://your-pg-site.example.com"
                  className="mt-1.5 font-mono-num text-xs"
                />
                {qrError ? (
                  <p className="mt-1.5 text-xs font-semibold text-[#D90429]">{qrError}</p>
                ) : (
                  <p className="mt-1.5 flex items-start gap-1.5 text-[11px] text-slate-500">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>
                      Auto-filled with this website&apos;s live URL. Once published, open{" "}
                      <strong>/board</strong> on your live URL and click Download so the QR points
                      permanently to your published site!
                    </span>
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3">
                <div>
                  <p className="text-xs font-bold text-[#0B1F3A]">Show Flex Eyelet / Grommet Marks</p>
                  <p className="text-[11px] text-slate-500">
                    Helps the flex shop punch tie-rings cleanly in the margin.
                  </p>
                </div>
                <Switch checked={showEyelets} onCheckedChange={setShowEyelets} />
              </div>

              <a
                href={qrError ? undefined : pdfHref}
                aria-disabled={Boolean(qrError)}
                className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-extrabold shadow-sm transition-colors ${
                  qrError
                    ? "pointer-events-none bg-slate-300 text-slate-500"
                    : "bg-[#D90429] text-white hover:bg-[#b80322]"
                }`}
              >
                <Download className="h-4 w-4" />
                <span>Download Print-Ready PDF ({sizeSpec.label})</span>
              </a>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
