import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminSessions, admins, db } from "@/db";

export const SESSION_COOKIE_NAME = "jb_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function hashSessionToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export async function createAdminSession(adminId: string): Promise<{ rawToken: string; expiresAt: Date }> {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await db.insert(adminSessions).values({
    tokenHash,
    adminId,
    expiresAt,
  });

  return { rawToken, expiresAt };
}

export async function authenticateAdmin(username: string, password: string) {
  const cleanUser = username.trim().toLowerCase();
  const [admin] = await db
    .select()
    .from(admins)
    .where(eq(admins.username, cleanUser))
    .limit(1);

  if (!admin || !admin.isActive) return null;
  const ok = await bcrypt.compare(password, admin.passwordHash);
  if (!ok) return null;

  return admin;
}

export async function getCurrentAdmin() {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const tokenHash = hashSessionToken(rawToken);
  const rows = await db
    .select({
      id: admins.id,
      username: admins.username,
      fullName: admins.fullName,
      role: admins.role,
      isActive: admins.isActive,
    })
    .from(adminSessions)
    .innerJoin(admins, eq(adminSessions.adminId, admins.id))
    .where(
      and(
        eq(adminSessions.tokenHash, tokenHash),
        gt(adminSessions.expiresAt, new Date()),
        eq(admins.isActive, true)
      )
    )
    .limit(1);

  return rows[0] ?? null;
}

export async function requireAdmin() {
  const admin = await getCurrentAdmin();
  if (!admin) {
    redirect("/login");
  }
  return admin;
}

export async function destroyCurrentSession() {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    await db
      .delete(adminSessions)
      .where(eq(adminSessions.tokenHash, hashSessionToken(rawToken)));
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
}
