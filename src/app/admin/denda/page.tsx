import { desc, eq } from "drizzle-orm";
import { bookCopies, books, db, fines, loanItems, members } from "@/db";
import { DendaClient, type FineRow } from "@/components/admin/DendaClient";

export const dynamic = "force-dynamic";

export default async function DendaPage() {
  const rows = await db
    .select({
      id: fines.id,
      lateDays: fines.lateDays,
      suggestedAmount: fines.suggestedAmount,
      amount: fines.amount,
      status: fines.status,
      notes: fines.notes,
      createdAt: fines.createdAt,
      memberName: members.fullName,
      memberCode: members.memberCode,
      unit: members.unit,
      classOrRole: members.classOrRole,
      copyCode: bookCopies.copyCode,
      bookTitle: books.title,
    })
    .from(fines)
    .innerJoin(members, eq(fines.memberId, members.id))
    .innerJoin(loanItems, eq(fines.loanItemId, loanItems.id))
    .innerJoin(bookCopies, eq(loanItems.bookCopyId, bookCopies.id))
    .innerJoin(books, eq(bookCopies.bookId, books.id))
    .orderBy(desc(fines.createdAt));

  const serialized: FineRow[] = rows.map((r) => ({
    ...r,
    createdAt: r.createdAt.toISOString(),
  }));

  return <DendaClient initialFines={serialized} />;
}
