import { describe, expect, it } from "vitest";
import {
  calculateDueDate,
  calculateLateDays,
  calculateSuggestedFine,
  validateBorrowEligibility,
  validateRenewal,
} from "@/lib/circulation";
import {
  formatCopyCode,
  formatLoanCode,
  formatMemberCode,
  isSafeExternalUrl,
} from "@/lib/code-generator";
import { mapUnit, normalizeSibiBook, parseKelas, parseMapel } from "@/lib/sibi";

describe("circulation business logic", () => {
  it("calculates due date correctly", () => {
    const start = new Date("2026-12-01T08:00:00+07:00");
    const due = calculateDueDate(start, 7);
    expect(due.toISOString()).toBe(new Date("2026-12-08T08:00:00+07:00").toISOString());
  });

  it("calculates late days in Asia/Jakarta calendar boundaries", () => {
    const due = new Date("2026-12-05T14:00:00+07:00");
    const sameDayNight = new Date("2026-12-05T23:30:00+07:00"); // 16:30 UTC same WIB day
    const nextDayMorning = new Date("2026-12-06T08:00:00+07:00");
    const threeDaysLate = new Date("2026-12-08T09:00:00+07:00");

    expect(calculateLateDays(due, sameDayNight)).toBe(0);
    expect(calculateLateDays(due, nextDayMorning)).toBe(1);
    expect(calculateLateDays(due, threeDaysLate)).toBe(3);
  });

  it("calculates suggested fine for MIS, SMP, and Guru rules", () => {
    expect(calculateSuggestedFine(0, 500)).toBe(0);
    expect(calculateSuggestedFine(1, 500)).toBe(500);
    expect(calculateSuggestedFine(3, 1000)).toBe(3000);
    expect(calculateSuggestedFine(5, 0)).toBe(0);
  });

  it("validates borrow eligibility for quota, active member, and available copy", () => {
    expect(
      validateBorrowEligibility({
        memberStatus: "ACTIVE",
        activeLoanCount: 1,
        maxBooks: 2,
        copyStatus: "AVAILABLE",
      }).ok
    ).toBe(true);

    expect(
      validateBorrowEligibility({
        memberStatus: "GRADUATED",
        activeLoanCount: 0,
        maxBooks: 2,
        copyStatus: "AVAILABLE",
      }).ok
    ).toBe(false);

    expect(
      validateBorrowEligibility({
        memberStatus: "ACTIVE",
        activeLoanCount: 2,
        maxBooks: 2,
        copyStatus: "AVAILABLE",
      }).ok
    ).toBe(false);

    expect(
      validateBorrowEligibility({
        memberStatus: "ACTIVE",
        activeLoanCount: 0,
        maxBooks: 2,
        copyStatus: "BORROWED",
      }).ok
    ).toBe(false);
  });

  it("validates renewal eligibility", () => {
    expect(validateRenewal({ renewalCount: 0, maxRenewals: 1, status: "BORROWED" }).ok).toBe(true);
    expect(validateRenewal({ renewalCount: 1, maxRenewals: 1, status: "BORROWED" }).ok).toBe(false);
    expect(validateRenewal({ renewalCount: 0, maxRenewals: 1, status: "RETURNED" }).ok).toBe(false);
  });
});

describe("code generator and URL safety", () => {
  it("formats unique copy, member, and loan codes", () => {
    expect(formatCopyCode("MIS", 1, 2)).toBe("JHB-MIS-0001-02");
    expect(formatCopyCode("SMP", 14, 1)).toBe("JHB-SMP-0014-01");
    expect(formatCopyCode("UMUM", 5, 3)).toBe("JHB-UMM-0005-03");

    expect(formatMemberCode("SISWA_MIS", 2026, 7)).toBe("MIS-2026-0007");
    expect(formatMemberCode("SISWA_SMP", 2026, 12)).toBe("SMP-2026-0012");
    expect(formatMemberCode("GURU", 2026, 2)).toBe("GRU-2026-0002");

    expect(formatLoanCode(new Date("2026-12-07T10:00:00+07:00"), 3)).toBe("TRX-20261207-0003");
  });

  it("allows only safe http/https URLs", () => {
    expect(isSafeExternalUrl("https://buku.kemendikdasmen.go.id/katalog/matematika")).toBe(true);
    expect(isSafeExternalUrl("http://madrasah.kemenag.go.id/buku/")).toBe(true);
    expect(isSafeExternalUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeExternalUrl("data:text/html,xss")).toBe(false);
    expect(isSafeExternalUrl("not-a-url")).toBe(false);
  });
});

describe("SIBI normalization logic", () => {
  it("maps jenjang to MIS, SMP, LITERASI and excludes SMA/SMK", () => {
    expect(mapUnit("SD/MI")).toBe("MIS");
    expect(mapUnit("SMP/MTS")).toBe("SMP");
    expect(mapUnit("A")).toBe("LITERASI");
    expect(mapUnit("SMA/MA")).toBeNull();
  });

  it("parses Roman numerals and subject names accurately", () => {
    expect(parseKelas("Matematika untuk SMP/MTs Kelas VIII", "SMP")).toBe("8");
    expect(parseKelas("Bahasa Indonesia Kelas IV", "MIS")).toBe("4");
    expect(parseMapel("Ilmu Pengetahuan Alam dan Sosial Kelas IV", "kurmer")).toBe("IPAS");
    expect(parseMapel("Matematika untuk SMP/MTs Kelas IX", "kurmer")).toBe("Matematika");
  });

  it("normalizes SIBI book records with direct official SIBI URL", () => {
    const normalized = normalizeSibiBook({
      id: "1500",
      judul: "Matematika untuk SD/MI Kelas IV",
      jenjang: "SD/MI",
      jenis_buku: "kurmer",
      slug: "Matematika-untuk-SDMI-Kelas-IV",
    });

    expect(normalized).not.toBeNull();
    expect(normalized?.unit).toBe("MIS");
    expect(normalized?.kelas).toBe("4");
    expect(normalized?.sibiUrl).toBe(
      "https://buku.kemendikdasmen.go.id/katalog/Matematika-untuk-SDMI-Kelas-IV"
    );
  });
});
