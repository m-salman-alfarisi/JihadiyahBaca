import { sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { z } from "zod";
import { bookCopies, books, categories, db, digitalBooks, members } from "@/db";
import { getCurrentAdmin } from "@/lib/auth";
import { formatCopyCode, formatMemberCode, isSafeExternalUrl } from "@/lib/code-generator";

const memberRowSchema = z.object({
  nama_lengkap: z.string().min(1),
  nis_nip: z.string().optional().default(""),
  kategori: z.enum(["SISWA_MIS", "SISWA_SMP", "GURU"]).default("SISWA_MIS"),
  unit: z.enum(["MIS", "SMP", "UMUM"]).default("MIS"),
  kelas_jabatan: z.string().optional().default(""),
  no_wa: z.string().optional().default(""),
});

const bookRowSchema = z.object({
  judul: z.string().min(1),
  pengarang: z.string().optional().default("-"),
  penerbit: z.string().optional().default("-"),
  isbn: z.string().optional().default(""),
  unit: z.enum(["MIS", "SMP", "UMUM"]).default("MIS"),
  kelas: z.string().optional().default("Umum"),
  rak: z.string().optional().default("Rak A-1"),
  jumlah_eksemplar: z.coerce.number().int().min(1).max(100).default(1),
});

const digitalRowSchema = z.object({
  judul: z.string().min(1),
  sumber: z.string().optional().default("SIBI"),
  kurikulum: z.string().optional().default("KURIKULUM_MERDEKA"),
  format: z.string().optional().default("PDF"),
  unit: z.enum(["MIS", "SMP", "UMUM"]).default("MIS"),
  kelas: z.string().optional().default("Umum"),
  mapel: z.string().optional().default("Umum"),
  url_resmi: z.string().refine(isSafeExternalUrl, "URL tidak valid"),
});

export async function POST(req: NextRequest) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await req.formData();
  const file = formData.get("file");
  const target = String(formData.get("target") || "");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "File wajib diunggah." }, { status: 400 });
  }

  const arrayBuffer = await file.arrayBuffer();
  const workbook = XLSX.read(arrayBuffer, { type: "array" });
  const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
  if (!firstSheet) {
    return NextResponse.json({ error: "Sheet Excel kosong." }, { status: 400 });
  }

  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, {
    defval: "",
  });
  if (rawRows.length === 0) {
    return NextResponse.json({ error: "Tidak ada baris data pada file." }, { status: 400 });
  }

  // Normalize keys to lowercase strings
  const normalizedRows = rawRows.map((row) => {
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(row)) {
      out[k.trim().toLowerCase()] = String(v ?? "").trim();
    }
    return out;
  });

  if (target === "members") {
    const year = new Date().getFullYear();
    const existing = await db.select({ code: members.memberCode }).from(members);
    const existingSet = new Set(existing.map((e) => e.code));
    let seq = existing.length + 1;
    let imported = 0;

    for (const raw of normalizedRows) {
      const parsed = memberRowSchema.safeParse(raw);
      if (!parsed.success) continue;
      let code = formatMemberCode(parsed.data.kategori, year, seq);
      while (existingSet.has(code)) {
        seq += 1;
        code = formatMemberCode(parsed.data.kategori, year, seq);
      }
      existingSet.add(code);
      seq += 1;

      await db.insert(members).values({
        memberCode: code,
        identifier: parsed.data.nis_nip,
        fullName: parsed.data.nama_lengkap,
        memberType: parsed.data.kategori,
        unit: parsed.data.unit,
        classOrRole: parsed.data.kelas_jabatan,
        phoneWa: parsed.data.no_wa,
        status: "ACTIVE",
      });
      imported += 1;
    }
    return NextResponse.json({ imported });
  }

  if (target === "books") {
    const [defaultCat] = await db.select().from(categories).limit(1);
    if (!defaultCat) {
      return NextResponse.json({ error: "Kategori buku belum tersedia." }, { status: 400 });
    }
    const [{ totalBooks }] = await db
      .select({ totalBooks: sql<number>`COUNT(*)::int` })
      .from(books);
    let bookSeq = Number(totalBooks || 0) + 1;
    let imported = 0;

    for (const raw of normalizedRows) {
      const parsed = bookRowSchema.safeParse(raw);
      if (!parsed.success) continue;

      const [created] = await db
        .insert(books)
        .values({
          title: parsed.data.judul,
          author: parsed.data.pengarang || "-",
          publisher: parsed.data.penerbit || "-",
          isbn: parsed.data.isbn,
          categoryId: defaultCat.id,
          unit: parsed.data.unit,
          gradeLevel: parsed.data.kelas || "Umum",
          shelfLocation: parsed.data.rak || "Rak A-1",
        })
        .returning();

      for (let i = 1; i <= parsed.data.jumlah_eksemplar; i++) {
        await db.insert(bookCopies).values({
          bookId: created.id,
          copyCode: formatCopyCode(parsed.data.unit, bookSeq, i),
          status: "AVAILABLE",
          condition: "GOOD",
        });
      }
      bookSeq += 1;
      imported += 1;
    }
    return NextResponse.json({ imported });
  }

  if (target === "digital") {
    let imported = 0;
    for (const raw of normalizedRows) {
      const parsed = digitalRowSchema.safeParse(raw);
      if (!parsed.success) continue;

      await db.insert(digitalBooks).values({
        title: parsed.data.judul,
        source: parsed.data.sumber,
        curriculumCategory: parsed.data.kurikulum,
        format: parsed.data.format,
        unit: parsed.data.unit,
        gradeLevel: parsed.data.kelas,
        subject: parsed.data.mapel,
        externalUrl: parsed.data.url_resmi,
        isPublished: true,
      });
      imported += 1;
    }
    return NextResponse.json({ imported });
  }

  return NextResponse.json({ error: "Target import tidak dikenal." }, { status: 400 });
}
