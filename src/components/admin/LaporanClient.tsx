"use client";

import { FileSpreadsheet, Printer } from "lucide-react";
import { useState } from "react";
import { formatRupiah } from "@/lib/code-generator";

interface ReportProps {
  settings: {
    foundationName: string;
    misName: string;
    misNpsn: string;
    smpName: string;
    smpNpsn: string;
    address: string;
    headLibrarianName: string;
  };
  circulation: {
    loanCode: string;
    borrowedAt: string;
    dueDate: string;
    returnedAt: string;
    memberName: string;
    unit: string;
    copyCode: string;
    bookTitle: string;
    status: string;
  }[];
  finesList: {
    createdAt: string;
    memberName: string;
    unit: string;
    bookTitle: string;
    lateDays: number;
    suggestedAmount: number;
    amount: number;
    status: string;
  }[];
  inventory: {
    copyCode: string;
    title: string;
    unit: string;
    shelfLocation: string;
    status: string;
    condition: string;
  }[];
  digitalStats: {
    bookTitle: string;
    source: string;
    unitContext: string;
    accessedAt: string;
  }[];
}

export function LaporanClient({
  settings,
  circulation,
  finesList,
  inventory,
  digitalStats,
}: ReportProps) {
  const [tab, setTab] = useState<"circulation" | "fines" | "inventory" | "digital">("circulation");
  const [unitFilter, setUnitFilter] = useState("ALL");

  const matchUnit = (u: string) => unitFilter === "ALL" || u === unitFilter;

  const circRows = circulation.filter((r) => matchUnit(r.unit));
  const fineRows = finesList.filter((r) => matchUnit(r.unit));
  const invRows = inventory.filter((r) => matchUnit(r.unit));
  const digRows = digitalStats.filter((r) => matchUnit(r.unitContext));

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Pusat Laporan &amp; Export</h1>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Rekap sirkulasi, denda, inventaris eksemplar, &amp; akses digital SIBI per unit MIS/SMP.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={unitFilter}
            onChange={(e) => setUnitFilter(e.target.value)}
            className="jb-input rounded-xl px-3 py-2 text-xs font-medium"
          >
            <option value="ALL">Semua Unit</option>
            <option value="MIS">Unit MIS</option>
            <option value="SMP">Unit SMP</option>
            <option value="UMUM">Umum / Guru</option>
          </select>

          <a
            href={`/api/export?type=report&tab=${tab}&unit=${unitFilter}&format=xlsx`}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white"
            style={{ backgroundColor: "var(--emerald-700)" }}
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>Export Excel (.xlsx)</span>
          </a>

          <a
            href={`/api/export?type=report&tab=${tab}&unit=${unitFilter}&format=csv`}
            className="rounded-xl border px-3.5 py-2 text-xs font-semibold"
            style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface)" }}
          >
            Export CSV
          </a>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold cursor-pointer"
            style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface)" }}
          >
            <Printer className="h-4 w-4" />
            <span>Cetak A4</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="no-print flex flex-wrap gap-2">
        {(
          [
            { key: "circulation", label: "Sirkulasi Pinjam-Kembali" },
            { key: "fines", label: "Keterlambatan & Denda" },
            { key: "inventory", label: "Inventaris Eksemplar" },
            { key: "digital", label: "Statistik Akses Digital" },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className="rounded-full px-4 py-1.5 text-xs font-bold cursor-pointer"
            style={
              tab === t.key
                ? { backgroundColor: "var(--emerald-800)", color: "#ffffff" }
                : { backgroundColor: "var(--bg-surface)", border: "1px solid var(--border)" }
            }
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Print Header (Visible when printing) */}
      <div className="hidden print:flex items-center justify-center gap-4 border-b-2 border-black pb-3 mb-4 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/logo-yayasan-jihadiyah.jpg"
          alt="Logo Yayasan Jihadiyah"
          className="h-14 w-14 object-contain"
        />
        <div>
          <div className="text-base font-bold uppercase">{settings.foundationName}</div>
          <div className="text-xs">
            {settings.misName} (NPSN {settings.misNpsn}) &bull; {settings.smpName} (NPSN {settings.smpNpsn})
          </div>
          <div className="text-[11px]">{settings.address}</div>
          <div className="mt-1.5 text-sm font-bold uppercase">
            Laporan Perpustakaan ({tab}) &mdash; Unit: {unitFilter}
          </div>
        </div>
      </div>

      {/* Table Content */}
      <div className="jb-card rounded-2xl p-4 overflow-x-auto">
        {tab === "circulation" && (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b" style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}>
                <th className="py-2 pr-3">Kode</th>
                <th className="py-2 pr-3">Tanggal Pinjam</th>
                <th className="py-2 pr-3">Peminjam</th>
                <th className="py-2 pr-3">Buku / Eksemplar</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {circRows.map((r, idx) => (
                <tr key={idx} className="border-b last:border-b-0" style={{ borderColor: "var(--border)" }}>
                  <td className="py-2 pr-3 font-mono">{r.loanCode}</td>
                  <td className="py-2 pr-3">{r.borrowedAt}</td>
                  <td className="py-2 pr-3">{r.memberName} ({r.unit})</td>
                  <td className="py-2 pr-3">{r.bookTitle} ({r.copyCode})</td>
                  <td className="py-2 font-bold">{r.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === "fines" && (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b" style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}>
                <th className="py-2 pr-3">Tanggal</th>
                <th className="py-2 pr-3">Anggota</th>
                <th className="py-2 pr-3">Buku</th>
                <th className="py-2 pr-3">Telat</th>
                <th className="py-2 pr-3">Saran Sistem</th>
                <th className="py-2 pr-3">Nominal Final</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {fineRows.map((r, idx) => (
                <tr key={idx} className="border-b last:border-b-0" style={{ borderColor: "var(--border)" }}>
                  <td className="py-2 pr-3">{r.createdAt}</td>
                  <td className="py-2 pr-3">{r.memberName} ({r.unit})</td>
                  <td className="py-2 pr-3">{r.bookTitle}</td>
                  <td className="py-2 pr-3">{r.lateDays} hari</td>
                  <td className="py-2 pr-3">{formatRupiah(r.suggestedAmount)}</td>
                  <td className="py-2 pr-3 font-bold">{formatRupiah(r.amount)}</td>
                  <td className="py-2 font-bold">{r.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === "inventory" && (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b" style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}>
                <th className="py-2 pr-3">Kode Eksemplar</th>
                <th className="py-2 pr-3">Judul Buku</th>
                <th className="py-2 pr-3">Unit</th>
                <th className="py-2 pr-3">Rak</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2">Kondisi</th>
              </tr>
            </thead>
            <tbody>
              {invRows.map((r, idx) => (
                <tr key={idx} className="border-b last:border-b-0" style={{ borderColor: "var(--border)" }}>
                  <td className="py-2 pr-3 font-mono font-bold">{r.copyCode}</td>
                  <td className="py-2 pr-3">{r.title}</td>
                  <td className="py-2 pr-3">{r.unit}</td>
                  <td className="py-2 pr-3">{r.shelfLocation}</td>
                  <td className="py-2 pr-3">{r.status}</td>
                  <td className="py-2">{r.condition}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === "digital" && (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b" style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}>
                <th className="py-2 pr-3">Waktu Akses</th>
                <th className="py-2 pr-3">Judul Bacaan Digital</th>
                <th className="py-2 pr-3">Sumber</th>
                <th className="py-2">Konteks Unit</th>
              </tr>
            </thead>
            <tbody>
              {digRows.map((r, idx) => (
                <tr key={idx} className="border-b last:border-b-0" style={{ borderColor: "var(--border)" }}>
                  <td className="py-2 pr-3">{r.accessedAt}</td>
                  <td className="py-2 pr-3 font-semibold">{r.bookTitle}</td>
                  <td className="py-2 pr-3">{r.source}</td>
                  <td className="py-2">{r.unitContext}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Print Signature */}
      <div className="hidden print:flex justify-end pt-8 pr-6 text-xs">
        <div className="text-center space-y-12">
          <div>Palembang, Mengetahui</div>
          <div className="font-bold underline">{settings.headLibrarianName}</div>
        </div>
      </div>
    </div>
  );
}
