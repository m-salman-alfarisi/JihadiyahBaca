export const MEMBER_TYPES = [
  "SISWA_MIS",
  "SISWA_SMP",
  "SMA",
  "MAHASISWA",
  "GURU",
  "UMUM",
] as const;

export type MemberType = (typeof MEMBER_TYPES)[number];

export const MEMBER_TYPE_LABELS: Record<string, string> = {
  SISWA_MIS: "Siswa MIS",
  SISWA_SMP: "Siswa SMP",
  SMA: "Siswa SMA",
  MAHASISWA: "Mahasiswa",
  GURU: "Guru / Staf",
  UMUM: "Umum",
};

export const DEFAULT_BORROWING_RULES = [
  {
    memberType: "SISWA_MIS",
    maxBooks: 2,
    loanDurationDays: 7,
    maxRenewals: 1,
    renewalDays: 3,
    finePerDay: 500,
  },
  {
    memberType: "SISWA_SMP",
    maxBooks: 3,
    loanDurationDays: 7,
    maxRenewals: 1,
    renewalDays: 7,
    finePerDay: 1000,
  },
  {
    memberType: "SMA",
    maxBooks: 3,
    loanDurationDays: 7,
    maxRenewals: 1,
    renewalDays: 7,
    finePerDay: 1000,
  },
  {
    memberType: "MAHASISWA",
    maxBooks: 4,
    loanDurationDays: 10,
    maxRenewals: 2,
    renewalDays: 7,
    finePerDay: 1000,
  },
  {
    memberType: "GURU",
    maxBooks: 5,
    loanDurationDays: 14,
    maxRenewals: 2,
    renewalDays: 7,
    finePerDay: 0,
  },
  {
    memberType: "UMUM",
    maxBooks: 2,
    loanDurationDays: 7,
    maxRenewals: 1,
    renewalDays: 3,
    finePerDay: 1000,
  },
];
