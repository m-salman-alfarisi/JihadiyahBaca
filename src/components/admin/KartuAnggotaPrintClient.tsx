"use client";

import { Printer } from "lucide-react";
import { useState } from "react";
import { QrCodeImg } from "@/components/admin/CodeVisuals";

export interface CardMemberItem {
  id: string;
  memberCode: string;
  fullName: string;
  unit: string;
  classOrRole: string;
  identifier: string;
}

export function KartuAnggotaPrintClient({
  membersList,
  foundationName,
}: {
  membersList: CardMemberItem[];
  foundationName: string;
}) {
  const [unitFilter, setUnitFilter] = useState("ALL");
  const filtered = membersList.filter((m) => unitFilter === "ALL" || m.unit === unitFilter);

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold">Cetak Kartu Anggota (2&times;4 A4)</h1>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Menampilkan {filtered.length} kartu anggota aktif. Gunakan Ctrl+P dengan ukuran A4.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={unitFilter}
            onChange={(e) => setUnitFilter(e.target.value)}
            className="jb-input rounded-xl px-3 py-2 text-xs font-medium"
          >
            <option value="ALL">Semua Unit</option>
            <option value="MIS">MIS</option>
            <option value="SMP">SMP</option>
            <option value="UMUM">UMUM</option>
          </select>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer"
            style={{ backgroundColor: "var(--emerald-700)" }}
          >
            <Printer className="h-4 w-4" />
            <span>Cetak A4</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 print:grid-cols-2">
        {filtered.map((m) => (
          <div
            key={m.id}
            className="print-break-inside-avoid rounded-xl border overflow-hidden bg-white text-black shadow-xs"
            style={{ borderColor: "#0f5132" }}
          >
            <div className="px-3 py-2 text-white flex items-center justify-between gap-2" style={{ background: "linear-gradient(135deg, #08341f, #146c43)" }}>
              <div className="flex items-center gap-2 min-w-0">
                <div className="h-8 w-8 shrink-0 overflow-hidden rounded-md bg-white p-0.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/images/logo-yayasan-jihadiyah.jpg" alt="Logo" className="h-full w-full object-contain" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-extrabold tracking-wide truncate">KARTU PERPUSTAKAAN JIHADIYAHBACA</div>
                  <div className="text-[10px] text-[#fde68a] truncate">{foundationName}</div>
                </div>
              </div>
              <span className="rounded px-2 py-0.5 text-[10px] font-bold bg-white/20 shrink-0">{m.unit}</span>
            </div>
            <div className="p-3 flex items-center justify-between gap-3">
              <div className="space-y-1 min-w-0 text-xs">
                <div className="font-extrabold text-sm truncate">{m.fullName}</div>
                <div className="text-neutral-600">Kelas/Jabatan: <strong>{m.classOrRole || "-"}</strong></div>
                {m.identifier && <div className="text-neutral-600">NISN/NIP: {m.identifier}</div>}
                <div className="font-mono font-bold text-[#0f5132] pt-1">{m.memberCode}</div>
              </div>
              <QrCodeImg value={m.memberCode} size={74} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
