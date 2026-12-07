"use client";

import {
  ArrowLeftRight,
  Banknote,
  BookCopy,
  ExternalLink,
  FileSpreadsheet,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  Printer,
  Settings,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { logoutAction } from "@/app/login/actions";
import { ThemeToggle } from "@/components/ThemeToggle";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/sirkulasi", label: "Sirkulasi Pinjam-Kembali", icon: ArrowLeftRight },
  { href: "/admin/denda", label: "Denda Keterlambatan", icon: Banknote },
  { href: "/admin/buku", label: "Buku Fisik & Eksemplar", icon: BookCopy },
  { href: "/admin/digital", label: "Bacaan Digital (SIBI)", icon: Globe },
  { href: "/admin/anggota", label: "Data Anggota MIS/SMP", icon: Users },
  { href: "/admin/cetak", label: "Cetak Label & Kartu A4", icon: Printer },
  { href: "/admin/laporan", label: "Laporan & Export Excel", icon: FileSpreadsheet },
  { href: "/admin/pengaturan", label: "Pengaturan Sistem", icon: Settings },
];

export function AdminSidebar({
  adminName,
  adminRole,
  children,
}: {
  adminName: string;
  adminRole: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <div className="jb-logo-badge flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl p-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/logo-yayasan-jihadiyah.jpg"
              alt="Logo Yayasan Jihadiyah"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-extrabold">JihadiyahBaca</div>
            <div className="truncate text-xs" style={{ color: "var(--text-muted)" }}>
              Portal Pustakawan
            </div>
          </div>
        </div>

        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition"
                style={
                  active
                    ? { backgroundColor: "var(--emerald-800)", color: "#ffffff" }
                    : { color: "var(--text-secondary)" }
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t pt-4" style={{ borderColor: "var(--border)" }}>
        <div
          className="rounded-xl border px-3 py-2 text-xs"
          style={{ backgroundColor: "var(--bg-surface-alt)", borderColor: "var(--border)" }}
        >
          <div className="truncate font-bold">{adminName}</div>
          <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
            {adminRole === "SUPER_ADMIN" ? "Super Admin" : "Pustakawan"}
          </div>
        </div>

        <Link
          href="/"
          className="flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition hover:opacity-85"
          style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface)" }}
        >
          <ExternalLink className="h-3.5 w-3.5" />
          <span>Lihat OPAC Publik</span>
        </Link>

        <form action={logoutAction}>
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold cursor-pointer transition"
            style={{ backgroundColor: "var(--rose-100)", color: "var(--rose-600)" }}
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Keluar</span>
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside
        className="no-print hidden lg:block lg:w-64 lg:shrink-0 border-r"
        style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border)" }}
      >
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
      </aside>

      {/* Mobile Topbar */}
      <header className="no-print jb-topbar sticky top-0 z-30 flex items-center justify-between px-4 py-2.5 lg:hidden">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-lg border p-2 cursor-pointer"
            style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface)" }}
            aria-label="Buka menu"
          >
            <Menu className="h-4 w-4" />
          </button>
          <span className="text-sm font-extrabold">JihadiyahBaca Admin</span>
        </div>
        <ThemeToggle />
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex lg:hidden"
          style={{ backgroundColor: "rgba(6, 40, 24, 0.55)" }}
          onClick={() => setMobileOpen(false)}
        >
          <div
            className="h-full w-72 max-w-[85vw] overflow-y-auto"
            style={{ backgroundColor: "var(--bg-surface)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-end px-4 pt-3">
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg border p-1.5 cursor-pointer"
                style={{ borderColor: "var(--border)" }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <div
          className="no-print hidden lg:flex items-center justify-between border-b px-6 py-3"
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border)" }}
        >
          <div className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
            Perpustakaan Bersama MIS &amp; SMP Jihadiyah Palembang
          </div>
          <ThemeToggle />
        </div>
        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
