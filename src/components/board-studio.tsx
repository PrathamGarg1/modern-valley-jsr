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

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#0F1E36] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#F3D08B]">
            <Printer className="h-3.5 w-3.5" />
            <span>1:1 Print-Ready Vector Flex PDF</span>
          </div>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#0F1E36] sm:text-4xl">
            TO-LET Sign Board (3×2 ft Horizontal)
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#5A677A]">
            Ultra-bold, long-distance readable 3×2 ft flex banner with giant TO-LET header, PG FOR
            BOYS / GIRLS ribbon, both phone numbers, and address.
          </p>
        </div>

        <a
          href={buildPdfUrl("3x2ft")}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#D80B24] px-5 py-3 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-[#b80322]"
        >
          <Download className="h-4 w-4" />
          <span>Download Horizontal 3×2 ft PDF</span>
        </a>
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

                  <div className="flex h-full flex-col">
                    {/* HUGE TO-LET HEADER */}
                    <div
                      className="flex items-center justify-center px-4"
                      style={{
                        height: isPortrait ? "28%" : "34%",
                        backgroundColor: scheme.headerBg,
                      }}
                    >
                      <div
                        className="flex h-[84%] w-full items-center justify-center"
                        style={{ border: `2px solid ${scheme.headerBorder}` }}
                      >
                        <span
                          className="font-display font-extrabold leading-none tracking-[0.05em]"
                          style={{
                            color: scheme.headerText,
                            fontSize: isPortrait
                              ? "clamp(2.8rem, 8vw, 4.4rem)"
                              : "clamp(2.6rem, 8.2vw, 6.2rem)",
                          }}
                        >
                          {settings.headline}
                        </span>
                      </div>
                    </div>

                    {/* PG FOR BOYS / GIRLS YELLOW RIBBON */}
                    <div
                      className="flex items-center justify-center px-3"
                      style={{
                        height: isPortrait ? "13%" : "13.5%",
                        backgroundColor: scheme.ribbonBg,
                      }}
                    >
                      <span
                        className="font-display font-extrabold uppercase tracking-wide"
                        style={{
                          color: scheme.ribbonText,
                          fontSize: isPortrait
                            ? "clamp(1rem, 2.8vw, 1.5rem)"
                            : "clamp(0.95rem, 2.6vw, 1.9rem)",
                        }}
                      >
                        {settings.subtitle}
                      </span>
                    </div>

                    {/* TWO HUGE PHONE NUMBERS */}
                    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-2">
                      <div className="flex items-center gap-3">
                        <span
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white sm:h-11 sm:w-11"
                          style={{ backgroundColor: scheme.phoneAccent }}
                        >
                          <Phone className="h-4 w-4 sm:h-5 sm:w-5" />
                        </span>
                        <span
                          className="font-display font-extrabold leading-none tracking-tight tabular-nums"
                          style={{
                            color: scheme.phoneText,
                            fontSize: isPortrait
                              ? "clamp(1.8rem, 5vw, 2.5rem)"
                              : "clamp(1.9rem, 5.4vw, 3.8rem)",
                          }}
                        >
                          {formatIndianPhone(settings.phonePrimary)}
                        </span>
                      </div>

                      <div
                        className="h-px w-[75%] opacity-20"
                        style={{ backgroundColor: scheme.footerBg }}
                      />

                      <div className="flex items-center gap-3">
                        <span
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white sm:h-11 sm:w-11"
                          style={{ backgroundColor: scheme.qrHeaderBg }}
                        >
                          <Phone className="h-4 w-4 sm:h-5 sm:w-5" />
                        </span>
                        <span
                          className="font-display font-extrabold leading-none tracking-tight tabular-nums"
                          style={{
                            color: scheme.phoneText,
                            fontSize: isPortrait
                              ? "clamp(1.8rem, 5vw, 2.5rem)"
                              : "clamp(1.9rem, 5.4vw, 3.8rem)",
                          }}
                        >
                          {formatIndianPhone(settings.phoneSecondary)}
                        </span>
                      </div>
                    </div>

                    {/* ADDRESS-ONLY FOOTER */}
                    <div
                      className="flex items-center justify-center px-3 text-center"
                      style={{
                        height: isPortrait ? "17%" : "13.5%",
                        backgroundColor: scheme.footerBg,
                      }}
                    >
                      <p
                        className="font-extrabold uppercase tracking-wide"
                        style={{
                          color: scheme.footerText,
                          fontSize: isPortrait
                            ? "clamp(0.75rem, 2vw, 1rem)"
                            : "clamp(0.7rem, 1.65vw, 1.2rem)",
                        }}
                      >
                        {settings.address}
                      </p>
                    </div>
                  </div>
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
                  2. Print Size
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
                <span>Download PDF ({sizeSpec.label})</span>
              </a>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
