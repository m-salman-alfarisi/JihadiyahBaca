import { asc } from "drizzle-orm";
import { db, members } from "@/db";
import { AnggotaClient } from "@/components/admin/AnggotaClient";

export const dynamic = "force-dynamic";

export default async function AdminAnggotaPage() {
  const rows = await db.select().from(members).orderBy(asc(members.unit), asc(members.fullName));
  return <AnggotaClient initialMembers={rows} />;
}
