"use client";

import { useState } from "react";
import {
  ArrowUpRight,
  Bath,
  BookOpen,
  Check,
  MapPin,
  MessageCircle,
  Phone,
  RefreshCw,
  Refrigerator,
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
  if (Number.isNaN(date.getTime())) return "Recently";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function getFacilityIcon(name: string) {
  const lower = name.toLowerCase();
  if (lower.includes("washroom") || lower.includes("bath")) return Bath;
  if (lower.includes("study") || lower.includes("table") || lower.includes("almirah"))
    return BookOpen;
  if (lower.includes("wi-fi") || lower.includes("wifi")) return Wifi;
  if (lower.includes("fridge") || lower.includes("refrigerator")) return Refrigerator;
  if (lower.includes("washing")) return WashingMachine;
  return Check;
}

function toCleanSubtitle(raw: string): string {
  if (raw.trim().toUpperCase() === "PG FOR BOYS / GIRLS") {
    return "PG for Boys & Girls";
  }
  return raw;
}

export function AvailabilityBoard({ initialData }: AvailabilityBoardProps) {
  const [data, setData] = useState<AvailabilityPayload>(initialData);
  const [refreshing, setRefreshing] = useState(false);

  const { settings, floors, photos, summary } = data;
  const rentDisplay = formatRentRange(settings.rentMin, settings.rentMax);

  // Stack floors top-to-bottom like a physical building elevation (Third -> Ground)
  const elevationFloors = [...floors].sort((a, b) => b.sortOrder - a.sortOrder);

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

  const isOpen = settings.overallStatus !== "full" && summary.availableRooms > 0;

  return (
    <main className="mx-auto w-full max-w-4xl px-4 pb-28 pt-8 sm:px-6 sm:pb-16 sm:pt-12">
      {/* 1. ARCHITECTURAL HEADER & CORE SPECS */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[#525B6B]">
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${
                isOpen ? "bg-[#0F5132]" : "bg-[#B91C1C]"
              }`}
            />
            <span>
              {settings.isNewlyBuilt ? "Newly Built · " : ""}
              {toCleanSubtitle(settings.subtitle)}
            </span>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#525B6B] transition-colors hover:text-[#111827] disabled:opacity-50"
          >
            <RefreshCw className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`} />
            <span>
              {refreshing ? "Refreshing…" : `Updated ${formatUpdatedTime(settings.updatedAt)}`}
            </span>
          </button>
        </div>

        <h1 className="mt-3 font-display text-3xl font-semibold tracking-[-0.03em] text-[#111827] sm:text-5xl">
          {settings.propertyName}
        </h1>
        <p className="mt-2 text-sm text-[#525B6B] sm:text-base">
          {settings.address}
        </p>

        {settings.announcement && (
          <div className="mt-4 border-l-2 border-[#0F5132] bg-[#F3F4F6]/80 py-2.5 pl-4 pr-3 text-sm text-[#111827]">
            {settings.announcement}
          </div>
        )}

        {/* SINGLE UNIFIED SPEC & CONTACT STRIP */}
        <div className="mt-7 grid divide-y divide-[#E5E7EB] overflow-hidden rounded-xl border border-[#E5E7EB] bg-white sm:grid-cols-12 sm:divide-x sm:divide-y-0">
          {/* Availability */}
          <div className="p-5 sm:col-span-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#6B7280]">
              Availability
            </p>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-display text-3xl font-semibold tracking-tight text-[#111827] tabular-nums">
                {summary.availableRooms}
              </span>
              <span className="text-sm text-[#6B7280] tabular-nums">
                of {summary.totalRooms} rooms open
              </span>
            </div>
            <p className="mt-1 text-xs text-[#6B7280]">
              {summary.bookedRooms === 0
                ? "All rooms currently open"
                : `${summary.bookedRooms} booked · Ready to move in`}
            </p>
          </div>

          {/* Rent */}
          <div className="p-5 sm:col-span-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#6B7280]">
              Monthly Rent
            </p>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="font-display text-2xl font-semibold tracking-tight text-[#111827] tabular-nums sm:text-[26px]">
                {rentDisplay}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#6B7280]">
              Fixed monthly tariff · Per room
            </p>
          </div>

          {/* Direct Contact */}
          <div className="flex flex-col justify-between gap-2.5 p-5 sm:col-span-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#6B7280]">
              Direct Owner Contact
            </p>
            <div className="space-y-1.5">
              <a
                href={`tel:${settings.phonePrimary}`}
                className="flex items-center justify-between text-sm font-semibold text-[#111827] transition-colors hover:text-[#0F5132]"
              >
                <span className="tabular-nums tracking-tight">
                  {formatIndianPhone(settings.phonePrimary)}
                </span>
                <span className="text-xs font-medium text-[#6B7280]">Call</span>
              </a>
              <a
                href={`tel:${settings.phoneSecondary}`}
                className="flex items-center justify-between text-sm font-medium text-[#374151] transition-colors hover:text-[#0F5132]"
              >
                <span className="tabular-nums tracking-tight">
                  {formatIndianPhone(settings.phoneSecondary)}
                </span>
                <span className="text-xs font-medium text-[#6B7280]">Call</span>
              </a>
            </div>
            <a
              href={whatsAppHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0F5132] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0B3D26]"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>Message on WhatsApp</span>
            </a>
          </div>
        </div>
      </section>

      {/* 2. SIGNATURE: 4-STOREY BUILDING ELEVATION FLOOR PLAN */}
      <section className="mt-12">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-semibold tracking-tight text-[#111827]">
              Building Floor Plan
            </h2>
            <p className="mt-0.5 text-xs text-[#6B7280]">
              Top floor down to ground · Live room status across all {floors.length} floors
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-[#525B6B]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[2px] border border-[#0F5132]/40 bg-[#ECFDF5]" />
              Available
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="hatch-occupied h-2.5 w-2.5 rounded-[2px] border border-[#D1D5DB]" />
              Booked
            </span>
          </div>
        </div>

        {/* Architectural Building Cross-Section */}
        <div className="mt-4 overflow-hidden rounded-xl border border-[#E5E7EB] bg-white">
          {/* Subtle roof cap line */}
          <div className="h-1 w-full bg-[#111827]" />

          <div className="divide-y divide-[#E5E7EB]">
            {elevationFloors.map((floor) => {
              const openCount = Math.max(0, floor.totalRooms - floor.bookedRooms);
              return (
                <div
                  key={floor.id}
                  className="grid items-center gap-3 px-4 py-4 sm:grid-cols-12 sm:gap-4 sm:px-5"
                >
                  {/* Floor label */}
                  <div className="flex items-baseline justify-between sm:col-span-3 sm:block">
                    <h3 className="text-sm font-semibold text-[#111827]">
                      {floor.name}
                    </h3>
                    <p className="text-xs text-[#6B7280] tabular-nums sm:mt-0.5">
                      {openCount} of {floor.totalRooms} open
                    </p>
                  </div>

                  {/* Proportional 4-column room grid so 2-room top floor reads as a real terrace storey */}
                  <div className="grid grid-cols-2 gap-2 sm:col-span-9 sm:grid-cols-4">
                    {Array.from({ length: floor.totalRooms }).map((_, idx) => {
                      const isBooked = idx < floor.bookedRooms;
                      return (
                        <div
                          key={`${floor.id}-room-${idx}`}
                          className={`flex items-center justify-between rounded-md border px-3 py-2.5 text-xs ${
                            isBooked
                              ? "hatch-occupied border-[#E5E7EB] text-[#9CA3AF]"
                              : "border-[#D1FAE5] bg-[#F7FDF9] text-[#111827]"
                          }`}
                        >
                          <span className="inline-flex items-center gap-1.5 font-medium tabular-nums">
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                isBooked ? "bg-[#D1D5DB]" : "bg-[#0F5132]"
                              }`}
                            />
                            Room {idx + 1}
                          </span>
                          <span
                            className={`text-[11px] font-medium ${
                              isBooked ? "text-[#9CA3AF]" : "text-[#0F5132]"
                            }`}
                          >
                            {isBooked ? "Booked" : "Open"}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. FACILITIES & LOCATION — CLEAN TWO-COLUMN EDITORIAL SPLIT */}
      <section className="mt-12 grid gap-10 border-t border-[#E5E7EB] pt-10 md:grid-cols-12">
        <div className="md:col-span-7">
          <h2 className="font-display text-xl font-semibold tracking-tight text-[#111827]">
            Included in Every Room
          </h2>
          <p className="mt-1 text-xs text-[#6B7280]">
            Standard amenities provided across all four floors
          </p>

          <ul className="mt-5 divide-y divide-[#E5E7EB] border-y border-[#E5E7EB]">
            {settings.amenities.map((amenity) => {
              const Icon = getFacilityIcon(amenity);
              return (
                <li
                  key={amenity}
                  className="flex items-center gap-3 py-3 text-sm font-medium text-[#111827]"
                >
                  <Icon className="h-4 w-4 shrink-0 text-[#525B6B]" />
                  <span>{amenity}</span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="flex flex-col justify-between md:col-span-5">
          <div>
            <h2 className="font-display text-xl font-semibold tracking-tight text-[#111827]">
              Location
            </h2>
            <p className="mt-1 text-xs text-[#6B7280]">
              Exact pin for visiting in person
            </p>

            <div className="mt-5 rounded-xl border border-[#E5E7EB] bg-white p-5">
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#111827]" />
                <div>
                  <p className="text-sm font-medium leading-relaxed text-[#111827]">
                    {settings.address}
                  </p>
                  {settings.landmark && (
                    <p className="mt-1 text-xs text-[#6B7280]">{settings.landmark}</p>
                  )}
                </div>
              </div>

              <a
                href={settings.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#111827] bg-[#111827] px-4 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#1F2937]"
              >
                <span>Open in Google Maps</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 4. ROOM PHOTOS GALLERY — SHOWN AUTOMATICALLY ONCE OWNER UPLOADS PHOTOS */}
      {photos.length > 0 && (
        <section className="mt-12 border-t border-[#E5E7EB] pt-10">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-xl font-semibold tracking-tight text-[#111827]">
              Photos
            </h2>
            <span className="text-xs text-[#6B7280] font-mono-num">
              {photos.length} {photos.length === 1 ? "image" : "images"}
            </span>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
            {photos.map((photo) => (
              <figure
                key={photo.id}
                className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/photos/${photo.id}`}
                  alt={photo.caption || "House No. 78 PG room"}
                  className="aspect-[4/3] w-full object-cover"
                  loading="lazy"
                />
                {photo.caption && (
                  <figcaption className="px-3 py-2 text-xs text-[#525B6B]">
                    {photo.caption}
                  </figcaption>
                )}
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* MINIMAL MOBILE STICKY ACTION BAR */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E5E7EB] bg-white/95 px-4 py-2.5 backdrop-blur-md sm:hidden">
        <div className="mx-auto grid max-w-md grid-cols-2 gap-2.5">
          <a
            href={`tel:${settings.phonePrimary}`}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#D1D5DB] bg-white py-2.5 text-xs font-semibold text-[#111827]"
          >
            <Phone className="h-3.5 w-3.5" />
            <span>Call Owner</span>
          </a>
          <a
            href={whatsAppHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F5132] py-2.5 text-xs font-semibold text-white"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>WhatsApp</span>
          </a>
        </div>
      </div>
    </main>
  );
}
