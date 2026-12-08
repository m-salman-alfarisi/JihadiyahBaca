"use client";

import { Pencil, Plus, Printer, Trash2, Upload, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  createPhysicalBookAction,
  deleteBookAction,
  updateCopyStatusAction,
  updatePhysicalBookAction,
} from "@/app/admin/buku/actions";

export interface AdminBookItem {
  id: string;
  isbn: string;
  title: string;
  author: string;
  publisher: string;
  publishYear: number | null;
  categoryId: string;
  categoryName: string;
  unit: string;
  gradeLevel: string;
  shelfLocation: string;
  description: string;
  copies: {
    id: string;
    copyCode: string;
    status: string;
    condition: string;
  }[];
}

export function BukuClient({
  booksList,
  categoriesList,
}: {
  booksList: AdminBookItem[];
  categoriesList: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [unitFilter, setUnitFilter] = useState("ALL");
  const [showAdd, setShowAdd] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [importBusy, setImportBusy] = useState(false);

  // Add form
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [publisher, setPublisher] = useState("");
  const [isbn, setIsbn] = useState("");
  const [categoryId, setCategoryId] = useState(categoriesList[0]?.id || "");
  const [unit, setUnit] = useState("MIS");
  const [gradeLevel, setGradeLevel] = useState("Kelas 4");
  const [shelfLocation, setShelfLocation] = useState("Rak A-1");
  const [initialCopies, setInitialCopies] = useState(3);

  // Edit modal state
  const [editTarget, setEditTarget] = useState<AdminBookItem | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editAuthor, setEditAuthor] = useState("");
  const [editPublisher, setEditPublisher] = useState("");
  const [editPublishYear, setEditPublishYear] = useState("");
  const [editIsbn, setEditIsbn] = useState("");
  const [editCategoryId, setEditCategoryId] = useState("");
  const [editUnit, setEditUnit] = useState("MIS");
  const [editGradeLevel, setEditGradeLevel] = useState("");
  const [editShelfLocation, setEditShelfLocation] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editCopiesCount, setEditCopiesCount] = useState(1);
  const [editError, setEditError] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    if (!editTarget) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !savingEdit) setEditTarget(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [editTarget, savingEdit]);

  function openEditModal(b: AdminBookItem) {
    setEditError("");
    setEditTarget(b);
    setEditTitle(b.title);
    setEditAuthor(b.author || "");
    setEditPublisher(b.publisher || "");
    setEditPublishYear(b.publishYear ? String(b.publishYear) : "");
    setEditIsbn(b.isbn || "");
    setEditCategoryId(b.categoryId || categoriesList[0]?.id || "");
    setEditUnit(b.unit || "MIS");
    setEditGradeLevel(b.gradeLevel || "");
    setEditShelfLocation(b.shelfLocation || "");
    setEditDescription(b.description || "");
    setEditCopiesCount(Math.max(1, b.copies.length));
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editTarget) return;
    setSavingEdit(true);
    setEditError("");
    setMsg(null);
    const parsedYear = editPublishYear.trim() ? parseInt(editPublishYear.trim(), 10) : null;
    const res = await updatePhysicalBookAction({
      id: editTarget.id,
      title: editTitle,
      author: editAuthor,
      publisher: editPublisher,
      publishYear: parsedYear && !isNaN(parsedYear) ? parsedYear : null,
      isbn: editIsbn,
      categoryId: editCategoryId,
      unit: editUnit,
      gradeLevel: editGradeLevel,
      shelfLocation: editShelfLocation,
      description: editDescription,
      targetCopies: editCopiesCount,
    });
    setSavingEdit(false);
    if ("error" in res && res.error) {
      setEditError(res.error);
      return;
    }
    const updatedTitle = editTitle.trim();
    setEditTarget(null);
    setMsg({ type: "ok", text: `Data buku "${updatedTitle}" berhasil diperbarui.` });
    router.refresh();
  }

  const filtered = booksList.filter((b) => {
    if (unitFilter !== "ALL" && b.unit !== unitFilter) return false;
    const q = search.trim().toLowerCase();
    if (q && !`${b.title} ${b.author} ${b.shelfLocation} ${b.isbn}`.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await createPhysicalBookAction({
      isbn,
      title,
      author,
      publisher,
      categoryId,
      unit,
      gradeLevel,
      shelfLocation,
      initialCopies,
    });
    if ("error" in res && res.error) {
      setMsg({ type: "err", text: res.error });
      return;
    }
    setTitle("");
    setAuthor("");
    setPublisher("");
    setIsbn("");
    setShowAdd(false);
    setMsg({ type: "ok", text: "Buku fisik beserta eksemplar unik berhasil ditambahkan." });
    router.refresh();
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportBusy(true);
    setMsg(null);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("target", "books");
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
      setMsg({ type: "err", text: data.error || "Gagal import Excel buku." });
      return;
    }
    const skipNote =
      data.skipped && data.skipped > 0
        ? ` (${data.skipped} baris dilewati${data.errors?.[0] ? `: ${data.errors[0]}` : ""})`
        : "";
    setMsg({
      type: data.imported && data.imported > 0 ? "ok" : "err",
      text: `Import selesai! ${data.imported || 0} judul buku fisik ditambahkan${skipNote}.`,
    });
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Koleksi Buku Fisik &amp; Eksemplar</h1>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Kelola judul buku, lokasi rak, dan kode barcode unik per salinan (eksemplar).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/api/export?type=template&target=books"
            className="rounded-xl border px-3 py-2 text-xs font-semibold"
            style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface)" }}
          >
            Download Template Excel
          </a>

          <label
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer"
            style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface)" }}
          >
            <Upload className="h-3.5 w-3.5" />
            <span>{importBusy ? "Mengimpor..." : "Import Excel/CSV"}</span>
            <input type="file" accept=".xlsx,.csv" onChange={handleImport} hidden />
          </label>

          <Link
            href="/admin/cetak/label-buku"
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold"
            style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface)" }}
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Cetak Label A4</span>
          </Link>

          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer"
            style={{ backgroundColor: "var(--emerald-700)" }}
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Buku</span>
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
        <form onSubmit={handleCreate} className="jb-card rounded-2xl p-5 space-y-4">
          <h2 className="text-sm font-bold">Tambah Judul Buku Fisik Baru</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
            <div className="sm:col-span-2">
              <label className="mb-1 block font-bold">Judul Buku *</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Matematika untuk SD/MI Kelas V"
                className="jb-input w-full rounded-xl px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold">Pengarang</label>
              <input
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Nama penulis"
                className="jb-input w-full rounded-xl px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold">Penerbit</label>
              <input
                value={publisher}
                onChange={(e) => setPublisher(e.target.value)}
                placeholder="Pusat Perbukuan / Erlangga"
                className="jb-input w-full rounded-xl px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold">ISBN</label>
              <input
                value={isbn}
                onChange={(e) => setIsbn(e.target.value)}
                placeholder="978-xxx..."
                className="jb-input w-full rounded-xl px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold">Kategori</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="jb-input w-full rounded-xl px-3 py-2"
              >
                {categoriesList.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-bold">Unit Sekolah</label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="jb-input w-full rounded-xl px-3 py-2"
              >
                <option value="MIS">MIS Jihadiyah</option>
                <option value="SMP">SMP Jihadiyah</option>
                <option value="UMUM">Umum / Referensi</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-bold">Kelas / Level</label>
              <input
                value={gradeLevel}
                onChange={(e) => setGradeLevel(e.target.value)}
                placeholder="Kelas 4 / Umum"
                className="jb-input w-full rounded-xl px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold">Lokasi Rak</label>
              <input
                value={shelfLocation}
                onChange={(e) => setShelfLocation(e.target.value)}
                placeholder="Rak A-1"
                className="jb-input w-full rounded-xl px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold">Jumlah Eksemplar Awal</label>
              <input
                type="number"
                min={1}
                max={100}
                value={initialCopies}
                onChange={(e) => setInitialCopies(parseInt(e.target.value || "1", 10))}
                className="jb-input w-full rounded-xl px-3 py-2"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="rounded-xl border px-4 py-2 text-xs font-semibold cursor-pointer"
              style={{ borderColor: "var(--border)" }}
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer"
              style={{ backgroundColor: "var(--emerald-700)" }}
            >
              Simpan &amp; Generate Barcode Eksemplar
            </button>
          </div>
        </form>
      )}

      <div className="jb-card rounded-2xl p-4 flex flex-wrap gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari judul, pengarang, ISBN, atau rak..."
          className="jb-input flex-1 min-w-[200px] rounded-xl px-3 py-2 text-xs"
        />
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

      <div className="space-y-3">
        {filtered.map((b) => {
          const avail = b.copies.filter((c) => c.status === "AVAILABLE").length;
          const isOpen = expandedId === b.id;

          return (
            <div key={b.id} className="jb-card rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className="rounded px-2 py-0.5 font-bold"
                      style={{ backgroundColor: "var(--emerald-50)", color: "var(--emerald-800)" }}
                    >
                      {b.unit} &bull; {b.gradeLevel}
                    </span>
                    <span style={{ color: "var(--text-muted)" }}>
                      {b.categoryName} &bull; {b.shelfLocation}
                    </span>
                  </div>
                  <div className="text-sm font-bold">{b.title}</div>
                  <div className="text-xs" style={{ color: "var(--text-secondary)" }}>
                    {b.author} &bull; Tersedia {avail}/{b.copies.length} eksemplar
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : b.id)}
                    className="rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer"
                    style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface-alt)" }}
                  >
                    {isOpen ? "Tutup Eksemplar" : `Kelola Eksemplar (${b.copies.length})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(b)}
                    aria-label={`Edit ${b.title}`}
                    title="Edit Buku"
                    className="rounded-xl p-2 cursor-pointer transition hover:opacity-85"
                    style={{ backgroundColor: "var(--sky-100)", color: "var(--sky-700)" }}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!window.confirm(`Hapus buku "${b.title}" beserta seluruh eksemplarnya?`)) return;
                      const res = await deleteBookAction(b.id);
                      if ("error" in res && res.error) setMsg({ type: "err", text: res.error });
                      else {
                        setMsg({ type: "ok", text: `Buku "${b.title}" berhasil dihapus.` });
                        router.refresh();
                      }
                    }}
                    className="rounded-xl p-1.5 cursor-pointer"
                    style={{ color: "var(--rose-600)" }}
                    title="Hapus Buku"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {isOpen && (
                <div className="border-t pt-3 space-y-2" style={{ borderColor: "var(--border)" }}>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                    {b.copies.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2"
                        style={{
                          borderColor: "var(--border)",
                          backgroundColor: "var(--bg-surface-alt)",
                        }}
                      >
                        <span className="font-mono font-bold">{c.copyCode}</span>
                        {c.status === "BORROWED" ? (
                          <span
                            className="rounded-full px-2 py-0.5 font-bold"
                            style={{ backgroundColor: "var(--gold-100)", color: "var(--gold-600)" }}
                          >
                            Dipinjam
                          </span>
                        ) : (
                          <select
                            value={c.status}
                            onChange={async (e) => {
                              await updateCopyStatusAction(
                                c.id,
                                e.target.value as "AVAILABLE" | "DAMAGED" | "LOST"
                              );
                              router.refresh();
                            }}
                            className="jb-input rounded-lg px-2 py-1 text-xs font-semibold"
                          >
                            <option value="AVAILABLE">Tersedia</option>
                            <option value="DAMAGED">Rusak</option>
                            <option value="LOST">Hilang</option>
                          </select>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {editTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-book-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: "rgba(6, 40, 24, 0.65)", backdropFilter: "blur(4px)" }}
          onClick={() => {
            if (!savingEdit) setEditTarget(null);
          }}
        >
          <div
            className="jb-card w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl p-5 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="edit-book-title" className="text-sm font-extrabold">
                  Edit Data Buku Fisik
                </h2>
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                  Perbarui judul, kategori, lokasi rak, dan keterangan buku.
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup form edit buku"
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
                  <label htmlFor="edit-book-judul" className="mb-1 block font-bold">
                    Judul Buku *
                  </label>
                  <input
                    id="edit-book-judul"
                    required
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="jb-input w-full rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label htmlFor="edit-book-author" className="mb-1 block font-bold">
                    Pengarang
                  </label>
                  <input
                    id="edit-book-author"
                    value={editAuthor}
                    onChange={(e) => setEditAuthor(e.target.value)}
                    className="jb-input w-full rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label htmlFor="edit-book-publisher" className="mb-1 block font-bold">
                    Penerbit
                  </label>
                  <input
                    id="edit-book-publisher"
                    value={editPublisher}
                    onChange={(e) => setEditPublisher(e.target.value)}
                    className="jb-input w-full rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label htmlFor="edit-book-isbn" className="mb-1 block font-bold">
                    ISBN
                  </label>
                  <input
                    id="edit-book-isbn"
                    value={editIsbn}
                    onChange={(e) => setEditIsbn(e.target.value)}
                    className="jb-input w-full rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label htmlFor="edit-book-year" className="mb-1 block font-bold">
                    Tahun Terbit
                  </label>
                  <input
                    id="edit-book-year"
                    type="number"
                    min={1900}
                    max={2100}
                    value={editPublishYear}
                    onChange={(e) => setEditPublishYear(e.target.value)}
                    placeholder="2024"
                    className="jb-input w-full rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label htmlFor="edit-book-category" className="mb-1 block font-bold">
                    Kategori
                  </label>
                  <select
                    id="edit-book-category"
                    value={editCategoryId}
                    onChange={(e) => setEditCategoryId(e.target.value)}
                    className="jb-input w-full rounded-xl px-3 py-2"
                  >
                    {categoriesList.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="edit-book-unit" className="mb-1 block font-bold">
                    Unit Sekolah
                  </label>
                  <select
                    id="edit-book-unit"
                    value={editUnit}
                    onChange={(e) => setEditUnit(e.target.value)}
                    className="jb-input w-full rounded-xl px-3 py-2"
                  >
                    <option value="MIS">MIS Jihadiyah</option>
                    <option value="SMP">SMP Jihadiyah</option>
                    <option value="UMUM">Umum / Referensi</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="edit-book-grade" className="mb-1 block font-bold">
                    Kelas / Level
                  </label>
                  <input
                    id="edit-book-grade"
                    value={editGradeLevel}
                    onChange={(e) => setEditGradeLevel(e.target.value)}
                    className="jb-input w-full rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label htmlFor="edit-book-shelf" className="mb-1 block font-bold">
                    Lokasi Rak
                  </label>
                  <input
                    id="edit-book-shelf"
                    value={editShelfLocation}
                    onChange={(e) => setEditShelfLocation(e.target.value)}
                    className="jb-input w-full rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label htmlFor="edit-book-copies" className="mb-1 block font-bold">
                    Jumlah Salinan / Eksemplar
                  </label>
                  <input
                    id="edit-book-copies"
                    type="number"
                    min={1}
                    max={200}
                    value={editCopiesCount}
                    onChange={(e) => setEditCopiesCount(parseInt(e.target.value || "1", 10))}
                    className="jb-input w-full rounded-xl px-3 py-2"
                  />
                  <span className="mt-1 block text-[11px]" style={{ color: "var(--text-muted)" }}>
                    Saat ini {editTarget.copies.length} eksemplar (
                    {editTarget.copies.filter((c) => c.status === "BORROWED").length} sedang dipinjam)
                  </span>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="edit-book-desc" className="mb-1 block font-bold">
                    Deskripsi (Opsional)
                  </label>
                  <textarea
                    id="edit-book-desc"
                    rows={2}
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    className="jb-input w-full rounded-xl px-3 py-2"
                  />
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
    </div>
  );
}
