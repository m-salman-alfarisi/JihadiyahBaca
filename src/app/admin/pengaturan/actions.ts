"use server";

import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { admins, borrowingRules, db, librarySettings } from "@/db";
import { requireAdmin } from "@/lib/auth";

export async function updateBorrowingRuleAction(input: {
  memberType: string;
  maxBooks: number;
  loanDurationDays: number;
  maxRenewals: number;
  renewalDays: number;
  finePerDay: number;
}) {
  await requireAdmin();

  await db
    .update(borrowingRules)
    .set({
      maxBooks: Math.max(1, Math.floor(input.maxBooks)),
      loanDurationDays: Math.max(1, Math.floor(input.loanDurationDays)),
      maxRenewals: Math.max(0, Math.floor(input.maxRenewals)),
      renewalDays: Math.max(1, Math.floor(input.renewalDays)),
      finePerDay: Math.max(0, Math.floor(input.finePerDay)),
      updatedAt: new Date(),
    })
    .where(eq(borrowingRules.memberType, input.memberType));

  revalidatePath("/admin/pengaturan");
  revalidatePath("/admin/sirkulasi");
  return { ok: true };
}

export async function updateLibrarySettingsAction(input: {
  appName: string;
  foundationName: string;
  misName: string;
  misNpsn: string;
  smpName: string;
  smpNpsn: string;
  address: string;
  headLibrarianName: string;
}) {
  await requireAdmin();

  await db
    .update(librarySettings)
    .set({
      appName: input.appName.trim() || "JihadiyahBaca",
      foundationName: input.foundationName.trim(),
      misName: input.misName.trim(),
      misNpsn: input.misNpsn.trim(),
      smpName: input.smpName.trim(),
      smpNpsn: input.smpNpsn.trim(),
      address: input.address.trim(),
      headLibrarianName: input.headLibrarianName.trim(),
      updatedAt: new Date(),
    })
    .where(eq(librarySettings.id, "default"));

  revalidatePath("/");
  revalidatePath("/admin/pengaturan");
  revalidatePath("/admin/laporan");
  return { ok: true };
}

export async function createAdminAccountAction(input: {
  username: string;
  fullName: string;
  password: string;
  role: "SUPER_ADMIN" | "LIBRARIAN";
}) {
  const current = await requireAdmin();
  if (current.role !== "SUPER_ADMIN") {
    return { error: "Hanya Super Admin yang dapat menambah akun petugas." };
  }
  if (!input.username.trim() || input.password.length < 6) {
    return { error: "Username wajib diisi dan kata sandi minimal 6 karakter." };
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  await db.insert(admins).values({
    username: input.username.trim().toLowerCase(),
    fullName: input.fullName.trim() || input.username.trim(),
    passwordHash,
    role: input.role,
    isActive: true,
  });

  revalidatePath("/admin/pengaturan");
  return { ok: true };
}
