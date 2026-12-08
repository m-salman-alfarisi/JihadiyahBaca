"use server";

import { and, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, fines, loanItems, loans, members } from "@/db";
import { ensureDefaultBorrowingRules } from "@/db/rules";
import { requireAdmin } from "@/lib/auth";
import { type MemberType } from "@/lib/borrowing-rules";
import { formatMemberCode, isUuid } from "@/lib/code-generator";

export async function createMemberAction(input: {
  identifier?: string;
  fullName: string;
  memberType: MemberType;
  unit: "MIS" | "SMP" | "UMUM";
  classOrRole: string;
  phoneWa?: string;
}) {
  await requireAdmin();
  if (!input.fullName.trim()) return { error: "Nama lengkap wajib diisi." };
  if (!VALID_MEMBER_TYPES.has(input.memberType)) {
    return { error: "Kategori anggota tidak valid." };
  }

  await ensureDefaultBorrowingRules();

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

const VALID_MEMBER_TYPES = new Set([
  "SISWA_MIS",
  "SISWA_SMP",
  "SMA",
  "MAHASISWA",
  "GURU",
  "UMUM",
]);
const VALID_UNITS = new Set(["MIS", "SMP", "UMUM"]);
const VALID_STATUSES = new Set(["ACTIVE", "INACTIVE", "GRADUATED"]);

export async function updateMemberAction(input: {
  id: string;
  identifier?: string;
  fullName: string;
  memberType: MemberType;
  unit: "MIS" | "SMP" | "UMUM";
  classOrRole: string;
  phoneWa?: string;
  status: "ACTIVE" | "INACTIVE" | "GRADUATED";
}) {
  await requireAdmin();
  if (!isUuid(input.id)) {
    return { error: "ID anggota tidak valid." };
  }
  const cleanName = input.fullName.trim();
  if (!cleanName) {
    return { error: "Nama lengkap wajib diisi." };
  }
  if (
    !VALID_MEMBER_TYPES.has(input.memberType) ||
    !VALID_UNITS.has(input.unit) ||
    !VALID_STATUSES.has(input.status)
  ) {
    return { error: "Kategori, unit, atau status anggota tidak valid." };
  }

  try {
    await ensureDefaultBorrowingRules();
    const [existing] = await db
      .select({ id: members.id, memberCode: members.memberCode })
      .from(members)
      .where(eq(members.id, input.id))
      .limit(1);

    if (!existing) {
      return { error: "Data anggota tidak ditemukan." };
    }

    await db
      .update(members)
      .set({
        identifier: (input.identifier || "").trim(),
        fullName: cleanName,
        memberType: input.memberType,
        unit: input.unit,
        classOrRole: input.classOrRole.trim(),
        phoneWa: (input.phoneWa || "").trim(),
        status: input.status,
      })
      .where(eq(members.id, input.id));

    revalidatePath("/admin");
    revalidatePath("/admin/anggota");
    revalidatePath("/admin/sirkulasi");
    revalidatePath("/admin/cetak/kartu-anggota");
    return { ok: true, fullName: cleanName, memberCode: existing.memberCode };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Gagal memperbarui data anggota.",
    };
  }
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

export async function deleteMemberAction(memberId: string) {
  await requireAdmin();
  if (!isUuid(memberId)) {
    return { error: "ID anggota tidak valid." };
  }

  try {
    const [member] = await db
      .select({ id: members.id, fullName: members.fullName, memberCode: members.memberCode })
      .from(members)
      .where(eq(members.id, memberId))
      .limit(1);

    if (!member) {
      return { error: "Data anggota tidak ditemukan." };
    }

    const [{ activeLoanCount }] = await db
      .select({ activeLoanCount: sql<number>`COUNT(*)::int` })
      .from(loanItems)
      .innerJoin(loans, eq(loanItems.loanId, loans.id))
      .where(and(eq(loans.memberId, memberId), eq(loanItems.status, "BORROWED")));

    if (Number(activeLoanCount || 0) > 0) {
      return {
        error: `Anggota ${member.fullName} masih memiliki ${activeLoanCount} pinjaman buku aktif. Selesaikan pengembalian terlebih dahulu.`,
      };
    }

    const [{ unpaidFineCount }] = await db
      .select({ unpaidFineCount: sql<number>`COUNT(*)::int` })
      .from(fines)
      .where(and(eq(fines.memberId, memberId), eq(fines.status, "UNPAID")));

    if (Number(unpaidFineCount || 0) > 0) {
      return {
        error: `Anggota ${member.fullName} masih memiliki denda belum lunas. Selesaikan pembayaran denda terlebih dahulu.`,
      };
    }

    const [{ totalLoans }] = await db
      .select({ totalLoans: sql<number>`COUNT(*)::int` })
      .from(loans)
      .where(eq(loans.memberId, memberId));

    const [{ totalFines }] = await db
      .select({ totalFines: sql<number>`COUNT(*)::int` })
      .from(fines)
      .where(eq(fines.memberId, memberId));

    if (Number(totalLoans || 0) > 0 || Number(totalFines || 0) > 0) {
      return {
        error: `Anggota ${member.fullName} memiliki riwayat peminjaman/denda di arsip sirkulasi sehingga tidak dapat dihapus permanen. Gunakan aksi "Tandai Lulus" untuk menonaktifkan keanggotaan.`,
      };
    }

    await db.delete(members).where(eq(members.id, memberId));

    revalidatePath("/admin");
    revalidatePath("/admin/anggota");
    revalidatePath("/admin/cetak/kartu-anggota");
    return { ok: true, fullName: member.fullName, memberCode: member.memberCode };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Gagal menghapus data anggota.",
    };
  }
}
