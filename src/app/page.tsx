import { AvailabilityBoard } from "@/components/availability-board";
import { SiteHeader } from "@/components/site-header";
import { getAvailability } from "@/lib/pg-data";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const initialData = await getAvailability(false);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader activePath="/" propertyName={initialData.settings.propertyName} />
      <AvailabilityBoard initialData={initialData} />
    </div>
  );
}
