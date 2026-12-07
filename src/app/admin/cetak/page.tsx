import { ArrowRight, CreditCard, Tag } from "lucide-react";
import Link from "next/link";

export default function AdminCetakIndexPage() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold">Pusat Cetak A4 (Barcode &amp; Kartu)</h1>
        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
          Layout siap cetak kertas A4 (Ctrl+P / Print to PDF) tanpa biaya server.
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
            Cetak stiker barcode kode eksemplar unik (`JHB-MIS-0001-01`), judul singkat, dan lokasi rak untuk ditempel di punggung/sampul buku.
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
            Cetak kartu perpustakaan MIS &amp; SMP Jihadiyah Palembang lengkap dengan QR Code kode anggota untuk scan cepat saat peminjaman.
          </p>
        </Link>
      </div>
    </div>
  );
}
