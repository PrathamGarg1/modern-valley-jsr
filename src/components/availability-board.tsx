"use client";

import { useState } from "react";
import {
  ArrowUpRight,
  Bath,
  BookOpen,
  Building2,
  Check,
  Clock,
  MapPin,
  MessageCircle,
  Phone,
  RefreshCw,
  Refrigerator,
  ShieldCheck,
  WashingMachine,
  Wifi,
} from "lucide-react";
import {
  buildWhatsAppUrl,
  formatIndianPhone,
  formatRentRange,
  type AvailabilityPayload,
} from "@/lib/types";

interface AvailabilityBoardProps {
  initialData: AvailabilityPayload;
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

function toCleanSubtitle(raw: string): string {
  if (raw.trim().toUpperCase() === "PG FOR BOYS / GIRLS") {
    return "PG for Boys & Girls";
  }
  return raw;
}

function getFloorCode(floorId: string, name: string): string {
  if (floorId === "ground" || name.toLowerCase().includes("ground")) return "GF";
  if (floorId === "first" || name.toLowerCase().includes("first")) return "1F";
  if (floorId === "second" || name.toLowerCase().includes("second")) return "2F";
  if (floorId === "third" || name.toLowerCase().includes("third")) return "3F";
  return name.slice(0, 2).toUpperCase();
}

function getFacilityMeta(name: string) {
  const lower = name.toLowerCase();
  if (lower.includes("washroom") || lower.includes("bath")) {
    return { Icon: Bath, note: "Private washroom in every room" };
  }
  if (lower.includes("study") || lower.includes("table") || lower.includes("almirah")) {
    return { Icon: BookOpen, note: "Dedicated desk & personal wardrobe" };
  }
  if (lower.includes("wi-fi") || lower.includes("wifi")) {
    return { Icon: Wifi, note: "High-speed broadband across all floors" };
  }
  if (lower.includes("fridge") || lower.includes("refrigerator")) {
    return { Icon: Refrigerator, note: "Shared refrigerator access" };
  }
  if (lower.includes("washing")) {
    return { Icon: WashingMachine, note: "Automatic washing machine facility" };
  }
  return { Icon: Check, note: "Included with your stay" };
}

export function AvailabilityBoard({ initialData }: AvailabilityBoardProps) {
  const [data, setData] = useState<AvailabilityPayload>(initialData);
  const [refreshing, setRefreshing] = useState(false);

  const { settings, floors, photos, summary } = data;
  const rentDisplay = formatRentRange(settings.rentMin, settings.rentMax);

  // Stack floors top-to-bottom like a real 4-storey house elevation (Third -> Ground)
  const elevationFloors = [...floors].sort((a, b) => b.sortOrder - a.sortOrder);
  const openPercent =
    summary.totalRooms > 0
      ? Math.round((summary.availableRooms / summary.totalRooms) * 100)
      : 0;
  const isOpen = settings.overallStatus !== "full" && summary.availableRooms > 0;

  async function handleRefresh() {
    setRefreshing(true);
    try {
      const res = await fetch("/api/availability", { cache: "no-store" });
      if (res.ok) {
        const fresh = (await res.json()) as AvailabilityPayload;
        setData(fresh);
      }
    } finally {
      setRefreshing(false);
    }
  }

  const whatsAppHref = buildWhatsAppUrl(
    settings.phonePrimary,
    `Hi, I checked availability for ${settings.propertyName} (${settings.address}). Rent ${rentDisplay}/mo. I'd like to visit and see an available room.`,
  );

  return (
    <div className="flex flex-1 flex-col">
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-8 px-4 pb-24 pt-6 sm:px-6 sm:pb-14 sm:pt-8">
        {/* 1. BRANDED RESIDENCE HERO CARD */}
        <section className="hero-blueprint overflow-hidden rounded-2xl text-white shadow-[0_14px_38px_-16px_rgba(15,30,54,0.45)] ring-1 ring-[#0F1E36]/10">
          <div className="p-6 sm:p-8 lg:p-10">
            {/* Top row: subtle brand identity line + live sync */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-5">
              <div className="flex items-center gap-2.5 text-xs font-semibold tracking-[0.12em] text-[#F3D08B] uppercase">
                <span
                  className={`h-2 w-2 rounded-full ${
                    isOpen ? "bg-[#34D399]" : "bg-[#F87171]"
                  }`}
                />
                <span>
                  {settings.isNewlyBuilt ? "Newly Built Residence · " : ""}
                  {toCleanSubtitle(settings.subtitle)}
                </span>
              </div>

              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/6 px-2.5 py-1 text-xs font-medium text-slate-300 transition-colors hover:bg-white/12 hover:text-white disabled:opacity-50"
              >
                <RefreshCw className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`} />
                <span>
                  {refreshing ? "Updating…" : `Live · ${formatUpdatedTime(settings.updatedAt)}`}
                </span>
              </button>
            </div>

            <div className="mt-6 grid gap-8 lg:grid-cols-12 lg:items-center">
              {/* Left: Property identity & direct contact */}
              <div className="lg:col-span-7">
                <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
                  {settings.propertyName}
                </h1>
                <p className="mt-2.5 flex items-start gap-2 text-sm text-slate-300 sm:text-base">
                  <MapPin className="mt-1 h-4 w-4 shrink-0 text-[#F3D08B]" />
                  <span>{settings.address}</span>
                </p>

                {settings.announcement && (
                  <div className="mt-4 rounded-xl border border-[#F3D08B]/30 bg-[#F3D08B]/10 px-4 py-2.5 text-xs font-medium text-[#FDF2D8] sm:text-sm">
                    {settings.announcement}
                  </div>
                )}

                {/* Clean 3-point highlights bar */}
                <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5 text-[#F3D08B]" />
                    4 Floors · {summary.totalRooms} Independent Rooms
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#F3D08B]" />
                    Direct Owner Dealing · Zero Brokerage
                  </span>
                </div>

                {/* Cohesive CTA buttons */}
                <div className="mt-7 flex flex-wrap gap-2.5">
                  <a
                    href={`tel:${settings.phonePrimary}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#F3D08B] px-4 py-2.5 text-sm font-bold text-[#0F1E36] shadow-sm transition-colors hover:bg-[#E7BD6D]"
                  >
                    <Phone className="h-4 w-4" />
                    <span className="tabular-nums">{formatIndianPhone(settings.phonePrimary)}</span>
                  </a>
                  <a
                    href={`tel:${settings.phoneSecondary}`}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/8 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/15"
                  >
                    <Phone className="h-4 w-4 text-[#F3D08B]" />
                    <span className="tabular-nums">
                      {formatIndianPhone(settings.phoneSecondary)}
                    </span>
                  </a>
                  <a
                    href={whatsAppHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#157347] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#12623D]"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>

              {/* Right: Elevated Availability & Rent Summary */}
              <div className="lg:col-span-5">
                <div className="rounded-xl border border-white/12 bg-white/97 p-5 text-[#0F1E36] shadow-lg sm:p-6">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#5A677A]">
                      Live Availability
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                        isOpen ? "text-[#157347]" : "text-[#B91C1C]"
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          isOpen ? "bg-[#157347]" : "bg-[#B91C1C]"
                        }`}
                      />
                      {isOpen ? "Rooms Open" : "Currently Full"}
                    </span>
                  </div>

                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="font-display text-5xl font-extrabold leading-none tracking-tight text-[#0F1E36] tabular-nums">
                      {summary.availableRooms}
                    </span>
                    <span className="text-sm font-semibold text-[#5A677A] tabular-nums">
                      of {summary.totalRooms} rooms available
                    </span>
                  </div>

                  {/* Clean availability bar */}
                  <div className="mt-4">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#ECE8DF]">
                      <div
                        className="h-full rounded-full bg-[#157347] transition-all"
                        style={{ width: `${openPercent}%` }}
                      />
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs text-[#5A677A]">
                      <span>{summary.bookedRooms} already booked</span>
                      <span className="font-semibold text-[#0F1E36]">Ready to move in</span>
                    </div>
                  </div>

                  {/* Separated Fixed Monthly Rent Box */}
                  <div className="mt-5 rounded-xl border border-[#E5D7BC] bg-[#FAF6EE] p-4">
                    <p className="text-[11px] font-bold uppercase tracking-[0.09em] text-[#8B6220]">
                      Fixed Monthly Rent
                    </p>
                    <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                      <span className="whitespace-nowrap font-display text-xl font-extrabold tracking-tight text-[#0F1E36] tabular-nums sm:text-2xl">
                        {rentDisplay}
                      </span>
                      <span className="whitespace-nowrap text-xs font-semibold text-[#5A677A]">
                        / month
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. SIGNATURE: 4-STOREY BUILDING FLOOR PLAN */}
        <section className="overflow-hidden rounded-2xl border border-[#E3DFD6] bg-white shadow-[0_1px_3px_rgba(15,30,54,0.04),0_10px_28px_-16px_rgba(15,30,54,0.1)]">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#ECE8DF] bg-[#FAF9F6] px-5 py-4 sm:px-6 sm:py-5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#8B6220]">
                Floor-Wise Breakdown
              </p>
              <h2 className="mt-0.5 font-display text-xl font-bold tracking-tight text-[#0F1E36] sm:text-2xl">
                Building Floor Plan
              </h2>
            </div>

            <div className="flex items-center gap-4 text-xs font-medium text-[#526074]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded border border-[#157347]/40 bg-[#ECFDF5]" />
                Available
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="hatch-occupied h-3 w-3 rounded border border-[#D5CFC3]" />
                Booked
              </span>
            </div>
          </div>

          <div className="divide-y divide-[#ECE8DF]">
            {elevationFloors.map((floor) => {
              const openCount = Math.max(0, floor.totalRooms - floor.bookedRooms);
              const floorCode = getFloorCode(floor.id, floor.name);
              const floorInquiryHref = buildWhatsAppUrl(
                settings.phonePrimary,
                `Hi, I saw ${openCount} open room${openCount === 1 ? "" : "s"} on the ${floor.name} at ${settings.propertyName} (${rentDisplay}/mo). Can I visit to see it?`,
              );

              return (
                <div
                  key={floor.id}
                  className="grid items-center gap-3 px-5 py-4 sm:grid-cols-12 sm:gap-4 sm:px-6 sm:py-5"
                >
                  {/* Floor badge & count */}
                  <div className="flex items-center justify-between gap-3 sm:col-span-4 lg:col-span-3 sm:justify-start">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0F1E36] font-display text-xs font-bold tracking-wide text-[#F3D08B]">
                        {floorCode}
                      </span>
                      <div>
                        <h3 className="text-sm font-bold text-[#0F1E36]">{floor.name}</h3>
                        <p className="text-xs text-[#5A677A] tabular-nums">
                          {openCount} of {floor.totalRooms} open
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Proportional 4-column room cells */}
                  <div className="grid grid-cols-2 gap-2.5 sm:col-span-8 lg:col-span-9 sm:grid-cols-4">
                    {Array.from({ length: floor.totalRooms }).map((_, idx) => {
                      const isBooked = idx < floor.bookedRooms;
                      if (isBooked) {
                        return (
                          <div
                            key={`${floor.id}-room-${idx}`}
                            className="hatch-occupied flex items-center justify-between rounded-lg border border-[#E3DFD6] px-3 py-2.5 text-xs text-[#8A94A3]"
                          >
                            <span className="font-semibold tabular-nums">Room {idx + 1}</span>
                            <span className="text-[11px] font-medium">Booked</span>
                          </div>
                        );
                      }

                      return (
                        <a
                          key={`${floor.id}-room-${idx}`}
                          href={floorInquiryHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`Inquire about ${floor.name} Room ${idx + 1} on WhatsApp`}
                          className="group flex items-center justify-between rounded-lg border border-[#B7E4CC] bg-[#F3FBF7] px-3 py-2.5 text-xs text-[#0F1E36] transition-all hover:border-[#157347] hover:bg-[#E7F7EE] hover:shadow-xs"
                        >
                          <span className="inline-flex items-center gap-1.5 font-semibold tabular-nums">
                            <span className="h-2 w-2 rounded-full bg-[#157347]" />
                            Room {idx + 1}
                          </span>
                          <span className="text-[11px] font-bold text-[#157347] group-hover:underline">
                            Open
                          </span>
                        </a>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 3. INCLUDED FACILITIES + EXACT LOCATION */}
        <section className="grid gap-6 lg:grid-cols-12">
          {/* Facilities */}
          <div className="rounded-2xl border border-[#E3DFD6] bg-white p-5 shadow-[0_1px_3px_rgba(15,30,54,0.04),0_10px_28px_-16px_rgba(15,30,54,0.1)] sm:p-6 lg:col-span-7">
            <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#8B6220]">
              Amenities
            </p>
            <h2 className="mt-0.5 font-display text-xl font-bold tracking-tight text-[#0F1E36] sm:text-2xl">
              Included Facilities
            </h2>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {settings.amenities.map((amenity, index) => {
                const { Icon, note } = getFacilityMeta(amenity);
                const isLastOdd =
                  settings.amenities.length % 2 === 1 &&
                  index === settings.amenities.length - 1;
                return (
                  <div
                    key={amenity}
                    className={`flex items-start gap-3 rounded-xl border border-[#ECE8DF] bg-[#FAF9F6] p-3.5 ${
                      isLastOdd ? "sm:col-span-2" : ""
                    }`}
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0F1E36] text-[#F3D08B]">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#0F1E36]">{amenity}</p>
                      <p className="mt-0.5 text-xs text-[#5A677A]">{note}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Location & Visit */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#E3DFD6] bg-white p-5 shadow-[0_1px_3px_rgba(15,30,54,0.04),0_10px_28px_-16px_rgba(15,30,54,0.1)] sm:p-6 lg:col-span-5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#8B6220]">
                Visit In Person
              </p>
              <h2 className="mt-0.5 font-display text-xl font-bold tracking-tight text-[#0F1E36] sm:text-2xl">
                Location &amp; Contact
              </h2>

              <div className="mt-5 rounded-xl border border-[#ECE8DF] bg-[#FAF9F6] p-4">
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C68A2E]" />
                  <div>
                    <p className="text-sm font-bold leading-snug text-[#0F1E36]">
                      {settings.address}
                    </p>
                    {settings.landmark && (
                      <p className="mt-1 text-xs text-[#5A677A]">{settings.landmark}</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-4 divide-y divide-[#ECE8DF] rounded-xl border border-[#ECE8DF] bg-white px-4">
                <a
                  href={`tel:${settings.phonePrimary}`}
                  className="flex items-center justify-between py-3 text-sm font-bold text-[#0F1E36] transition-colors hover:text-[#157347]"
                >
                  <span className="inline-flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-[#C68A2E]" />
                    <span className="tabular-nums">
                      {formatIndianPhone(settings.phonePrimary)}
                    </span>
                  </span>
                  <span className="text-xs font-semibold text-[#5A677A]">Primary</span>
                </a>
                <a
                  href={`tel:${settings.phoneSecondary}`}
                  className="flex items-center justify-between py-3 text-sm font-semibold text-[#0F1E36] transition-colors hover:text-[#157347]"
                >
                  <span className="inline-flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-[#5A677A]" />
                    <span className="tabular-nums">
                      {formatIndianPhone(settings.phoneSecondary)}
                    </span>
                  </span>
                  <span className="text-xs font-medium text-[#5A677A]">Alternate</span>
                </a>
              </div>
            </div>

            <div className="mt-5 space-y-2.5">
              <a
                href={settings.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F1E36] px-4 py-3 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#193054]"
              >
                <span>Open Exact Pin in Google Maps</span>
                <ArrowUpRight className="h-4 w-4 text-[#F3D08B]" />
              </a>
              <a
                href={whatsAppHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#157347]/30 bg-[#F3FBF7] px-4 py-2.5 text-sm font-bold text-[#157347] transition-colors hover:bg-[#E7F7EE]"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Schedule a Visit on WhatsApp</span>
              </a>
            </div>
          </div>
        </section>

        {/* 4. ROOM PHOTOS GALLERY — APPEARS AUTOMATICALLY ONCE OWNER UPLOADS PHOTOS */}
        {photos.length > 0 && (
          <section className="rounded-2xl border border-[#E3DFD6] bg-white p-5 shadow-[0_1px_3px_rgba(15,30,54,0.04),0_10px_28px_-16px_rgba(15,30,54,0.1)] sm:p-6">
            <div className="flex items-end justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#8B6220]">
                  Gallery
                </p>
                <h2 className="mt-0.5 font-display text-xl font-bold tracking-tight text-[#0F1E36] sm:text-2xl">
                  Room &amp; Building Photos
                </h2>
              </div>
              <span className="text-xs font-medium text-[#5A677A] tabular-nums">
                {photos.length} {photos.length === 1 ? "photo" : "photos"}
              </span>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
              {photos.map((photo) => (
                <figure
                  key={photo.id}
                  className="overflow-hidden rounded-xl border border-[#E3DFD6] bg-[#FAF9F6]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/photos/${photo.id}`}
                    alt={photo.caption || "House No. 78 PG room"}
                    className="aspect-[4/3] w-full object-cover"
                    loading="lazy"
                  />
                  {photo.caption && (
                    <figcaption className="px-3.5 py-2.5 text-xs font-semibold text-[#0F1E36]">
                      {photo.caption}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* CLEAN BRAND FOOTER */}
      <footer className="hidden border-t border-[#E3DFD6] bg-white sm:block">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-5 text-xs text-[#5A677A]">
          <div className="flex items-center gap-2.5">
            <span className="font-display font-bold text-[#0F1E36]">{settings.propertyName}</span>
            <span>·</span>
            <span>{settings.address}</span>
          </div>
          <div className="flex items-center gap-1.5 text-[#5A677A]">
            <Clock className="h-3.5 w-3.5 text-[#C68A2E]" />
            <span>Availability updated {formatUpdatedTime(settings.updatedAt)}</span>
          </div>
        </div>
      </footer>

      {/* STICKY MOBILE ACTION BAR */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E3DFD6] bg-white/95 px-4 py-2.5 shadow-[0_-4px_20px_rgba(15,30,54,0.08)] backdrop-blur-md sm:hidden">
        <div className="mx-auto grid max-w-md grid-cols-2 gap-2.5">
          <a
            href={`tel:${settings.phonePrimary}`}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F1E36] py-2.5 text-xs font-bold text-white"
          >
            <Phone className="h-3.5 w-3.5 text-[#F3D08B]" />
            <span>Call Owner</span>
          </a>
          <a
            href={whatsAppHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#157347] py-2.5 text-xs font-bold text-white"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  );
}
