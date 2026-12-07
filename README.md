# JihadiyahBaca — Sistem Perpustakaan MIS & SMP Jihadiyah Palembang

**JihadiyahBaca** adalah aplikasi manajemen peminjaman buku fisik perpustakaan sekolah untuk **MIS Jihadiyah Palembang** (NPSN `60705163`) dan **SMP Jihadiyah Palembang** (NPSN `10609521`), dilengkapi menu tambahan **Bacaan Digital (SIBI Kemendikdasmen)** yang legal, gratis, dan bebas *re-hosting* PDF.

---

## Fitur Utama

1. **OPAC Publik (Tanpa Login — Gaya Emerald & Gold Jihadiyah):**
   - Fokus katalog buku fisik perpustakaan (stok eksemplar real-time & lokasi rak).
   - Tab unit: **Semua Buku Fisik**, **MIS Jihadiyah (Kelas 1–6)**, **SMP Jihadiyah (Kelas 7–9)**, **Umum & Referensi**, dan menu tambahan **Bacaan Digital (SIBI)**.
   - Pencarian cepat (shortcut `/`), tampilan Grid/List, Mode Gelap/Terang, dan modal rincian eksemplar unik.
   - Integrasi live API **SIBI Kemendikdasmen** (dengan mode cadangan offline) + koleksi Kemenag/Sekolah + pelacakan statistik klik.
2. **Portal Pustakawan (`/admin`):**
   - **Meja Sirkulasi Pinjam-Kembali:** Mendukung Barcode Scanner USB & Kamera HP (`html5-qrcode`).
   - **Denda Hibrida:** Sistem memberi saran denda otomatis berdasarkan keterlambatan (`Asia/Jakarta`), dan pustakawan bebas mengubah/menentukan nominal final beserta kondisi buku & status pelunasan.
   - **Master Data & Cetak A4:** Kelola buku fisik & kode eksemplar unik (`JHB-MIS-0001-01`), anggota MIS/SMP/Guru, cetak Label Barcode 3×8 A4 & Kartu Anggota QR 2×4 A4.
   - **Import & Export Excel/CSV:** Download template `.xlsx`, import massal buku/anggota/tautan digital, serta export laporan `.xlsx`/`.csv` & cetak rekap A4 berkop Yayasan Jihadiyah Palembang.

---

## Menjalankan Secara Lokal (PostgreSQL Laragon)

1. Pastikan PostgreSQL di Laragon berjalan pada port `5432` dan database `jihadiyahbaca` sudah dibuat.
2. Salin `.env.example` menjadi `.env` (jika belum ada):
   ```env
   DATABASE_URL=postgresql://postgres@127.0.0.1:5432/jihadiyahbaca
   APP_TIMEZONE=Asia/Jakarta
   ```
3. Instal dependensi & sinkronkan skema + data awal *(di PowerShell Windows gunakan `npm.cmd` / `npx.cmd`)*:
   ```powershell
   npm.cmd install
   npm.cmd run db:push
   npm.cmd run db:seed
   npm.cmd run dev
   ```
4. Buka `http://localhost:3000`.
   - **Akun Pustakawan Default:**
     - Username: `admin`
     - Kata Sandi: `jihadiyah2026`
     *(Segera ganti kata sandi atau buat akun baru di menu **Pengaturan Sistem** sebelum digunakan secara online!)*

---

## Panduan Deploy Gratis (Vercel + Neon PostgreSQL Free)

1. **Buat Database Gratis di Neon:**
   - Daftar gratis di [neon.tech](https://neon.tech) (tanpa kartu kredit), buat proyek baru (mis. `jihadiyahbaca`, region Singapore `ap-southeast-1`).
   - Salin **Connection String** (`postgresql://neondb_owner:...@ep-....neon.tech/neondb?sslmode=require`).
2. **Push Skema & Data Awal ke Neon dari Lokal:**
   - Jalankan sementara dengan `DATABASE_URL` Neon:
     ```powershell
     $env:DATABASE_URL="postgresql://neondb_owner:PASSWORD@HOST/neondb?sslmode=require"
     npm.cmd run db:push
     npm.cmd run db:seed
     ```
3. **Deploy ke Vercel (Gratis):**
   - Push folder `JihadiyahBaca` ke repository GitHub.
   - Buka [vercel.com](https://vercel.com), pilih **Add New Project**, impor repository tersebut.
   - Pada **Environment Variables**, tambahkan:
     - `DATABASE_URL` = Connection String Neon tadi
     - `APP_TIMEZONE` = `Asia/Jakarta`
   - Klik **Deploy**.

---

## Perintah Pengujian

```powershell
npm.cmd run test        # Unit test Vitest (logika denda, kuota, kode unik, SIBI)
npx.cmd tsc --noEmit    # Cek tipe TypeScript
npm.cmd run lint        # Cek ESLint
npm.cmd run build       # Build produksi Next.js
```
