"use client";

import { AlertTriangle, Pencil, Plus, Printer, Trash2, Upload, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  batchUpdateMembersAction,
  createMemberAction,
  deleteMemberAction,
  updateMemberAction,
} from "@/app/admin/anggota/actions";
import { MEMBER_TYPE_LABELS, type MemberType } from "@/lib/borrowing-rules";

function toMemberType(val: string): MemberType {
  if (
    val === "SISWA_MIS" ||
    val === "SISWA_SMP" ||
    val === "SMA" ||
    val === "MAHASISWA" ||
    val === "GURU" ||
    val === "UMUM"
  ) {
    return val;
  }
  return "SISWA_MIS";
}

function defaultUnitForType(val: MemberType): "MIS" | "SMP" | "UMUM" {
  if (val === "SISWA_MIS") return "MIS";
  if (val === "SISWA_SMP") return "SMP";
  return "UMUM";
}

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
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [importBusy, setImportBusy] = useState(false);
  const [newClassInput, setNewClassInput] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<MemberRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Edit modal state
  const [editTarget, setEditTarget] = useState<MemberRow | null>(null);
  const [editFullName, setEditFullName] = useState("");
  const [editIdentifier, setEditIdentifier] = useState("");
  const [editMemberType, setEditMemberType] = useState<MemberType>("SISWA_MIS");
  const [editUnit, setEditUnit] = useState<"MIS" | "SMP" | "UMUM">("MIS");
  const [editClassOrRole, setEditClassOrRole] = useState("");
  const [editPhoneWa, setEditPhoneWa] = useState("");
  const [editStatus, setEditStatus] = useState<"ACTIVE" | "INACTIVE" | "GRADUATED">("ACTIVE");
  const [editError, setEditError] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const anyModalOpen = Boolean(deleteTarget || editTarget);

  useEffect(() => {
    if (!anyModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (deleteTarget && !deleting) setDeleteTarget(null);
        else if (editTarget && !savingEdit) setEditTarget(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [anyModalOpen, deleteTarget, deleting, editTarget, savingEdit]);

  function openEditModal(m: MemberRow) {
    setEditError("");
    setEditTarget(m);
    setEditFullName(m.fullName);
    setEditIdentifier(m.identifier || "");
    setEditMemberType(toMemberType(m.memberType));
    setEditUnit(m.unit === "SMP" || m.unit === "UMUM" ? m.unit : "MIS");
    setEditClassOrRole(m.classOrRole || "");
    setEditPhoneWa(m.phoneWa || "");
    setEditStatus(
      m.status === "GRADUATED" || m.status === "INACTIVE" ? m.status : "ACTIVE"
    );
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editTarget) return;
    setSavingEdit(true);
    setEditError("");
    setMsg(null);
    const res = await updateMemberAction({
      id: editTarget.id,
      fullName: editFullName,
      identifier: editIdentifier,
      memberType: editMemberType,
      unit: editUnit,
      classOrRole: editClassOrRole,
      phoneWa: editPhoneWa,
      status: editStatus,
    });
    setSavingEdit(false);

    if ("error" in res && res.error) {
      setEditError(res.error);
      return;
    }

    const updatedName = editFullName.trim();
    const updatedCode = editTarget.memberCode;
    setEditTarget(null);
    setMsg({
      type: "ok",
      text: `Data anggota ${updatedName} (${updatedCode}) berhasil diperbarui.`,
    });
    router.refresh();
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setMsg(null);
    const res = await deleteMemberAction(deleteTarget.id);
    setDeleting(false);

    if ("error" in res && res.error) {
      setDeleteTarget(null);
      setMsg({ type: "err", text: res.error });
      return;
    }

    const deletedName = deleteTarget.fullName;
    const deletedCode = deleteTarget.memberCode;
    setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
    setDeleteTarget(null);
    setMsg({
      type: "ok",
      text: `Anggota ${deletedName} (${deletedCode}) berhasil dihapus.`,
    });
    router.refresh();
  }

  // Add form
  const [fullName, setFullName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [memberType, setMemberType] = useState<MemberType>("SISWA_MIS");
  const [unit, setUnit] = useState<"MIS" | "SMP" | "UMUM">("MIS");
  const [classOrRole, setClassOrRole] = useState("4A");
  const [phoneWa, setPhoneWa] = useState("");

  const filtered = initialMembers.filter((m) => {
    if (unitFilter !== "ALL" && m.unit !== unitFilter) return false;
    const q = search.trim().toLowerCase();
    const typeLabel = MEMBER_TYPE_LABELS[m.memberType] || m.memberType;
    if (
      q &&
      !`${m.fullName} ${m.memberCode} ${m.identifier} ${m.classOrRole} ${m.memberType} ${typeLabel}`
        .toLowerCase()
        .includes(q)
    ) {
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
    setMsg(null);
    const res = await createMemberAction({
      fullName,
      identifier,
      memberType,
      unit,
      classOrRole,
      phoneWa,
    });
    if ("error" in res && res.error) {
      setMsg({ type: "err", text: res.error });
      return;
    }
    setFullName("");
    setIdentifier("");
    setPhoneWa("");
    setShowAdd(false);
    setMsg({
      type: "ok",
      text: `Anggota berhasil ditambahkan (${"memberCode" in res ? res.memberCode : ""}).`,
    });
    router.refresh();
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportBusy(true);
    setMsg(null);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("target", "members");
    const res = await fetch("/api/import", { method: "POST", body: fd });
    const data = (await res.json()) as {
      imported?: number;
      skipped?: number;
      errors?: string[];
      error?: string;
    };
    setImportBusy(false);
    e.target.value = "";
    if (!res.ok) {
      setMsg({ type: "err", text: data.error || "Gagal import Excel anggota." });
      return;
    }
    const skipNote =
      data.skipped && data.skipped > 0
        ? ` (${data.skipped} baris dilewati${data.errors?.[0] ? `: ${data.errors[0]}` : ""})`
        : "";
    setMsg({
      type: data.imported && data.imported > 0 ? "ok" : "err",
      text: `Import selesai! ${data.imported || 0} anggota ditambahkan${skipNote}.`,
    });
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
            <input type="file" accept=".xlsx,.csv" onChange={handleImport} hidden />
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
          role="status"
          className="rounded-xl border px-4 py-2.5 text-xs font-semibold"
          style={
            msg.type === "ok"
              ? {
                  backgroundColor: "var(--emerald-50)",
                  borderColor: "var(--emerald-600)",
                  color: "var(--emerald-800)",
                }
              : {
                  backgroundColor: "var(--rose-100)",
                  borderColor: "var(--rose-600)",
                  color: "var(--rose-600)",
                }
          }
        >
          {msg.text}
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
                  const val = toMemberType(e.target.value);
                  setMemberType(val);
                  setUnit(defaultUnitForType(val));
                }}
                className="jb-input w-full rounded-xl px-3 py-2"
              >
                <option value="SISWA_MIS">Siswa MIS</option>
                <option value="SISWA_SMP">Siswa SMP</option>
                <option value="SMA">Siswa SMA</option>
                <option value="MAHASISWA">Mahasiswa</option>
                <option value="GURU">Guru / Staf</option>
                <option value="UMUM">Umum</option>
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
                setMsg({ type: "ok", text: "Kelas anggota terpilih diperbarui." });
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
                setMsg({ type: "ok", text: "Anggota terpilih ditandai Lulus." });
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
              <th className="py-2 pr-3">Status</th>
              <th className="py-2 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((m) => (
              <tr key={m.id} className="border-b last:border-b-0" style={{ borderColor: "var(--border)" }}>
                <td className="py-2.5 pr-2">
                  <input
                    type="checkbox"
                    aria-label={`Pilih ${m.fullName}`}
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
                  {MEMBER_TYPE_LABELS[m.memberType] || m.memberType} &bull; {m.unit}
                </td>
                <td className="py-2.5 pr-3">{m.classOrRole}</td>
                <td className="py-2.5 pr-3">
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
                <td className="py-2.5 text-center">
                  <div className="inline-flex items-center justify-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(m)}
                      aria-label={`Edit ${m.fullName}`}
                      title={`Edit anggota ${m.fullName}`}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition hover:opacity-85 cursor-pointer"
                      style={{ backgroundColor: "var(--sky-100)", color: "var(--sky-700)" }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(m)}
                      aria-label={`Hapus ${m.fullName}`}
                      title={`Hapus anggota ${m.fullName}`}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition hover:opacity-85 cursor-pointer"
                      style={{ backgroundColor: "var(--rose-100)", color: "var(--rose-600)" }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-member-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: "rgba(6, 40, 24, 0.65)", backdropFilter: "blur(4px)" }}
          onClick={() => {
            if (!savingEdit) setEditTarget(null);
          }}
        >
          <div
            className="jb-card w-full max-w-lg rounded-2xl p-5 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="edit-member-title" className="text-sm font-extrabold">
                  Edit Data Anggota
                </h2>
                <p className="text-xs font-mono" style={{ color: "var(--text-muted)" }}>
                  {editTarget.memberCode}
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup form edit anggota"
                disabled={savingEdit}
                onClick={() => setEditTarget(null)}
                className="rounded-lg border p-1 cursor-pointer disabled:opacity-50"
                style={{ borderColor: "var(--border)" }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3 text-xs">
              {editError && (
                <div
                  role="alert"
                  className="rounded-xl border px-3 py-2 text-xs font-semibold"
                  style={{
                    backgroundColor: "var(--rose-100)",
                    borderColor: "var(--rose-600)",
                    color: "var(--rose-600)",
                  }}
                >
                  {editError}
                </div>
              )}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="edit-fullName" className="mb-1 block font-bold">
                    Nama Lengkap *
                  </label>
                  <input
                    id="edit-fullName"
                    required
                    value={editFullName}
                    onChange={(e) => setEditFullName(e.target.value)}
                    className="jb-input w-full rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label htmlFor="edit-identifier" className="mb-1 block font-bold">
                    NISN / NIS / NIP
                  </label>
                  <input
                    id="edit-identifier"
                    value={editIdentifier}
                    onChange={(e) => setEditIdentifier(e.target.value)}
                    className="jb-input w-full rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label htmlFor="edit-phoneWa" className="mb-1 block font-bold">
                    No. WA (Opsional)
                  </label>
                  <input
                    id="edit-phoneWa"
                    value={editPhoneWa}
                    onChange={(e) => setEditPhoneWa(e.target.value)}
                    placeholder="62812..."
                    className="jb-input w-full rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label htmlFor="edit-memberType" className="mb-1 block font-bold">
                    Kategori Anggota
                  </label>
                  <select
                    id="edit-memberType"
                    value={editMemberType}
                    onChange={(e) => {
                      const val = toMemberType(e.target.value);
                      setEditMemberType(val);
                      setEditUnit(defaultUnitForType(val));
                    }}
                    className="jb-input w-full rounded-xl px-3 py-2"
                  >
                    <option value="SISWA_MIS">Siswa MIS</option>
                    <option value="SISWA_SMP">Siswa SMP</option>
                    <option value="SMA">Siswa SMA</option>
                    <option value="MAHASISWA">Mahasiswa</option>
                    <option value="GURU">Guru / Staf</option>
                    <option value="UMUM">Umum</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="edit-unit" className="mb-1 block font-bold">
                    Unit
                  </label>
                  <select
                    id="edit-unit"
                    value={editUnit}
                    onChange={(e) => setEditUnit(e.target.value as "MIS" | "SMP" | "UMUM")}
                    className="jb-input w-full rounded-xl px-3 py-2"
                  >
                    <option value="MIS">MIS</option>
                    <option value="SMP">SMP</option>
                    <option value="UMUM">UMUM</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="edit-classOrRole" className="mb-1 block font-bold">
                    Kelas / Jabatan
                  </label>
                  <input
                    id="edit-classOrRole"
                    value={editClassOrRole}
                    onChange={(e) => setEditClassOrRole(e.target.value)}
                    placeholder="4A / 8B / Guru IPA"
                    className="jb-input w-full rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label htmlFor="edit-status" className="mb-1 block font-bold">
                    Status Keanggotaan
                  </label>
                  <select
                    id="edit-status"
                    value={editStatus}
                    onChange={(e) =>
                      setEditStatus(e.target.value as "ACTIVE" | "INACTIVE" | "GRADUATED")
                    }
                    className="jb-input w-full rounded-xl px-3 py-2"
                  >
                    <option value="ACTIVE">Aktif</option>
                    <option value="GRADUATED">Lulus</option>
                    <option value="INACTIVE">Nonaktif</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={savingEdit}
                  onClick={() => setEditTarget(null)}
                  className="rounded-xl border px-4 py-2 font-semibold cursor-pointer disabled:opacity-50"
                  style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface)" }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="rounded-xl px-4 py-2 font-bold text-white cursor-pointer disabled:opacity-60"
                  style={{ backgroundColor: "var(--emerald-700)" }}
                >
                  {savingEdit ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-member-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: "rgba(6, 40, 24, 0.65)", backdropFilter: "blur(4px)" }}
          onClick={() => {
            if (!deleting) setDeleteTarget(null);
          }}
        >
          <div
            className="jb-card w-full max-w-md rounded-2xl p-5 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                  style={{ backgroundColor: "var(--rose-100)", color: "var(--rose-600)" }}
                >
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <h2 id="delete-member-title" className="text-sm font-extrabold">
                    Konfirmasi Hapus Pengguna
                  </h2>
                  <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                    Tindakan ini tidak dapat dibatalkan.
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup konfirmasi hapus"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border p-1 cursor-pointer disabled:opacity-50"
                style={{ borderColor: "var(--border)" }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div
              className="rounded-xl border p-3 text-xs space-y-1"
              style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface-alt)" }}
            >
              <div className="font-bold text-sm">{deleteTarget.fullName}</div>
              <div style={{ color: "var(--text-secondary)" }}>
                Kode: <span className="font-mono font-bold">{deleteTarget.memberCode}</span> &bull;{" "}
                {deleteTarget.unit} ({deleteTarget.classOrRole || "-"})
              </div>
            </div>

            <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
              Apakah Anda yakin ingin menghapus data anggota ini dari sistem?
            </p>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
                style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface)" }}
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: "#dc2626" }}
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{deleting ? "Menghapus..." : "Ya, Hapus"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
