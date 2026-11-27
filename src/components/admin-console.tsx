"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  FileDown,
  KeyRound,
  LogOut,
  Minus,
  Pencil,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  formatInr,
  type AcType,
  type AvailabilityPayload,
  type OverallStatus,
  type PgRoom,
  type RoomGender,
} from "@/lib/types";

interface SessionResponse {
  authenticated: boolean;
  passwordConfigured: boolean;
  databasePersistent?: boolean;
  isProductionServerless?: boolean;
  data?: AvailabilityPayload;
}

interface RoomFormState {
  title: string;
  gender: RoomGender;
  acType: AcType;
  totalBeds: string;
  availableBeds: string;
  monthlyRent: string;
  securityDeposit: string;
  highlights: string;
  isActive: boolean;
}

const EMPTY_ROOM_FORM: RoomFormState = {
  title: "",
  gender: "boys",
  acType: "AC",
  totalBeds: "4",
  availableBeds: "2",
  monthlyRent: "7000",
  securityDeposit: "3000",
  highlights: "",
  isActive: true,
};

export function AdminConsole() {
  const [loadingSession, setLoadingSession] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [passwordConfigured, setPasswordConfigured] = useState(true);
  const [databasePersistent, setDatabasePersistent] = useState(true);
  const [isProductionServerless, setIsProductionServerless] = useState(false);
  const [data, setData] = useState<AvailabilityPayload | null>(null);

  // Login form state
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginPending, setLoginPending] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Feedback toast/banner
  const [feedback, setFeedback] = useState<{ type: "ok" | "error"; text: string } | null>(null);
  const [busyRoomId, setBusyRoomId] = useState<number | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);

  // Settings form state
  const [overallStatus, setOverallStatus] = useState<OverallStatus>("available");
  const [announcement, setAnnouncement] = useState("");
  const [headline, setHeadline] = useState("TO-LET");
  const [propertyName, setPropertyName] = useState("House No. 78 PG");
  const [subtitle, setSubtitle] = useState("PG FOR BOYS / GIRLS");
  const [address, setAddress] = useState("");
  const [landmark, setLandmark] = useState("");
  const [mapsUrl, setMapsUrl] = useState("");
  const [phonePrimary, setPhonePrimary] = useState("");
  const [phoneSecondary, setPhoneSecondary] = useState("");
  const [amenities, setAmenities] = useState<string[]>([]);
  const [newAmenity, setNewAmenity] = useState("");

  // Room modal state
  const [roomDialogOpen, setRoomDialogOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<PgRoom | null>(null);
  const [roomForm, setRoomForm] = useState<RoomFormState>(EMPTY_ROOM_FORM);
  const [savingRoom, setSavingRoom] = useState(false);
  const [roomFormError, setRoomFormError] = useState<string | null>(null);

  function hydrateSettings(payload: AvailabilityPayload) {
    setData(payload);
    setOverallStatus(payload.settings.overallStatus);
    setAnnouncement(payload.settings.announcement);
    setHeadline(payload.settings.headline);
    setPropertyName(payload.settings.propertyName);
    setSubtitle(payload.settings.subtitle);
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
          hydrateSettings(session.data);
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
      hydrateSettings(json.data);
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
      hydrateSettings(json);
      showToast("ok", okMessage);
    } catch {
      showToast("error", "Network error while saving settings.");
    } finally {
      setSavingSettings(false);
    }
  }

  async function patchRoom(roomId: number, patch: Record<string, unknown>, okMessage: string) {
    setBusyRoomId(roomId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/rooms/${roomId}`, {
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
        showToast("error", json.error ?? "Failed to update room.");
        return;
      }
      hydrateSettings(json.data);
      showToast("ok", okMessage);
    } catch {
      showToast("error", "Network error while updating room.");
    } finally {
      setBusyRoomId(null);
    }
  }

  async function handleDeleteRoom(room: PgRoom) {
    if (!window.confirm(`Delete "${room.title}" (${room.gender.toUpperCase()} PG)?`)) {
      return;
    }
    setBusyRoomId(room.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/rooms/${room.id}`, {
        method: "DELETE",
        headers: { "X-Requested-With": "fetch" },
      });
      const json = (await res.json()) as { data?: AvailabilityPayload; error?: string };
      if (!res.ok || !json.data) {
        showToast("error", json.error ?? "Failed to delete room.");
        return;
      }
      hydrateSettings(json.data);
      showToast("ok", `Deleted "${room.title}".`);
    } catch {
      showToast("error", "Network error while deleting room.");
    } finally {
      setBusyRoomId(null);
    }
  }

  function openNewRoomDialog() {
    setEditingRoom(null);
    setRoomForm(EMPTY_ROOM_FORM);
    setRoomFormError(null);
    setRoomDialogOpen(true);
  }

  function openEditRoomDialog(room: PgRoom) {
    setEditingRoom(room);
    setRoomForm({
      title: room.title,
      gender: room.gender,
      acType: room.acType,
      totalBeds: String(room.totalBeds),
      availableBeds: String(room.availableBeds),
      monthlyRent: String(room.monthlyRent),
      securityDeposit: String(room.securityDeposit),
      highlights: room.highlights,
      isActive: room.isActive,
    });
    setRoomFormError(null);
    setRoomDialogOpen(true);
  }

  async function handleSubmitRoom(e: React.FormEvent) {
    e.preventDefault();
    setRoomFormError(null);
    setSavingRoom(true);

    const payload = {
      title: roomForm.title.trim(),
      gender: roomForm.gender,
      acType: roomForm.acType,
      totalBeds: Number(roomForm.totalBeds),
      availableBeds: Number(roomForm.availableBeds),
      monthlyRent: Number(roomForm.monthlyRent),
      securityDeposit: Number(roomForm.securityDeposit || 0),
      highlights: roomForm.highlights.trim(),
      isActive: roomForm.isActive,
    };

    try {
      const url = editingRoom ? `/api/admin/rooms/${editingRoom.id}` : "/api/admin/rooms";
      const method = editingRoom ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "fetch",
        },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { data?: AvailabilityPayload; error?: string };
      if (!res.ok || !json.data) {
        setRoomFormError(json.error ?? "Could not save room.");
        return;
      }
      hydrateSettings(json.data);
      setRoomDialogOpen(false);
      showToast("ok", editingRoom ? "Room updated." : "New room listing added.");
    } catch {
      setRoomFormError("Network error while saving room.");
    } finally {
      setSavingRoom(false);
    }
  }

  function handleAddAmenity() {
    const cleaned = newAmenity.trim();
    if (!cleaned || amenities.includes(cleaned) || amenities.length >= 16) return;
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
                  <span>Set ADMIN_PASSWORD Secret to Activate Login</span>
                </p>
                <p className="mt-1 leading-relaxed">
                  For security, the admin password is read from the{" "}
                  <strong>ADMIN_PASSWORD</strong> environment variable rather than hardcoded in
                  source code. Set <strong>ADMIN_PASSWORD</strong> in your hosting environment
                  settings (e.g. Vercel → Settings → Environment Variables) and redeploy.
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

            <p className="mt-5 text-center text-xs text-slate-500">
              Looking for room availability?{" "}
              <Link href="/" className="font-bold text-[#0B1F3A] underline">
                Return to public board
              </Link>
            </p>
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-7 sm:px-6">
      {/* ADMIN TOP BAR */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>Owner Mode Active</span>
          </div>
          <h1 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-[#0B1F3A]">
            Live Availability Manager
          </h1>
          <p className="text-xs text-slate-600">
            Every update goes live immediately when students scan your QR code.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/board"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFD400] px-3 py-2 text-xs font-extrabold text-[#0B1F3A] hover:bg-[#f5cb00]"
          >
            <FileDown className="h-3.5 w-3.5" />
            <span>Flex Board PDF</span>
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
            <span>Temporary In-Memory Storage Active</span>
          </p>
          <p className="mt-1 leading-relaxed">
            Connect a free <strong>Neon Postgres</strong> database under{" "}
            <strong>Vercel → Storage → Create Database</strong> and redeploy so your bed
            availability updates persist permanently across restarts.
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
            aria-label="Dismiss message"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* QUICK STATUS & ANNOUNCEMENT CARD */}
      <Card className="mt-5 border-[#DBE3EE] bg-white">
        <CardContent className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500">
                Overall PG Status
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Currently showing{" "}
                <strong className="text-[#0B1F3A]">
                  {data.summary.boysAvailableBeds} Boys beds
                </strong>{" "}
                &amp;{" "}
                <strong className="text-[#0B1F3A]">
                  {data.summary.girlsAvailableBeds} Girls beds
                </strong>{" "}
                open.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "available", label: "Open for Admission", activeCls: "bg-emerald-600 text-white border-emerald-600" },
                  { id: "limited", label: "Few Beds Left", activeCls: "bg-amber-500 text-white border-amber-500" },
                  { id: "full", label: "Currently Full", activeCls: "bg-[#D90429] text-white border-[#D90429]" },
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

          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Input
              value={announcement}
              onChange={(e) => setAnnouncement(e.target.value)}
              placeholder="Live notice banner (e.g., 2 Girls beds opening this week — call now)"
              maxLength={260}
              className="flex-1"
            />
            <Button
              disabled={savingSettings}
              onClick={() =>
                saveSettingsPatch(
                  { overallStatus, announcement },
                  "Status & notice banner updated live.",
                )
              }
              className="bg-[#0B1F3A] text-white hover:bg-[#14325B] shrink-0"
            >
              <Save className="h-4 w-4" />
              <span>{savingSettings ? "Saving..." : "Save Status"}</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* MAIN TABS */}
      <Tabs defaultValue="rooms" className="mt-6">
        <TabsList className="bg-white border border-[#DBE3EE]">
          <TabsTrigger value="rooms">Rooms &amp; Bed Counts ({data.rooms.length})</TabsTrigger>
          <TabsTrigger value="property">Property &amp; Sign Board Details</TabsTrigger>
        </TabsList>

        {/* TAB 1: ROOMS & BED STEPPERS */}
        <TabsContent value="rooms" className="mt-4 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-600">
              Tap <strong>-</strong> or <strong>+</strong> to update available beds instantly.
            </p>
            <Button
              onClick={openNewRoomDialog}
              className="bg-[#0B1F3A] text-white hover:bg-[#14325B]"
              size="sm"
            >
              <Plus className="h-4 w-4" />
              <span>Add Room Type</span>
            </Button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {data.rooms.map((room) => {
              const isBusy = busyRoomId === room.id;
              return (
                <Card
                  key={room.id}
                  className={`border-[#DBE3EE] bg-white ${!room.isActive ? "opacity-70" : ""}`}
                >
                  <CardContent className="p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge
                            className={
                              room.gender === "boys"
                                ? "bg-[#E0F2FE] text-[#075985]"
                                : "bg-[#FCE7F3] text-[#9D174D]"
                            }
                          >
                            {room.gender === "boys" ? "Boys PG" : "Girls PG"}
                          </Badge>
                          <Badge variant="outline">{room.acType}</Badge>
                          {!room.isActive && (
                            <Badge variant="secondary">Hidden from public</Badge>
                          )}
                        </div>
                        <h3 className="mt-2 text-base font-extrabold text-[#0B1F3A]">
                          {room.title}
                        </h3>
                        <p className="font-mono-num text-sm font-bold text-slate-600">
                          {formatInr(room.monthlyRent)}/mo
                          {room.securityDeposit > 0 && (
                            <span className="font-sans text-xs font-normal text-slate-500">
                              {" "}
                              · Deposit {formatInr(room.securityDeposit)}
                            </span>
                          )}
                        </p>
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => openEditRoomDialog(room)}
                          disabled={isBusy}
                          aria-label={`Edit ${room.title}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => handleDeleteRoom(room)}
                          disabled={isBusy}
                          className="text-red-600 hover:bg-red-50 hover:text-red-700"
                          aria-label={`Delete ${room.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>

                    {/* Quick Bed Stepper */}
                    <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Available Beds
                        </p>
                        <p className="font-mono-num text-lg font-extrabold text-[#0B1F3A]">
                          {room.availableBeds}{" "}
                          <span className="text-xs font-semibold text-slate-500">
                            / {room.totalBeds} total
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          disabled={isBusy || room.availableBeds <= 0}
                          onClick={() =>
                            patchRoom(
                              room.id,
                              { availableBeds: Math.max(0, room.availableBeds - 1) },
                              `Updated ${room.title}: ${Math.max(0, room.availableBeds - 1)} beds open.`,
                            )
                          }
                          aria-label="Decrease available beds"
                        >
                          <Minus className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          disabled={isBusy || room.availableBeds >= room.totalBeds}
                          onClick={() =>
                            patchRoom(
                              room.id,
                              { availableBeds: Math.min(room.totalBeds, room.availableBeds + 1) },
                              `Updated ${room.title}: ${Math.min(room.totalBeds, room.availableBeds + 1)} beds open.`,
                            )
                          }
                          aria-label="Increase available beds"
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={room.isActive}
                          disabled={isBusy}
                          onCheckedChange={(checked) =>
                            patchRoom(
                              room.id,
                              { isActive: checked },
                              checked ? `Shown "${room.title}" on live site.` : `Hidden "${room.title}".`,
                            )
                          }
                        />
                        <span className="text-xs font-medium text-slate-600">
                          Visible on site
                        </span>
                      </div>

                      {room.availableBeds > 0 ? (
                        <Button
                          variant="ghost"
                          size="xs"
                          disabled={isBusy}
                          onClick={() =>
                            patchRoom(room.id, { availableBeds: 0 }, `Marked "${room.title}" as Full.`)
                          }
                          className="text-[#D90429] hover:bg-red-50"
                        >
                          Mark Full (0)
                        </Button>
                      ) : (
                        <Button
                          variant="ghost"
                          size="xs"
                          disabled={isBusy}
                          onClick={() =>
                            patchRoom(room.id, { availableBeds: 1 }, `Marked 1 bed open in "${room.title}".`)
                          }
                          className="text-emerald-700 hover:bg-emerald-50"
                        >
                          Open 1 Bed
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        {/* TAB 2: PROPERTY & SIGN BOARD INFO */}
        <TabsContent value="property" className="mt-4">
          <Card className="border-[#DBE3EE] bg-white">
            <CardContent className="p-5 sm:p-6 space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="s-headline" className="text-xs font-bold">
                    Board Headline
                  </Label>
                  <Input
                    id="s-headline"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    className="mt-1.5"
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
                    className="mt-1.5"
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
                    className="mt-1.5"
                    maxLength={80}
                  />
                </div>
                <div>
                  <Label htmlFor="s-maps" className="text-xs font-bold">
                    Google Maps Link
                  </Label>
                  <Input
                    id="s-maps"
                    type="url"
                    value={mapsUrl}
                    onChange={(e) => setMapsUrl(e.target.value)}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label htmlFor="s-p1" className="text-xs font-bold">
                    Primary Phone Number
                  </Label>
                  <Input
                    id="s-p1"
                    value={phonePrimary}
                    onChange={(e) => setPhonePrimary(e.target.value)}
                    className="mt-1.5 font-mono-num"
                    maxLength={20}
                  />
                </div>
                <div>
                  <Label htmlFor="s-p2" className="text-xs font-bold">
                    Secondary Phone Number
                  </Label>
                  <Input
                    id="s-p2"
                    value={phoneSecondary}
                    onChange={(e) => setPhoneSecondary(e.target.value)}
                    className="mt-1.5 font-mono-num"
                    maxLength={20}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="s-addr" className="text-xs font-bold">
                  Full Address (Shown on Website &amp; Flex Sign Board)
                </Label>
                <Input
                  id="s-addr"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="mt-1.5"
                  maxLength={200}
                />
              </div>

              <div>
                <Label htmlFor="s-landmark" className="text-xs font-bold">
                  Landmark / CU Distance Note
                </Label>
                <Input
                  id="s-landmark"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  className="mt-1.5"
                  maxLength={200}
                />
              </div>

              <div>
                <Label className="text-xs font-bold">Included Facilities / Amenities</Label>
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
                    placeholder="Add amenity (e.g., Geyser, Washing Machine)"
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

              <div className="flex justify-end pt-2">
                <Button
                  disabled={savingSettings}
                  onClick={() =>
                    saveSettingsPatch(
                      {
                        headline,
                        propertyName,
                        subtitle,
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

      {/* ADD / EDIT ROOM DIALOG */}
      <Dialog open={roomDialogOpen} onOpenChange={setRoomDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingRoom ? "Edit Room Listing" : "Add Room Category"}</DialogTitle>
            <DialogDescription>
              Students scanning your QR code will see these room details right away.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitRoom} className="space-y-3.5">
            <div>
              <Label htmlFor="r-title" className="text-xs font-bold">
                Room Title
              </Label>
              <Input
                id="r-title"
                required
                value={roomForm.title}
                onChange={(e) => setRoomForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g., Double Sharing (AC)"
                className="mt-1"
                maxLength={80}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-bold">PG Section</Label>
                <Select
                  value={roomForm.gender}
                  onValueChange={(val) => {
                    if (val === "boys" || val === "girls") {
                      setRoomForm((f) => ({ ...f, gender: val }));
                    }
                  }}
                >
                  <SelectTrigger className="mt-1 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="boys">Boys PG</SelectItem>
                    <SelectItem value="girls">Girls PG</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs font-bold">Cooling</Label>
                <Select
                  value={roomForm.acType}
                  onValueChange={(val) => {
                    if (val === "AC" || val === "Non-AC" || val === "Cooler") {
                      setRoomForm((f) => ({ ...f, acType: val }));
                    }
                  }}
                >
                  <SelectTrigger className="mt-1 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="AC">AC</SelectItem>
                    <SelectItem value="Cooler">Cooler</SelectItem>
                    <SelectItem value="Non-AC">Non-AC</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="r-total" className="text-xs font-bold">
                  Total Beds
                </Label>
                <Input
                  id="r-total"
                  type="number"
                  min={1}
                  max={50}
                  required
                  value={roomForm.totalBeds}
                  onChange={(e) => setRoomForm((f) => ({ ...f, totalBeds: e.target.value }))}
                  className="mt-1 font-mono-num"
                />
              </div>
              <div>
                <Label htmlFor="r-avail" className="text-xs font-bold">
                  Available Beds
                </Label>
                <Input
                  id="r-avail"
                  type="number"
                  min={0}
                  max={50}
                  required
                  value={roomForm.availableBeds}
                  onChange={(e) => setRoomForm((f) => ({ ...f, availableBeds: e.target.value }))}
                  className="mt-1 font-mono-num"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="r-rent" className="text-xs font-bold">
                  Monthly Rent (₹)
                </Label>
                <Input
                  id="r-rent"
                  type="number"
                  min={500}
                  max={100000}
                  required
                  value={roomForm.monthlyRent}
                  onChange={(e) => setRoomForm((f) => ({ ...f, monthlyRent: e.target.value }))}
                  className="mt-1 font-mono-num"
                />
              </div>
              <div>
                <Label htmlFor="r-dep" className="text-xs font-bold">
                  Security Deposit (₹)
                </Label>
                <Input
                  id="r-dep"
                  type="number"
                  min={0}
                  max={100000}
                  value={roomForm.securityDeposit}
                  onChange={(e) => setRoomForm((f) => ({ ...f, securityDeposit: e.target.value }))}
                  className="mt-1 font-mono-num"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="r-highlights" className="text-xs font-bold">
                Room Highlights
              </Label>
              <Textarea
                id="r-highlights"
                rows={2}
                value={roomForm.highlights}
                onChange={(e) => setRoomForm((f) => ({ ...f, highlights: e.target.value }))}
                placeholder="Attached bath, balcony, Wi-Fi & 3 meals included"
                className="mt-1"
                maxLength={220}
              />
            </div>

            {roomFormError && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-[#B91C1C]">
                {roomFormError}
              </p>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setRoomDialogOpen(false)}
                disabled={savingRoom}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={savingRoom}
                className="bg-[#0B1F3A] text-white hover:bg-[#14325B]"
              >
                {savingRoom ? "Saving..." : editingRoom ? "Save Room" : "Add Room"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </main>
  );
}
