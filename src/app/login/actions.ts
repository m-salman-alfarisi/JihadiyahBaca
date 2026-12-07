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

export async function loginAction(_prevState: LoginState, formData: FormData): Promise<LoginState> {
  const username = String(formData.get("username") || "");
  const password = String(formData.get("password") || "");
  const nextUrl = String(formData.get("next") || "/admin");

  if (!username.trim() || !password) {
    return { error: "Username dan kata sandi wajib diisi." };
  }

  const admin = await authenticateAdmin(username, password);
  if (!admin) {
    return { error: "Username atau kata sandi salah, atau akun dinonaktifkan." };
  }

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
