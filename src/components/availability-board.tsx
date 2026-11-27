"use client";

import { useState } from "react";
import {
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  MessageCircle,
  Phone,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import {
  buildWhatsAppUrl,
  formatIndianPhone,
  formatRentRange,
  type AvailabilityPayload,
  type OverallStatus,
} from "@/lib/types";

interface AvailabilityBoardProps {
  initialData: AvailabilityPayload;
}

function getStatusMeta(status: OverallStatus, availableRooms: number) {
  if (status === "full" || availableRooms === 0) {
    return {
      label: "All Rooms Booked",
      dotClass: "bg-[#D90429]",
    };
  }
  if (status === "limited" || availableRooms <= 3) {
    return {
      label: `Only ${availableRooms} Room${availableRooms === 1 ? "" : "s"} Left`,
      dotClass: "bg-[#F59E0B] animate-pulse",
    };
  }
  return {
    label: `${availableRooms} Rooms Available Now`,
    dotClass: "bg-emerald-400 animate-pulse",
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
  const [refreshing, setRefreshing] = useState(false);

  const { settings, floors, photos, summary } = data;
  const statusMeta = getStatusMeta(settings.overallStatus, summary.availableRooms);
  const rentDisplay = formatRentRange(settings.rentMin, settings.rentMax);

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
    <div className="pb-24 sm:pb-12">
      {/* CLEAN ARCHITECTURAL HERO */}
      <section className="border-b border-[#DBE3EE] bg-[#0B1F3A] text-white">
        <div className="mx-auto max-w-4xl px-4 py-7 sm:px-6 sm:py-9">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-[#D90429] px-2.5 py-0.5 font-display text-base font-extrabold tracking-widest text-white uppercase">
                {settings.headline}
              </span>
              {settings.isNewlyBuilt && (
                <span className="rounded-md bg-[#FFD400] px-2.5 py-0.5 text-xs font-extrabold tracking-wide text-[#0B1F3A] uppercase">
                  Newly Built
                </span>
              )}
              <span className="rounded-md border border-white/20 bg-white/10 px-2.5 py-0.5 text-xs font-bold tracking-wide text-white uppercase">
                {settings.subtitle}
              </span>
            </div>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition-colors hover:bg-white/20 disabled:opacity-60"
            >
              <RefreshCw className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`} />
              <span>{refreshing ? "Updating..." : "Refresh"}</span>
            </button>
          </div>

          <div className="mt-5 grid gap-6 md:grid-cols-12 md:items-center">
            <div className="md:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold">
                <span className={`h-2 w-2 rounded-full ${statusMeta.dotClass}`} />
                <span>{statusMeta.label}</span>
              </div>

              <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                {settings.propertyName}
              </h1>

              <p className="mt-1.5 flex items-start gap-2 text-sm font-medium text-slate-200 sm:text-base">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#FFD400]" />
                <span>{settings.address}</span>
              </p>

              {settings.announcement && (
                <div className="mt-3.5 flex items-start gap-2 rounded-xl border border-[#FFD400]/35 bg-[#FFD400]/12 px-3 py-2 text-xs text-[#FFF6CC] sm:text-sm">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#FFD400]" />
                  <span>{settings.announcement}</span>
                </div>
              )}

              <div className="mt-5 flex flex-wrap gap-2">
                <a
                  href={`tel:${settings.phonePrimary}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#FFD400] px-4 py-2.5 text-sm font-extrabold text-[#0B1F3A] shadow-xs transition-transform hover:bg-[#f5cb00] active:scale-[0.98]"
                >
                  <Phone className="h-4 w-4" />
                  <span className="font-mono-num">{formatIndianPhone(settings.phonePrimary)}</span>
                </a>
                <a
                  href={`tel:${settings.phoneSecondary}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-white/20"
                >
                  <Phone className="h-4 w-4 text-[#FFD400]" />
                  <span className="font-mono-num">{formatIndianPhone(settings.phoneSecondary)}</span>
                </a>
                <a
                  href={whatsAppHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#16A34A] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#15803D]"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>

            {/* CLEAN AVAILABILITY & RENT CARD */}
            <div className="md:col-span-5">
              <div className="rounded-2xl bg-white p-4 text-[#0B1F3A] shadow-xl sm:p-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    Live Room Status
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                    <Clock className="h-3 w-3" />
                    {formatUpdatedTime(settings.updatedAt)}
                  </span>
                </div>

                <div className="mt-3.5 flex items-baseline justify-between gap-2">
                  <div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-display text-5xl font-extrabold leading-none text-[#0B1F3A] font-mono-num">
                        {summary.availableRooms}
                      </span>
                      <span className="text-sm font-bold text-slate-500">
                        / {summary.totalRooms} available
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-slate-500">
                      {summary.bookedRooms} already booked
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                      summary.availableRooms > 0
                        ? "bg-emerald-100 text-emerald-900"
                        : "bg-red-100 text-[#B91C1C]"
                    }`}
                  >
                    {summary.availableRooms > 0 ? "Open" : "Full"}
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2.5">
                  <span className="text-xs font-bold uppercase tracking-wide text-[#78350F]">
                    Monthly Rent
                  </span>
                  <span className="font-mono-num text-base font-extrabold text-[#0B1F3A]">
                    {rentDisplay}
                    <span className="text-xs font-semibold text-slate-500">/mo</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-4xl space-y-6 px-4 pt-6 sm:px-6">
        {/* FLOOR-BY-FLOOR AVAILABILITY */}
        <Card className="border-[#DBE3EE] bg-white">
          <CardContent className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-[#D90429]" />
                <h2 className="font-display text-2xl font-extrabold tracking-tight text-[#0B1F3A]">
                  Floor-Wise Availability
                </h2>
              </div>
              <span className="text-xs font-semibold text-slate-500">
                {summary.totalRooms} Rooms Total
              </span>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {floors.map((floor) => {
                const open = Math.max(0, floor.totalRooms - floor.bookedRooms);
                return (
                  <div
                    key={floor.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-extrabold text-[#0B1F3A]">{floor.name}</h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          open > 0
                            ? "bg-emerald-100 text-emerald-900"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {open > 0 ? `${open} of ${floor.totalRooms} Open` : "Full"}
                      </span>
                    </div>

                    {/* Visual room slots */}
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {Array.from({ length: floor.totalRooms }).map((_, idx) => {
                        const isBooked = idx < floor.bookedRooms;
                        return (
                          <span
                            key={`${floor.id}-slot-${idx}`}
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold ${
                              isBooked
                                ? "bg-slate-200 text-slate-500 line-through"
                                : "border border-emerald-200 bg-emerald-50 text-emerald-900"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                isBooked ? "bg-slate-400" : "bg-emerald-500"
                              }`}
                            />
                            {isBooked ? "Booked" : "Open"}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* FACILITIES + LOCATION */}
        <div className="grid gap-6 md:grid-cols-12">
          <Card className="border-[#DBE3EE] bg-white md:col-span-7">
            <CardContent className="p-5 sm:p-6">
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-[#0B1F3A]">
                Included Facilities
              </h2>
              <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {settings.amenities.map((amenity) => (
                  <div
                    key={amenity}
                    className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-[#0B1F3A]"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{amenity}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="border-[#DBE3EE] bg-white md:col-span-5">
            <CardContent className="flex h-full flex-col justify-between p-5 sm:p-6">
              <div>
                <h2 className="font-display text-2xl font-extrabold tracking-tight text-[#0B1F3A]">
                  Exact Location
                </h2>
                <p className="mt-2 text-sm font-semibold text-[#0B1F3A]">{settings.address}</p>
                {settings.landmark && (
                  <p className="mt-1 text-xs text-slate-500">{settings.landmark}</p>
                )}
              </div>

              <div className="mt-4 space-y-2">
                <a
                  href={settings.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B1F3A] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#14325B]"
                >
                  <ExternalLink className="h-4 w-4 text-[#FFD400]" />
                  <span>Open in Google Maps</span>
                </a>
                <a
                  href={whatsAppHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-600 bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-900 transition-colors hover:bg-emerald-100"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Schedule a Visit on WhatsApp</span>
                </a>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ROOM PHOTOS GALLERY — ONLY SHOWN ONCE OWNER UPLOADS PHOTOS */}
        {photos.length > 0 && (
          <Card className="border-[#DBE3EE] bg-white">
            <CardContent className="p-5 sm:p-6">
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-[#0B1F3A]">
                Room &amp; Building Photos
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                {photos.map((photo) => (
                  <figure
                    key={photo.id}
                    className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`/api/photos/${photo.id}`}
                      alt={photo.caption || "House No. 78 PG room photo"}
                      className="aspect-[4/3] w-full object-cover"
                      loading="lazy"
                    />
                    {photo.caption && (
                      <figcaption className="px-3 py-2 text-xs font-semibold text-slate-700">
                        {photo.caption}
                      </figcaption>
                    )}
                  </figure>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </main>

      {/* STICKY MOBILE CALL / WHATSAPP BAR */}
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
            href={whatsAppHref}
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
