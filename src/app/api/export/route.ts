import { desc, eq } from "drizzle-orm";
import ExcelJS from "exceljs";
import { NextRequest, NextResponse } from "next/server";
import {
  bookCopies,
  books,
  categories,
  db,
  digitalAccessLogs,
  fines,
  loanItems,
  loans,
  members,
} from "@/db";
import { getCurrentAdmin } from "@/lib/auth";
import { sanitizeCsvCell } from "@/lib/code-generator";

function toCsv(headers: string[], rows: (string | number)[][]): string {
  const body = [
    headers.map(sanitizeCsvCell).join(","),
    ...rows.map((r) => r.map(sanitizeCsvCell).join(",")),
  ].join("\r\n");
  return `\uFEFF${body}`;
}

async function buildWorkbookBuffer(sheetName: string, headers: string[], rows: (string | number)[][]) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(sheetName);
  ws.addRow(headers);
  const headerRow = ws.getRow(1);
  headerRow.font = { bold: true };
  for (const r of rows) {
    ws.addRow(r);
  }
  ws.columns.forEach((col) => {
    col.width = 22;
  });
  const buf = await wb.xlsx.writeBuffer();
  return Buffer.from(buf);
}

export async function GET(req: NextRequest) {
  const type = req.nextUrl.searchParams.get("type") || "template";
  const target = req.nextUrl.searchParams.get("target") || "books";

  if (type === "template") {
    let headers: string[] = [];
    let sampleRows: (string | number)[][] = [];
    let filename = "template.xlsx";

    if (target === "members") {
      headers = ["nama_lengkap", "nis_nip", "kategori", "unit", "kelas_jabatan", "no_wa"];
      sampleRows = [
        ["Budi Santoso", "0151234999", "SISWA_MIS", "MIS", "4A", "6281271000001"],
        ["Siti Rahmah", "0119876999", "SISWA_SMP", "SMP", "8B", "6281373000002"],
      ];
      filename = "template-anggota-jihadiyahbaca.xlsx";
    } else if (target === "digital") {
      headers = ["judul", "sumber", "kurikulum", "format", "unit", "kelas", "mapel", "url_resmi"];
      sampleRows = [
        [
          "Fikih MI Kelas V",
          "KEMENAG",
          "MADRASAH",
          "PDF",
          "MIS",
          "Kelas 5",
          "Fikih",
          "https://madrasah.kemenag.go.id/buku/",
        ],
      ];
      filename = "template-buku-digital-jihadiyahbaca.xlsx";
    } else {
      headers = ["judul", "pengarang", "penerbit", "isbn", "unit", "kelas", "rak", "jumlah_eksemplar"];
      sampleRows = [
        [
          "Matematika SD/MI Kelas V",
          "Tim Kemendikdasmen",
          "Pusat Perbukuan",
          "978-602-000-001-1",
          "MIS",
          "Kelas 5",
          "Rak A-1",
          3,
        ],
      ];
      filename = "template-buku-fisik-jihadiyahbaca.xlsx";
    }

    const buffer = await buildWorkbookBuffer("Template", headers, sampleRows);
    return new NextResponse(buffer, {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  }

  // Protected report exports
  const admin = await getCurrentAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const tab = req.nextUrl.searchParams.get("tab") || "circulation";
  const unit = req.nextUrl.searchParams.get("unit") || "ALL";
  const format = req.nextUrl.searchParams.get("format") || "xlsx";

  let headers: string[] = [];
  let rows: (string | number)[][] = [];
  const baseName = `laporan-${tab}-${unit.toLowerCase()}`;

  if (tab === "fines") {
    headers = [
      "Tanggal",
      "Kode Anggota",
      "Nama Anggota",
      "Unit",
      "Kelas",
      "Kode Eksemplar",
      "Judul Buku",
      "Telat (Hari)",
      "Saran Sistem (Rp)",
      "Denda Final (Rp)",
      "Status",
      "Catatan",
    ];
    const data = await db
      .select({
        createdAt: fines.createdAt,
        memberCode: members.memberCode,
        memberName: members.fullName,
        unit: members.unit,
        classOrRole: members.classOrRole,
        copyCode: bookCopies.copyCode,
        bookTitle: books.title,
        lateDays: fines.lateDays,
        suggestedAmount: fines.suggestedAmount,
        amount: fines.amount,
        status: fines.status,
        notes: fines.notes,
      })
      .from(fines)
      .innerJoin(members, eq(fines.memberId, members.id))
      .innerJoin(loanItems, eq(fines.loanItemId, loanItems.id))
      .innerJoin(bookCopies, eq(loanItems.bookCopyId, bookCopies.id))
      .innerJoin(books, eq(bookCopies.bookId, books.id))
      .where(unit === "ALL" ? undefined : eq(members.unit, unit))
      .orderBy(desc(fines.createdAt));

    rows = data.map((r) => [
        r.createdAt.toISOString().slice(0, 10),
        r.memberCode,
        r.memberName,
        r.unit,
        r.classOrRole,
        r.copyCode,
        r.bookTitle,
        r.lateDays,
        r.suggestedAmount,
        r.amount,
        r.status,
        r.notes,
      ]);
  } else if (tab === "inventory") {
    headers = ["Kode Eksemplar", "Judul Buku", "Kategori", "Unit", "Kelas", "Rak", "Status", "Kondisi"];
    const data = await db
      .select({
        copyCode: bookCopies.copyCode,
        title: books.title,
        categoryName: categories.name,
        unit: books.unit,
        gradeLevel: books.gradeLevel,
        shelfLocation: books.shelfLocation,
        status: bookCopies.status,
        condition: bookCopies.condition,
      })
      .from(bookCopies)
      .innerJoin(books, eq(bookCopies.bookId, books.id))
      .innerJoin(categories, eq(books.categoryId, categories.id))
      .where(unit === "ALL" ? undefined : eq(books.unit, unit));

    rows = data.map((r) => [
        r.copyCode,
        r.title,
        r.categoryName,
        r.unit,
        r.gradeLevel,
        r.shelfLocation,
        r.status,
        r.condition,
      ]);
  } else if (tab === "digital") {
    headers = ["Tanggal Akses", "Judul Buku Digital", "Sumber", "Konteks Unit"];
    const data = await db
      .select()
      .from(digitalAccessLogs)
      .where(unit === "ALL" ? undefined : eq(digitalAccessLogs.unitContext, unit))
      .orderBy(desc(digitalAccessLogs.accessedAt));
    rows = data.map((r) => [
        r.accessedAt.toISOString().slice(0, 19).replace("T", " "),
        r.bookTitle,
        r.source,
        r.unitContext,
      ]);
  } else {
    headers = [
      "Kode Transaksi",
      "Tanggal Pinjam",
      "Jatuh Tempo",
      "Tanggal Kembali",
      "Kode Anggota",
      "Nama Peminjam",
      "Unit",
      "Kode Eksemplar",
      "Judul Buku",
      "Status",
    ];
    const data = await db
      .select({
        loanCode: loans.loanCode,
        borrowedAt: loans.borrowedAt,
        dueDate: loanItems.dueDate,
        returnedAt: loanItems.returnedAt,
        memberCode: members.memberCode,
        memberName: members.fullName,
        unit: members.unit,
        copyCode: bookCopies.copyCode,
        bookTitle: books.title,
        status: loanItems.status,
      })
      .from(loanItems)
      .innerJoin(loans, eq(loanItems.loanId, loans.id))
      .innerJoin(members, eq(loans.memberId, members.id))
      .innerJoin(bookCopies, eq(loanItems.bookCopyId, bookCopies.id))
      .innerJoin(books, eq(bookCopies.bookId, books.id))
      .where(unit === "ALL" ? undefined : eq(members.unit, unit))
      .orderBy(desc(loans.borrowedAt));

    rows = data.map((r) => [
        r.loanCode,
        r.borrowedAt.toISOString().slice(0, 10),
        r.dueDate.toISOString().slice(0, 10),
        r.returnedAt ? r.returnedAt.toISOString().slice(0, 10) : "-",
        r.memberCode,
        r.memberName,
        r.unit,
        r.copyCode,
        r.bookTitle,
        r.status,
      ]);
  }

  if (format === "csv") {
    const csv = toCsv(headers, rows);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${baseName}.csv"`,
      },
    });
  }

  const buffer = await buildWorkbookBuffer("Laporan", headers, rows);
  return new NextResponse(buffer, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${baseName}.xlsx"`,
    },
  });
}
