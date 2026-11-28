import Link from "next/link";
import { ArrowUpRight, FileDown, Lock, MapPin, Phone } from "lucide-react";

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
    <header className="sticky top-0 z-40 border-b border-[#E3DFD6] bg-white/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-3 min-w-0 group">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F1E36] text-white ring-1 ring-[#C68A2E]/40 shadow-xs transition-transform group-hover:scale-[1.02]">
            <span className="font-display text-base font-extrabold tracking-tight text-[#F3D08B]">
              78
            </span>
          </div>
          <div className="min-w-0">
            <span className="block truncate font-display text-base font-bold tracking-tight text-[#0F1E36]">
              {propertyName}
            </span>
            <p className="flex items-center gap-1 truncate text-xs text-[#5A677A]">
              <MapPin className="h-3 w-3 shrink-0 text-[#C68A2E]" />
              <span>Modern Valley, Khanpur · Near CU</span>
            </p>
          </div>
        </Link>

        {isOwnerArea ? (
          <nav className="flex items-center gap-1.5">
            <Link
              href="/"
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-[#526074] transition-colors hover:bg-[#F5F3EE] hover:text-[#0F1E36] sm:text-sm"
            >
              Live Site
            </Link>
            <Link
              href="/board"
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                activePath === "/board"
                  ? "bg-[#0F1E36] text-white"
                  : "text-[#526074] hover:bg-[#F5F3EE] hover:text-[#0F1E36]"
              }`}
            >
              <FileDown className="h-3.5 w-3.5" />
              <span>Flex PDF</span>
            </Link>
            <Link
              href="/admin"
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                activePath === "/admin"
                  ? "border-[#0F1E36] bg-[#0F1E36] text-white"
                  : "border-[#E3DFD6] bg-[#F5F3EE] text-[#0F1E36] hover:bg-[#ECE8DF]"
              }`}
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Admin</span>
            </Link>
          </nav>
        ) : (
          <div className="flex items-center gap-2.5">
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E3DFD6] bg-[#FAF9F6] px-3 py-2 text-xs font-semibold text-[#0F1E36] transition-colors hover:border-[#C68A2E]/60 hover:bg-white"
            >
              <span>Directions</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#C68A2E]" />
            </a>
            <a
              href={`tel:${phonePrimary}`}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-[#0F1E36] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#193054]"
            >
              <Phone className="h-3.5 w-3.5 text-[#F3D08B]" />
              <span>Call Now</span>
            </a>
          </div>
        )}
      </div>
    </header>
  );
}
