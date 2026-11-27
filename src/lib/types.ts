export type OverallStatus = "available" | "limited" | "full";

export interface PgSettings {
  headline: string;
  propertyName: string;
  subtitle: string;
  isNewlyBuilt: boolean;
  address: string;
  landmark: string;
  mapsUrl: string;
  phonePrimary: string;
  phoneSecondary: string;
  rentMin: number;
  rentMax: number;
  overallStatus: OverallStatus;
  announcement: string;
  amenities: string[];
  updatedAt: string;
}

export interface PgFloor {
  id: string;
  name: string;
  totalRooms: number;
  bookedRooms: number;
  sortOrder: number;
}

export interface PgPhoto {
  id: string;
  pathname: string;
  caption: string;
  contentType: string;
  uploadedAt: string;
}

export interface AvailabilityPayload {
  settings: PgSettings;
  floors: PgFloor[];
  photos: PgPhoto[];
  summary: {
    totalRooms: number;
    bookedRooms: number;
    availableRooms: number;
  };
}

export type BoardSchemeId = "classic-signal" | "campus-trust" | "high-vis-sun";
export type BoardSizeId = "3x2ft" | "4x3ft" | "2x3ft" | "a3";

export interface BoardColorScheme {
  id: BoardSchemeId;
  name: string;
  badge: string;
  whyItWorks: string;
  headerBg: string;
  headerText: string;
  headerBorder: string;
  ribbonBg: string;
  ribbonText: string;
  bodyBg: string;
  bodyText: string;
  phoneAccent: string;
  phoneText: string;
  qrFrameBg: string;
  qrHeaderBg: string;
  qrHeaderText: string;
  footerBg: string;
  footerText: string;
  footerAccent: string;
}

export const BOARD_COLOR_SCHEMES: Record<BoardSchemeId, BoardColorScheme> = {
  "classic-signal": {
    id: "classic-signal",
    name: "Classic Signal (Red + Yellow + Navy)",
    badge: "Highest Road Visibility",
    whyItWorks:
      "Signal Red stops eyes from 80+ ft (universal Indian TO-LET cue), Highway Yellow maximizes daylight & dusk luminance contrast, and Deep Navy builds parent trust for Boys/Girls PGs.",
    headerBg: "#D90429",
    headerText: "#FFFFFF",
    headerBorder: "#FFFFFF",
    ribbonBg: "#FFD400",
    ribbonText: "#0B1F3A",
    bodyBg: "#FFFFFF",
    bodyText: "#0B1F3A",
    phoneAccent: "#D90429",
    phoneText: "#0B1F3A",
    qrFrameBg: "#FFFFFF",
    qrHeaderBg: "#0B1F3A",
    qrHeaderText: "#FFD400",
    footerBg: "#0B1F3A",
    footerText: "#FFFFFF",
    footerAccent: "#FFD400",
  },
  "campus-trust": {
    id: "campus-trust",
    name: "Campus Trust (Royal Navy + Amber)",
    badge: "Parent-Preferred",
    whyItWorks:
      "Deep Royal Navy signals safety, discipline, and clean management — ideal for university parents visiting Modern Valley — while high-chroma Amber keeps TO-LET and phone numbers crisp.",
    headerBg: "#0B1F3A",
    headerText: "#FFD400",
    headerBorder: "#FFD400",
    ribbonBg: "#D90429",
    ribbonText: "#FFFFFF",
    bodyBg: "#F8FAFC",
    bodyText: "#0B1F3A",
    phoneAccent: "#0B1F3A",
    phoneText: "#0B1F3A",
    qrFrameBg: "#FFFFFF",
    qrHeaderBg: "#D90429",
    qrHeaderText: "#FFFFFF",
    footerBg: "#0B1F3A",
    footerText: "#FFFFFF",
    footerAccent: "#FFD400",
  },
  "high-vis-sun": {
    id: "high-vis-sun",
    name: "High-Vis Street (Yellow + Jet Black)",
    badge: "Best Under Streetlights",
    whyItWorks:
      "Black on Signal Yellow delivers the highest contrast ratio under shade, overcast skies, and warm sodium streetlamps — borrowed directly from highway directional signage.",
    headerBg: "#D90429",
    headerText: "#FFFFFF",
    headerBorder: "#FFD400",
    ribbonBg: "#111827",
    ribbonText: "#FFD400",
    bodyBg: "#FFD400",
    bodyText: "#111827",
    phoneAccent: "#D90429",
    phoneText: "#111827",
    qrFrameBg: "#FFFFFF",
    qrHeaderBg: "#111827",
    qrHeaderText: "#FFFFFF",
    footerBg: "#111827",
    footerText: "#FFFFFF",
    footerAccent: "#FFD400",
  },
};

export interface BoardSizeSpec {
  id: BoardSizeId;
  label: string;
  dimensionsLabel: string;
  useCase: string;
  orientation: "landscape" | "portrait";
  widthPt: number;
  heightPt: number;
  aspectRatio: string;
}

export const BOARD_SIZE_SPECS: Record<BoardSizeId, BoardSizeSpec> = {
  "3x2ft": {
    id: "3x2ft",
    label: "3 ft × 2 ft (Horizontal)",
    dimensionsLabel: "36 × 24 inches (1:1 Print Vector)",
    useCase: "Standard horizontal front gate & boundary wall flex",
    orientation: "landscape",
    widthPt: 2592,
    heightPt: 1728,
    aspectRatio: "3 / 2",
  },
  "2x3ft": {
    id: "2x3ft",
    label: "2 ft × 3 ft (Vertical)",
    dimensionsLabel: "24 × 36 inches (1:1 Print Vector)",
    useCase: "Vertical gate pillar, electric pole, or standee flex",
    orientation: "portrait",
    widthPt: 1728,
    heightPt: 2592,
    aspectRatio: "2 / 3",
  },
  "4x3ft": {
    id: "4x3ft",
    label: "4 ft × 3 ft (Large Horizontal)",
    dimensionsLabel: "48 × 36 inches (1:1 Print Vector)",
    useCase: "Large roadside iron-frame flex visible from passing scooters",
    orientation: "landscape",
    widthPt: 3456,
    heightPt: 2592,
    aspectRatio: "4 / 3",
  },
  a3: {
    id: "a3",
    label: "A3 Poster (Horizontal)",
    dimensionsLabel: "16.5 × 11.7 inches (A3 Landscape)",
    useCase: "Quick laminated print-shop poster for walls & notice boards",
    orientation: "landscape",
    widthPt: 1190.55,
    heightPt: 841.89,
    aspectRatio: "1.414 / 1",
  },
};

export function formatIndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) {
    return `${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  if (digits.length === 12 && digits.startsWith("91")) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  return raw.trim();
}

export function cleanPhoneDigits(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) return digits;
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  return digits.slice(0, 15);
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const digits = cleanPhoneDigits(phone);
  const full = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${full}?text=${encodeURIComponent(message)}`;
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatRentRange(rentMin: number, rentMax: number): string {
  if (rentMin >= rentMax) {
    return formatInr(rentMin);
  }
  return `${formatInr(rentMin)} – ${formatInr(rentMax)}`;
}

export function sanitizeHttpUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed || trimmed.length > 512) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}
