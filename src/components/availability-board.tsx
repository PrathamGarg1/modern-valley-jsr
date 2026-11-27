"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  FileDown,
  MapPin,
  MessageCircle,
  Phone,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  buildWhatsAppUrl,
  formatIndianPhone,
  formatInr,
  type AvailabilityPayload,
  type OverallStatus,
  type PgRoom,
} from "@/lib/types";

interface AvailabilityBoardProps {
  initialData: AvailabilityPayload;
}

function getStatusMeta(status: OverallStatus, totalAvailable: number) {
  if (status === "full" || totalAvailable === 0) {
    return {
      label: "Currently Full — Join Waitlist",
      shortLabel: "Full",
      dotClass: "bg-[#D90429]",
      pillClass: "bg-red-50 text-[#B91C1C] border-red-200",
      bannerBg: "bg-[#1E293B]",
    };
  }
  if (status === "limited" || totalAvailable <= 3) {
    return {
      label: `Limited Beds Open (${totalAvailable} Left)`,
      shortLabel: "Few Beds Left",
      dotClass: "bg-[#F59E0B] animate-pulse",
      pillClass: "bg-amber-50 text-amber-900 border-amber-300",
      bannerBg: "bg-[#0B1F3A]",
    };
  }
  return {
    label: `Rooms Available Now (${totalAvailable} Beds Open)`,
    shortLabel: "Open Now",
    dotClass: "bg-emerald-500 animate-pulse",
    pillClass: "bg-emerald-50 text-emerald-900 border-emerald-200",
    bannerBg: "bg-[#0B1F3A]",
  };
}

function formatUpdatedTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Updated recently";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function AvailabilityBoard({ initialData }: AvailabilityBoardProps) {
  const [data, setData] = useState<AvailabilityPayload>(initialData);
  const [genderFilter, setGenderFilter] = useState<"all" | "boys" | "girls">("all");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);

  const { settings, rooms, summary } = data;
  const statusMeta = getStatusMeta(settings.overallStatus, summary.totalAvailableBeds);

  const filteredRooms = rooms.filter((room) => {
    if (genderFilter !== "all" && room.gender !== genderFilter) return false;
    if (onlyAvailable && room.availableBeds <= 0) return false;
    return true;
  });

  async function handleRefresh() {
    setRefreshing(true);
    setRefreshError(null);
    try {
      const res = await fetch("/api/availability", { cache: "no-store" });
      if (!res.ok) throw new Error("Could not refresh availability.");
      const fresh = (await res.json()) as AvailabilityPayload;
      setData(fresh);
    } catch {
      setRefreshError("Could not reach the server. Please try again.");
    } finally {
      setRefreshing(false);
    }
  }

  const generalWhatsApp = buildWhatsAppUrl(
    settings.phonePrimary,
    `Hi, I scanned the TO-LET QR code for ${settings.propertyName} (${settings.address}). Could you share current room availability and visit timings?`,
  );

  function roomWhatsApp(room: PgRoom) {
    return buildWhatsAppUrl(
      settings.phonePrimary,
      `Hi, I checked your website for ${settings.propertyName} (House No. 78, Modern Valley, Khanpur). I'm interested in the ${room.gender === "boys" ? "Boys" : "Girls"} ${room.title} (${formatInr(room.monthlyRent)}/mo). Is a bed available for viewing?`,
    );
  }

  return (
    <div className="pb-24 sm:pb-12">
      {/* HERO ARCHITECTURAL GATE PLAQUE */}
      <section className="border-b border-[#DBE3EE] bg-[#0B1F3A] text-white">
        <div className="mx-auto max-w-5xl px-4 py-7 sm:px-6 sm:py-10">
          {/* Top Signage Ribbon */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-md bg-[#D90429] px-3 py-1 font-display text-lg font-extrabold tracking-widest text-white uppercase shadow-xs">
                {settings.headline}
              </span>
              <span className="inline-flex items-center rounded-md bg-[#FFD400] px-2.5 py-1 text-xs font-extrabold tracking-wide text-[#0B1F3A] uppercase">
                {settings.subtitle}
              </span>
            </div>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-slate-100 transition-colors hover:bg-white/20 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
              <span>{refreshing ? "Checking..." : "Refresh Live"}</span>
            </button>
          </div>

          {refreshError && (
            <p className="mt-3 rounded-lg bg-red-950/60 px-3 py-2 text-xs text-red-200 border border-red-400/30">
              {refreshError}
            </p>
          )}

          {/* Main Identity + Live Counters */}
          <div className="mt-6 grid gap-6 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-white">
                <span className={`h-2.5 w-2.5 rounded-full ${statusMeta.dotClass}`} />
                <span>{statusMeta.label}</span>
              </div>

              <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                {settings.propertyName}
              </h1>

              <p className="mt-2 flex items-start gap-2 text-base font-medium text-slate-200 sm:text-lg">
                <MapPin className="mt-1 h-5 w-5 shrink-0 text-[#FFD400]" />
                <span>{settings.address}</span>
              </p>

              {settings.landmark && (
                <p className="mt-1 pl-7 text-sm text-slate-300">{settings.landmark}</p>
              )}

              {settings.announcement && (
                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#FFD400]/35 bg-[#FFD400]/12 px-3.5 py-2.5 text-sm text-[#FFF6CC]">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#FFD400]" />
                  <span>{settings.announcement}</span>
                </div>
              )}

              {/* Primary Contact Actions */}
              <div className="mt-5 flex flex-wrap gap-2.5">
                <a
                  href={`tel:${settings.phonePrimary}`}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FFD400] px-4 py-2.5 text-sm font-extrabold text-[#0B1F3A] shadow-sm transition-transform hover:bg-[#f5cb00] active:scale-[0.98]"
                >
                  <Phone className="h-4 w-4" />
                  <span className="font-mono-num">{formatIndianPhone(settings.phonePrimary)}</span>
                </a>
                <a
                  href={`tel:${settings.phoneSecondary}`}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-white/20"
                >
                  <Phone className="h-4 w-4 text-[#FFD400]" />
                  <span className="font-mono-num">{formatIndianPhone(settings.phoneSecondary)}</span>
                </a>
                <a
                  href={generalWhatsApp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#15803D]"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>WhatsApp</span>
                </a>
                <a
                  href={settings.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-transparent px-3.5 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:bg-white/10"
                >
                  <ExternalLink className="h-4 w-4" />
                  <span>Directions</span>
                </a>
              </div>
            </div>

            {/* Live Availability Scoreboard Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-white/15 bg-white text-[#0B1F3A] p-4 shadow-xl sm:p-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <span className="text-xs font-extrabold tracking-wider text-slate-500 uppercase">
                    Live Bed Status
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                    <Clock className="h-3.5 w-3.5" />
                    {formatUpdatedTime(settings.updatedAt)}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wide text-slate-600">
                        Boys PG
                      </span>
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${
                          summary.boysAvailableBeds > 0 ? "bg-emerald-500" : "bg-slate-300"
                        }`}
                      />
                    </div>
                    <div className="mt-2 flex items-baseline gap-1.5">
                      <span className="font-display text-4xl font-extrabold leading-none text-[#0B1F3A] font-mono-num">
                        {summary.boysAvailableBeds}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">
                        / {summary.boysTotalBeds} beds
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] font-semibold text-emerald-700">
                      {summary.boysAvailableBeds > 0 ? "Open for move-in" : "Currently full"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wide text-slate-600">
                        Girls PG
                      </span>
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${
                          summary.girlsAvailableBeds > 0 ? "bg-emerald-500" : "bg-slate-300"
                        }`}
                      />
                    </div>
                    <div className="mt-2 flex items-baseline gap-1.5">
                      <span className="font-display text-4xl font-extrabold leading-none text-[#0B1F3A] font-mono-num">
                        {summary.girlsAvailableBeds}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">
                        / {summary.girlsTotalBeds} beds
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] font-semibold text-emerald-700">
                      {summary.girlsAvailableBeds > 0 ? "Open for move-in" : "Currently full"}
                    </p>
                  </div>
                </div>

                {summary.startingRent !== null && (
                  <div className="mt-3 flex items-center justify-between rounded-xl bg-[#FFFBEB] border border-[#FDE68A] px-3.5 py-2.5">
                    <span className="text-xs font-bold text-[#78350F] uppercase tracking-wide">
                      Starting Monthly Rent
                    </span>
                    <span className="font-mono-num text-base font-extrabold text-[#0B1F3A]">
                      {formatInr(summary.startingRent)}
                      <span className="text-xs font-semibold text-slate-500">/mo</span>
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* LIVE ROOM INVENTORY */}
      <main className="mx-auto max-w-5xl px-4 pt-8 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-[#0B1F3A]">
              Room Types &amp; Live Availability
            </h2>
            <p className="text-sm text-slate-600">
              Updated directly by the owner — tap any room to confirm a visit on WhatsApp.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-[#DBE3EE] bg-white p-1 shadow-2xs">
              {(["all", "boys", "girls"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setGenderFilter(tab)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold capitalize transition-colors ${
                    genderFilter === tab
                      ? "bg-[#0B1F3A] text-white"
                      : "text-slate-600 hover:text-[#0B1F3A]"
                  }`}
                >
                  {tab === "all" ? `All (${rooms.length})` : `${tab} PG`}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setOnlyAvailable((prev) => !prev)}
              className={`rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                onlyAvailable
                  ? "border-emerald-600 bg-emerald-50 text-emerald-900"
                  : "border-[#DBE3EE] bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {onlyAvailable ? "Showing Open Only" : "Show Open Only"}
            </button>
          </div>
        </div>

        {filteredRooms.length === 0 ? (
          <Card className="mt-5 border-dashed border-slate-300 bg-white">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <Users className="h-10 w-10 text-slate-400" />
              <h3 className="mt-3 text-base font-bold text-[#0B1F3A]">
                No open rooms match this filter right now
              </h3>
              <p className="mt-1 max-w-md text-sm text-slate-500">
                Rooms near CU open up regularly at month-end. Message us on WhatsApp or call
                directly to reserve an upcoming bed.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {onlyAvailable && (
                  <Button variant="outline" onClick={() => setOnlyAvailable(false)}>
                    Show all room types
                  </Button>
                )}
                <a
                  href={generalWhatsApp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#16A34A] px-4 py-2 text-sm font-bold text-white hover:bg-[#15803D]"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Join Priority Waitlist</span>
                </a>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredRooms.map((room) => {
              const isOpen = room.availableBeds > 0;
              const occupancyPct = Math.round(
                ((room.totalBeds - room.availableBeds) / Math.max(1, room.totalBeds)) * 100,
              );
              return (
                <Card
                  key={room.id}
                  className={`flex flex-col justify-between border transition-shadow hover:shadow-md ${
                    isOpen ? "border-[#DBE3EE] bg-white" : "border-slate-200 bg-slate-50/75"
                  }`}
                >
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge
                          className={
                            room.gender === "boys"
                              ? "bg-[#E0F2FE] text-[#075985] hover:bg-[#E0F2FE]"
                              : "bg-[#FCE7F3] text-[#9D174D] hover:bg-[#FCE7F3]"
                          }
                        >
                          {room.gender === "boys" ? "Boys PG" : "Girls PG"}
                        </Badge>
                        <Badge variant="outline" className="border-slate-300 text-slate-700">
                          {room.acType}
                        </Badge>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          isOpen
                            ? "bg-emerald-100 text-emerald-900"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isOpen ? "bg-emerald-600" : "bg-slate-500"
                          }`}
                        />
                        {isOpen ? `${room.availableBeds} Open` : "Full"}
                      </span>
                    </div>

                    <h3 className="mt-3 text-lg font-extrabold tracking-tight text-[#0B1F3A]">
                      {room.title}
                    </h3>

                    <div className="mt-2 flex items-baseline gap-1.5">
                      <span className="font-mono-num text-2xl font-extrabold text-[#0B1F3A]">
                        {formatInr(room.monthlyRent)}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">/ month</span>
                    </div>

                    {room.securityDeposit > 0 && (
                      <p className="mt-0.5 text-xs text-slate-500">
                        Refundable security deposit: {formatInr(room.securityDeposit)}
                      </p>
                    )}

                    {/* Bed capacity bar */}
                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                        <span>
                          {isOpen
                            ? `${room.availableBeds} of ${room.totalBeds} beds available`
                            : `All ${room.totalBeds} beds occupied`}
                        </span>
                        <span className="font-mono-num text-[11px] text-slate-400">
                          {occupancyPct}% filled
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className={`h-full rounded-full transition-all ${
                            isOpen ? "bg-[#0B1F3A]" : "bg-slate-400"
                          }`}
                          style={{ width: `${occupancyPct}%` }}
                        />
                      </div>
                    </div>

                    {room.highlights && (
                      <p className="mt-3 text-xs leading-relaxed text-slate-600">
                        {room.highlights}
                      </p>
                    )}
                  </CardContent>

                  <div className="border-t border-slate-100 px-5 py-3.5">
                    <a
                      href={roomWhatsApp(room)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
                        isOpen
                          ? "bg-[#0B1F3A] text-white hover:bg-[#14325B]"
                          : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>{isOpen ? "Book Visit on WhatsApp" : "Ask Next Opening Date"}</span>
                    </a>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* AMENITIES & LOCATION DETAILS */}
        <section className="mt-10 grid gap-5 md:grid-cols-12">
          <Card className="border-[#DBE3EE] bg-white md:col-span-7">
            <CardContent className="p-6">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#D90429]" />
                <h2 className="font-display text-2xl font-extrabold tracking-tight text-[#0B1F3A]">
                  Facilities Included
                </h2>
              </div>
              <p className="mt-1 text-sm text-slate-600">
                Built for Chandigarh University students looking for a clean, quiet, parent-approved
                stay in Modern Valley.
              </p>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {settings.amenities.map((amenity) => (
                  <div
                    key={amenity}
                    className="flex items-center gap-2.5 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-[#0B1F3A]"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{amenity}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="border-[#DBE3EE] bg-white md:col-span-5">
            <CardContent className="flex h-full flex-col justify-between p-6">
              <div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-[#D90429]" />
                  <h2 className="font-display text-2xl font-extrabold tracking-tight text-[#0B1F3A]">
                    Visit House No. 78
                  </h2>
                </div>
                <p className="mt-2 text-sm font-semibold text-[#0B1F3A]">{settings.address}</p>
                {settings.landmark && (
                  <p className="mt-1 text-sm text-slate-600">{settings.landmark}</p>
                )}

                <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-3.5 border border-slate-200/80">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Direct Owner Contact (No Brokerage)
                  </p>
                  <div className="flex flex-col gap-1.5">
                    <a
                      href={`tel:${settings.phonePrimary}`}
                      className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-sm font-bold text-[#0B1F3A] border border-slate-200 hover:border-[#0B1F3A]"
                    >
                      <span className="font-mono-num">
                        {formatIndianPhone(settings.phonePrimary)}
                      </span>
                      <span className="text-xs font-semibold text-[#D90429]">Call →</span>
                    </a>
                    <a
                      href={`tel:${settings.phoneSecondary}`}
                      className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-sm font-bold text-[#0B1F3A] border border-slate-200 hover:border-[#0B1F3A]"
                    >
                      <span className="font-mono-num">
                        {formatIndianPhone(settings.phoneSecondary)}
                      </span>
                      <span className="text-xs font-semibold text-[#D90429]">Call →</span>
                    </a>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-2">
                <a
                  href={settings.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B1F3A] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#14325B]"
                >
                  <ExternalLink className="h-4 w-4" />
                  <span>Open in Google Maps</span>
                </a>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* OWNER TOOLS STRIP */}
        <section className="mt-8 rounded-2xl border border-[#DBE3EE] bg-white p-5 sm:flex sm:items-center sm:justify-between sm:gap-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#D90429]">
              For Property Owner
            </p>
            <h3 className="mt-0.5 text-base font-bold text-[#0B1F3A]">
              Need the print-ready Flex Sign Board PDF or want to update beds?
            </h3>
            <p className="mt-0.5 text-xs text-slate-600">
              Download the 1:1 vector PDF with this website&apos;s permanent QR code, or sign in at
              /admin to update live availability anytime.
            </p>
          </div>
          <div className="mt-4 flex flex-wrap gap-2 sm:mt-0 sm:shrink-0">
            <Link
              href="/board"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFD400] px-4 py-2 text-xs font-extrabold text-[#0B1F3A] hover:bg-[#f5cb00]"
            >
              <FileDown className="h-4 w-4" />
              <span>Flex Board PDF</span>
            </Link>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DBE3EE] bg-slate-50 px-4 py-2 text-xs font-bold text-[#0B1F3A] hover:bg-slate-100"
            >
              <span>Owner /admin</span>
            </Link>
          </div>
        </section>
      </main>

      {/* STICKY MOBILE CALL/WHATSAPP BAR */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#DBE3EE] bg-white/95 px-3 py-2.5 shadow-lg backdrop-blur-md sm:hidden">
        <div className="mx-auto grid max-w-md grid-cols-3 gap-2">
          <a
            href={`tel:${settings.phonePrimary}`}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-[#0B1F3A] py-2.5 text-xs font-bold text-white"
          >
            <Phone className="h-3.5 w-3.5 text-[#FFD400]" />
            <span>Call 1</span>
          </a>
          <a
            href={`tel:${settings.phoneSecondary}`}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-[#0B1F3A] bg-white py-2.5 text-xs font-bold text-[#0B1F3A]"
          >
            <Phone className="h-3.5 w-3.5 text-[#D90429]" />
            <span>Call 2</span>
          </a>
          <a
            href={generalWhatsApp}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-1.5 rounded-xl bg-[#16A34A] py-2.5 text-xs font-bold text-white"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  );
}
