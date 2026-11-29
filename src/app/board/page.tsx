import { BoardStudio } from "@/components/board-studio";
import { SiteHeader } from "@/components/site-header";
import { getAvailability } from "@/lib/pg-data";

export const dynamic = "force-dynamic";

export default async function BoardPage() {
  const { settings } = await getAvailability();

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader activePath="/board" propertyName={settings.propertyName} />
      <BoardStudio settings={settings} />
    </div>
  );
}
