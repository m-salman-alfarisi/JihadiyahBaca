const JAKARTA_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Returns the UTC day-index corresponding to the calendar date in Asia/Jakarta (WIB, UTC+7).
 */
export function getJakartaDayNumber(date: Date): number {
  const shifted = new Date(date.getTime() + JAKARTA_OFFSET_MS);
  return Math.floor(
    Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate()) / DAY_MS
  );
}

export function calculateDueDate(borrowedAt: Date, durationDays: number): Date {
  const safeDays = Math.max(1, Math.floor(durationDays));
  return new Date(borrowedAt.getTime() + safeDays * DAY_MS);
}

export function calculateLateDays(dueDate: Date, returnDate: Date = new Date()): number {
  const diff = getJakartaDayNumber(returnDate) - getJakartaDayNumber(dueDate);
  return diff > 0 ? diff : 0;
}

export function calculateSuggestedFine(lateDays: number, finePerDay: number): number {
  if (lateDays <= 0 || finePerDay <= 0) return 0;
  return Math.floor(lateDays) * Math.floor(finePerDay);
}

export interface BorrowEligibilityInput {
  memberStatus: string;
  activeLoanCount: number;
  maxBooks: number;
  copyStatus: string;
}

export function validateBorrowEligibility(input: BorrowEligibilityInput): {
  ok: boolean;
  reason?: string;
} {
  if (input.memberStatus !== "ACTIVE") {
    return { ok: false, reason: "Status anggota tidak aktif (nonaktif / sudah lulus)." };
  }
  if (input.copyStatus !== "AVAILABLE") {
    return {
      ok: false,
      reason: `Eksemplar tidak tersedia untuk dipinjam (status saat ini: ${input.copyStatus}).`,
    };
  }
  if (input.activeLoanCount >= input.maxBooks) {
    return {
      ok: false,
      reason: `Batas kuota peminjaman (${input.maxBooks} buku) telah tercapai.`,
    };
  }
  return { ok: true };
}

export interface RenewalInput {
  renewalCount: number;
  maxRenewals: number;
  status: string;
}

export function validateRenewal(input: RenewalInput): { ok: boolean; reason?: string } {
  if (input.status !== "BORROWED") {
    return { ok: false, reason: "Hanya pinjaman berstatus aktif yang dapat diperpanjang." };
  }
  if (input.renewalCount >= input.maxRenewals) {
    return {
      ok: false,
      reason: `Batas perpanjangan (${input.maxRenewals} kali) sudah habis.`,
    };
  }
  return { ok: true };
}
