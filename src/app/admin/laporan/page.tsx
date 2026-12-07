import { asc, desc, eq } from "drizzle-orm";
import {
  bookCopies,
  books,
  db,
  digitalAccessLogs,
  fines,
  librarySettings,
  loanItems,
  loans,
  members,
} from "@/db";
import { LaporanClient } from "@/components/admin/LaporanClient";

export const dynamic = "force-dynamic";

export default async function AdminLaporanPage() {
  const [settingsRow] = await db
    .select()
    .from(librarySettings)
    .where(eq(librarySettings.id, "default"))
    .limit(1);

  const settings = settingsRow ?? {
    foundationName: "Yayasan Jihadiyah Palembang",
    misName: "MIS Jihadiyah Palembang",
    misNpsn: "60705163",
    smpName: "SMP Jihadiyah Palembang",
    smpNpsn: "10609521",
    address:
      "Jl. Sultan Agung No. 228, RT 09 / RW 03, Kel. 1 Ilir, Kec. Ilir Timur II, Kota Palembang, Sumatera Selatan 30117",
    headLibrarianName: "Kepala Perpustakaan Jihadiyah",
  };

  const circRows = await db
    .select({
      loanCode: loans.loanCode,
      borrowedAt: loans.borrowedAt,
      dueDate: loanItems.dueDate,
      returnedAt: loanItems.returnedAt,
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
    .orderBy(desc(loans.borrowedAt));

  const fineRows = await db
    .select({
      createdAt: fines.createdAt,
      memberName: members.fullName,
      unit: members.unit,
      bookTitle: books.title,
      lateDays: fines.lateDays,
      suggestedAmount: fines.suggestedAmount,
      amount: fines.amount,
      status: fines.status,
    })
    .from(fines)
    .innerJoin(members, eq(fines.memberId, members.id))
    .innerJoin(loanItems, eq(fines.loanItemId, loanItems.id))
    .innerJoin(bookCopies, eq(loanItems.bookCopyId, bookCopies.id))
    .innerJoin(books, eq(bookCopies.bookId, books.id))
    .orderBy(desc(fines.createdAt));

  const invRows = await db
    .select({
      copyCode: bookCopies.copyCode,
      title: books.title,
      unit: books.unit,
      shelfLocation: books.shelfLocation,
      status: bookCopies.status,
      condition: bookCopies.condition,
    })
    .from(bookCopies)
    .innerJoin(books, eq(bookCopies.bookId, books.id))
    .orderBy(asc(bookCopies.copyCode));

  const digRows = await db
    .select()
    .from(digitalAccessLogs)
    .orderBy(desc(digitalAccessLogs.accessedAt))
    .limit(200);

  return (
    <LaporanClient
      settings={settings}
      circulation={circRows.map((r) => ({
        ...r,
        borrowedAt: r.borrowedAt.toISOString().slice(0, 10),
        dueDate: r.dueDate.toISOString().slice(0, 10),
        returnedAt: r.returnedAt ? r.returnedAt.toISOString().slice(0, 10) : "-",
      }))}
      finesList={fineRows.map((r) => ({
        ...r,
        createdAt: r.createdAt.toISOString().slice(0, 10),
      }))}
      inventory={invRows}
      digitalStats={digRows.map((r) => ({
        bookTitle: r.bookTitle,
        source: r.source,
        unitContext: r.unitContext,
        accessedAt: r.accessedAt.toISOString().slice(0, 19).replace("T", " "),
      }))}
    />
  );
}
