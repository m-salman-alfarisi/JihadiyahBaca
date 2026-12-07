"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { bookCopies, books, db } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { formatCopyCode } from "@/lib/code-generator";

export async function createPhysicalBookAction(input: {
  isbn?: string;
  title: string;
  author: string;
  publisher?: string;
  publishYear?: number | null;
  categoryId: string;
  unit: string;
  gradeLevel: string;
  shelfLocation: string;
  description?: string;
  initialCopies: number;
}) {
  await requireAdmin();
  if (!input.title.trim()) return { error: "Judul buku wajib diisi." };

  const safeCopies = Math.max(1, Math.min(100, Math.floor(input.initialCopies || 1)));

  const res = await db.transaction(async (tx) => {
    const [{ totalBooks }] = await tx
      .select({ totalBooks: sql<number>`COUNT(*)::int` })
      .from(books);
    const bookSeq = Number(totalBooks || 0) + 1;

    const [created] = await tx
      .insert(books)
      .values({
        isbn: (input.isbn || "").trim(),
        title: input.title.trim(),
        author: (input.author || "-").trim(),
        publisher: (input.publisher || "-").trim(),
        publishYear: input.publishYear || null,
        categoryId: input.categoryId,
        unit: input.unit,
        gradeLevel: input.gradeLevel.trim() || "Umum",
        shelfLocation: input.shelfLocation.trim() || "Rak A-1",
        description: (input.description || "").trim(),
      })
      .returning();

    for (let i = 1; i <= safeCopies; i++) {
      const code = formatCopyCode(input.unit, bookSeq, i);
      await tx.insert(bookCopies).values({
        bookId: created.id,
        copyCode: code,
        status: "AVAILABLE",
        condition: "GOOD",
      });
    }

    return created;
  });

  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/buku");
  revalidatePath("/admin/cetak/label-buku");
  return { ok: true, bookId: res.id };
}

export async function addCopiesToBookAction(bookId: string, countToAdd: number) {
  await requireAdmin();
  const safeAdd = Math.max(1, Math.min(50, Math.floor(countToAdd || 1)));

  const [book] = await db.select().from(books).where(eq(books.id, bookId)).limit(1);
  if (!book) return { error: "Buku tidak ditemukan." };

  const existingCopies = await db
    .select()
    .from(bookCopies)
    .where(eq(bookCopies.bookId, bookId));

  const [{ totalBooks }] = await db
    .select({ totalBooks: sql<number>`COUNT(*)::int` })
    .from(books);

  // Derive book sequence from existing copy code if present, else fallback
  let bookSeq = Number(totalBooks || 1);
  const firstCode = existingCopies[0]?.copyCode;
  if (firstCode) {
    const parts = firstCode.split("-");
    if (parts.length === 4 && /^\d+$/.test(parts[2])) {
      bookSeq = parseInt(parts[2], 10);
    }
  }

  let nextIdx = existingCopies.length + 1;
  for (let i = 0; i < safeAdd; i++) {
    let code = formatCopyCode(book.unit, bookSeq, nextIdx);
    // Avoid collision if some copies were deleted
    while (existingCopies.some((c) => c.copyCode === code)) {
      nextIdx += 1;
      code = formatCopyCode(book.unit, bookSeq, nextIdx);
    }
    await db.insert(bookCopies).values({
      bookId: book.id,
      copyCode: code,
      status: "AVAILABLE",
      condition: "GOOD",
    });
    nextIdx += 1;
  }

  revalidatePath("/");
  revalidatePath("/admin/buku");
  revalidatePath("/admin/cetak/label-buku");
  return { ok: true };
}

export async function updateCopyStatusAction(
  copyId: string,
  status: "AVAILABLE" | "DAMAGED" | "LOST"
) {
  await requireAdmin();
  const [copy] = await db.select().from(bookCopies).where(eq(bookCopies.id, copyId)).limit(1);
  if (!copy) return { error: "Eksemplar tidak ditemukan." };
  if (copy.status === "BORROWED") {
    return { error: "Tidak dapat mengubah status eksemplar yang sedang dipinjam." };
  }

  await db
    .update(bookCopies)
    .set({
      status,
      condition: status === "AVAILABLE" ? "GOOD" : "POOR",
    })
    .where(eq(bookCopies.id, copyId));

  revalidatePath("/");
  revalidatePath("/admin/buku");
  return { ok: true };
}

export async function deleteBookAction(bookId: string) {
  await requireAdmin();
  const copies = await db.select().from(bookCopies).where(eq(bookCopies.bookId, bookId));
  if (copies.some((c) => c.status === "BORROWED")) {
    return { error: "Tidak dapat menghapus buku yang eksemplarnya masih dipinjam." };
  }

  await db.delete(books).where(eq(books.id, bookId));
  revalidatePath("/");
  revalidatePath("/admin/buku");
  return { ok: true };
}
