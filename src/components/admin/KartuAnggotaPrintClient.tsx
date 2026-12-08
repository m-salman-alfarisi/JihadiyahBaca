"use client";

import { CheckSquare, Printer, Search, Square } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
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
  initialQuery = "",
  initialSelectedIds = [],
}: {
  membersList: CardMemberItem[];
  foundationName: string;
  initialQuery?: string;
  initialSelectedIds?: string[];
}) {
  const [unitFilter, setUnitFilter] = useState("ALL");
  const [search, setSearch] = useState(initialQuery);
  const [selectedIds, setSelectedIds] = useState<string[]>(initialSelectedIds);
  const [singlePrintId, setSinglePrintId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return membersList.filter((m) => {
      if (unitFilter !== "ALL" && m.unit !== unitFilter) return false;
      if (
        q &&
        !`${m.fullName} ${m.memberCode} ${m.identifier} ${m.classOrRole} ${m.unit}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [membersList, unitFilter, search]);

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
    const filteredIds = filtered.map((m) => m.id);
    setSelectedIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
  }

  function clearSelection() {
    setSelectedIds([]);
    setSinglePrintId(null);
  }

  const activeSelectionCount = selectedIds.filter((id) =>
    filtered.some((m) => m.id === id)
  ).length;

  return (
    <div className="space-y-4">
      <div className="no-print space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-xl font-bold">Cetak Kartu Anggota (2&times;4 A4)</h1>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              {selectedIds.length > 0
                ? `${selectedIds.length} kartu dipilih untuk cetak persatuan (${activeSelectionCount} tampil di filter ini).`
                : `Menampilkan ${filtered.length} kartu anggota aktif. Pilih persatuan atau langsung cetak semua.`}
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
              placeholder="Cari nama anggota, kode anggota, NISN/NIP, atau kelas..."
              aria-label="Cari kartu anggota"
              className="jb-input w-full rounded-xl py-2 pl-8 pr-3 text-xs"
            />
          </div>
          <select
            value={unitFilter}
            onChange={(e) => setUnitFilter(e.target.value)}
            aria-label="Filter unit kartu anggota"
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
          Tidak ada kartu anggota yang cocok dengan pencarian atau filter unit.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 print:grid-cols-2">
          {filtered.map((m) => {
            const isSelected = selectedIds.includes(m.id);
            const hideOnPrint = singlePrintId
              ? m.id !== singlePrintId
              : selectedIds.length > 0 && !isSelected;

            return (
              <div
                key={m.id}
                className={`print-break-inside-avoid rounded-xl border overflow-hidden bg-white text-black shadow-xs transition ${
                  hideOnPrint ? "no-print opacity-55" : ""
                }`}
                style={{
                  borderColor: isSelected ? "#0f5132" : "#0f5132",
                  boxShadow: isSelected ? "0 0 0 2px #198754" : undefined,
                }}
              >
                <div
                  className="px-3 py-2 text-white flex items-center justify-between gap-2"
                  style={{ background: "linear-gradient(135deg, #08341f, #146c43)" }}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="h-8 w-8 shrink-0 overflow-hidden rounded-md bg-white p-0.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/logo-yayasan-jihadiyah.jpg"
                        alt="Logo"
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-extrabold tracking-wide truncate">
                        KARTU PERPUSTAKAAN JIHADIYAHBACA
                      </div>
                      <div className="text-[10px] text-[#fde68a] truncate">{foundationName}</div>
                    </div>
                  </div>
                  <span className="rounded px-2 py-0.5 text-[10px] font-bold bg-white/20 shrink-0">
                    {m.unit}
                  </span>
                </div>
                <div className="p-3 flex items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0 text-xs">
                    <div className="font-extrabold text-sm truncate">{m.fullName}</div>
                    <div className="text-neutral-600">
                      Kelas/Jabatan: <strong>{m.classOrRole || "-"}</strong>
                    </div>
                    {m.identifier && (
                      <div className="text-neutral-600">NISN/NIP: {m.identifier}</div>
                    )}
                    <div className="font-mono font-bold text-[#0f5132] pt-1">{m.memberCode}</div>
                  </div>
                  <QrCodeImg value={m.memberCode} size={74} />
                </div>

                {/* Per-item selection & single-print bar (hidden on print) */}
                <div
                  className="no-print flex items-center justify-between gap-2 border-t px-3 py-1.5 text-[11px]"
                  style={{ borderColor: "#e5e7eb", backgroundColor: "#f8faf8" }}
                >
                  <button
                    type="button"
                    onClick={() => toggleSelect(m.id)}
                    className="inline-flex items-center gap-1.5 font-semibold text-neutral-700 cursor-pointer"
                  >
                    {isSelected ? (
                      <CheckSquare className="h-3.5 w-3.5 text-[#146c43]" />
                    ) : (
                      <Square className="h-3.5 w-3.5 text-neutral-400" />
                    )}
                    <span>{isSelected ? "Dipilih untuk Cetak" : "Pilih Persatuan"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSinglePrintId(m.id)}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-bold text-white cursor-pointer"
                    style={{ backgroundColor: "#146c43" }}
                  >
                    <Printer className="h-3 w-3" />
                    <span>Cetak 1 Ini</span>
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
