"use server";

import { eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, members } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { formatMemberCode } from "@/lib/code-generator";

export async function createMemberAction(input: {
  identifier?: string;
  fullName: string;
  memberType: "SISWA_MIS" | "SISWA_SMP" | "GURU";
  unit: "MIS" | "SMP" | "UMUM";
  classOrRole: string;
  phoneWa?: string;
}) {
  await requireAdmin();
  if (!input.fullName.trim()) return { error: "Nama lengkap wajib diisi." };

  const year = new Date().getFullYear();
  const [{ seqCount }] = await db
    .select({ seqCount: sql<number>`COUNT(*)::int` })
    .from(members)
    .where(eq(members.memberType, input.memberType));

  let seq = Number(seqCount || 0) + 1;
  let memberCode = formatMemberCode(input.memberType, year, seq);

  // Guard against collision
  const existing = await db.select({ code: members.memberCode }).from(members);
  const existingSet = new Set(existing.map((e) => e.code));
  while (existingSet.has(memberCode)) {
    seq += 1;
    memberCode = formatMemberCode(input.memberType, year, seq);
  }

  await db.insert(members).values({
    memberCode,
    identifier: (input.identifier || "").trim(),
    fullName: input.fullName.trim(),
    memberType: input.memberType,
    unit: input.unit,
    classOrRole: input.classOrRole.trim(),
    phoneWa: (input.phoneWa || "").trim(),
    status: "ACTIVE",
  });

  revalidatePath("/admin");
  revalidatePath("/admin/anggota");
  revalidatePath("/admin/cetak/kartu-anggota");
  return { ok: true, memberCode };
}

export async function batchUpdateMembersAction(input: {
  memberIds: string[];
  actionType: "STATUS_GRADUATED" | "STATUS_ACTIVE" | "SET_CLASS";
  newClassOrRole?: string;
}) {
  await requireAdmin();
  if (input.memberIds.length === 0) return { error: "Pilih minimal 1 anggota." };

  if (input.actionType === "STATUS_GRADUATED") {
    await db
      .update(members)
      .set({ status: "GRADUATED" })
      .where(inArray(members.id, input.memberIds));
  } else if (input.actionType === "STATUS_ACTIVE") {
    await db
      .update(members)
      .set({ status: "ACTIVE" })
      .where(inArray(members.id, input.memberIds));
  } else if (input.actionType === "SET_CLASS" && input.newClassOrRole?.trim()) {
    await db
      .update(members)
      .set({ classOrRole: input.newClassOrRole.trim() })
      .where(inArray(members.id, input.memberIds));
  }

  revalidatePath("/admin/anggota");
  return { ok: true };
}
