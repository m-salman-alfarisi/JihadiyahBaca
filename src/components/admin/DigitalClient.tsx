"use client";

import { ExternalLink, Plus, Trash2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createDigitalBookAction, deleteDigitalBookAction } from "@/app/admin/digital/actions";

export interface AdminDigitalRow {
  id: string;
  title: string;
  author: string;
  source: string;
  curriculumCategory: string;
  format: string;
  unit: string;
  gradeLevel: string;
  subject: string;
  externalUrl: string;
  clickCount: number;
}

export function DigitalClient({
  items,
  totalAccessLogs,
}: {
  items: AdminDigitalRow[];
  totalAccessLogs: number;
}) {
  const router = useRouter();
  const [showAdd, setShowAdd] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [importBusy, setImportBusy] = useState(false);

  const [title, setTitle] = useState("");
  const [source, setSource] = useState("SIBI");
  const [curriculumCategory, setCurriculumCategory] = useState("KURIKULUM_MERDEKA");
  const [format, setFormat] = useState("PDF");
  const [unit, setUnit] = useState("MIS");
  const [gradeLevel, setGradeLevel] = useState("Kelas 4");
  const [subject, setSubject] = useState("Matematika");
  const [externalUrl, setExternalUrl] = useState("");

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await createDigitalBookAction({
      title,
      source,
      curriculumCategory,
      format,
      unit,
      gradeLevel,
      subject,
      externalUrl,
    });
    if ("error" in res && res.error) {
      setMsg({ type: "err", text: res.error });
      return;
    }
    setTitle("");
    setExternalUrl("");
    setShowAdd(false);
    setMsg({ type: "ok", text: "Tautan buku digital resmi berhasil ditambahkan ke OPAC." });
    router.refresh();
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportBusy(true);
    setMsg(null);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("target", "digital");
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
      setMsg({ type: "err", text: data.error || "Gagal import buku digital." });
      return;
    }
    const skipNote =
      data.skipped && data.skipped > 0
        ? ` (${data.skipped} baris dilewati${data.errors?.[0] ? `: ${data.errors[0]}` : ""})`
        : "";
    setMsg({
      type: data.imported && data.imported > 0 ? "ok" : "err",
      text: `Import selesai! ${data.imported || 0} tautan bacaan digital ditambahkan${skipNote}.`,
    });
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Kurasi Bacaan Digital (SIBI &amp; Kemenag)</h1>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Katalog SIBI terhubung otomatis di OPAC. Di sini pustakawan dapat menambah tautan Kemenag/pilihan &amp; memantau total {totalAccessLogs} akses.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href="/api/export?type=template&target=digital"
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
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer"
            style={{ backgroundColor: "var(--emerald-700)" }}
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Tautan Digital</span>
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
          <h2 className="text-sm font-bold">Tambah Buku Digital Resmi (Tanpa Re-host PDF)</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block font-bold">Judul Buku Digital *</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Fikih MI Kelas IV (Kemenag)"
                className="jb-input w-full rounded-xl px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold">Sumber Resmi</label>
              <select value={source} onChange={(e) => setSource(e.target.value)} className="jb-input w-full rounded-xl px-3 py-2">
                <option value="SIBI">SIBI Kemendikdasmen</option>
                <option value="KEMENAG">Madrasah Kemenag RI</option>
                <option value="BUDI">BUDI Kemendikdasmen</option>
                <option value="LAINNYA">Sumber Resmi Lainnya</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block font-bold">URL Resmi Buku *</label>
              <input
                required
                type="url"
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                placeholder="https://buku.kemendikdasmen.go.id/katalog/..."
                className="jb-input w-full rounded-xl px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold">Kategori Kurikulum</label>
              <select
                value={curriculumCategory}
                onChange={(e) => setCurriculumCategory(e.target.value)}
                className="jb-input w-full rounded-xl px-3 py-2"
              >
                <option value="KURIKULUM_MERDEKA">Kurikulum Merdeka</option>
                <option value="K13">Kurikulum 2013</option>
                <option value="NONTEKS">Buku Nonteks / Literasi</option>
                <option value="MADRASAH">Kurikulum Madrasah</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-bold">Unit</label>
              <select value={unit} onChange={(e) => setUnit(e.target.value)} className="jb-input w-full rounded-xl px-3 py-2">
                <option value="MIS">MIS</option>
                <option value="SMP">SMP</option>
                <option value="UMUM">UMUM</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-bold">Kelas</label>
              <input value={gradeLevel} onChange={(e) => setGradeLevel(e.target.value)} className="jb-input w-full rounded-xl px-3 py-2" />
            </div>
            <div>
              <label className="mb-1 block font-bold">Mata Pelajaran / Format</label>
              <div className="flex gap-2">
                <input value={subject} onChange={(e) => setSubject(e.target.value)} className="jb-input flex-1 rounded-xl px-3 py-2" />
                <select value={format} onChange={(e) => setFormat(e.target.value)} className="jb-input rounded-xl px-2 py-2">
                  <option value="PDF">PDF</option>
                  <option value="AUDIO">AUDIO</option>
                  <option value="INTERAKTIF">INTERAKTIF</option>
                </select>
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowAdd(false)} className="rounded-xl border px-4 py-2 font-semibold cursor-pointer" style={{ borderColor: "var(--border)" }}>
              Batal
            </button>
            <button type="submit" className="rounded-xl px-4 py-2 font-bold text-white cursor-pointer" style={{ backgroundColor: "var(--emerald-700)" }}>
              Simpan Tautan
            </button>
          </div>
        </form>
      )}

      <div className="jb-card rounded-2xl p-4 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b" style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}>
              <th className="py-2 pr-3">Judul &amp; Mapel</th>
              <th className="py-2 pr-3">Unit / Kelas</th>
              <th className="py-2 pr-3">Sumber</th>
              <th className="py-2 pr-3">Jumlah Klik</th>
              <th className="py-2">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {items.map((d) => (
              <tr key={d.id} className="border-b last:border-b-0" style={{ borderColor: "var(--border)" }}>
                <td className="py-3 pr-3">
                  <div className="font-bold">{d.title}</div>
                  <div style={{ color: "var(--text-muted)" }}>{d.subject} &bull; {d.format}</div>
                </td>
                <td className="py-3 pr-3">{d.unit} &bull; {d.gradeLevel}</td>
                <td className="py-3 pr-3">{d.source}</td>
                <td className="py-3 pr-3 font-extrabold">{d.clickCount} klik</td>
                <td className="py-3 flex items-center gap-2">
                  <a href={d.externalUrl} target="_blank" rel="noopener noreferrer" className="rounded-lg border p-1.5" style={{ borderColor: "var(--border)" }}>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <button
                    type="button"
                    aria-label={`Hapus ${d.title}`}
                    title="Hapus Tautan Digital"
                    onClick={async () => {
                      if (!window.confirm(`Hapus tautan digital "${d.title}"?`)) return;
                      await deleteDigitalBookAction(d.id);
                      setMsg({ type: "ok", text: `Tautan "${d.title}" dihapus.` });
                      router.refresh();
                    }}
                    className="rounded-lg p-1.5 cursor-pointer"
                    style={{ color: "var(--rose-600)" }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
