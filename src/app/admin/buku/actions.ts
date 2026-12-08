"use server";

import { eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { bookCopies, books, db, loanItems } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { formatCopyCode, isUuid } from "@/lib/code-generator";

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

  try {
    const res = await db.transaction(async (tx) => {
      const existingCopies = await tx.select({ copyCode: bookCopies.copyCode }).from(bookCopies);
      const existingSet = new Set(existingCopies.map((c) => c.copyCode));
      let bookSeq = getMaxBookSeq(existingCopies.map((c) => c.copyCode)) + 1;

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
        let code = formatCopyCode(input.unit, bookSeq, i);
        while (existingSet.has(code)) {
          bookSeq += 1;
          code = formatCopyCode(input.unit, bookSeq, i);
        }
        existingSet.add(code);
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
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Gagal menambahkan buku fisik.",
    };
  }
}

export async function addCopiesToBookAction(bookId: string, countToAdd: number) {
  await requireAdmin();
  const safeAdd = Math.max(1, Math.min(50, Math.floor(countToAdd || 1)));

  try {
    const [book] = await db.select().from(books).where(eq(books.id, bookId)).limit(1);
    if (!book) return { error: "Buku tidak ditemukan." };

    await db.transaction(async (tx) => {
      const existingCopies = await tx
        .select()
        .from(bookCopies)
        .where(eq(bookCopies.bookId, bookId));

      const allCodes = await tx.select({ copyCode: bookCopies.copyCode }).from(bookCopies);
      const allCodeSet = new Set(allCodes.map((c) => c.copyCode));

      let bookSeq = getMaxBookSeq(allCodes.map((c) => c.copyCode)) + 1;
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
        while (allCodeSet.has(code)) {
          nextIdx += 1;
          code = formatCopyCode(book.unit, bookSeq, nextIdx);
        }
        allCodeSet.add(code);
        await tx.insert(bookCopies).values({
          bookId: book.id,
          copyCode: code,
          status: "AVAILABLE",
          condition: "GOOD",
        });
        nextIdx += 1;
      }
    });

    revalidatePath("/");
    revalidatePath("/admin/buku");
    revalidatePath("/admin/cetak/label-buku");
    return { ok: true };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Gagal menambah eksemplar.",
    };
  }
}

const VALID_BOOK_UNITS = new Set(["MIS", "SMP", "UMUM"]);

export async function updatePhysicalBookAction(input: {
  id: string;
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
  targetCopies?: number;
}) {
  await requireAdmin();
  if (!isUuid(input.id)) return { error: "ID buku tidak valid." };
  const cleanTitle = input.title.trim();
  if (!cleanTitle) return { error: "Judul buku wajib diisi." };
  if (!VALID_BOOK_UNITS.has(input.unit)) return { error: "Unit buku tidak valid." };

  const safeTargetCopies =
    typeof input.targetCopies === "number" && !isNaN(input.targetCopies)
      ? Math.max(1, Math.min(200, Math.floor(input.targetCopies)))
      : undefined;

  try {
    await db.transaction(async (tx) => {
      const [existing] = await tx
        .select({ id: books.id })
        .from(books)
        .where(eq(books.id, input.id))
        .limit(1);

      if (!existing) {
        throw new Error("Data buku tidak ditemukan.");
      }

      await tx
        .update(books)
        .set({
          isbn: (input.isbn || "").trim(),
          title: cleanTitle,
          author: (input.author || "-").trim(),
          publisher: (input.publisher || "-").trim(),
          publishYear: input.publishYear || null,
          categoryId: input.categoryId,
          unit: input.unit,
          gradeLevel: input.gradeLevel.trim() || "Umum",
          shelfLocation: input.shelfLocation.trim() || "Rak A-1",
          description: (input.description || "").trim(),
        })
        .where(eq(books.id, input.id));

      if (safeTargetCopies !== undefined) {
        const existingCopies = await tx
          .select()
          .from(bookCopies)
          .where(eq(bookCopies.bookId, input.id));

        if (safeTargetCopies > existingCopies.length) {
          const toAdd = safeTargetCopies - existingCopies.length;
          const allCodes = await tx.select({ copyCode: bookCopies.copyCode }).from(bookCopies);
          const allCodeSet = new Set(allCodes.map((c) => c.copyCode));

          let bookSeq = getMaxBookSeq(allCodes.map((c) => c.copyCode)) + 1;
          const firstCode = existingCopies[0]?.copyCode;
          if (firstCode) {
            const parts = firstCode.split("-");
            if (parts.length === 4 && /^\d+$/.test(parts[2])) {
              bookSeq = parseInt(parts[2], 10);
            }
          }

          let nextIdx = existingCopies.length + 1;
          for (let i = 0; i < toAdd; i++) {
            let code = formatCopyCode(input.unit, bookSeq, nextIdx);
            while (allCodeSet.has(code)) {
              nextIdx += 1;
              code = formatCopyCode(input.unit, bookSeq, nextIdx);
            }
            allCodeSet.add(code);
            await tx.insert(bookCopies).values({
              bookId: input.id,
              copyCode: code,
              status: "AVAILABLE",
              condition: "GOOD",
            });
            nextIdx += 1;
          }
        } else if (safeTargetCopies < existingCopies.length) {
          const needToRemove = existingCopies.length - safeTargetCopies;
          const sortedDesc = [...existingCopies].sort((a, b) =>
            b.copyCode.localeCompare(a.copyCode)
          );
          const copyIds = existingCopies.map((c) => c.id);
          const referencedRows =
            copyIds.length > 0
              ? await tx
                  .select({ copyId: loanItems.bookCopyId })
                  .from(loanItems)
                  .where(inArray(loanItems.bookCopyId, copyIds))
              : [];
          const referencedSet = new Set(referencedRows.map((r) => r.copyId));

          const removableIds = sortedDesc
            .filter((c) => c.status !== "BORROWED" && !referencedSet.has(c.id))
            .slice(0, needToRemove)
            .map((c) => c.id);

          if (removableIds.length < needToRemove) {
            const lockedCount = existingCopies.length - removableIds.length;
            throw new Error(
              `Minimal ${lockedCount} eksemplar tidak dapat dihapus karena sedang dipinjam atau memiliki riwayat sirkulasi.`
            );
          }

          await tx.delete(bookCopies).where(inArray(bookCopies.id, removableIds));
        }
      }
    });

    revalidatePath("/");
    revalidatePath("/admin");
    revalidatePath("/admin/buku");
    revalidatePath("/admin/sirkulasi");
    revalidatePath("/admin/cetak");
    revalidatePath("/admin/cetak/label-buku");
    return { ok: true, title: cleanTitle };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Gagal memperbarui data buku.",
    };
  }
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
  try {
    const copies = await db.select().from(bookCopies).where(eq(bookCopies.bookId, bookId));
    if (copies.some((c) => c.status === "BORROWED")) {
      return { error: "Tidak dapat menghapus buku yang eksemplarnya masih dipinjam." };
    }

    if (copies.length > 0) {
      const copyIds = copies.map((c) => c.id);
      const [{ historyCount }] = await db
        .select({ historyCount: sql<number>`COUNT(*)::int` })
        .from(loanItems)
        .where(inArray(loanItems.bookCopyId, copyIds));

      if (Number(historyCount || 0) > 0) {
        return {
          error:
            "Buku ini memiliki riwayat peminjaman di arsip sirkulasi sehingga tidak bisa dihapus permanen. Ubah status eksemplar menjadi Rusak/Hilang jika sudah tidak diedarkan.",
        };
      }
    }

    await db.delete(books).where(eq(books.id, bookId));
    revalidatePath("/");
    revalidatePath("/admin/buku");
    return { ok: true };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Gagal menghapus buku.",
    };
  }
}
