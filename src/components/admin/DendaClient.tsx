"use client";

import { useState } from "react";
import { updateFineStatusAction } from "@/app/admin/denda/actions";
import { formatRupiah } from "@/lib/code-generator";

export interface FineRow {
  id: string;
  lateDays: number;
  suggestedAmount: number;
  amount: number;
  status: string;
  notes: string;
  createdAt: string;
  memberName: string;
  memberCode: string;
  unit: string;
  classOrRole: string;
  copyCode: string;
  bookTitle: string;
}

export function DendaClient({ initialFines }: { initialFines: FineRow[] }) {
  const [rows, setRows] = useState(initialFines);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [unitFilter, setUnitFilter] = useState("ALL");

  const filtered = rows.filter((r) => {
    if (statusFilter !== "ALL" && r.status !== statusFilter) return false;
    if (unitFilter !== "ALL" && r.unit !== unitFilter) return false;
    return true;
  });

  async function handleAction(fineId: string, status: "PAID" | "WAIVED") {
    let notes: string | undefined;
    if (status === "WAIVED") {
      notes = window.prompt("Alasan pembebasan denda (opsional):") || "Dibebaskan pustakawan";
    }
    await updateFineStatusAction({ fineId, status, notes });
    setRows((prev) =>
      prev.map((r) =>
        r.id === fineId ? { ...r, status, notes: notes ?? r.notes } : r
      )
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold">Manajemen Denda Keterlambatan</h1>
        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
          Rekap denda hasil input pustakawan (beserta pembanding saran sistem otomatis).
        </p>
      </div>

      <div className="jb-card rounded-2xl p-4 flex flex-wrap gap-3">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="jb-input rounded-xl px-3 py-2 text-xs font-medium"
        >
          <option value="ALL">Semua Status Denda</option>
          <option value="UNPAID">Belum Lunas</option>
          <option value="PAID">Sudah Lunas</option>
          <option value="WAIVED">Dibebaskan</option>
        </select>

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
      </div>

      <div className="jb-card rounded-2xl p-4 overflow-x-auto">
        {filtered.length === 0 ? (
          <div className="py-8 text-center text-xs" style={{ color: "var(--text-muted)" }}>
            Belum ada catatan denda pada filter ini.
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b" style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}>
                <th className="py-2 pr-3">Anggota</th>
                <th className="py-2 pr-3">Buku</th>
                <th className="py-2 pr-3">Telat</th>
                <th className="py-2 pr-3">Saran Sistem</th>
                <th className="py-2 pr-3">Nominal Final</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id} className="border-b last:border-b-0" style={{ borderColor: "var(--border)" }}>
                  <td className="py-3 pr-3">
                    <div className="font-bold">{r.memberName}</div>
                    <div style={{ color: "var(--text-muted)" }}>
                      {r.memberCode} &bull; {r.unit} ({r.classOrRole})
                    </div>
                  </td>
                  <td className="py-3 pr-3">
                    <div className="font-semibold">{r.bookTitle}</div>
                    <div className="font-mono" style={{ color: "var(--text-muted)" }}>
                      {r.copyCode}
                    </div>
                  </td>
                  <td className="py-3 pr-3">{r.lateDays} hari</td>
                  <td className="py-3 pr-3" style={{ color: "var(--text-muted)" }}>
                    {formatRupiah(r.suggestedAmount)}
                  </td>
                  <td className="py-3 pr-3 font-extrabold">{formatRupiah(r.amount)}</td>
                  <td className="py-3 pr-3">
                    <span
                      className="rounded-full px-2.5 py-0.5 font-bold"
                      style={
                        r.status === "PAID"
                          ? { backgroundColor: "var(--emerald-100)", color: "var(--emerald-800)" }
                          : r.status === "WAIVED"
                          ? { backgroundColor: "var(--sky-100)", color: "var(--sky-700)" }
                          : { backgroundColor: "var(--rose-100)", color: "var(--rose-600)" }
                      }
                    >
                      {r.status === "PAID" ? "Lunas" : r.status === "WAIVED" ? "Dibebaskan" : "Belum Lunas"}
                    </span>
                    {r.notes && (
                      <div className="mt-1 text-[11px]" style={{ color: "var(--text-muted)" }}>
                        {r.notes}
                      </div>
                    )}
                  </td>
                  <td className="py-3">
                    {r.status === "UNPAID" ? (
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleAction(r.id, "PAID")}
                          className="rounded-lg px-2.5 py-1 font-bold text-white cursor-pointer"
                          style={{ backgroundColor: "var(--emerald-700)" }}
                        >
                          Lunasi
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAction(r.id, "WAIVED")}
                          className="rounded-lg border px-2.5 py-1 font-semibold cursor-pointer"
                          style={{ borderColor: "var(--border)" }}
                        >
                          Bebaskan
                        </button>
                      </div>
                    ) : (
                      <span style={{ color: "var(--text-muted)" }}>Selesai</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
