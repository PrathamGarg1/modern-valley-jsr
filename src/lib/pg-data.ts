import { get as getBlob, put as putBlob } from "@vercel/blob";
import { isBlobStorageConfigured, resolveDatabaseUrl, sql } from "@/lib/db";
import type {
  AcType,
  AvailabilityPayload,
  OverallStatus,
  PgRoom,
  PgSettings,
  RoomGender,
} from "@/lib/types";

const BLOB_STATE_PATH = "house78/state.json";

interface BlobState {
  settings: PgSettings;
  rooms: PgRoom[];
  nextRoomId: number;
}

interface SettingsRow {
  headline: string;
  property_name: string;
  subtitle: string;
  address: string;
  landmark: string;
  maps_url: string;
  phone_primary: string;
  phone_secondary: string;
  overall_status: OverallStatus;
  announcement: string;
  amenities: unknown;
  updated_at: string | Date;
}

interface RoomRow {
  id: number;
  title: string;
  gender: RoomGender;
  ac_type: AcType;
  total_beds: number;
  available_beds: number;
  monthly_rent: number;
  security_deposit: number;
  highlights: string;
  is_active: boolean;
  sort_order: number;
  updated_at: string | Date;
}

function shouldUseBlobBackend(): boolean {
  return resolveDatabaseUrl() === "" && isBlobStorageConfigured();
}

function defaultBlobState(): BlobState {
  const now = new Date().toISOString();
  return {
    settings: {
      headline: "TO-LET",
      propertyName: "House No. 78 PG",
      subtitle: "PG FOR BOYS / GIRLS",
      address: "House No. 78, Modern Valley, Khanpur, Near CU",
      landmark: "Walking distance from Chandigarh University route & Khanpur market",
      mapsUrl: "https://maps.google.com/?q=Modern+Valley+Khanpur+Near+Chandigarh+University",
      phonePrimary: "7986988970",
      phoneSecondary: "9646103945",
      overallStatus: "available",
      announcement:
        "Admissions open for Chandigarh University students — immediate move-in available.",
      amenities: [
        "High-Speed Wi-Fi",
        "Homely Meals (3 Times)",
        "RO Drinking Water",
        "24x7 Power Backup",
        "CCTV Security",
        "Attached Washrooms",
        "Study Table & Almirah",
        "Two-Wheeler Parking",
      ],
      updatedAt: now,
    },
    rooms: [
      {
        id: 1,
        title: "Double Sharing (AC)",
        gender: "boys",
        acType: "AC",
        totalBeds: 4,
        availableBeds: 2,
        monthlyRent: 7500,
        securityDeposit: 3000,
        highlights: "Attached bath, balcony, study desk, Wi-Fi & meals included",
        isActive: true,
        sortOrder: 1,
        updatedAt: now,
      },
      {
        id: 2,
        title: "Triple Sharing (Non-AC)",
        gender: "boys",
        acType: "Non-AC",
        totalBeds: 6,
        availableBeds: 3,
        monthlyRent: 6000,
        securityDeposit: 2500,
        highlights: "Spacious ventilated room, cooler-ready, Wi-Fi & meals included",
        isActive: true,
        sortOrder: 2,
        updatedAt: now,
      },
      {
        id: 3,
        title: "Single Private Room",
        gender: "boys",
        acType: "AC",
        totalBeds: 2,
        availableBeds: 1,
        monthlyRent: 10500,
        securityDeposit: 5000,
        highlights: "Private room with attached washroom, quiet study corner",
        isActive: true,
        sortOrder: 3,
        updatedAt: now,
      },
      {
        id: 4,
        title: "Double Sharing (AC)",
        gender: "girls",
        acType: "AC",
        totalBeds: 4,
        availableBeds: 2,
        monthlyRent: 7500,
        securityDeposit: 3000,
        highlights: "Secure floor, attached washroom, wardrobe, Wi-Fi & homely food",
        isActive: true,
        sortOrder: 1,
        updatedAt: now,
      },
      {
        id: 5,
        title: "Triple Sharing (Cooler)",
        gender: "girls",
        acType: "Cooler",
        totalBeds: 6,
        availableBeds: 2,
        monthlyRent: 6200,
        securityDeposit: 2500,
        highlights: "Bright airy room, individual almirah, RO water & 3 meals",
        isActive: true,
        sortOrder: 2,
        updatedAt: now,
      },
      {
        id: 6,
        title: "Single Private Room",
        gender: "girls",
        acType: "Non-AC",
        totalBeds: 2,
        availableBeds: 0,
        monthlyRent: 9500,
        securityDeposit: 4000,
        highlights: "Independent room with balcony & attached bathroom",
        isActive: true,
        sortOrder: 3,
        updatedAt: now,
      },
    ],
    nextRoomId: 7,
  };
}

async function readBlobState(): Promise<BlobState> {
  try {
    const result = await getBlob(BLOB_STATE_PATH, {
      access: "private",
      useCache: false,
    });
    if (result && result.statusCode === 200) {
      const text = await new Response(result.stream).text();
      const parsed = JSON.parse(text) as BlobState;
      if (parsed && parsed.settings && Array.isArray(parsed.rooms)) {
        return parsed;
      }
    }
  } catch {
    // Fall through to seed default state when the blob does not exist yet
  }
  const initial = defaultBlobState();
  await writeBlobState(initial).catch(() => {});
  return initial;
}

async function writeBlobState(state: BlobState): Promise<void> {
  await putBlob(BLOB_STATE_PATH, JSON.stringify(state), {
    access: "private",
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType: "application/json",
  });
}

function buildPayload(
  settings: PgSettings,
  rooms: PgRoom[],
  includeInactive: boolean,
): AvailabilityPayload {
  const sorted = [...rooms].sort((a, b) => {
    if (a.gender !== b.gender) return a.gender.localeCompare(b.gender);
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return a.id - b.id;
  });
  const visible = includeInactive ? sorted : sorted.filter((r) => r.isActive);
  const activeRooms = sorted.filter((r) => r.isActive);

  let boysAvailableBeds = 0;
  let boysTotalBeds = 0;
  let girlsAvailableBeds = 0;
  let girlsTotalBeds = 0;
  let startingRent: number | null = null;

  for (const room of activeRooms) {
    if (room.gender === "boys") {
      boysAvailableBeds += room.availableBeds;
      boysTotalBeds += room.totalBeds;
    } else {
      girlsAvailableBeds += room.availableBeds;
      girlsTotalBeds += room.totalBeds;
    }
    if (startingRent === null || room.monthlyRent < startingRent) {
      startingRent = room.monthlyRent;
    }
  }

  return {
    settings,
    rooms: visible,
    summary: {
      boysAvailableBeds,
      boysTotalBeds,
      girlsAvailableBeds,
      girlsTotalBeds,
      totalAvailableBeds: boysAvailableBeds + girlsAvailableBeds,
      totalBeds: boysTotalBeds + girlsTotalBeds,
      startingRent,
    },
  };
}

function parseAmenities(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.filter((item): item is string => typeof item === "string");
  }
  if (typeof raw === "string") {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter((item): item is string => typeof item === "string");
      }
    } catch {
      return [];
    }
  }
  return [];
}

function mapSettings(row: SettingsRow): PgSettings {
  return {
    headline: row.headline,
    propertyName: row.property_name,
    subtitle: row.subtitle,
    address: row.address,
    landmark: row.landmark,
    mapsUrl: row.maps_url,
    phonePrimary: row.phone_primary,
    phoneSecondary: row.phone_secondary,
    overallStatus: row.overall_status,
    announcement: row.announcement,
    amenities: parseAmenities(row.amenities),
    updatedAt:
      row.updated_at instanceof Date
        ? row.updated_at.toISOString()
        : String(row.updated_at),
  };
}

function mapRoom(row: RoomRow): PgRoom {
  return {
    id: Number(row.id),
    title: row.title,
    gender: row.gender,
    acType: row.ac_type,
    totalBeds: Number(row.total_beds),
    availableBeds: Number(row.available_beds),
    monthlyRent: Number(row.monthly_rent),
    securityDeposit: Number(row.security_deposit),
    highlights: row.highlights,
    isActive: Boolean(row.is_active),
    sortOrder: Number(row.sort_order),
    updatedAt:
      row.updated_at instanceof Date
        ? row.updated_at.toISOString()
        : String(row.updated_at),
  };
}

export async function getAvailability(includeInactive = false): Promise<AvailabilityPayload> {
  if (shouldUseBlobBackend()) {
    const state = await readBlobState();
    return buildPayload(state.settings, state.rooms, includeInactive);
  }

  const settingsRows = await sql<SettingsRow>(
    `SELECT headline, property_name, subtitle, address, landmark, maps_url,
            phone_primary, phone_secondary, overall_status, announcement, amenities, updated_at
     FROM property_settings
     WHERE id = 1`,
  );

  let settingsRow = settingsRows[0];
  if (!settingsRow) {
    await sql(`INSERT INTO property_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING`);
    const retry = await sql<SettingsRow>(
      `SELECT headline, property_name, subtitle, address, landmark, maps_url,
              phone_primary, phone_secondary, overall_status, announcement, amenities, updated_at
       FROM property_settings
       WHERE id = 1`,
    );
    settingsRow = retry[0];
  }

  const roomRows = await sql<RoomRow>(
    `SELECT id, title, gender, ac_type, total_beds, available_beds, monthly_rent,
            security_deposit, highlights, is_active, sort_order, updated_at
     FROM room_listings
     ORDER BY gender ASC, sort_order ASC, id ASC`,
  );

  return buildPayload(mapSettings(settingsRow), roomRows.map(mapRoom), includeInactive);
}

export interface UpdateSettingsInput {
  headline?: string;
  propertyName?: string;
  subtitle?: string;
  address?: string;
  landmark?: string;
  mapsUrl?: string;
  phonePrimary?: string;
  phoneSecondary?: string;
  overallStatus?: OverallStatus;
  announcement?: string;
  amenities?: string[];
}

export async function updateSettings(input: UpdateSettingsInput): Promise<PgSettings> {
  if (shouldUseBlobBackend()) {
    const state = await readBlobState();
    const now = new Date().toISOString();
    state.settings = {
      ...state.settings,
      headline: input.headline ?? state.settings.headline,
      propertyName: input.propertyName ?? state.settings.propertyName,
      subtitle: input.subtitle ?? state.settings.subtitle,
      address: input.address ?? state.settings.address,
      landmark: input.landmark ?? state.settings.landmark,
      mapsUrl: input.mapsUrl ?? state.settings.mapsUrl,
      phonePrimary: input.phonePrimary ?? state.settings.phonePrimary,
      phoneSecondary: input.phoneSecondary ?? state.settings.phoneSecondary,
      overallStatus: input.overallStatus ?? state.settings.overallStatus,
      announcement: input.announcement ?? state.settings.announcement,
      amenities: input.amenities ?? state.settings.amenities,
      updatedAt: now,
    };
    await writeBlobState(state);
    return state.settings;
  }

  const current = (await getAvailability(true)).settings;
  const next: PgSettings = {
    ...current,
    headline: input.headline ?? current.headline,
    propertyName: input.propertyName ?? current.propertyName,
    subtitle: input.subtitle ?? current.subtitle,
    address: input.address ?? current.address,
    landmark: input.landmark ?? current.landmark,
    mapsUrl: input.mapsUrl ?? current.mapsUrl,
    phonePrimary: input.phonePrimary ?? current.phonePrimary,
    phoneSecondary: input.phoneSecondary ?? current.phoneSecondary,
    overallStatus: input.overallStatus ?? current.overallStatus,
    announcement: input.announcement ?? current.announcement,
    amenities: input.amenities ?? current.amenities,
  };

  const rows = await sql<SettingsRow>(
    `UPDATE property_settings
     SET headline = $1,
         property_name = $2,
         subtitle = $3,
         address = $4,
         landmark = $5,
         maps_url = $6,
         phone_primary = $7,
         phone_secondary = $8,
         overall_status = $9,
         announcement = $10,
         amenities = $11::jsonb,
         updated_at = NOW()
     WHERE id = 1
     RETURNING headline, property_name, subtitle, address, landmark, maps_url,
               phone_primary, phone_secondary, overall_status, announcement, amenities, updated_at`,
    [
      next.headline,
      next.propertyName,
      next.subtitle,
      next.address,
      next.landmark,
      next.mapsUrl,
      next.phonePrimary,
      next.phoneSecondary,
      next.overallStatus,
      next.announcement,
      JSON.stringify(next.amenities),
    ],
  );

  return mapSettings(rows[0]);
}

export interface CreateRoomInput {
  title: string;
  gender: RoomGender;
  acType: AcType;
  totalBeds: number;
  availableBeds: number;
  monthlyRent: number;
  securityDeposit: number;
  highlights: string;
  isActive: boolean;
}

export async function createRoom(input: CreateRoomInput): Promise<PgRoom> {
  if (shouldUseBlobBackend()) {
    const state = await readBlobState();
    if (state.rooms.length >= 50) {
      throw new Error("Maximum of 50 room listings reached.");
    }
    const now = new Date().toISOString();
    const maxSort = state.rooms.reduce((acc, r) => Math.max(acc, r.sortOrder), 0);
    const room: PgRoom = {
      id: state.nextRoomId++,
      title: input.title,
      gender: input.gender,
      acType: input.acType,
      totalBeds: input.totalBeds,
      availableBeds: Math.min(input.availableBeds, input.totalBeds),
      monthlyRent: input.monthlyRent,
      securityDeposit: input.securityDeposit,
      highlights: input.highlights,
      isActive: input.isActive,
      sortOrder: maxSort + 1,
      updatedAt: now,
    };
    state.rooms.push(room);
    state.settings.updatedAt = now;
    await writeBlobState(state);
    return room;
  }

  const countRows = await sql<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM room_listings`,
  );
  if (Number(countRows[0]?.count ?? 0) >= 50) {
    throw new Error("Maximum of 50 room listings reached.");
  }

  const rows = await sql<RoomRow>(
    `INSERT INTO room_listings (
       title, gender, ac_type, total_beds, available_beds,
       monthly_rent, security_deposit, highlights, is_active, sort_order
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM room_listings))
     RETURNING id, title, gender, ac_type, total_beds, available_beds, monthly_rent,
               security_deposit, highlights, is_active, sort_order, updated_at`,
    [
      input.title,
      input.gender,
      input.acType,
      input.totalBeds,
      Math.min(input.availableBeds, input.totalBeds),
      input.monthlyRent,
      input.securityDeposit,
      input.highlights,
      input.isActive,
    ],
  );
  await sql(`UPDATE property_settings SET updated_at = NOW() WHERE id = 1`);
  return mapRoom(rows[0]);
}

export interface UpdateRoomInput {
  title?: string;
  gender?: RoomGender;
  acType?: AcType;
  totalBeds?: number;
  availableBeds?: number;
  monthlyRent?: number;
  securityDeposit?: number;
  highlights?: string;
  isActive?: boolean;
}

export async function updateRoom(id: number, input: UpdateRoomInput): Promise<PgRoom | null> {
  if (shouldUseBlobBackend()) {
    const state = await readBlobState();
    const index = state.rooms.findIndex((r) => r.id === id);
    if (index === -1) return null;

    const existing = state.rooms[index];
    const nextTotal = input.totalBeds ?? existing.totalBeds;
    const rawAvail = input.availableBeds ?? existing.availableBeds;
    const nextAvail = Math.max(0, Math.min(rawAvail, nextTotal));
    const now = new Date().toISOString();

    const updated: PgRoom = {
      ...existing,
      title: input.title ?? existing.title,
      gender: input.gender ?? existing.gender,
      acType: input.acType ?? existing.acType,
      totalBeds: nextTotal,
      availableBeds: nextAvail,
      monthlyRent: input.monthlyRent ?? existing.monthlyRent,
      securityDeposit: input.securityDeposit ?? existing.securityDeposit,
      highlights: input.highlights ?? existing.highlights,
      isActive: input.isActive ?? existing.isActive,
      updatedAt: now,
    };
    state.rooms[index] = updated;
    state.settings.updatedAt = now;
    await writeBlobState(state);
    return updated;
  }

  const existingRows = await sql<RoomRow>(
    `SELECT id, title, gender, ac_type, total_beds, available_beds, monthly_rent,
            security_deposit, highlights, is_active, sort_order, updated_at
     FROM room_listings
     WHERE id = $1`,
    [id],
  );
  const existing = existingRows[0];
  if (!existing) return null;

  const nextTotalBeds = input.totalBeds ?? Number(existing.total_beds);
  const rawAvail = input.availableBeds ?? Number(existing.available_beds);
  const nextAvailableBeds = Math.max(0, Math.min(rawAvail, nextTotalBeds));

  const rows = await sql<RoomRow>(
    `UPDATE room_listings
     SET title = $1,
         gender = $2,
         ac_type = $3,
         total_beds = $4,
         available_beds = $5,
         monthly_rent = $6,
         security_deposit = $7,
         highlights = $8,
         is_active = $9,
         updated_at = NOW()
     WHERE id = $10
     RETURNING id, title, gender, ac_type, total_beds, available_beds, monthly_rent,
               security_deposit, highlights, is_active, sort_order, updated_at`,
    [
      input.title ?? existing.title,
      input.gender ?? existing.gender,
      input.acType ?? existing.ac_type,
      nextTotalBeds,
      nextAvailableBeds,
      input.monthlyRent ?? Number(existing.monthly_rent),
      input.securityDeposit ?? Number(existing.security_deposit),
      input.highlights ?? existing.highlights,
      input.isActive ?? Boolean(existing.is_active),
      id,
    ],
  );
  await sql(`UPDATE property_settings SET updated_at = NOW() WHERE id = 1`);
  return mapRoom(rows[0]);
}

export async function deleteRoom(id: number): Promise<boolean> {
  if (shouldUseBlobBackend()) {
    const state = await readBlobState();
    const before = state.rooms.length;
    state.rooms = state.rooms.filter((r) => r.id !== id);
    if (state.rooms.length === before) return false;
    state.settings.updatedAt = new Date().toISOString();
    await writeBlobState(state);
    return true;
  }

  const rows = await sql<{ id: number }>(
    `DELETE FROM room_listings WHERE id = $1 RETURNING id`,
    [id],
  );
  if (rows.length > 0) {
    await sql(`UPDATE property_settings SET updated_at = NOW() WHERE id = 1`);
    return true;
  }
  return false;
}
