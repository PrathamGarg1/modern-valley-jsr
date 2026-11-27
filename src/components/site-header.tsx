import Link from "next/link";
import { FileDown, Lock, MapPin } from "lucide-react";

interface SiteHeaderProps {
  activePath: "/" | "/board" | "/admin";
  propertyName?: string;
}

export function SiteHeader({
  activePath,
  propertyName = "House No. 78 PG",
}: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-[#DBE3EE] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 group">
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
              <span className="hidden rounded bg-[#FFD400] px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0B1F3A] sm:inline-block">
                TO-LET
              </span>
            </div>
            <p className="flex items-center gap-1 truncate text-[11px] font-medium text-slate-500">
              <MapPin className="h-3 w-3 shrink-0 text-[#D90429]" />
              Modern Valley, Khanpur · Near CU
            </p>
          </div>
        </Link>

        <nav className="flex items-center gap-1.5 sm:gap-2">
          <Link
            href="/"
            className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors sm:px-3 sm:text-sm ${
              activePath === "/"
                ? "bg-[#0B1F3A] text-white"
                : "text-slate-600 hover:bg-slate-100 hover:text-[#0B1F3A]"
            }`}
          >
            Availability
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
            <span>Sign Board PDF</span>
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
            <span className="hidden xs:inline sm:inline">Owner</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
