import { asc, eq } from "drizzle-orm";
import { admins, borrowingRules, db, librarySettings } from "@/db";
import { ensureDefaultBorrowingRules } from "@/db/rules";
import { PengaturanClient } from "@/components/admin/PengaturanClient";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminPengaturanPage() {
  const currentAdmin = await requireAdmin();
  await ensureDefaultBorrowingRules();
  const rules = await db.select().from(borrowingRules).orderBy(asc(borrowingRules.memberType));
  const [settingsRow] = await db
    .select()
    .from(librarySettings)
    .where(eq(librarySettings.id, "default"))
    .limit(1);

  const adminsList = await db
    .select({
      id: admins.id,
      username: admins.username,
      fullName: admins.fullName,
      role: admins.role,
      isActive: admins.isActive,
    })
    .from(admins)
    .orderBy(asc(admins.username));

  const settings = settingsRow ?? {
    appName: "JihadiyahBaca",
    foundationName: "Yayasan Jihadiyah Palembang",
    misName: "MIS Jihadiyah Palembang",
    misNpsn: "60705163",
    smpName: "SMP Jihadiyah Palembang",
    smpNpsn: "10609521",
    address:
      "Jl. Sultan Agung No. 228, RT 09 / RW 03, Kel. 1 Ilir, Kec. Ilir Timur II, Kota Palembang, Sumatera Selatan 30117",
    headLibrarianName: "Kepala Perpustakaan Jihadiyah",
  };

  return (
    <PengaturanClient
      rules={rules}
      settings={settings}
      adminsList={adminsList}
      currentAdmin={{
        id: currentAdmin.id,
        username: currentAdmin.username,
        role: currentAdmin.role,
      }}
    />
  );
}
