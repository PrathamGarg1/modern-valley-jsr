"use client";

import { useState } from "react";
import { Download, Eye, Phone, Printer } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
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
}

export function BoardStudio({ settings }: BoardStudioProps) {
  const [schemeId, setSchemeId] = useState<BoardSchemeId>("classic-signal");
  const [sizeId, setSizeId] = useState<BoardSizeId>("3x2ft");
  const [showEyelets, setShowEyelets] = useState(false);

  const scheme = BOARD_COLOR_SCHEMES[schemeId];
  const sizeSpec = BOARD_SIZE_SPECS[sizeId];
  const isPortrait = sizeSpec.orientation === "portrait";

  function buildPdfUrl(targetSize: BoardSizeId) {
    return `/api/board-pdf?scheme=${encodeURIComponent(schemeId)}&size=${encodeURIComponent(targetSize)}${showEyelets ? "&eyelets=1" : ""}`;
  }

  const amenitiesStrip = settings.amenities.slice(0, 6).join("  |  ");

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#0F1E36] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#F3D08B]">
            <Printer className="h-3.5 w-3.5" />
            <span>1:1 Print-Ready Vector Flex PDFs</span>
          </div>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#0F1E36] sm:text-4xl">
            TO-LET Sign Board Studio (Horizontal &amp; Vertical)
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#5A677A]">
            Download clean Horizontal (3×2 ft / 4×3 ft) and Vertical (2×3 ft) 1:1 vector PDFs ready
            for direct flex printing — no QR code, extra-large readable phone numbers.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href={buildPdfUrl("3x2ft")}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#D80B24] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition-colors hover:bg-[#b80322] sm:text-sm"
          >
            <Download className="h-4 w-4" />
            <span>Horizontal 3×2 ft PDF</span>
          </a>
          <a
            href={buildPdfUrl("2x3ft")}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F1E36] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition-colors hover:bg-[#193054] sm:text-sm"
          >
            <Download className="h-4 w-4 text-[#F3D08B]" />
            <span>Vertical 2×3 ft PDF</span>
          </a>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* LIVE SIGN BOARD PREVIEW */}
        <div className="lg:col-span-8">
          <Card className="border-[#E3DFD6] bg-white shadow-sm">
            <CardContent className="p-4 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5A677A]">
                  <Eye className="h-4 w-4 text-[#D80B24]" />
                  <span>
                    Live Preview · {sizeSpec.label} ({sizeSpec.dimensionsLabel})
                  </span>
                </div>
                <Badge className="bg-[#0F1E36] text-white hover:bg-[#0F1E36]">
                  {scheme.name}
                </Badge>
              </div>

              {/* SCALED SIGN BOARD CANVAS */}
              <div className="flex justify-center rounded-2xl bg-[#ECE8DF] p-3 sm:p-6">
                <div
                  className="relative w-full overflow-hidden shadow-2xl transition-all"
                  style={{
                    maxWidth: isPortrait ? "420px" : "100%",
                    aspectRatio: isPortrait ? "2 / 3" : sizeId === "4x3ft" ? "4 / 3" : "3 / 2",
                    backgroundColor: scheme.bodyBg,
                    border: `6px solid ${scheme.footerBg}`,
                  }}
                >
                  {showEyelets && (
                    <>
                      <span className="pointer-events-none absolute left-2.5 top-2.5 z-20 h-3 w-3 rounded-full border-2 border-slate-600 bg-white shadow-xs" />
                      <span className="pointer-events-none absolute right-2.5 top-2.5 z-20 h-3 w-3 rounded-full border-2 border-slate-600 bg-white shadow-xs" />
                      <span className="pointer-events-none absolute left-1/2 top-2.5 z-20 h-3 w-3 -translate-x-1/2 rounded-full border-2 border-slate-600 bg-white shadow-xs" />
                      <span className="pointer-events-none absolute bottom-2.5 left-2.5 z-20 h-3 w-3 rounded-full border-2 border-slate-600 bg-white shadow-xs" />
                      <span className="pointer-events-none absolute bottom-2.5 right-2.5 z-20 h-3 w-3 rounded-full border-2 border-slate-600 bg-white shadow-xs" />
                      <span className="pointer-events-none absolute bottom-2.5 left-1/2 z-20 h-3 w-3 -translate-x-1/2 rounded-full border-2 border-slate-600 bg-white shadow-xs" />
                    </>
                  )}

                  {!isPortrait ? (
                    <div className="flex h-full flex-col">
                      {/* Header */}
                      <div
                        className="relative flex items-center justify-center px-4"
                        style={{ height: "24.5%", backgroundColor: scheme.headerBg }}
                      >
                        <div
                          className="relative flex h-[84%] w-full items-center justify-center"
                          style={{ border: `2px solid ${scheme.headerBorder}` }}
                        >
                          <span
                            className="font-display font-extrabold leading-none tracking-[0.06em]"
                            style={{
                              color: scheme.headerText,
                              fontSize: "clamp(2rem, 6.2vw, 4.4rem)",
                            }}
                          >
                            {settings.headline}
                          </span>
                          {settings.isNewlyBuilt && (
                            <span
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 border px-2 py-0.5 font-extrabold uppercase tracking-wider"
                              style={{
                                backgroundColor: scheme.ribbonBg,
                                color: scheme.ribbonText,
                                borderColor: scheme.headerBorder,
                                fontSize: "clamp(0.5rem, 1.05vw, 0.78rem)",
                              }}
                            >
                              BRAND NEW
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Ribbon */}
                      <div
                        className="flex items-center justify-center px-3"
                        style={{ height: "12.5%", backgroundColor: scheme.ribbonBg }}
                      >
                        <span
                          className="font-display font-extrabold uppercase tracking-wide"
                          style={{
                            color: scheme.ribbonText,
                            fontSize: "clamp(0.85rem, 2.3vw, 1.7rem)",
                          }}
                        >
                          {settings.subtitle}
                        </span>
                      </div>

                      {/* Centered Phone Body (No QR) */}
                      <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 py-2">
                        <div
                          className="w-[70%] px-3 py-1 text-center font-extrabold uppercase tracking-wider text-white"
                          style={{
                            backgroundColor: scheme.phoneAccent,
                            fontSize: "clamp(0.55rem, 1.2vw, 0.9rem)",
                          }}
                        >
                          CALL OR WHATSAPP FOR ROOMS
                        </div>

                        <div className="flex flex-col items-center gap-1.5 pt-1">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white sm:h-9 sm:w-9"
                              style={{ backgroundColor: scheme.phoneAccent }}
                            >
                              <Phone className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                            </span>
                            <span
                              className="font-display font-extrabold leading-none tracking-tight tabular-nums"
                              style={{
                                color: scheme.phoneText,
                                fontSize: "clamp(1.6rem, 4.4vw, 3.1rem)",
                              }}
                            >
                              {formatIndianPhone(settings.phonePrimary)}
                            </span>
                          </div>

                          <div
                            className="h-px w-full opacity-20"
                            style={{ backgroundColor: scheme.footerBg }}
                          />

                          <div className="flex items-center gap-2.5">
                            <span
                              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white sm:h-9 sm:w-9"
                              style={{ backgroundColor: scheme.qrHeaderBg }}
                            >
                              <Phone className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                            </span>
                            <span
                              className="font-display font-extrabold leading-none tracking-tight tabular-nums"
                              style={{
                                color: scheme.phoneText,
                                fontSize: "clamp(1.6rem, 4.4vw, 3.1rem)",
                              }}
                            >
                              {formatIndianPhone(settings.phoneSecondary)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Footer */}
                      <div
                        className="flex flex-col items-center justify-center px-3 text-center"
                        style={{ height: "18.5%", backgroundColor: scheme.footerBg }}
                      >
                        <p
                          className="font-extrabold uppercase tracking-wide"
                          style={{
                            color: scheme.footerText,
                            fontSize: "clamp(0.6rem, 1.45vw, 1.05rem)",
                          }}
                        >
                          {settings.address}
                        </p>
                        <p
                          className="mt-0.5 font-bold"
                          style={{
                            color: scheme.footerAccent,
                            fontSize: "clamp(0.48rem, 0.95vw, 0.72rem)",
                          }}
                        >
                          {amenitiesStrip}
                        </p>
                      </div>
                    </div>
                  ) : (
                    /* PORTRAIT 2x3 FT PREVIEW (NO QR) */
                    <div className="flex h-full flex-col">
                      <div
                        className="flex items-center justify-center px-3"
                        style={{ height: "22%", backgroundColor: scheme.headerBg }}
                      >
                        <div
                          className="flex h-[84%] w-full flex-col items-center justify-center gap-1"
                          style={{ border: `2px solid ${scheme.headerBorder}` }}
                        >
                          {settings.isNewlyBuilt && (
                            <span
                              className="px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider"
                              style={{
                                backgroundColor: scheme.ribbonBg,
                                color: scheme.ribbonText,
                              }}
                            >
                              BRAND NEW
                            </span>
                          )}
                          <span
                            className="font-display text-5xl font-extrabold leading-none tracking-[0.06em]"
                            style={{ color: scheme.headerText }}
                          >
                            {settings.headline}
                          </span>
                        </div>
                      </div>

                      <div
                        className="flex items-center justify-center px-2"
                        style={{ height: "11%", backgroundColor: scheme.ribbonBg }}
                      >
                        <span
                          className="font-display text-xl font-extrabold uppercase tracking-wide"
                          style={{ color: scheme.ribbonText }}
                        >
                          {settings.subtitle}
                        </span>
                      </div>

                      <div className="flex flex-1 flex-col items-center justify-center gap-4 px-5 py-4">
                        <div
                          className="w-[88%] py-1.5 text-center text-xs font-extrabold uppercase tracking-wider text-white"
                          style={{ backgroundColor: scheme.phoneAccent }}
                        >
                          CALL OR WHATSAPP FOR ROOMS
                        </div>

                        <div className="flex flex-col items-center gap-3">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="flex h-8 w-8 items-center justify-center rounded-full text-white"
                              style={{ backgroundColor: scheme.phoneAccent }}
                            >
                              <Phone className="h-4 w-4" />
                            </span>
                            <span
                              className="font-display text-3xl font-extrabold leading-none tabular-nums"
                              style={{ color: scheme.phoneText }}
                            >
                              {formatIndianPhone(settings.phonePrimary)}
                            </span>
                          </div>

                          <div
                            className="h-px w-full opacity-20"
                            style={{ backgroundColor: scheme.footerBg }}
                          />

                          <div className="flex items-center gap-2.5">
                            <span
                              className="flex h-8 w-8 items-center justify-center rounded-full text-white"
                              style={{ backgroundColor: scheme.qrHeaderBg }}
                            >
                              <Phone className="h-4 w-4" />
                            </span>
                            <span
                              className="font-display text-3xl font-extrabold leading-none tabular-nums"
                              style={{ color: scheme.phoneText }}
                            >
                              {formatIndianPhone(settings.phoneSecondary)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div
                        className="flex flex-col items-center justify-center px-3 text-center"
                        style={{ height: "21.5%", backgroundColor: scheme.footerBg }}
                      >
                        <p
                          className="text-xs font-extrabold uppercase tracking-wide"
                          style={{ color: scheme.footerText }}
                        >
                          {settings.address}
                        </p>
                        <p
                          className="mt-1.5 text-[10px] font-bold leading-snug"
                          style={{ color: scheme.footerAccent }}
                        >
                          {amenitiesStrip}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* CONTROLS PANEL */}
        <div className="space-y-4 lg:col-span-4">
          <Card className="border-[#E3DFD6] bg-white shadow-sm">
            <CardContent className="space-y-5 p-5">
              <div>
                <Label className="text-xs font-extrabold uppercase tracking-wider text-[#5A677A]">
                  1. Color Scheme
                </Label>
                <div className="mt-2 space-y-2">
                  {(Object.keys(BOARD_COLOR_SCHEMES) as BoardSchemeId[]).map((id) => {
                    const item = BOARD_COLOR_SCHEMES[id];
                    const active = id === schemeId;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setSchemeId(id)}
                        className={`w-full rounded-xl border p-3 text-left transition-all ${
                          active
                            ? "border-[#0F1E36] bg-[#FAF9F6] ring-2 ring-[#0F1E36]/15"
                            : "border-[#E3DFD6] bg-white hover:border-[#C68A2E]/60"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-[#0F1E36]">{item.name}</span>
                          <div className="flex items-center gap-1">
                            <span
                              className="h-4 w-4 rounded-full border border-black/15"
                              style={{ backgroundColor: item.headerBg }}
                            />
                            <span
                              className="h-4 w-4 rounded-full border border-black/15"
                              style={{ backgroundColor: item.ribbonBg }}
                            />
                            <span
                              className="h-4 w-4 rounded-full border border-black/15"
                              style={{ backgroundColor: item.footerBg }}
                            />
                          </div>
                        </div>
                        <p className="mt-1 text-xs text-[#5A677A]">{item.whyItWorks}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <Label className="text-xs font-extrabold uppercase tracking-wider text-[#5A677A]">
                  2. Orientation &amp; Print Size
                </Label>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {(Object.keys(BOARD_SIZE_SPECS) as BoardSizeId[]).map((id) => {
                    const item = BOARD_SIZE_SPECS[id];
                    const active = id === sizeId;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setSizeId(id)}
                        className={`rounded-xl border p-2.5 text-left transition-all ${
                          active
                            ? "border-[#0F1E36] bg-[#0F1E36] text-white"
                            : "border-[#E3DFD6] bg-white text-[#0F1E36] hover:border-[#C68A2E]/60"
                        }`}
                      >
                        <p className="text-xs font-extrabold">{item.label}</p>
                        <p className={`mt-0.5 text-[11px] ${active ? "text-slate-300" : "text-[#5A677A]"}`}>
                          {item.dimensionsLabel}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[#E3DFD6] bg-[#FAF9F6] px-3.5 py-2.5">
                <div>
                  <p className="text-xs font-bold text-[#0F1E36]">Flex Eyelet Corner Marks</p>
                  <p className="text-[11px] text-[#5A677A]">Optional punch circles for pins</p>
                </div>
                <Switch checked={showEyelets} onCheckedChange={setShowEyelets} />
              </div>

              <a
                href={buildPdfUrl(sizeId)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#D80B24] px-4 py-3 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-[#b80322]"
              >
                <Download className="h-4 w-4" />
                <span>Download Selected PDF ({sizeSpec.label})</span>
              </a>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
