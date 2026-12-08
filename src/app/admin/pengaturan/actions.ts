"use server";

import bcrypt from "bcryptjs";
import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { adminSessions, admins, borrowingRules, db, librarySettings } from "@/db";
import { hashSessionToken, requireAdmin, SESSION_COOKIE_NAME } from "@/lib/auth";

export async function updateBorrowingRuleAction(input: {
  memberType: string;
  maxBooks: number;
  loanDurationDays: number;
  maxRenewals: number;
  renewalDays: number;
  finePerDay: number;
}) {
  const current = await requireAdmin();
  if (current.role !== "SUPER_ADMIN") {
    return { error: "Hanya Super Admin yang dapat mengubah aturan peminjaman." };
  }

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
  const current = await requireAdmin();
  if (current.role !== "SUPER_ADMIN") {
    return { error: "Hanya Super Admin yang dapat mengubah identitas sekolah & kop laporan." };
  }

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
  const cleanUser = input.username.trim().toLowerCase();
  if (!cleanUser || !/^[a-z0-9._-]{3,32}$/.test(cleanUser)) {
    return { error: "Username harus 3–32 karakter (huruf, angka, titik, garis bawah, atau tanda hubung)." };
  }
  if (input.password.length < 8) {
    return { error: "Kata sandi minimal 8 karakter." };
  }
  const safeRole = input.role === "SUPER_ADMIN" ? "SUPER_ADMIN" : "LIBRARIAN";

  try {
    const passwordHash = await bcrypt.hash(input.password, 10);
    await db.insert(admins).values({
      username: cleanUser,
      fullName: input.fullName.trim() || cleanUser,
      passwordHash,
      role: safeRole,
      isActive: true,
    });

    revalidatePath("/admin/pengaturan");
    return { ok: true };
  } catch (err) {
    const pgCode = (err as { code?: string; cause?: { code?: string } })?.code ||
      (err as { cause?: { code?: string } })?.cause?.code;
    if (pgCode === "23505") {
      return { error: `Username "@${cleanUser}" sudah digunakan akun lain.` };
    }
    return { error: "Gagal membuat akun petugas baru." };
  }
}

export async function changeOwnPasswordAction(input: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}) {
  const current = await requireAdmin();

  if (!input.currentPassword || !input.newPassword) {
    return { error: "Kata sandi lama dan kata sandi baru wajib diisi." };
  }
  if (input.newPassword.length < 8) {
    return { error: "Kata sandi baru minimal 8 karakter." };
  }
  if (input.newPassword !== input.confirmPassword) {
    return { error: "Konfirmasi kata sandi baru tidak cocok." };
  }

  const [adminRow] = await db
    .select()
    .from(admins)
    .where(eq(admins.id, current.id))
    .limit(1);

  if (!adminRow) {
    return { error: "Akun tidak ditemukan." };
  }

  const valid = await bcrypt.compare(input.currentPassword, adminRow.passwordHash);
  if (!valid) {
    return { error: "Kata sandi saat ini tidak sesuai." };
  }

  const newHash = await bcrypt.hash(input.newPassword, 10);
  await db
    .update(admins)
    .set({ passwordHash: newHash })
    .where(eq(admins.id, current.id));

  // Revoke other active sessions of this user while preserving the current browser session
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    await db
      .delete(adminSessions)
      .where(
        and(
          eq(adminSessions.adminId, current.id),
          ne(adminSessions.tokenHash, hashSessionToken(rawToken))
        )
      );
  }

  return { ok: true };
}

export async function toggleAdminActiveAction(adminId: string) {
  const current = await requireAdmin();
  if (current.role !== "SUPER_ADMIN") {
    return { error: "Hanya Super Admin yang dapat mengubah status akun petugas." };
  }
  if (adminId === current.id) {
    return { error: "Anda tidak dapat menonaktifkan akun Anda sendiri." };
  }

  const [target] = await db
    .select()
    .from(admins)
    .where(eq(admins.id, adminId))
    .limit(1);

  if (!target) {
    return { error: "Akun petugas tidak ditemukan." };
  }

  const nextActive = !target.isActive;
  await db
    .update(admins)
    .set({ isActive: nextActive })
    .where(eq(admins.id, target.id));

  if (!nextActive) {
    await db.delete(adminSessions).where(eq(adminSessions.adminId, target.id));
  }

  revalidatePath("/admin/pengaturan");
  return { ok: true, isActive: nextActive, username: target.username };
}
