import { del as delBlob, get as getBlob, put as putBlob } from "@vercel/blob";
import { isBlobStorageConfigured, resolveDatabaseUrl, sql } from "@/lib/db";
import type {
  AvailabilityPayload,
  OverallStatus,
  PgFloor,
  PgPhoto,
  PgSettings,
} from "@/lib/types";

const BLOB_STATE_PATH = "house78/state-v2.json";

interface PersistedState {
  settings: PgSettings;
  floors: PgFloor[];
  photos: PgPhoto[];
}

function shouldUseBlobBackend(): boolean {
  return resolveDatabaseUrl() === "" && isBlobStorageConfigured();
}

export function defaultPersistedState(): PersistedState {
  const now = new Date().toISOString();
  return {
    settings: {
      headline: "TO-LET",
      propertyName: "House No. 78 PG",
      subtitle: "PG FOR BOYS / GIRLS",
      isNewlyBuilt: true,
      address: "House No. 78, Modern Valley, Khanpur, Near CU",
      landmark: "Newly built independent house · Near Chandigarh University",
      mapsUrl: "https://maps.app.goo.gl/oRfvaTFHebt2r6Y36?g_st=iw",
      phonePrimary: "7986988970",
      phoneSecondary: "9646103945",
      rentMin: 9000,
      rentMax: 10000,
      overallStatus: "available",
      announcement: "",
      amenities: [
        "Attached Washrooms",
        "Study Table & Almirah",
        "Wi-Fi",
        "Fridge",
        "Washing Machine",
      ],
      updatedAt: now,
    },
    floors: [
      { id: "ground", name: "Ground Floor", totalRooms: 4, bookedRooms: 1, sortOrder: 1 },
      { id: "first", name: "First Floor", totalRooms: 4, bookedRooms: 0, sortOrder: 2 },
      { id: "second", name: "Second Floor", totalRooms: 4, bookedRooms: 1, sortOrder: 3 },
      { id: "third", name: "Third Floor", totalRooms: 2, bookedRooms: 0, sortOrder: 4 },
    ],
    photos: [],
  };
}

function buildPayload(state: PersistedState): AvailabilityPayload {
  const floors = [...state.floors].sort((a, b) => a.sortOrder - b.sortOrder);
  let totalRooms = 0;
  let bookedRooms = 0;
  for (const floor of floors) {
    totalRooms += floor.totalRooms;
    bookedRooms += Math.min(floor.bookedRooms, floor.totalRooms);
  }
  const availableRooms = Math.max(0, totalRooms - bookedRooms);

  return {
    settings: state.settings,
    floors,
    photos: state.photos ?? [],
    summary: {
      totalRooms,
      bookedRooms,
      availableRooms,
    },
  };
}

async function readState(): Promise<PersistedState> {
  if (shouldUseBlobBackend()) {
    try {
      const result = await getBlob(BLOB_STATE_PATH, {
        access: "private",
        useCache: false,
      });
      if (result && result.statusCode === 200) {
        const text = await new Response(result.stream).text();
        const parsed = JSON.parse(text) as PersistedState;
        if (parsed && parsed.settings && Array.isArray(parsed.floors)) {
          return {
            settings: parsed.settings,
            floors: parsed.floors,
            photos: Array.isArray(parsed.photos) ? parsed.photos : [],
          };
        }
      }
    } catch {
      // Seed defaults if state-v2 does not exist yet
    }
    const initial = defaultPersistedState();
    await writeState(initial).catch(() => {});
    return initial;
  }

  // Postgres or local PGlite
  await sql(
    `CREATE TABLE IF NOT EXISTS pg_state_store (
       id INTEGER PRIMARY KEY CHECK (id = 1),
       payload JSONB NOT NULL,
       updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
     )`,
  );
  const rows = await sql<{ payload: PersistedState | string }>(
    `SELECT payload FROM pg_state_store WHERE id = 1`,
  );
  if (rows[0]?.payload) {
    const raw = rows[0].payload;
    const parsed = (typeof raw === "string" ? JSON.parse(raw) : raw) as PersistedState;
    if (parsed && parsed.settings && Array.isArray(parsed.floors)) {
      return {
        settings: parsed.settings,
        floors: parsed.floors,
        photos: Array.isArray(parsed.photos) ? parsed.photos : [],
      };
    }
  }
  const initial = defaultPersistedState();
  await writeState(initial);
  return initial;
}

async function writeState(state: PersistedState): Promise<void> {
  if (shouldUseBlobBackend()) {
    await putBlob(BLOB_STATE_PATH, JSON.stringify(state), {
      access: "private",
      allowOverwrite: true,
      addRandomSuffix: false,
      contentType: "application/json",
    });
    return;
  }

  await sql(
    `INSERT INTO pg_state_store (id, payload, updated_at)
     VALUES (1, $1::jsonb, NOW())
     ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
    [JSON.stringify(state)],
  );
}

export async function getAvailability(): Promise<AvailabilityPayload> {
  const state = await readState();
  return buildPayload(state);
}

export interface UpdateSettingsInput {
  headline?: string;
  propertyName?: string;
  subtitle?: string;
  isNewlyBuilt?: boolean;
  address?: string;
  landmark?: string;
  mapsUrl?: string;
  phonePrimary?: string;
  phoneSecondary?: string;
  rentMin?: number;
  rentMax?: number;
  overallStatus?: OverallStatus;
  announcement?: string;
  amenities?: string[];
}

export async function updateSettings(input: UpdateSettingsInput): Promise<AvailabilityPayload> {
  const state = await readState();
  const nextRentMin = input.rentMin ?? state.settings.rentMin;
  const nextRentMax = Math.max(nextRentMin, input.rentMax ?? state.settings.rentMax);

  state.settings = {
    ...state.settings,
    headline: input.headline ?? state.settings.headline,
    propertyName: input.propertyName ?? state.settings.propertyName,
    subtitle: input.subtitle ?? state.settings.subtitle,
    isNewlyBuilt: input.isNewlyBuilt ?? state.settings.isNewlyBuilt,
    address: input.address ?? state.settings.address,
    landmark: input.landmark ?? state.settings.landmark,
    mapsUrl: input.mapsUrl ?? state.settings.mapsUrl,
    phonePrimary: input.phonePrimary ?? state.settings.phonePrimary,
    phoneSecondary: input.phoneSecondary ?? state.settings.phoneSecondary,
    rentMin: nextRentMin,
    rentMax: nextRentMax,
    overallStatus: input.overallStatus ?? state.settings.overallStatus,
    announcement: input.announcement ?? state.settings.announcement,
    amenities: input.amenities ?? state.settings.amenities,
    updatedAt: new Date().toISOString(),
  };

  await writeState(state);
  return buildPayload(state);
}

export interface UpdateFloorInput {
  name?: string;
  totalRooms?: number;
  bookedRooms?: number;
}

export async function updateFloor(
  floorId: string,
  input: UpdateFloorInput,
): Promise<AvailabilityPayload | null> {
  const state = await readState();
  const idx = state.floors.findIndex((f) => f.id === floorId);
  if (idx === -1) return null;

  const existing = state.floors[idx];
  const nextTotal = input.totalRooms ?? existing.totalRooms;
  const rawBooked = input.bookedRooms ?? existing.bookedRooms;
  const nextBooked = Math.max(0, Math.min(rawBooked, nextTotal));

  state.floors[idx] = {
    ...existing,
    name: input.name ?? existing.name,
    totalRooms: nextTotal,
    bookedRooms: nextBooked,
  };
  state.settings.updatedAt = new Date().toISOString();

  // Auto-keep overall status sensible if all rooms become booked or reopened
  const totalAvailable = state.floors.reduce(
    (sum, f) => sum + Math.max(0, f.totalRooms - f.bookedRooms),
    0,
  );
  if (totalAvailable === 0) {
    state.settings.overallStatus = "full";
  } else if (state.settings.overallStatus === "full") {
    state.settings.overallStatus = totalAvailable <= 2 ? "limited" : "available";
  }

  await writeState(state);
  return buildPayload(state);
}

// Local dev in-memory photo store fallback when Vercel Blob is not configured
const globalForPhotos = globalThis as typeof globalThis & {
  __house78LocalPhotos?: Map<string, { data: Buffer; contentType: string }>;
};

function getLocalPhotoMap() {
  globalForPhotos.__house78LocalPhotos ??= new Map();
  return globalForPhotos.__house78LocalPhotos;
}

export async function addPhoto(input: {
  id: string;
  buffer: Buffer;
  contentType: string;
  extension: string;
  caption: string;
}): Promise<AvailabilityPayload> {
  const state = await readState();
  if (state.photos.length >= 16) {
    throw new Error("Maximum of 16 photos reached. Delete an existing photo first.");
  }

  const pathname = `house78/photos/${input.id}.${input.extension}`;

  if (isBlobStorageConfigured()) {
    await putBlob(pathname, input.buffer, {
      access: "private",
      allowOverwrite: true,
      addRandomSuffix: false,
      contentType: input.contentType,
    });
  } else {
    getLocalPhotoMap().set(pathname, {
      data: input.buffer,
      contentType: input.contentType,
    });
  }

  state.photos.push({
    id: input.id,
    pathname,
    caption: input.caption,
    contentType: input.contentType,
    uploadedAt: new Date().toISOString(),
  });
  state.settings.updatedAt = new Date().toISOString();
  await writeState(state);
  return buildPayload(state);
}

export async function deletePhoto(photoId: string): Promise<AvailabilityPayload | null> {
  const state = await readState();
  const target = state.photos.find((p) => p.id === photoId);
  if (!target) return null;

  if (isBlobStorageConfigured()) {
    await delBlob(target.pathname).catch(() => {});
  } else {
    getLocalPhotoMap().delete(target.pathname);
  }

  state.photos = state.photos.filter((p) => p.id !== photoId);
  state.settings.updatedAt = new Date().toISOString();
  await writeState(state);
  return buildPayload(state);
}

export async function readPhotoBinary(
  photoId: string,
): Promise<{ buffer: Buffer; contentType: string } | null> {
  const state = await readState();
  const target = state.photos.find((p) => p.id === photoId);
  if (!target) return null;

  if (isBlobStorageConfigured()) {
    try {
      const result = await getBlob(target.pathname, {
        access: "private",
        useCache: true,
      });
      if (!result || result.statusCode !== 200) return null;
      const arrBuf = await new Response(result.stream).arrayBuffer();
      return {
        buffer: Buffer.from(arrBuf),
        contentType: target.contentType || result.blob.contentType || "image/jpeg",
      };
    } catch {
      return null;
    }
  }

  const local = getLocalPhotoMap().get(target.pathname);
  if (!local) return null;
  return { buffer: local.data, contentType: local.contentType };
}
