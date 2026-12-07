export type UnitCode = "MIS" | "SMP" | "UMUM";

export function normalizeUnitPrefix(unit: string): string {
  const u = unit.trim().toUpperCase();
  if (u === "MIS") return "MIS";
  if (u === "SMP") return "SMP";
  return "UMM";
}

export function formatCopyCode(unit: string, bookSeq: number, copySeq: number): string {
  const prefix = normalizeUnitPrefix(unit);
  const bSeq = String(Math.max(1, Math.floor(bookSeq))).padStart(4, "0");
  const cSeq = String(Math.max(1, Math.floor(copySeq))).padStart(2, "0");
  return `JHB-${prefix}-${bSeq}-${cSeq}`;
}

export function formatMemberCode(memberType: string, year: number, seq: number): string {
  const t = memberType.trim().toUpperCase();
  const prefix = t === "SISWA_MIS" ? "MIS" : t === "SISWA_SMP" ? "SMP" : "GRU";
  const seqStr = String(Math.max(1, Math.floor(seq))).padStart(4, "0");
  return `${prefix}-${year}-${seqStr}`;
}

export function formatLoanCode(date: Date, seq: number): string {
  const jakarta = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  const y = jakarta.getUTCFullYear();
  const m = String(jakarta.getUTCMonth() + 1).padStart(2, "0");
  const d = String(jakarta.getUTCDate()).padStart(2, "0");
  const seqStr = String(Math.max(1, Math.floor(seq))).padStart(4, "0");
  return `TRX-${y}${m}${d}-${seqStr}`;
}

export function isSafeExternalUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function formatRupiah(amount: number): string {
  return "Rp " + new Intl.NumberFormat("id-ID").format(Math.max(0, Math.round(amount)));
}
