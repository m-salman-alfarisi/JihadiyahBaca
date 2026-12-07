"use client";

import { Printer } from "lucide-react";
import { useState } from "react";
import { BarcodeSvg } from "@/components/admin/CodeVisuals";

export interface LabelCopyItem {
  id: string;
  copyCode: string;
  bookTitle: string;
  unit: string;
  shelfLocation: string;
}

export function LabelBukuPrintClient({ items }: { items: LabelCopyItem[] }) {
  const [unitFilter, setUnitFilter] = useState("ALL");
  const filtered = items.filter((i) => unitFilter === "ALL" || i.unit === unitFilter);

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold">Cetak Label Barcode Buku (3&times;8 A4)</h1>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Menampilkan {filtered.length} label eksemplar. Gunakan Ctrl+P dan pilih kertas A4.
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

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 print:grid-cols-3">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="print-break-inside-avoid rounded-lg border border-dashed p-2.5 text-center bg-white text-black space-y-1"
            style={{ borderColor: "#9ca3af" }}
          >
            <div className="text-[10px] font-bold uppercase tracking-wide text-[#0f5132]">
              JihadiyahBaca &bull; {item.unit} &bull; {item.shelfLocation}
            </div>
            <div className="truncate text-[11px] font-semibold">{item.bookTitle}</div>
            <div className="flex justify-center">
              <BarcodeSvg value={item.copyCode} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
