import { AdminConsole } from "@/components/admin-console";
import { SiteHeader } from "@/components/site-header";
import { getAvailability } from "@/lib/pg-data";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const { settings } = await getAvailability(false);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader activePath="/admin" propertyName={settings.propertyName} />
      <AdminConsole />
    </div>
  );
}
