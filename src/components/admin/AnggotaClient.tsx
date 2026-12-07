"use client";

import { Plus, Printer, Upload } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  batchUpdateMembersAction,
  createMemberAction,
} from "@/app/admin/anggota/actions";

export interface MemberRow {
  id: string;
  memberCode: string;
  identifier: string;
  fullName: string;
  memberType: string;
  unit: string;
  classOrRole: string;
  phoneWa: string;
  status: string;
}

export function AnggotaClient({ initialMembers }: { initialMembers: MemberRow[] }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [unitFilter, setUnitFilter] = useState("ALL");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [msg, setMsg] = useState("");
  const [importBusy, setImportBusy] = useState(false);
  const [newClassInput, setNewClassInput] = useState("");

  // Add form
  const [fullName, setFullName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [memberType, setMemberType] = useState<"SISWA_MIS" | "SISWA_SMP" | "GURU">("SISWA_MIS");
  const [unit, setUnit] = useState<"MIS" | "SMP" | "UMUM">("MIS");
  const [classOrRole, setClassOrRole] = useState("4A");
  const [phoneWa, setPhoneWa] = useState("");

  const filtered = initialMembers.filter((m) => {
    if (unitFilter !== "ALL" && m.unit !== unitFilter) return false;
    const q = search.trim().toLowerCase();
    if (q && !`${m.fullName} ${m.memberCode} ${m.identifier} ${m.classOrRole}`.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });

  function toggleSelect(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const res = await createMemberAction({
      fullName,
      identifier,
      memberType,
      unit,
      classOrRole,
      phoneWa,
    });
    if ("error" in res && res.error) {
      setMsg(res.error);
      return;
    }
    setFullName("");
    setIdentifier("");
    setPhoneWa("");
    setShowAdd(false);
    setMsg(`Anggota berhasil ditambahkan (${"memberCode" in res ? res.memberCode : ""}).`);
    router.refresh();
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportBusy(true);
    setMsg("");
    const fd = new FormData();
    fd.append("file", file);
    fd.append("target", "members");
    const res = await fetch("/api/import", { method: "POST", body: fd });
    const data = (await res.json()) as { imported?: number; error?: string };
    setImportBusy(false);
    e.target.value = "";
    if (!res.ok) {
      setMsg(data.error || "Gagal import Excel anggota.");
      return;
    }
    setMsg(`Import selesai! ${data.imported || 0} anggota ditambahkan.`);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Data Anggota MIS, SMP &amp; Guru</h1>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Kelola kartu anggota, import Excel tahun ajaran baru, dan pembaruan kelas/lulus massal.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href="/api/export?type=template&target=members"
            className="rounded-xl border px-3 py-2 text-xs font-semibold"
            style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface)" }}
          >
            Template Excel
          </a>
          <label
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer"
            style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface)" }}
          >
            <Upload className="h-3.5 w-3.5" />
            <span>{importBusy ? "Mengimpor..." : "Import Excel"}</span>
            <input type="file" accept=".xlsx,.xls,.csv" onChange={handleImport} hidden />
          </label>
          <Link
            href="/admin/cetak/kartu-anggota"
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold"
            style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface)" }}
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Cetak Kartu A4</span>
          </Link>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer"
            style={{ backgroundColor: "var(--emerald-700)" }}
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Anggota</span>
          </button>
        </div>
      </div>

      {msg && (
        <div
          className="rounded-xl border px-4 py-2.5 text-xs font-semibold"
          style={{
            backgroundColor: "var(--emerald-50)",
            borderColor: "var(--emerald-600)",
            color: "var(--emerald-800)",
          }}
        >
          {msg}
        </div>
      )}

      {showAdd && (
        <form onSubmit={handleCreate} className="jb-card rounded-2xl p-5 space-y-4 text-xs">
          <h2 className="text-sm font-bold">Tambah Anggota Baru</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block font-bold">Nama Lengkap *</label>
              <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="jb-input w-full rounded-xl px-3 py-2" />
            </div>
            <div>
              <label className="mb-1 block font-bold">NISN / NIS / NIP</label>
              <input value={identifier} onChange={(e) => setIdentifier(e.target.value)} className="jb-input w-full rounded-xl px-3 py-2" />
            </div>
            <div>
              <label className="mb-1 block font-bold">Kategori Anggota</label>
              <select
                value={memberType}
                onChange={(e) => {
                  const val = e.target.value as "SISWA_MIS" | "SISWA_SMP" | "GURU";
                  setMemberType(val);
                  setUnit(val === "SISWA_MIS" ? "MIS" : val === "SISWA_SMP" ? "SMP" : "UMUM");
                }}
                className="jb-input w-full rounded-xl px-3 py-2"
              >
                <option value="SISWA_MIS">Siswa MIS</option>
                <option value="SISWA_SMP">Siswa SMP</option>
                <option value="GURU">Guru / Staf</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-bold">Unit</label>
              <select value={unit} onChange={(e) => setUnit(e.target.value as "MIS" | "SMP" | "UMUM")} className="jb-input w-full rounded-xl px-3 py-2">
                <option value="MIS">MIS</option>
                <option value="SMP">SMP</option>
                <option value="UMUM">UMUM</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-bold">Kelas / Jabatan</label>
              <input value={classOrRole} onChange={(e) => setClassOrRole(e.target.value)} placeholder="4A / 8B / Guru IPA" className="jb-input w-full rounded-xl px-3 py-2" />
            </div>
            <div>
              <label className="mb-1 block font-bold">No. WA (Opsional)</label>
              <input value={phoneWa} onChange={(e) => setPhoneWa(e.target.value)} placeholder="62812..." className="jb-input w-full rounded-xl px-3 py-2" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowAdd(false)} className="rounded-xl border px-4 py-2 font-semibold cursor-pointer" style={{ borderColor: "var(--border)" }}>
              Batal
            </button>
            <button type="submit" className="rounded-xl px-4 py-2 font-bold text-white cursor-pointer" style={{ backgroundColor: "var(--emerald-700)" }}>
              Simpan Anggota
            </button>
          </div>
        </form>
      )}

      <div className="jb-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, kode anggota, NIS/NISN, atau kelas..."
            className="jb-input flex-1 min-w-[200px] rounded-xl px-3 py-2 text-xs"
          />
          <select value={unitFilter} onChange={(e) => setUnitFilter(e.target.value)} className="jb-input rounded-xl px-3 py-2 text-xs font-medium">
            <option value="ALL">Semua Unit</option>
            <option value="MIS">MIS</option>
            <option value="SMP">SMP</option>
            <option value="UMUM">UMUM</option>
          </select>
        </div>

        {selectedIds.length > 0 && (
          <div
            className="flex flex-wrap items-center gap-2 rounded-xl border p-3 text-xs"
            style={{ backgroundColor: "var(--bg-surface-alt)", borderColor: "var(--border)" }}
          >
            <span className="font-bold">{selectedIds.length} dipilih:</span>
            <input
              type="text"
              value={newClassInput}
              onChange={(e) => setNewClassInput(e.target.value)}
              placeholder="Kelas baru (mis. 5A)"
              className="jb-input rounded-lg px-2.5 py-1 text-xs"
            />
            <button
              type="button"
              onClick={async () => {
                await batchUpdateMembersAction({
                  memberIds: selectedIds,
                  actionType: "SET_CLASS",
                  newClassOrRole: newClassInput,
                });
                setSelectedIds([]);
                setMsg("Kelas anggota terpilih diperbarui.");
                router.refresh();
              }}
              className="rounded-lg px-2.5 py-1 font-bold text-white cursor-pointer"
              style={{ backgroundColor: "var(--emerald-700)" }}
            >
              Pindah Kelas
            </button>
            <button
              type="button"
              onClick={async () => {
                await batchUpdateMembersAction({
                  memberIds: selectedIds,
                  actionType: "STATUS_GRADUATED",
                });
                setSelectedIds([]);
                setMsg("Anggota terpilih ditandai Lulus.");
                router.refresh();
              }}
              className="rounded-lg border px-2.5 py-1 font-semibold cursor-pointer"
              style={{ borderColor: "var(--border)" }}
            >
              Tandai Lulus
            </button>
          </div>
        )}
      </div>

      <div className="jb-card rounded-2xl p-4 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b" style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}>
              <th className="py-2 pr-2">
                <input
                  type="checkbox"
                  checked={filtered.length > 0 && selectedIds.length === filtered.length}
                  onChange={(e) =>
                    setSelectedIds(e.target.checked ? filtered.map((f) => f.id) : [])
                  }
                />
              </th>
              <th className="py-2 pr-3">Kode Anggota</th>
              <th className="py-2 pr-3">Nama Lengkap</th>
              <th className="py-2 pr-3">Kategori / Unit</th>
              <th className="py-2 pr-3">Kelas / Jabatan</th>
              <th className="py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((m) => (
              <tr key={m.id} className="border-b last:border-b-0" style={{ borderColor: "var(--border)" }}>
                <td className="py-2.5 pr-2">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(m.id)}
                    onChange={() => toggleSelect(m.id)}
                  />
                </td>
                <td className="py-2.5 pr-3 font-mono font-bold">{m.memberCode}</td>
                <td className="py-2.5 pr-3">
                  <div className="font-bold">{m.fullName}</div>
                  {m.identifier && (
                    <div style={{ color: "var(--text-muted)" }}>NIS/NIP: {m.identifier}</div>
                  )}
                </td>
                <td className="py-2.5 pr-3">
                  {m.memberType} &bull; {m.unit}
                </td>
                <td className="py-2.5 pr-3">{m.classOrRole}</td>
                <td className="py-2.5">
                  <span
                    className="rounded-full px-2.5 py-0.5 font-bold"
                    style={
                      m.status === "ACTIVE"
                        ? { backgroundColor: "var(--emerald-100)", color: "var(--emerald-800)" }
                        : { backgroundColor: "var(--gold-100)", color: "var(--gold-600)" }
                    }
                  >
                    {m.status === "ACTIVE" ? "Aktif" : m.status === "GRADUATED" ? "Lulus" : "Nonaktif"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
