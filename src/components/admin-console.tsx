"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  FileDown,
  ImagePlus,
  KeyRound,
  LogOut,
  Minus,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  formatRentRange,
  type AvailabilityPayload,
  type OverallStatus,
  type PgFloor,
} from "@/lib/types";

interface SessionResponse {
  authenticated: boolean;
  passwordConfigured: boolean;
  databasePersistent?: boolean;
  isProductionServerless?: boolean;
  data?: AvailabilityPayload;
}

export function AdminConsole() {
  const [loadingSession, setLoadingSession] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [passwordConfigured, setPasswordConfigured] = useState(true);
  const [databasePersistent, setDatabasePersistent] = useState(true);
  const [isProductionServerless, setIsProductionServerless] = useState(false);
  const [data, setData] = useState<AvailabilityPayload | null>(null);

  // Login form
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginPending, setLoginPending] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Feedback & busy states
  const [feedback, setFeedback] = useState<{ type: "ok" | "error"; text: string } | null>(null);
  const [busyFloorId, setBusyFloorId] = useState<string | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);

  // Photo upload states
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [photoCaption, setPhotoCaption] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [deletingPhotoId, setDeletingPhotoId] = useState<string | null>(null);

  // Settings form
  const [overallStatus, setOverallStatus] = useState<OverallStatus>("available");
  const [announcement, setAnnouncement] = useState("");
  const [rentMin, setRentMin] = useState("9000");
  const [rentMax, setRentMax] = useState("10000");
  const [headline, setHeadline] = useState("TO-LET");
  const [propertyName, setPropertyName] = useState("House No. 78 PG");
  const [subtitle, setSubtitle] = useState("PG FOR BOYS / GIRLS");
  const [isNewlyBuilt, setIsNewlyBuilt] = useState(true);
  const [address, setAddress] = useState("");
  const [landmark, setLandmark] = useState("");
  const [mapsUrl, setMapsUrl] = useState("");
  const [phonePrimary, setPhonePrimary] = useState("");
  const [phoneSecondary, setPhoneSecondary] = useState("");
  const [amenities, setAmenities] = useState<string[]>([]);
  const [newAmenity, setNewAmenity] = useState("");

  function hydrate(payload: AvailabilityPayload) {
    setData(payload);
    setOverallStatus(payload.settings.overallStatus);
    setAnnouncement(payload.settings.announcement);
    setRentMin(String(payload.settings.rentMin));
    setRentMax(String(payload.settings.rentMax));
    setHeadline(payload.settings.headline);
    setPropertyName(payload.settings.propertyName);
    setSubtitle(payload.settings.subtitle);
    setIsNewlyBuilt(payload.settings.isNewlyBuilt);
    setAddress(payload.settings.address);
    setLandmark(payload.settings.landmark);
    setMapsUrl(payload.settings.mapsUrl);
    setPhonePrimary(payload.settings.phonePrimary);
    setPhoneSecondary(payload.settings.phoneSecondary);
    setAmenities(payload.settings.amenities);
  }

  function showToast(type: "ok" | "error", text: string) {
    setFeedback({ type, text });
  }

  useEffect(() => {
    fetch("/api/admin/session", { cache: "no-store" })
      .then((res) => res.json() as Promise<SessionResponse>)
      .then((session) => {
        setPasswordConfigured(Boolean(session.passwordConfigured));
        setDatabasePersistent(session.databasePersistent ?? true);
        setIsProductionServerless(Boolean(session.isProductionServerless));
        setAuthenticated(Boolean(session.authenticated));
        if (session.authenticated && session.data) {
          hydrate(session.data);
        }
      })
      .catch(() => {
        setLoginError("Could not reach the server. Refresh and try again.");
      })
      .finally(() => setLoadingSession(false));
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError(null);
    setLoginPending(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "fetch",
        },
        body: JSON.stringify({ password }),
      });
      const json = (await res.json()) as {
        authenticated?: boolean;
        data?: AvailabilityPayload;
        error?: string;
      };
      if (!res.ok || !json.authenticated || !json.data) {
        setLoginError(json.error ?? "Unable to sign in.");
        return;
      }
      setPassword("");
      setAuthenticated(true);
      hydrate(json.data);
    } catch {
      setLoginError("Network error while signing in.");
    } finally {
      setLoginPending(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", {
      method: "POST",
      headers: { "X-Requested-With": "fetch" },
    }).catch(() => {});
    setAuthenticated(false);
    setData(null);
    setFeedback(null);
  }

  async function saveSettingsPatch(patch: Record<string, unknown>, okMessage: string) {
    setSavingSettings(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "fetch",
        },
        body: JSON.stringify(patch),
      });
      const json = (await res.json()) as AvailabilityPayload & { error?: string };
      if (!res.ok) {
        if (res.status === 401) {
          setAuthenticated(false);
          return;
        }
        showToast("error", json.error ?? "Failed to save changes.");
        return;
      }
      hydrate(json);
      showToast("ok", okMessage);
    } catch {
      showToast("error", "Network error while saving settings.");
    } finally {
      setSavingSettings(false);
    }
  }

  async function patchFloor(
    floor: PgFloor,
    patch: { bookedRooms?: number; totalRooms?: number },
    okMessage: string,
  ) {
    setBusyFloorId(floor.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/floors/${floor.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "fetch",
        },
        body: JSON.stringify(patch),
      });
      const json = (await res.json()) as { data?: AvailabilityPayload; error?: string };
      if (!res.ok || !json.data) {
        if (res.status === 401) {
          setAuthenticated(false);
          return;
        }
        showToast("error", json.error ?? "Could not update floor.");
        return;
      }
      hydrate(json.data);
      showToast("ok", okMessage);
    } catch {
      showToast("error", "Network error while updating floor.");
    } finally {
      setBusyFloorId(null);
    }
  }

  async function handlePhotoUpload(e: React.FormEvent) {
    e.preventDefault();
    const file = fileInputRef.current?.files?.[0];
    if (!file) {
      showToast("error", "Please choose an image file first.");
      return;
    }

    setUploadingPhoto(true);
    setFeedback(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("caption", photoCaption.trim());

      const res = await fetch("/api/admin/photos", {
        method: "POST",
        headers: { "X-Requested-With": "fetch" },
        body: formData,
      });
      const json = (await res.json()) as { data?: AvailabilityPayload; error?: string };
      if (!res.ok || !json.data) {
        showToast("error", json.error ?? "Failed to upload photo.");
        return;
      }
      hydrate(json.data);
      setPhotoCaption("");
      if (fileInputRef.current) fileInputRef.current.value = "";
      showToast("ok", "Photo uploaded and added to your live page.");
    } catch {
      showToast("error", "Network error while uploading photo.");
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleDeletePhoto(photoId: string) {
    setDeletingPhotoId(photoId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/photos/${photoId}`, {
        method: "DELETE",
        headers: { "X-Requested-With": "fetch" },
      });
      const json = (await res.json()) as { data?: AvailabilityPayload; error?: string };
      if (!res.ok || !json.data) {
        showToast("error", json.error ?? "Could not remove photo.");
        return;
      }
      hydrate(json.data);
      showToast("ok", "Photo removed from live page.");
    } catch {
      showToast("error", "Network error while removing photo.");
    } finally {
      setDeletingPhotoId(null);
    }
  }

  function handleAddAmenity() {
    const cleaned = newAmenity.trim();
    if (!cleaned || amenities.includes(cleaned) || amenities.length >= 12) return;
    setAmenities((prev) => [...prev, cleaned]);
    setNewAmenity("");
  }

  if (loadingSession) {
    return (
      <main className="mx-auto flex max-w-md flex-1 items-center justify-center px-4 py-16">
        <div className="w-full rounded-2xl border border-[#DBE3EE] bg-white p-8 text-center shadow-xs">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-3 border-slate-200 border-t-[#0B1F3A]" />
          <p className="mt-3 text-sm font-semibold text-slate-600">Checking owner session...</p>
        </div>
      </main>
    );
  }

  if (!authenticated || !data) {
    return (
      <main className="mx-auto flex max-w-md flex-1 items-center justify-center px-4 py-12">
        <Card className="w-full border-[#DBE3EE] bg-white shadow-md">
          <CardContent className="p-6 sm:p-7">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0B1F3A] text-[#FFD400]">
                <KeyRound className="h-5 w-5" />
              </div>
              <div>
                <h1 className="font-display text-2xl font-extrabold text-[#0B1F3A]">
                  Owner Admin Panel
                </h1>
                <p className="text-xs text-slate-500">
                  House No. 78 · Modern Valley, Khanpur
                </p>
              </div>
            </div>

            {!passwordConfigured && (
              <div className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
                <p className="font-extrabold flex items-center gap-1.5">
                  <AlertCircle className="h-4 w-4 text-amber-700 shrink-0" />
                  <span>ADMIN_PASSWORD Not Configured</span>
                </p>
                <p className="mt-1 leading-relaxed">
                  Set <strong>ADMIN_PASSWORD</strong> in Vercel → Settings → Environment Variables
                  and redeploy.
                </p>
              </div>
            )}

            <form onSubmit={handleLogin} className="mt-5 space-y-4">
              <div>
                <Label htmlFor="admin-password" className="text-xs font-bold text-[#0B1F3A]">
                  Admin Password
                </Label>
                <div className="relative mt-1.5">
                  <Input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter owner password"
                    disabled={loginPending || !passwordConfigured}
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {loginError && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-[#B91C1C]">
                  {loginError}
                </p>
              )}

              <Button
                type="submit"
                disabled={loginPending || !password.trim() || !passwordConfigured}
                className="w-full bg-[#0B1F3A] text-white hover:bg-[#14325B] h-10 font-bold"
              >
                {loginPending ? "Verifying..." : "Unlock Admin Controls"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-7 sm:px-6">
      {/* TOP BAR */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>Owner Mode Active</span>
          </div>
          <h1 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-[#0B1F3A]">
            Room Availability &amp; Photos Manager
          </h1>
          <p className="text-xs text-slate-600">
            Live now:{" "}
            <strong className="text-[#0B1F3A]">
              {data.summary.availableRooms} of {data.summary.totalRooms} rooms open
            </strong>{" "}
            ({data.summary.bookedRooms} booked) ·{" "}
            {formatRentRange(data.settings.rentMin, data.settings.rentMax)}/mo
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/board"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFD400] px-3 py-2 text-xs font-extrabold text-[#0B1F3A] hover:bg-[#f5cb00]"
          >
            <FileDown className="h-3.5 w-3.5" />
            <span>Flex Board PDFs</span>
          </Link>
          <Button variant="outline" size="sm" onClick={handleLogout}>
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </Button>
        </div>
      </div>

      {isProductionServerless && !databasePersistent && (
        <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950">
          <p className="font-extrabold flex items-center gap-1.5">
            <AlertCircle className="h-4 w-4 shrink-0 text-amber-700" />
            <span>Connect Storage for Persistence</span>
          </p>
          <p className="mt-1">
            Connect Vercel Blob or Neon Postgres in Vercel Storage so updates persist permanently.
          </p>
        </div>
      )}

      {feedback && (
        <div
          className={`mt-4 flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-sm font-semibold ${
            feedback.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-[#B91C1C]"
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.type === "ok" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-[#D90429]" />
            )}
            {feedback.text}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="opacity-60 hover:opacity-100"
            aria-label="Dismiss"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <Tabs defaultValue="floors" className="mt-6">
        <TabsList className="bg-white border border-[#DBE3EE]">
          <TabsTrigger value="floors">Floors &amp; Rent</TabsTrigger>
          <TabsTrigger value="photos">Room Photos ({data.photos.length})</TabsTrigger>
          <TabsTrigger value="property">Property &amp; Board</TabsTrigger>
        </TabsList>

        {/* TAB 1: FLOOR AVAILABILITY & FIXED RENT */}
        <TabsContent value="floors" className="mt-4 space-y-5">
          {/* Floor-by-Floor Steppers */}
          <div className="grid gap-4 sm:grid-cols-2">
            {data.floors.map((floor) => {
              const open = Math.max(0, floor.totalRooms - floor.bookedRooms);
              const isBusy = busyFloorId === floor.id;
              return (
                <Card key={floor.id} className="border-[#DBE3EE] bg-white">
                  <CardContent className="p-5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-[#D90429]" />
                        <h3 className="text-base font-extrabold text-[#0B1F3A]">{floor.name}</h3>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          open > 0
                            ? "bg-emerald-100 text-emerald-900"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {open} Open / {floor.totalRooms} Total
                      </span>
                    </div>

                    <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Booked Rooms
                        </p>
                        <p className="font-mono-num text-xl font-extrabold text-[#0B1F3A]">
                          {floor.bookedRooms}{" "}
                          <span className="text-xs font-semibold text-slate-500">
                            of {floor.totalRooms} booked
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          disabled={isBusy || floor.bookedRooms <= 0}
                          onClick={() =>
                            patchFloor(
                              floor,
                              { bookedRooms: Math.max(0, floor.bookedRooms - 1) },
                              `${floor.name}: ${floor.totalRooms - (floor.bookedRooms - 1)} rooms open.`,
                            )
                          }
                          aria-label={`Decrease booked rooms on ${floor.name}`}
                        >
                          <Minus className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          disabled={isBusy || floor.bookedRooms >= floor.totalRooms}
                          onClick={() =>
                            patchFloor(
                              floor,
                              { bookedRooms: Math.min(floor.totalRooms, floor.bookedRooms + 1) },
                              `${floor.name}: ${floor.totalRooms - (floor.bookedRooms + 1)} rooms open.`,
                            )
                          }
                          aria-label={`Increase booked rooms on ${floor.name}`}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between text-xs">
                      <span className="text-slate-500">Quick set:</span>
                      <div className="flex gap-1.5">
                        <Button
                          variant="ghost"
                          size="xs"
                          disabled={isBusy || floor.bookedRooms === 0}
                          onClick={() =>
                            patchFloor(
                              floor,
                              { bookedRooms: 0 },
                              `${floor.name}: all ${floor.totalRooms} rooms open.`,
                            )
                          }
                          className="text-emerald-700 hover:bg-emerald-50"
                        >
                          All Open
                        </Button>
                        <Button
                          variant="ghost"
                          size="xs"
                          disabled={isBusy || floor.bookedRooms === floor.totalRooms}
                          onClick={() =>
                            patchFloor(
                              floor,
                              { bookedRooms: floor.totalRooms },
                              `${floor.name} marked Full.`,
                            )
                          }
                          className="text-[#D90429] hover:bg-red-50"
                        >
                          Mark Full
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Rent & Overall Status Card */}
          <Card className="border-[#DBE3EE] bg-white">
            <CardContent className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500">
                  Rent &amp; Status Banner
                </h2>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: "available", label: "Open", activeCls: "bg-emerald-600 text-white border-emerald-600" },
                      { id: "limited", label: "Few Left", activeCls: "bg-amber-500 text-white border-amber-500" },
                      { id: "full", label: "Full", activeCls: "bg-[#D90429] text-white border-[#D90429]" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setOverallStatus(opt.id)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                        overallStatus === opt.id
                          ? opt.activeCls
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="rent-min" className="text-xs font-bold">
                    Monthly Rent Min (₹)
                  </Label>
                  <Input
                    id="rent-min"
                    type="number"
                    min={500}
                    max={100000}
                    value={rentMin}
                    onChange={(e) => setRentMin(e.target.value)}
                    className="mt-1 font-mono-num"
                  />
                </div>
                <div>
                  <Label htmlFor="rent-max" className="text-xs font-bold">
                    Monthly Rent Max (₹) — set same as Min for one fixed price
                  </Label>
                  <Input
                    id="rent-max"
                    type="number"
                    min={500}
                    max={100000}
                    value={rentMax}
                    onChange={(e) => setRentMax(e.target.value)}
                    className="mt-1 font-mono-num"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="notice-input" className="text-xs font-bold">
                  Optional Notice Banner (leave empty for cleaner page)
                </Label>
                <Input
                  id="notice-input"
                  value={announcement}
                  onChange={(e) => setAnnouncement(e.target.value)}
                  placeholder="Optional notice (e.g., Immediate move-in available)"
                  maxLength={260}
                  className="mt-1"
                />
              </div>

              <div className="flex justify-end">
                <Button
                  disabled={savingSettings}
                  onClick={() =>
                    saveSettingsPatch(
                      {
                        overallStatus,
                        rentMin: Number(rentMin),
                        rentMax: Number(rentMax),
                        announcement,
                      },
                      "Rent and status updated live.",
                    )
                  }
                  className="bg-[#0B1F3A] text-white hover:bg-[#14325B]"
                >
                  <Save className="h-4 w-4" />
                  <span>{savingSettings ? "Saving..." : "Save Changes"}</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: ROOM PHOTOS UPLOAD */}
        <TabsContent value="photos" className="mt-4 space-y-5">
          <Card className="border-[#DBE3EE] bg-white">
            <CardContent className="p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <ImagePlus className="h-5 w-5 text-[#D90429]" />
                <h2 className="text-base font-extrabold text-[#0B1F3A]">
                  Upload Room &amp; Building Photos
                </h2>
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Photos stay hidden on the home page until you upload at least one. Supports JPG,
                PNG, or WebP up to 5 MB each (max 16 photos).
              </p>

              <form onSubmit={handlePhotoUpload} className="mt-4 grid gap-3 sm:grid-cols-12">
                <div className="sm:col-span-5">
                  <Label htmlFor="photo-file" className="text-xs font-bold">
                    Image File
                  </Label>
                  <Input
                    ref={fileInputRef}
                    id="photo-file"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploadingPhoto}
                    className="mt-1 cursor-pointer"
                  />
                </div>
                <div className="sm:col-span-5">
                  <Label htmlFor="photo-caption" className="text-xs font-bold">
                    Caption (Optional)
                  </Label>
                  <Input
                    id="photo-caption"
                    value={photoCaption}
                    onChange={(e) => setPhotoCaption(e.target.value)}
                    placeholder="e.g., First Floor Room, Attached Washroom"
                    maxLength={120}
                    disabled={uploadingPhoto}
                    className="mt-1"
                  />
                </div>
                <div className="flex items-end sm:col-span-2">
                  <Button
                    type="submit"
                    disabled={uploadingPhoto}
                    className="w-full bg-[#0B1F3A] text-white hover:bg-[#14325B]"
                  >
                    {uploadingPhoto ? "Uploading..." : "Upload"}
                  </Button>
                </div>
              </form>

              {data.photos.length === 0 ? (
                <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center">
                  <p className="text-sm font-bold text-slate-700">No photos added yet</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Whenever you are ready, upload room photos here and they will automatically
                    appear on your live site.
                  </p>
                </div>
              ) : (
                <div className="mt-6 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
                  {data.photos.map((photo) => (
                    <div
                      key={photo.id}
                      className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`/api/photos/${photo.id}`}
                        alt={photo.caption || "Uploaded room photo"}
                        className="aspect-[4/3] w-full object-cover"
                      />
                      <div className="flex items-center justify-between gap-2 px-3 py-2">
                        <span className="truncate text-xs font-semibold text-slate-700">
                          {photo.caption || "Room Photo"}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          disabled={deletingPhotoId === photo.id}
                          onClick={() => handleDeletePhoto(photo.id)}
                          className="text-red-600 hover:bg-red-50"
                          aria-label="Delete photo"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: PROPERTY & BOARD DETAILS */}
        <TabsContent value="property" className="mt-4">
          <Card className="border-[#DBE3EE] bg-white">
            <CardContent className="p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                <div>
                  <p className="text-xs font-bold text-[#0B1F3A]">Show &quot;Newly Built&quot; Badge</p>
                  <p className="text-[11px] text-slate-500">
                    Displayed on both the live website and the Flex Sign Board PDF.
                  </p>
                </div>
                <Switch checked={isNewlyBuilt} onCheckedChange={setIsNewlyBuilt} />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="s-headline" className="text-xs font-bold">
                    Board Headline
                  </Label>
                  <Input
                    id="s-headline"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    className="mt-1"
                    maxLength={40}
                  />
                </div>
                <div>
                  <Label htmlFor="s-subtitle" className="text-xs font-bold">
                    Board Subtitle
                  </Label>
                  <Input
                    id="s-subtitle"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    className="mt-1"
                    maxLength={80}
                  />
                </div>
                <div>
                  <Label htmlFor="s-name" className="text-xs font-bold">
                    Property Name
                  </Label>
                  <Input
                    id="s-name"
                    value={propertyName}
                    onChange={(e) => setPropertyName(e.target.value)}
                    className="mt-1"
                    maxLength={80}
                  />
                </div>
                <div>
                  <Label htmlFor="s-maps" className="text-xs font-bold">
                    Exact Google Maps Link
                  </Label>
                  <Input
                    id="s-maps"
                    type="url"
                    value={mapsUrl}
                    onChange={(e) => setMapsUrl(e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="s-p1" className="text-xs font-bold">
                    Primary Phone
                  </Label>
                  <Input
                    id="s-p1"
                    value={phonePrimary}
                    onChange={(e) => setPhonePrimary(e.target.value)}
                    className="mt-1 font-mono-num"
                    maxLength={20}
                  />
                </div>
                <div>
                  <Label htmlFor="s-p2" className="text-xs font-bold">
                    Secondary Phone
                  </Label>
                  <Input
                    id="s-p2"
                    value={phoneSecondary}
                    onChange={(e) => setPhoneSecondary(e.target.value)}
                    className="mt-1 font-mono-num"
                    maxLength={20}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="s-addr" className="text-xs font-bold">
                  Full Address
                </Label>
                <Input
                  id="s-addr"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="mt-1"
                  maxLength={200}
                />
              </div>

              <div>
                <Label htmlFor="s-landmark" className="text-xs font-bold">
                  Short Subtitle / Landmark
                </Label>
                <Input
                  id="s-landmark"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  className="mt-1"
                  maxLength={200}
                />
              </div>

              <div>
                <Label className="text-xs font-bold">Facilities (Website &amp; Sign Board)</Label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {amenities.map((item) => (
                    <span
                      key={item}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-[#0B1F3A]"
                    >
                      {item}
                      <button
                        type="button"
                        onClick={() => setAmenities((prev) => prev.filter((a) => a !== item))}
                        className="text-slate-400 hover:text-red-600"
                        aria-label={`Remove ${item}`}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="mt-3 flex gap-2">
                  <Input
                    value={newAmenity}
                    onChange={(e) => setNewAmenity(e.target.value)}
                    placeholder="Add facility"
                    maxLength={50}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddAmenity();
                      }
                    }}
                  />
                  <Button type="button" variant="outline" onClick={handleAddAmenity}>
                    Add
                  </Button>
                </div>
              </div>

              <div className="flex justify-end">
                <Button
                  disabled={savingSettings}
                  onClick={() =>
                    saveSettingsPatch(
                      {
                        headline,
                        propertyName,
                        subtitle,
                        isNewlyBuilt,
                        address,
                        landmark,
                        mapsUrl,
                        phonePrimary,
                        phoneSecondary,
                        amenities,
                      },
                      "Property & sign board details saved.",
                    )
                  }
                  className="bg-[#0B1F3A] text-white hover:bg-[#14325B]"
                >
                  <Save className="h-4 w-4" />
                  <span>{savingSettings ? "Saving..." : "Save Property Details"}</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </main>
  );
}
