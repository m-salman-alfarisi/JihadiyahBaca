import { asc, eq } from "drizzle-orm";
import { bookCopies, books, db } from "@/db";
import { LabelBukuPrintClient } from "@/components/admin/LabelBukuPrintClient";

export const dynamic = "force-dynamic";

export default async function LabelBukuPage() {
  const rows = await db
    .select({
      id: bookCopies.id,
      copyCode: bookCopies.copyCode,
      bookTitle: books.title,
      unit: books.unit,
      shelfLocation: books.shelfLocation,
    })
    .from(bookCopies)
    .innerJoin(books, eq(bookCopies.bookId, books.id))
    .orderBy(asc(bookCopies.copyCode));

  return <LabelBukuPrintClient items={rows} />;
}
