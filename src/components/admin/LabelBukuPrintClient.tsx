"use client";

import { CheckSquare, Printer, Search, Square } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { BarcodeSvg } from "@/components/admin/CodeVisuals";

export interface LabelCopyItem {
  id: string;
  copyCode: string;
  bookTitle: string;
  unit: string;
  shelfLocation: string;
}

export function LabelBukuPrintClient({
  items,
  initialQuery = "",
  initialSelectedIds = [],
}: {
  items: LabelCopyItem[];
  initialQuery?: string;
  initialSelectedIds?: string[];
}) {
  const [unitFilter, setUnitFilter] = useState("ALL");
  const [search, setSearch] = useState(initialQuery);
  const [selectedIds, setSelectedIds] = useState<string[]>(initialSelectedIds);
  const [singlePrintId, setSinglePrintId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((i) => {
      if (unitFilter !== "ALL" && i.unit !== unitFilter) return false;
      if (
        q &&
        !`${i.bookTitle} ${i.copyCode} ${i.shelfLocation} ${i.unit}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [items, unitFilter, search]);

  useEffect(() => {
    if (!singlePrintId) return;
    const timer = window.setTimeout(() => {
      window.print();
    }, 80);
    const onAfterPrint = () => setSinglePrintId(null);
    window.addEventListener("afterprint", onAfterPrint);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("afterprint", onAfterPrint);
    };
  }, [singlePrintId]);

  function toggleSelect(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function selectAllFiltered() {
    const filteredIds = filtered.map((i) => i.id);
    setSelectedIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
  }

  function clearSelection() {
    setSelectedIds([]);
    setSinglePrintId(null);
  }

  const activeSelectionCount = selectedIds.filter((id) =>
    filtered.some((i) => i.id === id)
  ).length;

  return (
    <div className="space-y-4">
      <div className="no-print space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-xl font-bold">
              Cetak Label Barcode Buku (3&times;8 A4)
            </h1>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              {selectedIds.length > 0
                ? `${selectedIds.length} label dipilih untuk cetak persatuan (${activeSelectionCount} tampil di filter ini).`
                : `Menampilkan ${filtered.length} label eksemplar. Pilih persatuan atau langsung cetak semua.`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={clearSelection}
                className="rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer"
                style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface)" }}
              >
                Reset Pilihan ({selectedIds.length})
              </button>
            )}
            <button
              type="button"
              onClick={selectAllFiltered}
              className="rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer"
              style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface)" }}
            >
              Pilih Tampil ({filtered.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setSinglePrintId(null);
                window.print();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer"
              style={{ backgroundColor: "var(--emerald-700)" }}
            >
              <Printer className="h-4 w-4" />
              <span>
                {selectedIds.length > 0
                  ? `Cetak Persatuan (${selectedIds.length})`
                  : `Cetak Semua A4 (${filtered.length})`}
              </span>
            </button>
          </div>
        </div>

        <div className="jb-card rounded-2xl p-3 flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search
              className="absolute left-3 top-2.5 h-3.5 w-3.5"
              style={{ color: "var(--text-muted)" }}
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul buku, kode eksemplar (JHB-...), atau lokasi rak..."
              aria-label="Cari label buku"
              className="jb-input w-full rounded-xl py-2 pl-8 pr-3 text-xs"
            />
          </div>
          <select
            value={unitFilter}
            onChange={(e) => setUnitFilter(e.target.value)}
            aria-label="Filter unit label buku"
            className="jb-input rounded-xl px-3 py-2 text-xs font-medium"
          >
            <option value="ALL">Semua Unit</option>
            <option value="MIS">MIS</option>
            <option value="SMP">SMP</option>
            <option value="UMUM">UMUM</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div
          className="no-print jb-card rounded-2xl p-8 text-center text-xs"
          style={{ color: "var(--text-muted)" }}
        >
          Tidak ada label eksemplar yang cocok dengan pencarian atau filter unit.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 print:grid-cols-3">
          {filtered.map((item) => {
            const isSelected = selectedIds.includes(item.id);
            const hideOnPrint = singlePrintId
              ? item.id !== singlePrintId
              : selectedIds.length > 0 && !isSelected;

            return (
              <div
                key={item.id}
                className={`print-break-inside-avoid rounded-lg border border-dashed p-2.5 text-center bg-white text-black space-y-1 transition ${
                  hideOnPrint ? "no-print opacity-55" : ""
                }`}
                style={{
                  borderColor: isSelected ? "#146c43" : "#9ca3af",
                  boxShadow: isSelected ? "0 0 0 2px #198754" : undefined,
                }}
              >
                <div className="text-[10px] font-bold uppercase tracking-wide text-[#0f5132]">
                  JihadiyahBaca &bull; {item.unit} &bull; {item.shelfLocation}
                </div>
                <div className="truncate text-[11px] font-semibold">{item.bookTitle}</div>
                <div className="flex justify-center">
                  <BarcodeSvg value={item.copyCode} />
                </div>

                {/* Per-item selection & single-print bar (hidden on print) */}
                <div
                  className="no-print flex items-center justify-between gap-1 border-t pt-1.5 mt-1 text-[10px]"
                  style={{ borderColor: "#e5e7eb" }}
                >
                  <button
                    type="button"
                    onClick={() => toggleSelect(item.id)}
                    className="inline-flex items-center gap-1 font-semibold text-neutral-700 cursor-pointer"
                  >
                    {isSelected ? (
                      <CheckSquare className="h-3 w-3 text-[#146c43]" />
                    ) : (
                      <Square className="h-3 w-3 text-neutral-400" />
                    )}
                    <span>{isSelected ? "Dipilih" : "Pilih"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSinglePrintId(item.id)}
                    className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-bold text-white cursor-pointer"
                    style={{ backgroundColor: "#146c43" }}
                  >
                    <Printer className="h-2.5 w-2.5" />
                    <span>Cetak 1</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
