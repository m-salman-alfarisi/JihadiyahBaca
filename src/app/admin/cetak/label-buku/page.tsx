import { asc, eq } from "drizzle-orm";
import { bookCopies, books, db } from "@/db";
import { LabelBukuPrintClient } from "@/components/admin/LabelBukuPrintClient";

export const dynamic = "force-dynamic";

export default async function LabelBukuPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; ids?: string }>;
}) {
  const params = await searchParams;
  const initialQuery = typeof params.q === "string" ? params.q : "";
  const initialSelectedIds =
    typeof params.ids === "string" && params.ids.trim()
      ? params.ids
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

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

  return (
    <LabelBukuPrintClient
      items={rows}
      initialQuery={initialQuery}
      initialSelectedIds={initialSelectedIds}
    />
  );
}
