import Link from "next/link";
import { ArrowUpRight, FileDown, Lock, Phone } from "lucide-react";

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
    <header className="sticky top-0 z-40 border-b border-[#E5E7EB] bg-[#FAFAFA]/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-baseline gap-2.5 min-w-0 group"
        >
          <span className="font-display text-base font-semibold tracking-tight text-[#111827] truncate">
            {propertyName}
          </span>
          <span className="hidden text-xs text-[#6B7280] sm:inline truncate">
            Modern Valley, Khanpur
          </span>
        </Link>

        {isOwnerArea ? (
          <nav className="flex items-center gap-1">
            <Link
              href="/"
              className="rounded-md px-2.5 py-1.5 text-xs font-medium text-[#525B6B] transition-colors hover:bg-[#F3F4F6] hover:text-[#111827] sm:text-sm"
            >
              Live Site
            </Link>
            <Link
              href="/board"
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
                activePath === "/board"
                  ? "bg-[#111827] text-white"
                  : "text-[#525B6B] hover:bg-[#F3F4F6] hover:text-[#111827]"
              }`}
            >
              <FileDown className="h-3.5 w-3.5" />
              <span>Flex PDF</span>
            </Link>
            <Link
              href="/admin"
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
                activePath === "/admin"
                  ? "bg-[#111827] text-white"
                  : "text-[#525B6B] hover:bg-[#F3F4F6] hover:text-[#111827]"
              }`}
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Admin</span>
            </Link>
          </nav>
        ) : (
          <div className="flex items-center gap-4">
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#525B6B] transition-colors hover:text-[#111827] sm:text-sm"
            >
              <span>Directions</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            <a
              href={`tel:${phonePrimary}`}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-md bg-[#111827] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#1F2937]"
            >
              <Phone className="h-3.5 w-3.5" />
              <span>Call owner</span>
            </a>
          </div>
        )}
      </div>
    </header>
  );
}
