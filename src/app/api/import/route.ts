import ExcelJS from "exceljs";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { bookCopies, books, categories, db, digitalBooks, members } from "@/db";
import { ensureDefaultBorrowingRules } from "@/db/rules";
import { getCurrentAdmin } from "@/lib/auth";
import { MEMBER_TYPES } from "@/lib/borrowing-rules";
import { formatCopyCode, formatMemberCode, isSafeExternalUrl } from "@/lib/code-generator";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_IMPORT_ROWS = 2000;

const memberRowSchema = z.object({
  nama_lengkap: z.string().min(1, "nama_lengkap wajib diisi"),
  nis_nip: z.string().optional().default(""),
  kategori: z.enum(MEMBER_TYPES).default("SISWA_MIS"),
  unit: z.enum(["MIS", "SMP", "UMUM"]).default("MIS"),
  kelas_jabatan: z.string().optional().default(""),
  no_wa: z.string().optional().default(""),
});

const bookRowSchema = z.object({
  judul: z.string().min(1, "judul wajib diisi"),
  pengarang: z.string().optional().default("-"),
  penerbit: z.string().optional().default("-"),
  isbn: z.string().optional().default(""),
  unit: z.enum(["MIS", "SMP", "UMUM"]).default("MIS"),
  kelas: z.string().optional().default("Umum"),
  rak: z.string().optional().default("Rak A-1"),
  jumlah_eksemplar: z.coerce.number().int().min(1).max(100).default(1),
});

const digitalRowSchema = z.object({
  judul: z.string().min(1, "judul wajib diisi"),
  sumber: z.string().optional().default("SIBI"),
  kurikulum: z.string().optional().default("KURIKULUM_MERDEKA"),
  format: z.string().optional().default("PDF"),
  unit: z.enum(["MIS", "SMP", "UMUM"]).default("MIS"),
  kelas: z.string().optional().default("Umum"),
  mapel: z.string().optional().default("Umum"),
  url_resmi: z.string().refine(isSafeExternalUrl, "url_resmi harus http(s):// yang valid"),
});

function cellToString(val: ExcelJS.CellValue): string {
  if (val === null || val === undefined) return "";
  if (typeof val === "string" || typeof val === "number" || typeof val === "boolean") {
    return String(val).trim();
  }
  if (val instanceof Date) {
    return val.toISOString().slice(0, 10);
  }
  if (typeof val === "object") {
    if ("text" in val && typeof val.text === "string") return val.text.trim();
    if ("result" in val && val.result !== undefined && val.result !== null) {
      return String(val.result).trim();
    }
    if ("richText" in val && Array.isArray(val.richText)) {
      return val.richText.map((r) => r.text).join("").trim();
    }
  }
  return "";
}

function parseCsvText(csvText: string): Record<string, string>[] {
  const clean = csvText.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field.trim());
      field = "";
    } else if (ch === "\n") {
      row.push(field.trim());
      if (row.some((cell) => cell !== "")) rows.push(row);
      row = [];
      field = "";
    } else if (ch !== "\r") {
      field += ch;
    }
  }
  if (field !== "" || row.length > 0) {
    row.push(field.trim());
    if (row.some((cell) => cell !== "")) rows.push(row);
  }

  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const out: Record<string, string>[] = [];
  for (let r = 1; r < rows.length; r++) {
    const obj: Record<string, string> = {};
    for (let c = 0; c < headers.length; c++) {
      if (headers[c]) {
        obj[headers[c]] = (rows[r][c] || "").trim();
      }
    }
    out.push(obj);
  }
  return out;
}

async function parseSpreadsheetFile(file: File): Promise<Record<string, string>[]> {
  const lowerName = file.name.toLowerCase();
  if (lowerName.endsWith(".csv") || file.type === "text/csv") {
    const text = await file.text();
    return parseCsvText(text);
  }

  const arrayBuffer = await file.arrayBuffer();
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(arrayBuffer);
  const ws = workbook.worksheets[0];
  if (!ws) return [];

  const headerRow = ws.getRow(1);
  const headers: string[] = [];
  headerRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
    headers[colNumber] = cellToString(cell.value).toLowerCase();
  });

  const out: Record<string, string>[] = [];
  ws.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber === 1) return;
    const obj: Record<string, string> = {};
    let hasAnyValue = false;
    for (let c = 1; c < headers.length; c++) {
      const key = headers[c];
      if (!key) continue;
      const val = cellToString(row.getCell(c).value);
      obj[key] = val;
      if (val !== "") hasAnyValue = true;
    }
    if (hasAnyValue) out.push(obj);
  });

  return out;
}

function getMaxBookSeq(copyCodes: string[]): number {
  let maxSeq = 0;
  for (const code of copyCodes) {
    const parts = code.split("-");
    if (parts.length === 4 && /^\d+$/.test(parts[2])) {
      const n = parseInt(parts[2], 10);
      if (n > maxSeq) maxSeq = n;
    }
  }
  return maxSeq;
}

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
  if (file.size === 0) {
    return NextResponse.json({ error: "File kosong." }, { status: 400 });
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: "Ukuran file melebihi batas maksimal 5 MB." },
      { status: 400 }
    );
  }
  if (file.name.toLowerCase().endsWith(".xls")) {
    return NextResponse.json(
      { error: "Format .xls lama tidak didukung demi keamanan. Simpan ulang sebagai .xlsx atau .csv." },
      { status: 400 }
    );
  }

  let normalizedRows: Record<string, string>[];
  try {
    normalizedRows = await parseSpreadsheetFile(file);
  } catch {
    return NextResponse.json(
      { error: "Gagal membaca file. Pastikan format .xlsx atau .csv sesuai template." },
      { status: 400 }
    );
  }

  if (normalizedRows.length === 0) {
    return NextResponse.json({ error: "Tidak ada baris data pada file." }, { status: 400 });
  }
  if (normalizedRows.length > MAX_IMPORT_ROWS) {
    return NextResponse.json(
      { error: `Maksimal ${MAX_IMPORT_ROWS} baris per sekali import.` },
      { status: 400 }
    );
  }

  try {
    if (target === "members") {
      await ensureDefaultBorrowingRules();
      const year = new Date().getFullYear();
      const result = await db.transaction(async (tx) => {
        const existing = await tx.select({ code: members.memberCode }).from(members);
        const existingSet = new Set(existing.map((e) => e.code));
        let seq = existing.length + 1;
        let imported = 0;
        let skipped = 0;
        const errors: string[] = [];

        for (let idx = 0; idx < normalizedRows.length; idx++) {
          const parsed = memberRowSchema.safeParse(normalizedRows[idx]);
          if (!parsed.success) {
            skipped += 1;
            if (errors.length < 10) {
              errors.push(`Baris ${idx + 2}: ${parsed.error.issues[0]?.message || "data tidak valid"}`);
            }
            continue;
          }

          let code = formatMemberCode(parsed.data.kategori, year, seq);
          while (existingSet.has(code)) {
            seq += 1;
            code = formatMemberCode(parsed.data.kategori, year, seq);
          }
          existingSet.add(code);
          seq += 1;

          await tx.insert(members).values({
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
        return { imported, skipped, errors };
      });
      return NextResponse.json(result);
    }

    if (target === "books") {
      const [defaultCat] = await db.select().from(categories).limit(1);
      if (!defaultCat) {
        return NextResponse.json({ error: "Kategori buku belum tersedia." }, { status: 400 });
      }

      const result = await db.transaction(async (tx) => {
        const existingCopies = await tx.select({ code: bookCopies.copyCode }).from(bookCopies);
        const existingCodeSet = new Set(existingCopies.map((c) => c.code));
        let bookSeq = getMaxBookSeq(existingCopies.map((c) => c.code)) + 1;
        let imported = 0;
        let skipped = 0;
        const errors: string[] = [];

        for (let idx = 0; idx < normalizedRows.length; idx++) {
          const parsed = bookRowSchema.safeParse(normalizedRows[idx]);
          if (!parsed.success) {
            skipped += 1;
            if (errors.length < 10) {
              errors.push(`Baris ${idx + 2}: ${parsed.error.issues[0]?.message || "data tidak valid"}`);
            }
            continue;
          }

          const [created] = await tx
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
            let copyCode = formatCopyCode(parsed.data.unit, bookSeq, i);
            while (existingCodeSet.has(copyCode)) {
              bookSeq += 1;
              copyCode = formatCopyCode(parsed.data.unit, bookSeq, i);
            }
            existingCodeSet.add(copyCode);
            await tx.insert(bookCopies).values({
              bookId: created.id,
              copyCode,
              status: "AVAILABLE",
              condition: "GOOD",
            });
          }
          bookSeq += 1;
          imported += 1;
        }
        return { imported, skipped, errors };
      });
      return NextResponse.json(result);
    }

    if (target === "digital") {
      const result = await db.transaction(async (tx) => {
        let imported = 0;
        let skipped = 0;
        const errors: string[] = [];

        for (let idx = 0; idx < normalizedRows.length; idx++) {
          const parsed = digitalRowSchema.safeParse(normalizedRows[idx]);
          if (!parsed.success) {
            skipped += 1;
            if (errors.length < 10) {
              errors.push(`Baris ${idx + 2}: ${parsed.error.issues[0]?.message || "data tidak valid"}`);
            }
            continue;
          }

          await tx.insert(digitalBooks).values({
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
        return { imported, skipped, errors };
      });
      return NextResponse.json(result);
    }

    return NextResponse.json({ error: "Target import tidak dikenal." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Terjadi kesalahan saat mengimpor data." },
      { status: 500 }
    );
  }
}
