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

const MEMBER_PREFIX_MAP: Record<string, string> = {
  SISWA_MIS: "MIS",
  SISWA_SMP: "SMP",
  SMA: "SMA",
  MAHASISWA: "MHS",
  GURU: "GRU",
  UMUM: "UMM",
};

export function formatMemberCode(memberType: string, year: number, seq: number): string {
  const t = memberType.trim().toUpperCase();
  const prefix = MEMBER_PREFIX_MAP[t] ?? "UMM";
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

const ALLOWED_DIGITAL_HOST_SUFFIXES = [
  "kemendikdasmen.go.id",
  "kemdikbud.go.id",
  "kemenag.go.id",
  "cloudapp.web.id",
];

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_REGEX.test(value.trim());
}

export function isSafeExternalUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function isAllowedDigitalRedirectUrl(rawUrl: string): boolean {
  if (!isSafeExternalUrl(rawUrl)) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_DIGITAL_HOST_SUFFIXES.some(
      (suffix) => host === suffix || host.endsWith(`.${suffix}`)
    );
  } catch {
    return false;
  }
}

export function sanitizeCsvCell(v: string | number | null | undefined): string {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function formatRupiah(amount: number): string {
  return "Rp " + new Intl.NumberFormat("id-ID").format(Math.max(0, Math.round(amount)));
}
