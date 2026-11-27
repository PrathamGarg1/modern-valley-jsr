import Link from "next/link";
import { ExternalLink, FileDown, Lock, MapPin, Phone } from "lucide-react";

interface SiteHeaderProps {
  activePath: "/" | "/board" | "/admin";
  propertyName?: string;
  mapsUrl?: string;
  phonePrimary?: string;
}

export function SiteHeader({
  activePath,
  propertyName = "House No. 78 PG",
  mapsUrl = "https://maps.app.goo.gl/oRfvaTFHebt2r6Y36?g_st=iw",
  phonePrimary = "7986988970",
}: SiteHeaderProps) {
  const isOwnerArea = activePath === "/admin" || activePath === "/board";

  return (
    <header className="sticky top-0 z-40 border-b border-[#DBE3EE] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 group min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#D90429] text-white shadow-xs transition-transform group-hover:scale-[1.03]">
            <span className="font-display text-lg font-extrabold tracking-wide leading-none">
              78
            </span>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-sm font-extrabold tracking-tight text-[#0B1F3A] sm:text-base">
                {propertyName}
              </span>
              <span className="rounded bg-[#FFD400] px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0B1F3A]">
                NEW
              </span>
            </div>
            <p className="flex items-center gap-1 truncate text-[11px] font-medium text-slate-500">
              <MapPin className="h-3 w-3 shrink-0 text-[#D90429]" />
              Modern Valley, Khanpur · Near CU
            </p>
          </div>
        </Link>

        {isOwnerArea ? (
          <nav className="flex items-center gap-1.5 sm:gap-2">
            <Link
              href="/"
              className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#0B1F3A] sm:px-3 sm:text-sm"
            >
              Live Site
            </Link>
            <Link
              href="/board"
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors sm:px-3 sm:text-sm ${
                activePath === "/board"
                  ? "bg-[#0B1F3A] text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-[#0B1F3A]"
              }`}
            >
              <FileDown className="h-3.5 w-3.5" />
              <span>Flex PDF</span>
            </Link>
            <Link
              href="/admin"
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors sm:px-3 sm:text-sm ${
                activePath === "/admin"
                  ? "border-[#0B1F3A] bg-[#0B1F3A] text-white"
                  : "border-[#DBE3EE] bg-slate-50 text-[#0B1F3A] hover:bg-slate-100"
              }`}
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Admin</span>
            </Link>
          </nav>
        ) : (
          <div className="flex items-center gap-2">
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DBE3EE] bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-[#0B1F3A] transition-colors hover:bg-slate-100"
            >
              <ExternalLink className="h-3.5 w-3.5 text-[#D90429]" />
              <span>Location</span>
            </a>
            <a
              href={`tel:${phonePrimary}`}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#14325B]"
            >
              <Phone className="h-3.5 w-3.5 text-[#FFD400]" />
              <span>Call Now</span>
            </a>
          </div>
        )}
      </div>
    </header>
  );
}
