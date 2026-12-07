import { asc, desc, eq } from "drizzle-orm";
import { OpacCatalog, type OpacPhysicalBook } from "@/components/opac/OpacCatalog";
import { bookCopies, books, categories, db, digitalBooks, librarySettings } from "@/db";
import { fetchSibiCatalog } from "@/lib/sibi";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [settingsRow] = await db
    .select()
    .from(librarySettings)
    .where(eq(librarySettings.id, "default"))
    .limit(1);

  const settings = settingsRow ?? {
    appName: "JihadiyahBaca",
    foundationName: "Yayasan Jihadiyah Palembang",
    misName: "MIS Jihadiyah Palembang",
    misNpsn: "60705163",
    smpName: "SMP Jihadiyah Palembang",
    smpNpsn: "10609521",
    address:
      "Jl. Sultan Agung No. 228, RT 09 / RW 03, Kel. 1 Ilir, Kec. Ilir Timur II, Kota Palembang, Sumatera Selatan 30117",
  };

  const bookRows = await db
    .select({
      id: books.id,
      isbn: books.isbn,
      title: books.title,
      author: books.author,
      publisher: books.publisher,
      publishYear: books.publishYear,
      unit: books.unit,
      gradeLevel: books.gradeLevel,
      shelfLocation: books.shelfLocation,
      coverUrl: books.coverUrl,
      description: books.description,
      categoryName: categories.name,
      categoryColor: categories.colorHex,
    })
    .from(books)
    .innerJoin(categories, eq(books.categoryId, categories.id))
    .orderBy(asc(books.title));

  const copyRows = await db
    .select()
    .from(bookCopies)
    .orderBy(asc(bookCopies.copyCode));

  const copiesByBook = new Map<string, OpacPhysicalBook["copies"]>();
  for (const c of copyRows) {
    const arr = copiesByBook.get(c.bookId) ?? [];
    arr.push({
      id: c.id,
      copyCode: c.copyCode,
      status: c.status,
      condition: c.condition,
      notes: c.notes,
    });
    copiesByBook.set(c.bookId, arr);
  }

  const physicalBooks: OpacPhysicalBook[] = bookRows.map((b) => ({
    ...b,
    copies: copiesByBook.get(b.id) ?? [],
  }));

  const curatedDigital = await db
    .select({
      id: digitalBooks.id,
      title: digitalBooks.title,
      author: digitalBooks.author,
      publisher: digitalBooks.publisher,
      source: digitalBooks.source,
      curriculumCategory: digitalBooks.curriculumCategory,
      format: digitalBooks.format,
      unit: digitalBooks.unit,
      gradeLevel: digitalBooks.gradeLevel,
      subject: digitalBooks.subject,
      externalUrl: digitalBooks.externalUrl,
      clickCount: digitalBooks.clickCount,
    })
    .from(digitalBooks)
    .where(eq(digitalBooks.isPublished, true))
    .orderBy(desc(digitalBooks.clickCount), asc(digitalBooks.title));

  const sibi = await fetchSibiCatalog();

  return (
    <OpacCatalog
      settings={settings}
      physicalBooks={physicalBooks}
      curatedDigital={curatedDigital}
      initialSibi={{ books: sibi.books, source: sibi.source }}
    />
  );
}
