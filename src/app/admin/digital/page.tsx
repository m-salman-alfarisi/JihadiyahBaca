import { count, desc } from "drizzle-orm";
import { db, digitalAccessLogs, digitalBooks } from "@/db";
import { DigitalClient } from "@/components/admin/DigitalClient";

export const dynamic = "force-dynamic";

export default async function AdminDigitalPage() {
  const rows = await db
    .select()
    .from(digitalBooks)
    .orderBy(desc(digitalBooks.clickCount), desc(digitalBooks.createdAt));
  const [{ totalAccessLogs }] = await db
    .select({ totalAccessLogs: count() })
    .from(digitalAccessLogs);

  return <DigitalClient items={rows} totalAccessLogs={totalAccessLogs} />;
}
