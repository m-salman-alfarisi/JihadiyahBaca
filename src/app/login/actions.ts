"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  SESSION_COOKIE_NAME,
  authenticateAdmin,
  createAdminSession,
  destroyCurrentSession,
} from "@/lib/auth";

export interface LoginState {
  error?: string;
}

const LOGIN_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_LOGIN_ATTEMPTS = 10;
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function checkLoginRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || now >= entry.resetAt) {
    if (loginAttempts.size > 500) loginAttempts.clear();
    loginAttempts.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    return true;
  }
  if (entry.count >= MAX_LOGIN_ATTEMPTS) return false;
  entry.count += 1;
  return true;
}

export async function loginAction(_prevState: LoginState, formData: FormData): Promise<LoginState> {
  const username = String(formData.get("username") || "");
  const password = String(formData.get("password") || "");
  const nextUrl = String(formData.get("next") || "/admin");

  if (!username.trim() || !password) {
    return { error: "Username dan kata sandi wajib diisi." };
  }

  const rateKey = username.trim().toLowerCase();
  if (!checkLoginRateLimit(rateKey)) {
    return {
      error: "Terlalu banyak percobaan login gagal. Silakan tunggu beberapa menit lalu coba lagi.",
    };
  }

  const admin = await authenticateAdmin(username, password);
  if (!admin) {
    return { error: "Username atau kata sandi salah, atau akun dinonaktifkan." };
  }

  loginAttempts.delete(rateKey);

  const { rawToken, expiresAt } = await createAdminSession(admin.id);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });

  const safeNext = nextUrl.startsWith("/admin") ? nextUrl : "/admin";
  redirect(safeNext);
}

export async function logoutAction() {
  await destroyCurrentSession();
  redirect("/login");
}
