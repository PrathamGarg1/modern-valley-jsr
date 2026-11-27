import { headers } from "next/headers";
import { BoardStudio } from "@/components/board-studio";
import { SiteHeader } from "@/components/site-header";
import { getAvailability } from "@/lib/pg-data";

export const dynamic = "force-dynamic";

export default async function BoardPage() {
  const { settings } = await getAvailability(false);
  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host")?.split(",")[0]?.trim() || hdrs.get("host") || "";
  const proto =
    hdrs.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
    (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
  const defaultOrigin = host ? `${proto}://${host}` : "https://house78-pg.example.com";

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader activePath="/board" propertyName={settings.propertyName} />
      <BoardStudio settings={settings} defaultOrigin={defaultOrigin} />
    </div>
  );
}
