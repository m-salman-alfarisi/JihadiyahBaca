import { count, eq, sql } from "drizzle-orm";
import { AlertTriangle, ArrowRight, Banknote, BookCopy, Globe, Users } from "lucide-react";
import Link from "next/link";
import {
  bookCopies,
  books,
  db,
  digitalAccessLogs,
  fines,
  loanItems,
  loans,
  members,
} from "@/db";
import { calculateLateDays } from "@/lib/circulation";
import { formatRupiah } from "@/lib/code-generator";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [{ totalTitles }] = await db.select({ totalTitles: count() }).from(books);
  const [{ totalCopies }] = await db.select({ totalCopies: count() }).from(bookCopies);
  const [{ activeBorrows }] = await db
    .select({ activeBorrows: count() })
    .from(loanItems)
    .where(eq(loanItems.status, "BORROWED"));
  const [{ activeMembers }] = await db
    .select({ activeMembers: count() })
    .from(members)
    .where(eq(members.status, "ACTIVE"));
  const [{ totalDigitalClicks }] = await db
    .select({ totalDigitalClicks: count() })
    .from(digitalAccessLogs);
  const [{ unpaidFineTotal }] = await db
    .select({ unpaidFineTotal: sql<number>`COALESCE(SUM(${fines.amount}), 0)` })
    .from(fines)
    .where(eq(fines.status, "UNPAID"));

  const activeLoanRows = await db
    .select({
      loanItemId: loanItems.id,
      dueDate: loanItems.dueDate,
      finePerDaySnapshot: loanItems.finePerDaySnapshot,
      copyCode: bookCopies.copyCode,
      bookTitle: books.title,
      memberName: members.fullName,
      memberCode: members.memberCode,
      unit: members.unit,
      classOrRole: members.classOrRole,
      phoneWa: members.phoneWa,
    })
    .from(loanItems)
    .innerJoin(loans, eq(loanItems.loanId, loans.id))
    .innerJoin(members, eq(loans.memberId, members.id))
    .innerJoin(bookCopies, eq(loanItems.bookCopyId, bookCopies.id))
    .innerJoin(books, eq(bookCopies.bookId, books.id))
    .where(eq(loanItems.status, "BORROWED"));

  const now = new Date();
  const overdueList = activeLoanRows
    .map((r) => ({
      ...r,
      lateDays: calculateLateDays(r.dueDate, now),
    }))
    .filter((r) => r.lateDays > 0)
    .sort((a, b) => b.lateDays - a.lateDays);

  const misActive = activeLoanRows.filter((r) => r.unit === "MIS").length;
  const smpActive = activeLoanRows.filter((r) => r.unit === "SMP").length;
  const guruActive = activeLoanRows.filter((r) => r.unit !== "MIS" && r.unit !== "SMP").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Dashboard Perpustakaan</h1>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Ringkasan operasional sirkulasi buku fisik MIS &amp; SMP Jihadiyah serta akses bacaan digital SIBI.
          </p>
        </div>
        <Link
          href="/admin/sirkulasi"
          className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white transition hover:opacity-95"
          style={{ backgroundColor: "var(--emerald-700)" }}
        >
          <span>Buka Meja Pinjam / Kembali</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <div className="jb-card rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold" style={{ color: "var(--text-muted)" }}>
              Koleksi Buku Fisik
            </span>
            <BookCopy className="h-4 w-4" style={{ color: "var(--emerald-700)" }} />
          </div>
          <div className="text-2xl font-extrabold">{totalCopies} eks</div>
          <div className="text-xs" style={{ color: "var(--text-secondary)" }}>
            {totalTitles} judul terdaftar
          </div>
        </div>

        <div className="jb-card rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold" style={{ color: "var(--text-muted)" }}>
              Sedang Dipinjam
            </span>
            <Users className="h-4 w-4" style={{ color: "var(--sky-700)" }} />
          </div>
          <div className="text-2xl font-extrabold">{activeBorrows} eks</div>
          <div className="text-xs" style={{ color: "var(--text-secondary)" }}>
            {activeMembers} anggota aktif
          </div>
        </div>

        <div className="jb-card rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold" style={{ color: "var(--text-muted)" }}>
              Terlambat Saat Ini
            </span>
            <AlertTriangle className="h-4 w-4" style={{ color: "var(--rose-600)" }} />
          </div>
          <div className="text-2xl font-extrabold" style={{ color: overdueList.length > 0 ? "var(--rose-600)" : undefined }}>
            {overdueList.length} item
          </div>
          <div className="text-xs" style={{ color: "var(--text-secondary)" }}>
            Perlu ditindaklanjuti
          </div>
        </div>

        <div className="jb-card rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold" style={{ color: "var(--text-muted)" }}>
              Denda Belum Lunas
            </span>
            <Banknote className="h-4 w-4" style={{ color: "var(--gold-600)" }} />
          </div>
          <div className="text-2xl font-extrabold">{formatRupiah(Number(unpaidFineTotal))}</div>
          <div className="text-xs" style={{ color: "var(--text-secondary)" }}>
            <Link href="/admin/denda" className="underline">
              Kelola Denda &rarr;
            </Link>
          </div>
        </div>

        <div className="jb-card rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold" style={{ color: "var(--text-muted)" }}>
              Akses Digital SIBI
            </span>
            <Globe className="h-4 w-4" style={{ color: "var(--emerald-700)" }} />
          </div>
          <div className="text-2xl font-extrabold">{totalDigitalClicks} klik</div>
          <div className="text-xs" style={{ color: "var(--text-secondary)" }}>
            Total bacaan dibuka
          </div>
        </div>
      </div>

      {/* Unit Breakdown + Overdue Table */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="jb-card rounded-2xl p-4 space-y-3">
          <h2 className="text-sm font-bold">Pinjaman Aktif per Unit</h2>
          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between rounded-xl border p-3" style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface-alt)" }}>
              <span className="font-semibold">Unit MIS Jihadiyah (SD/MI)</span>
              <span className="font-extrabold">{misActive} eks</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border p-3" style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface-alt)" }}>
              <span className="font-semibold">Unit SMP Jihadiyah (SMP/MTs)</span>
              <span className="font-extrabold">{smpActive} eks</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border p-3" style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface-alt)" }}>
              <span className="font-semibold">Guru / Umum</span>
              <span className="font-extrabold">{guruActive} eks</span>
            </div>
          </div>
        </div>

        <div className="jb-card rounded-2xl p-4 space-y-3 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold">Daftar Peminjam Terlambat</h2>
            <Link href="/admin/sirkulasi" className="text-xs font-bold underline" style={{ color: "var(--emerald-700)" }}>
              Proses Pengembalian &rarr;
            </Link>
          </div>

          {overdueList.length === 0 ? (
            <div className="rounded-xl border border-dashed p-6 text-center text-xs" style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}>
              Tidak ada pinjaman yang terlambat saat ini.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b" style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}>
                    <th className="py-2 pr-3">Anggota</th>
                    <th className="py-2 pr-3">Buku / Eksemplar</th>
                    <th className="py-2 pr-3">Telat</th>
                    <th className="py-2 pr-3">Saran Denda</th>
                    <th className="py-2">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {overdueList.map((row) => (
                    <tr key={row.loanItemId} className="border-b last:border-b-0" style={{ borderColor: "var(--border)" }}>
                      <td className="py-2.5 pr-3">
                        <div className="font-bold">{row.memberName}</div>
                        <div style={{ color: "var(--text-muted)" }}>
                          {row.unit} &bull; {row.classOrRole}
                        </div>
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="font-semibold">{row.bookTitle}</div>
                        <div className="font-mono" style={{ color: "var(--text-muted)" }}>
                          {row.copyCode}
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 font-bold" style={{ color: "var(--rose-600)" }}>
                        {row.lateDays} hari
                      </td>
                      <td className="py-2.5 pr-3 font-bold">
                        {formatRupiah(row.lateDays * row.finePerDaySnapshot)}
                      </td>
                      <td className="py-2.5">
                        {row.phoneWa ? (
                          <a
                            href={`https://wa.me/${row.phoneWa.replace(/\D/g, "")}?text=${encodeURIComponent(
                              `Assalamu'alaikum, pengingat Perpustakaan JihadiyahBaca: buku "${row.bookTitle}" (${row.copyCode}) telah melewati jatuh tempo ${row.lateDays} hari. Mohon segera dikembalikan.`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-block rounded-lg px-2.5 py-1 font-semibold text-white"
                            style={{ backgroundColor: "var(--emerald-700)" }}
                          >
                            Ingatkan WA
                          </a>
                        ) : (
                          <span style={{ color: "var(--text-muted)" }}>-</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
