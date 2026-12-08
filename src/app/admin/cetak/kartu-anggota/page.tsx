import { asc, eq } from "drizzle-orm";
import { db, librarySettings, members } from "@/db";
import { KartuAnggotaPrintClient } from "@/components/admin/KartuAnggotaPrintClient";

export const dynamic = "force-dynamic";

export default async function KartuAnggotaPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; ids?: string }>;
}) {
  const params = await searchParams;
  const initialQuery = typeof params.q === "string" ? params.q : "";
  const initialSelectedIds =
    typeof params.ids === "string" && params.ids.trim()
      ? params.ids
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

  const rows = await db
    .select({
      id: members.id,
      memberCode: members.memberCode,
      fullName: members.fullName,
      unit: members.unit,
      classOrRole: members.classOrRole,
      identifier: members.identifier,
    })
    .from(members)
    .where(eq(members.status, "ACTIVE"))
    .orderBy(asc(members.unit), asc(members.fullName));

  const [settings] = await db
    .select()
    .from(librarySettings)
    .where(eq(librarySettings.id, "default"))
    .limit(1);

  return (
    <KartuAnggotaPrintClient
      membersList={rows}
      foundationName={settings?.foundationName || "Yayasan Jihadiyah Palembang"}
      initialQuery={initialQuery}
      initialSelectedIds={initialSelectedIds}
    />
  );
}
