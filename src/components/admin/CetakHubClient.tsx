"use client";

import { ArrowRight, CheckSquare, CreditCard, Printer, Search, Square, Tag } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

export interface CetakHubMemberItem {
  id: string;
  memberCode: string;
  fullName: string;
  unit: string;
  classOrRole: string;
  identifier: string;
}

export interface CetakHubCopyItem {
  id: string;
  copyCode: string;
  bookTitle: string;
  unit: string;
  shelfLocation: string;
}

export function CetakHubClient({
  membersList,
  copiesList,
}: {
  membersList: CetakHubMemberItem[];
  copiesList: CetakHubCopyItem[];
}) {
  const [mode, setMode] = useState<"MEMBERS" | "LABELS">("MEMBERS");
  const [search, setSearch] = useState("");
  const [unitFilter, setUnitFilter] = useState("ALL");
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [selectedCopyIds, setSelectedCopyIds] = useState<string[]>([]);

  const filteredMembers = useMemo(() => {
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

  const filteredCopies = useMemo(() => {
    const q = search.trim().toLowerCase();
    return copiesList.filter((c) => {
      if (unitFilter !== "ALL" && c.unit !== unitFilter) return false;
      if (
        q &&
        !`${c.bookTitle} ${c.copyCode} ${c.shelfLocation} ${c.unit}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [copiesList, unitFilter, search]);

  function toggleMember(id: string) {
    setSelectedMemberIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function toggleCopy(id: string) {
    setSelectedCopyIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  const activeSelectedCount =
    mode === "MEMBERS" ? selectedMemberIds.length : selectedCopyIds.length;
  const printSelectedHref =
    mode === "MEMBERS"
      ? `/admin/cetak/kartu-anggota?ids=${encodeURIComponent(selectedMemberIds.join(","))}`
      : `/admin/cetak/label-buku?ids=${encodeURIComponent(selectedCopyIds.join(","))}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Pusat Cetak A4 (Barcode &amp; Kartu)</h1>
        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
          Layout siap cetak kertas A4 (Ctrl+P / Print to PDF), mendukung cetak semua maupun cari &amp; pilih persatuan.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Link
          href="/admin/cetak/label-buku"
          className="jb-card jb-card-hover rounded-2xl p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <Tag className="h-6 w-6" style={{ color: "var(--emerald-700)" }} />
            <ArrowRight className="h-4 w-4" />
          </div>
          <h2 className="text-base font-bold">Cetak Label Barcode Buku (Grid 3&times;8 A4)</h2>
          <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
            Cetak stiker barcode kode eksemplar unik (`JHB-MIS-0001-01`), judul singkat, dan lokasi rak. Bisa cari &amp; pilih persatuan.
          </p>
        </Link>

        <Link
          href="/admin/cetak/kartu-anggota"
          className="jb-card jb-card-hover rounded-2xl p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <CreditCard className="h-6 w-6" style={{ color: "var(--gold-600)" }} />
            <ArrowRight className="h-4 w-4" />
          </div>
          <h2 className="text-base font-bold">Cetak Kartu Anggota (Grid 2&times;4 A4)</h2>
          <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
            Cetak kartu perpustakaan lengkap dengan QR Code kode anggota. Bisa cari &amp; pilih persatuan.
          </p>
        </Link>
      </div>

      {/* Cari & Cetak Persatuan Panel */}
      <section className="jb-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold">Cari &amp; Cetak Persatuan</h2>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              Cari anggota atau eksemplar buku tertentu, pilih satu atau beberapa item, lalu cetak persatuan.
            </p>
          </div>

          <div
            className="inline-flex rounded-xl border p-1"
            style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface-alt)" }}
          >
            <button
              type="button"
              onClick={() => setMode("MEMBERS")}
              className="rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer transition"
              style={
                mode === "MEMBERS"
                  ? { backgroundColor: "var(--emerald-700)", color: "#ffffff" }
                  : { color: "var(--text-secondary)" }
              }
            >
              Kartu Anggota ({membersList.length})
            </button>
            <button
              type="button"
              onClick={() => setMode("LABELS")}
              className="rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer transition"
              style={
                mode === "LABELS"
                  ? { backgroundColor: "var(--emerald-700)", color: "#ffffff" }
                  : { color: "var(--text-secondary)" }
              }
            >
              Label Buku ({copiesList.length})
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search
              className="absolute left-3 top-2.5 h-3.5 w-3.5"
              style={{ color: "var(--text-muted)" }}
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                mode === "MEMBERS"
                  ? "Cari nama anggota, kode anggota, NISN/NIP, atau kelas..."
                  : "Cari judul buku, kode eksemplar (JHB-...), atau lokasi rak..."
              }
              aria-label="Cari item cetak persatuan"
              className="jb-input w-full rounded-xl py-2 pl-8 pr-3 text-xs"
            />
          </div>

          <select
            value={unitFilter}
            onChange={(e) => setUnitFilter(e.target.value)}
            aria-label="Filter unit cetak"
            className="jb-input rounded-xl px-3 py-2 text-xs font-medium"
          >
            <option value="ALL">Semua Unit</option>
            <option value="MIS">MIS</option>
            <option value="SMP">SMP</option>
            <option value="UMUM">UMUM</option>
          </select>

          {activeSelectedCount > 0 && (
            <>
              <button
                type="button"
                onClick={() =>
                  mode === "MEMBERS" ? setSelectedMemberIds([]) : setSelectedCopyIds([])
                }
                className="rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer"
                style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface)" }}
              >
                Reset ({activeSelectedCount})
              </button>
              <Link
                href={printSelectedHref}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white"
                style={{ backgroundColor: "var(--emerald-700)" }}
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Cetak Terpilih ({activeSelectedCount})</span>
              </Link>
            </>
          )}
        </div>

        {mode === "MEMBERS" ? (
          filteredMembers.length === 0 ? (
            <div className="py-6 text-center text-xs" style={{ color: "var(--text-muted)" }}>
              Tidak ada anggota yang cocok dengan pencarian.
            </div>
          ) : (
            <div className="max-h-96 overflow-y-auto divide-y rounded-xl border text-xs" style={{ borderColor: "var(--border)" }}>
              {filteredMembers.map((m) => {
                const checked = selectedMemberIds.includes(m.id);
                return (
                  <div
                    key={m.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5"
                    style={{ borderColor: "var(--border)" }}
                  >
                    <button
                      type="button"
                      onClick={() => toggleMember(m.id)}
                      className="flex items-center gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
                    >
                      {checked ? (
                        <CheckSquare className="h-4 w-4 shrink-0" style={{ color: "var(--emerald-700)" }} />
                      ) : (
                        <Square className="h-4 w-4 shrink-0" style={{ color: "var(--text-muted)" }} />
                      )}
                      <div className="min-w-0">
                        <div className="font-bold truncate">{m.fullName}</div>
                        <div style={{ color: "var(--text-muted)" }}>
                          <span className="font-mono font-semibold">{m.memberCode}</span> &bull;{" "}
                          {m.unit} &bull; {m.classOrRole || "-"}
                        </div>
                      </div>
                    </button>
                    <Link
                      href={`/admin/cetak/kartu-anggota?ids=${encodeURIComponent(m.id)}`}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-bold text-white shrink-0"
                      style={{ backgroundColor: "var(--emerald-700)" }}
                    >
                      <Printer className="h-3.5 w-3.5" />
                      <span>Cetak Satuan</span>
                    </Link>
                  </div>
                );
              })}
            </div>
          )
        ) : filteredCopies.length === 0 ? (
          <div className="py-6 text-center text-xs" style={{ color: "var(--text-muted)" }}>
            Tidak ada label buku yang cocok dengan pencarian.
          </div>
        ) : (
          <div className="max-h-96 overflow-y-auto divide-y rounded-xl border text-xs" style={{ borderColor: "var(--border)" }}>
            {filteredCopies.map((c) => {
              const checked = selectedCopyIds.includes(c.id);
              return (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5"
                  style={{ borderColor: "var(--border)" }}
                >
                  <button
                    type="button"
                    onClick={() => toggleCopy(c.id)}
                    className="flex items-center gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
                  >
                    {checked ? (
                      <CheckSquare className="h-4 w-4 shrink-0" style={{ color: "var(--emerald-700)" }} />
                    ) : (
                      <Square className="h-4 w-4 shrink-0" style={{ color: "var(--text-muted)" }} />
                    )}
                    <div className="min-w-0">
                      <div className="font-bold truncate">{c.bookTitle}</div>
                      <div style={{ color: "var(--text-muted)" }}>
                        <span className="font-mono font-semibold">{c.copyCode}</span> &bull;{" "}
                        {c.unit} &bull; {c.shelfLocation}
                      </div>
                    </div>
                  </button>
                  <Link
                    href={`/admin/cetak/label-buku?ids=${encodeURIComponent(c.id)}`}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-bold text-white shrink-0"
                    style={{ backgroundColor: "var(--emerald-700)" }}
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>Cetak Satuan</span>
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
