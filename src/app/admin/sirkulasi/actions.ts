"use server";

import { and, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import {
  bookCopies,
  books,
  borrowingRules,
  db,
  fines,
  loanItems,
  loans,
  members,
} from "@/db";
import { requireAdmin } from "@/lib/auth";
import {
  calculateDueDate,
  calculateLateDays,
  calculateSuggestedFine,
  validateBorrowEligibility,
  validateRenewal,
} from "@/lib/circulation";
import { formatLoanCode } from "@/lib/code-generator";

export async function lookupMemberForBorrow(query: string) {
  await requireAdmin();
  const q = query.trim();
  if (!q) return { error: "Masukkan kode anggota, NIS/NISN, atau nama." };

  const found = await db
    .select({
      id: members.id,
      memberCode: members.memberCode,
      identifier: members.identifier,
      fullName: members.fullName,
      memberType: members.memberType,
      unit: members.unit,
      classOrRole: members.classOrRole,
      status: members.status,
      maxBooks: borrowingRules.maxBooks,
      loanDurationDays: borrowingRules.loanDurationDays,
      finePerDay: borrowingRules.finePerDay,
    })
    .from(members)
    .innerJoin(borrowingRules, eq(members.memberType, borrowingRules.memberType))
    .where(
      or(
        eq(members.memberCode, q.toUpperCase()),
        eq(members.identifier, q),
        ilike(members.fullName, `%${q}%`)
      )
    )
    .limit(1);

  const member = found[0];
  if (!member) {
    return { error: `Anggota "${q}" tidak ditemukan.` };
  }

  const [{ activeCount }] = await db
    .select({ activeCount: sql<number>`COUNT(*)::int` })
    .from(loanItems)
    .innerJoin(loans, eq(loanItems.loanId, loans.id))
    .where(and(eq(loans.memberId, member.id), eq(loanItems.status, "BORROWED")));

  const [{ unpaidTotal }] = await db
    .select({ unpaidTotal: sql<number>`COALESCE(SUM(${fines.amount}), 0)::int` })
    .from(fines)
    .where(and(eq(fines.memberId, member.id), eq(fines.status, "UNPAID")));

  return {
    member: {
      ...member,
      activeCount: Number(activeCount || 0),
      unpaidFineTotal: Number(unpaidTotal || 0),
    },
  };
}

export async function lookupCopyForBorrow(copyCode: string) {
  await requireAdmin();
  const clean = copyCode.trim().toUpperCase();
  if (!clean) return { error: "Kode eksemplar wajib diisi." };

  const rows = await db
    .select({
      copyId: bookCopies.id,
      copyCode: bookCopies.copyCode,
      status: bookCopies.status,
      condition: bookCopies.condition,
      bookTitle: books.title,
      unit: books.unit,
      shelfLocation: books.shelfLocation,
    })
    .from(bookCopies)
    .innerJoin(books, eq(bookCopies.bookId, books.id))
    .where(eq(bookCopies.copyCode, clean))
    .limit(1);

  const item = rows[0];
  if (!item) {
    return { error: `Eksemplar "${clean}" tidak ditemukan.` };
  }
  if (item.status !== "AVAILABLE") {
    return {
      error: `Eksemplar ${item.copyCode} (${item.bookTitle}) berstatus ${item.status}, tidak tersedia dipinjam.`,
    };
  }
  return { copy: item };
}

export async function borrowBooksAction(input: {
  memberId: string;
  copyIds: string[];
  notes?: string;
}) {
  const admin = await requireAdmin();
  const uniqueCopyIds = Array.from(new Set(input.copyIds));
  if (!input.memberId || uniqueCopyIds.length === 0) {
    return { error: "Pilih anggota dan minimal 1 eksemplar buku." };
  }

  try {
    const result = await db.transaction(async (tx) => {
      const [memberRow] = await tx
        .select({
          id: members.id,
          memberCode: members.memberCode,
          fullName: members.fullName,
          status: members.status,
          maxBooks: borrowingRules.maxBooks,
          loanDurationDays: borrowingRules.loanDurationDays,
          finePerDay: borrowingRules.finePerDay,
        })
        .from(members)
        .innerJoin(borrowingRules, eq(members.memberType, borrowingRules.memberType))
        .where(eq(members.id, input.memberId))
        .for("update", { of: members })
        .limit(1);

      if (!memberRow) {
        throw new Error("Anggota tidak ditemukan.");
      }

      const [{ activeCount }] = await tx
        .select({ activeCount: sql<number>`COUNT(*)::int` })
        .from(loanItems)
        .innerJoin(loans, eq(loanItems.loanId, loans.id))
        .where(and(eq(loans.memberId, memberRow.id), eq(loanItems.status, "BORROWED")));

      const copies = await tx
        .select()
        .from(bookCopies)
        .where(inArray(bookCopies.id, uniqueCopyIds))
        .for("update");

      if (copies.length !== uniqueCopyIds.length) {
        throw new Error("Sebagian eksemplar tidak ditemukan.");
      }

      if (Number(activeCount) + copies.length > memberRow.maxBooks) {
        throw new Error(
          `Melebihi batas kuota pinjam (${memberRow.maxBooks} buku). Sedang meminjam ${activeCount} buku.`
        );
      }

      for (const copy of copies) {
        const check = validateBorrowEligibility({
          memberStatus: memberRow.status,
          activeLoanCount: Number(activeCount),
          maxBooks: memberRow.maxBooks,
          copyStatus: copy.status,
        });
        if (!check.ok) {
          throw new Error(check.reason || "Tidak memenuhi syarat peminjaman.");
        }
      }

      const now = new Date();
      const dueDate = calculateDueDate(now, memberRow.loanDurationDays);
      const datePrefix = formatLoanCode(now, 1).slice(0, 13); // "TRX-YYYYMMDD-"
      const todayLoans = await tx
        .select({ loanCode: loans.loanCode })
        .from(loans)
        .where(ilike(loans.loanCode, `${datePrefix}%`));
      let maxSeq = 0;
      for (const row of todayLoans) {
        const tail = row.loanCode.split("-")[2];
        if (tail && /^\d+$/.test(tail)) {
          const n = parseInt(tail, 10);
          if (n > maxSeq) maxSeq = n;
        }
      }
      const existingTodaySet = new Set(todayLoans.map((r) => r.loanCode));
      let nextSeq = maxSeq + 1;
      let loanCode = formatLoanCode(now, nextSeq);
      while (existingTodaySet.has(loanCode)) {
        nextSeq += 1;
        loanCode = formatLoanCode(now, nextSeq);
      }

      const [loan] = await tx
        .insert(loans)
        .values({
          loanCode,
          memberId: memberRow.id,
          processedBy: admin.id,
          borrowedAt: now,
          notes: (input.notes || "").trim(),
        })
        .returning();

      for (const copy of copies) {
        const updatedCopies = await tx
          .update(bookCopies)
          .set({ status: "BORROWED" })
          .where(and(eq(bookCopies.id, copy.id), eq(bookCopies.status, "AVAILABLE")))
          .returning({ id: bookCopies.id });

        if (updatedCopies.length === 0) {
          throw new Error(`Eksemplar ${copy.copyCode} baru saja dipinjam transaksi lain.`);
        }

        await tx.insert(loanItems).values({
          loanId: loan.id,
          bookCopyId: copy.id,
          dueDate,
          finePerDaySnapshot: memberRow.finePerDay,
          status: "BORROWED",
        });
      }

      return { loanCode, dueDate: dueDate.toISOString(), count: copies.length };
    });

    revalidatePath("/");
    revalidatePath("/admin");
    revalidatePath("/admin/sirkulasi");
    revalidatePath("/admin/buku");

    return { ok: true, ...result };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Gagal menyimpan peminjaman.",
    };
  }
}

export async function lookupActiveLoanByCopy(copyCode: string) {
  await requireAdmin();
  const clean = copyCode.trim().toUpperCase();
  if (!clean) return { error: "Masukkan kode eksemplar buku." };

  const rows = await db
    .select({
      loanItemId: loanItems.id,
      loanCode: loans.loanCode,
      dueDate: loanItems.dueDate,
      borrowedAt: loans.borrowedAt,
      renewalCount: loanItems.renewalCount,
      finePerDaySnapshot: loanItems.finePerDaySnapshot,
      copyId: bookCopies.id,
      copyCode: bookCopies.copyCode,
      bookTitle: books.title,
      unit: books.unit,
      shelfLocation: books.shelfLocation,
      memberId: members.id,
      memberCode: members.memberCode,
      memberName: members.fullName,
      memberType: members.memberType,
      classOrRole: members.classOrRole,
      maxRenewals: borrowingRules.maxRenewals,
      renewalDays: borrowingRules.renewalDays,
    })
    .from(loanItems)
    .innerJoin(loans, eq(loanItems.loanId, loans.id))
    .innerJoin(members, eq(loans.memberId, members.id))
    .innerJoin(borrowingRules, eq(members.memberType, borrowingRules.memberType))
    .innerJoin(bookCopies, eq(loanItems.bookCopyId, bookCopies.id))
    .innerJoin(books, eq(bookCopies.bookId, books.id))
    .where(and(eq(bookCopies.copyCode, clean), eq(loanItems.status, "BORROWED")))
    .limit(1);

  const item = rows[0];
  if (!item) {
    return { error: `Tidak ada pinjaman aktif untuk kode eksemplar "${clean}".` };
  }

  const now = new Date();
  const lateDays = calculateLateDays(item.dueDate, now);
  const suggestedAmount = calculateSuggestedFine(lateDays, item.finePerDaySnapshot);

  return {
    activeLoan: {
      ...item,
      dueDate: item.dueDate.toISOString(),
      borrowedAt: item.borrowedAt.toISOString(),
      lateDays,
      suggestedAmount,
    },
  };
}

export async function returnBookAction(input: {
  loanItemId: string;
  returnCondition: "GOOD" | "DAMAGED" | "LOST";
  finalFineAmount: number;
  fineStatus: "PAID" | "UNPAID" | "WAIVED";
  notes?: string;
}) {
  const admin = await requireAdmin();
  const safeFine = Math.max(0, Math.round(Number(input.finalFineAmount) || 0));

  try {
    const res = await db.transaction(async (tx) => {
      const rows = await tx
        .select({
          id: loanItems.id,
          bookCopyId: loanItems.bookCopyId,
          dueDate: loanItems.dueDate,
          finePerDaySnapshot: loanItems.finePerDaySnapshot,
          status: loanItems.status,
          memberId: loans.memberId,
          copyCode: bookCopies.copyCode,
        })
        .from(loanItems)
        .innerJoin(loans, eq(loanItems.loanId, loans.id))
        .innerJoin(bookCopies, eq(loanItems.bookCopyId, bookCopies.id))
        .where(eq(loanItems.id, input.loanItemId))
        .for("update", { of: loanItems })
        .limit(1);

      const item = rows[0];
      if (!item || item.status !== "BORROWED") {
        throw new Error("Item pinjaman tidak ditemukan atau sudah dikembalikan.");
      }

      const now = new Date();
      const lateDays = calculateLateDays(item.dueDate, now);
      const suggestedAmount = calculateSuggestedFine(lateDays, item.finePerDaySnapshot);

      await tx
        .update(loanItems)
        .set({
          returnedAt: now,
          status: input.returnCondition === "LOST" ? "LOST" : "RETURNED",
          returnCondition: input.returnCondition,
        })
        .where(eq(loanItems.id, item.id));

      const nextCopyStatus =
        input.returnCondition === "GOOD"
          ? "AVAILABLE"
          : input.returnCondition === "DAMAGED"
          ? "DAMAGED"
          : "LOST";
      const nextCondition =
        input.returnCondition === "GOOD" ? "GOOD" : "POOR";

      await tx
        .update(bookCopies)
        .set({
          status: nextCopyStatus,
          condition: nextCondition,
        })
        .where(eq(bookCopies.id, item.bookCopyId));

      if (lateDays > 0 || safeFine > 0) {
        const effectiveStatus =
          safeFine === 0 ? "WAIVED" : input.fineStatus;
        await tx.insert(fines).values({
          loanItemId: item.id,
          memberId: item.memberId,
          lateDays,
          suggestedAmount,
          amount: safeFine,
          status: effectiveStatus,
          notes: (input.notes || "").trim(),
          paidAt: effectiveStatus === "PAID" ? now : null,
          handledBy: admin.id,
        });
      }

      return {
        copyCode: item.copyCode,
        lateDays,
        suggestedAmount,
        finalFineAmount: safeFine,
      };
    });

    revalidatePath("/");
    revalidatePath("/admin");
    revalidatePath("/admin/sirkulasi");
    revalidatePath("/admin/denda");
    revalidatePath("/admin/buku");

    return { ok: true, ...res };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Gagal memproses pengembalian.",
    };
  }
}

export async function renewLoanItemAction(loanItemId: string) {
  await requireAdmin();

  try {
    const res = await db.transaction(async (tx) => {
      const rows = await tx
        .select({
          id: loanItems.id,
          dueDate: loanItems.dueDate,
          renewalCount: loanItems.renewalCount,
          status: loanItems.status,
          maxRenewals: borrowingRules.maxRenewals,
          renewalDays: borrowingRules.renewalDays,
        })
        .from(loanItems)
        .innerJoin(loans, eq(loanItems.loanId, loans.id))
        .innerJoin(members, eq(loans.memberId, members.id))
        .innerJoin(borrowingRules, eq(members.memberType, borrowingRules.memberType))
        .where(eq(loanItems.id, loanItemId))
        .for("update", { of: loanItems })
        .limit(1);

      const item = rows[0];
      if (!item) throw new Error("Data pinjaman tidak ditemukan.");

      const check = validateRenewal({
        renewalCount: item.renewalCount,
        maxRenewals: item.maxRenewals,
        status: item.status,
      });
      if (!check.ok) throw new Error(check.reason || "Tidak dapat diperpanjang.");

      const baseDate = item.dueDate > new Date() ? item.dueDate : new Date();
      const newDueDate = calculateDueDate(baseDate, item.renewalDays);

      await tx
        .update(loanItems)
        .set({
          dueDate: newDueDate,
          renewalCount: item.renewalCount + 1,
        })
        .where(eq(loanItems.id, item.id));

      return { newDueDate: newDueDate.toISOString() };
    });

    revalidatePath("/admin");
    revalidatePath("/admin/sirkulasi");
    return { ok: true, ...res };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Gagal memperpanjang pinjaman.",
    };
  }
}

export async function getActiveLoansSnapshot() {
  await requireAdmin();
  const rows = await db
    .select({
      loanItemId: loanItems.id,
      loanCode: loans.loanCode,
      dueDate: loanItems.dueDate,
      finePerDaySnapshot: loanItems.finePerDaySnapshot,
      copyCode: bookCopies.copyCode,
      bookTitle: books.title,
      memberName: members.fullName,
      memberCode: members.memberCode,
      unit: members.unit,
      classOrRole: members.classOrRole,
    })
    .from(loanItems)
    .innerJoin(loans, eq(loanItems.loanId, loans.id))
    .innerJoin(members, eq(loans.memberId, members.id))
    .innerJoin(bookCopies, eq(loanItems.bookCopyId, bookCopies.id))
    .innerJoin(books, eq(bookCopies.bookId, books.id))
    .where(eq(loanItems.status, "BORROWED"))
    .orderBy(desc(loans.borrowedAt));

  const now = new Date();
  return rows.map((r) => {
    const lateDays = calculateLateDays(r.dueDate, now);
    return {
      ...r,
      dueDate: r.dueDate.toISOString(),
      lateDays,
      suggestedAmount: calculateSuggestedFine(lateDays, r.finePerDaySnapshot),
    };
  });
}
