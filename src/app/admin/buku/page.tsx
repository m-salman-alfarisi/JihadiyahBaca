import { asc, eq } from "drizzle-orm";
import { bookCopies, books, categories, db } from "@/db";
import { BukuClient, type AdminBookItem } from "@/components/admin/BukuClient";

export const dynamic = "force-dynamic";

export default async function AdminBukuPage() {
  const cats = await db.select().from(categories).orderBy(asc(categories.name));

  const bookRows = await db
    .select({
      id: books.id,
      isbn: books.isbn,
      title: books.title,
      author: books.author,
      publisher: books.publisher,
      publishYear: books.publishYear,
      categoryId: books.categoryId,
      categoryName: categories.name,
      unit: books.unit,
      gradeLevel: books.gradeLevel,
      shelfLocation: books.shelfLocation,
      description: books.description,
    })
    .from(books)
    .innerJoin(categories, eq(books.categoryId, categories.id))
    .orderBy(asc(books.title));

  const copies = await db.select().from(bookCopies).orderBy(asc(bookCopies.copyCode));
  const mapCopies = new Map<string, AdminBookItem["copies"]>();
  for (const c of copies) {
    const arr = mapCopies.get(c.bookId) ?? [];
    arr.push({ id: c.id, copyCode: c.copyCode, status: c.status, condition: c.condition });
    mapCopies.set(c.bookId, arr);
  }

  const booksList: AdminBookItem[] = bookRows.map((b) => ({
    ...b,
    copies: mapCopies.get(b.id) ?? [],
  }));

  return (
    <BukuClient
      booksList={booksList}
      categoriesList={cats.map((c) => ({ id: c.id, name: c.name }))}
    />
  );
}
