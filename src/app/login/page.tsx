"use client";

import { ArrowLeft, Lock, LogIn } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useActionState } from "react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { loginAction, type LoginState } from "./actions";

const initialState: LoginState = {};

function LoginForm() {
  const params = useSearchParams();
  const next = params.get("next") || "/admin";
  const [state, formAction, pending] = useActionState(loginAction, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="next" value={next} />

      {state.error && (
        <div
          className="rounded-xl border px-3.5 py-2.5 text-xs font-semibold"
          style={{
            backgroundColor: "var(--rose-100)",
            borderColor: "var(--rose-600)",
            color: "var(--rose-600)",
          }}
        >
          {state.error}
        </div>
      )}

      <div>
        <label htmlFor="username" className="mb-1.5 block text-xs font-bold">
          Username Pustakawan
        </label>
        <input
          id="username"
          name="username"
          type="text"
          required
          autoComplete="username"
          placeholder="admin"
          className="jb-input w-full rounded-xl px-3.5 py-2.5 text-sm"
        />
      </div>

      <div>
        <label htmlFor="password" className="mb-1.5 block text-xs font-bold">
          Kata Sandi
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          placeholder="••••••••"
          className="jb-input w-full rounded-xl px-3.5 py-2.5 text-sm"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60 cursor-pointer"
        style={{ backgroundColor: "var(--emerald-700)" }}
      >
        <LogIn className="h-4 w-4" />
        <span>{pending ? "Memeriksa..." : "Masuk ke Portal Pustakawan"}</span>
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="jb-topbar px-4 py-3">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <Link href="/" className="inline-flex items-center gap-2 text-xs font-semibold hover:underline">
            <ArrowLeft className="h-4 w-4" />
            <span>Kembali ke Katalog OPAC</span>
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center p-4 sm:p-6">
        <div className="jb-card grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-3xl shadow-xl lg:grid-cols-12">
          {/* Left Institutional Visual Panel */}
          <div className="relative hidden lg:col-span-6 lg:flex lg:flex-col lg:justify-between overflow-hidden p-8 text-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/kampus-upacara.jpg"
              alt="Kampus MIS dan SMP Jihadiyah Palembang"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(155deg, rgba(6,40,24,0.92) 0%, rgba(15,81,50,0.82) 55%, rgba(6,40,24,0.94) 100%)",
              }}
            />

            <div className="relative z-10 flex items-center gap-3">
              <div className="jb-logo-badge h-12 w-12 overflow-hidden rounded-xl p-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/logo-yayasan-jihadiyah.jpg"
                  alt="Logo Yayasan Jihadiyah"
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <div className="text-sm font-extrabold">JihadiyahBaca</div>
                <div className="text-xs text-[#fde68a]">Yayasan Jihadiyah Palembang</div>
              </div>
            </div>

            <div className="relative z-10 space-y-3">
              <span
                className="inline-block rounded-full px-3 py-1 text-xs font-bold"
                style={{
                  backgroundColor: "rgba(245, 158, 11, 0.25)",
                  border: "1px solid rgba(245, 158, 11, 0.55)",
                  color: "#fde68a",
                }}
              >
                Sistem Perpustakaan Sekolah
              </span>
              <h2 className="font-display text-2xl font-bold leading-snug">
                Kelola Sirkulasi Buku Fisik &amp; Literasi Digital MIS &amp; SMP Jihadiyah
              </h2>
              <p className="text-xs leading-relaxed text-emerald-100">
                Pencatatan peminjaman cepat berbasis Barcode/QR, kontrol denda hibrida oleh pustakawan, cetak kartu anggota A4, hingga laporan otomatis per unit.
              </p>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="p-6 sm:p-8 lg:col-span-6 space-y-5 flex flex-col justify-center">
            <div className="space-y-2 text-center lg:text-left">
              <div className="jb-logo-badge mx-auto lg:mx-0 flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl p-1 lg:hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/logo-yayasan-jihadiyah.jpg"
                  alt="Logo Yayasan Jihadiyah"
                  className="h-full w-full object-contain"
                />
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-bold">Portal Pustakawan</h1>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                Masuk menggunakan akun petugas perpustakaan MIS &amp; SMP Jihadiyah Palembang.
              </p>
            </div>

            <Suspense fallback={<div className="text-center text-xs">Memuat form...</div>}>
              <LoginForm />
            </Suspense>

            <div
              className="rounded-xl border p-3 text-xs flex items-start gap-2"
              style={{ backgroundColor: "var(--bg-surface-alt)", borderColor: "var(--border)" }}
            >
              <Lock className="h-4 w-4 shrink-0 mt-0.5" style={{ color: "var(--emerald-700)" }} />
              <div style={{ color: "var(--text-secondary)" }}>
                Siswa, guru, dan orang tua tidak perlu login untuk melihat katalog atau membuka buku digital SIBI.{" "}
                <Link href="/" className="font-bold underline" style={{ color: "var(--emerald-700)" }}>
                  Buka Katalog Publik
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
