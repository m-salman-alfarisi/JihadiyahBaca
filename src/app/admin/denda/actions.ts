"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, fines } from "@/db";
import { requireAdmin } from "@/lib/auth";

export async function updateFineStatusAction(input: {
  fineId: string;
  status: "PAID" | "WAIVED";
  notes?: string;
}) {
  const admin = await requireAdmin();

  await db
    .update(fines)
    .set({
      status: input.status,
      paidAt: input.status === "PAID" ? new Date() : null,
      notes: input.notes ? input.notes.trim() : undefined,
      handledBy: admin.id,
    })
    .where(eq(fines.id, input.fineId));

  revalidatePath("/admin");
  revalidatePath("/admin/denda");
  return { ok: true };
}
