import { AdminShell } from "@/components/AdminShell";
import { AdminSettingsClient } from "@/components/admin/AdminSettingsClient";
import { requireAdmin } from "@/lib/supabase/auth";
import { getStoreSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const session = await requireAdmin("/admin/settings");
  const settings = await getStoreSettings();

  return (
    <AdminShell profile={session.profile} settings={settings}>
      <AdminSettingsClient initialSettings={settings} />
    </AdminShell>
  );
}
