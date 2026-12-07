try {
  if (typeof process.loadEnvFile === "function") {
    process.loadEnvFile(".env");
  }
} catch {
  // Ignore when .env is absent
}

import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import {
  admins,
  bookCopies,
  books,
  borrowingRules,
  categories,
  db,
  digitalBooks,
  librarySettings,
  loanItems,
  loans,
  members,
  pool,
} from "./index";

async function seed() {
  console.log("Seeding JihadiyahBaca database...");

  // 1. Library Settings
  await db
    .insert(librarySettings)
    .values({
      id: "default",
      appName: "JihadiyahBaca",
      foundationName: "Yayasan Jihadiyah Palembang",
      misName: "MIS Jihadiyah Palembang",
      misNpsn: "60705163",
      smpName: "SMP Jihadiyah Palembang",
      smpNpsn: "10609521",
      address:
        "Jl. Sultan Agung No. 228, RT 09 / RW 03, Kel. 1 Ilir, Kec. Ilir Timur II, Kota Palembang, Sumatera Selatan 30117",
      headLibrarianName: "Kepala Perpustakaan Jihadiyah",
    })
    .onConflictDoNothing();

  // 2. Super Admin
  const existingAdmin = await db
    .select()
    .from(admins)
    .where(eq(admins.username, "admin"))
    .limit(1);

  let adminId = existingAdmin[0]?.id;
  if (!adminId) {
    const passwordHash = await bcrypt.hash("jihadiyah2026", 10);
    const [inserted] = await db
      .insert(admins)
      .values({
        username: "admin",
        fullName: "Pustakawan Utama Jihadiyah",
        passwordHash,
        role: "SUPER_ADMIN",
        isActive: true,
      })
      .returning();
    adminId = inserted.id;
  }

  // 3. Borrowing Rules
  const defaultRules = [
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
      memberType: "GURU",
      maxBooks: 5,
      loanDurationDays: 14,
      maxRenewals: 2,
      renewalDays: 7,
      finePerDay: 0,
    },
  ];
  for (const rule of defaultRules) {
    await db.insert(borrowingRules).values(rule).onConflictDoNothing();
  }

  // 4. Categories
  const catSeeds = [
    { code: "TEKS", name: "Buku Teks Pelajaran", colorHex: "#146c43" },
    { code: "AGAMA", name: "Keagamaan & PAI", colorHex: "#0f5132" },
    { code: "LITERASI", name: "Cerita & Literasi", colorHex: "#b47d17" },
    { code: "REFERENSI", name: "Kamus & Referensi", colorHex: "#0369a1" },
    { code: "SAINS", name: "Sains & Teknologi", colorHex: "#6d28d9" },
    { code: "SOSIAL", name: "Sejarah & Sosial", colorHex: "#be123c" },
  ];
  for (const cat of catSeeds) {
    await db.insert(categories).values(cat).onConflictDoNothing();
  }
  const allCats = await db.select().from(categories);
  const catByCode = new Map(allCats.map((c) => [c.code, c.id]));

  // 5. Physical Books & Unique Copies
  const existingBooks = await db.select().from(books);
  if (existingBooks.length === 0) {
    const bookSeeds = [
      {
        isbn: "978-602-244-908-9",
        title: "Matematika untuk SD/MI Kelas IV",
        author: "Hobri dkk.",
        publisher: "Pusat Perbukuan Kemendikdasmen",
        publishYear: 2022,
        categoryId: catByCode.get("TEKS")!,
        unit: "MIS",
        gradeLevel: "Kelas 4",
        shelfLocation: "Rak A-1",
        description: "Buku paket cetak Matematika Kurikulum Merdeka jenjang SD/MI kelas IV.",
        copies: ["JHB-MIS-0001-01", "JHB-MIS-0001-02", "JHB-MIS-0001-03", "JHB-MIS-0001-04"],
      },
      {
        isbn: "978-623-118-363-7",
        title: "Bahasa Indonesia: Lihat Sekitar untuk SD/MI Kelas IV",
        author: "Eva Yulia Nukman",
        publisher: "Pusat Perbukuan Kemendikdasmen",
        publishYear: 2023,
        categoryId: catByCode.get("TEKS")!,
        unit: "MIS",
        gradeLevel: "Kelas 4",
        shelfLocation: "Rak A-2",
        description: "Buku siswa Bahasa Indonesia kelas IV MIS Jihadiyah.",
        copies: ["JHB-MIS-0002-01", "JHB-MIS-0002-02", "JHB-MIS-0002-03"],
      },
      {
        isbn: "978-634-00-2164-6",
        title: "IPAS untuk SD/MI Kelas VI (Edisi Revisi)",
        author: "Amalia Fitri dkk.",
        publisher: "Pusat Perbukuan Kemendikdasmen",
        publishYear: 2024,
        categoryId: catByCode.get("SAINS")!,
        unit: "MIS",
        gradeLevel: "Kelas 6",
        shelfLocation: "Rak A-3",
        description: "Ilmu Pengetahuan Alam dan Sosial kelas VI.",
        copies: ["JHB-MIS-0003-01", "JHB-MIS-0003-02", "JHB-MIS-0003-03"],
      },
      {
        isbn: "978-602-427-941-7",
        title: "English for Nusantara untuk SMP/MTs Kelas VIII",
        author: "Ika Lestari Damayanti dkk.",
        publisher: "Pusat Perbukuan Kemendikdasmen",
        publishYear: 2023,
        categoryId: catByCode.get("TEKS")!,
        unit: "SMP",
        gradeLevel: "Kelas 8",
        shelfLocation: "Rak B-1",
        description: "Buku teks Bahasa Inggris siswa SMP kelas VIII.",
        copies: ["JHB-SMP-0001-01", "JHB-SMP-0001-02", "JHB-SMP-0001-03"],
      },
      {
        isbn: "978-602-244-890-7",
        title: "IPA Terpadu untuk SMP/MTs Kelas VIII",
        author: "Okky Fajar Tri Maryana",
        publisher: "Pusat Perbukuan Kemendikdasmen",
        publishYear: 2022,
        categoryId: catByCode.get("SAINS")!,
        unit: "SMP",
        gradeLevel: "Kelas 8",
        shelfLocation: "Rak B-2",
        description: "Buku pelajaran Ilmu Pengetahuan Alam SMP kelas VIII.",
        copies: ["JHB-SMP-0002-01", "JHB-SMP-0002-02", "JHB-SMP-0002-03"],
      },
      {
        isbn: "978-602-427-918-9",
        title: "Matematika untuk SMP/MTs Kelas IX",
        author: "Yosep Dwi Kristanto dkk.",
        publisher: "Pusat Perbukuan Kemendikdasmen",
        publishYear: 2023,
        categoryId: catByCode.get("TEKS")!,
        unit: "SMP",
        gradeLevel: "Kelas 9",
        shelfLocation: "Rak B-3",
        description: "Buku paket Matematika kelas IX SMP Jihadiyah.",
        copies: ["JHB-SMP-0003-01", "JHB-SMP-0003-02"],
      },
      {
        isbn: "978-979-000-112-1",
        title: "Kisah Teladan 25 Nabi dan Rasul",
        author: "Tim Pustaka Madani",
        publisher: "Pustaka Insan Madani",
        publishYear: 2021,
        categoryId: catByCode.get("AGAMA")!,
        unit: "UMUM",
        gradeLevel: "Umum",
        shelfLocation: "Rak C-1",
        description: "Bacaan akhlak & keteladanan nabi untuk siswa MIS & SMP.",
        copies: ["JHB-UMM-0001-01", "JHB-UMM-0001-02"],
      },
      {
        isbn: "978-979-000-220-3",
        title: "Kamus Lengkap Bahasa Arab – Indonesia",
        author: "Prof. Dr. H. Mahmud Yunus",
        publisher: "Mahmud Yunus Wa Dzurriyyah",
        publishYear: 2020,
        categoryId: catByCode.get("REFERENSI")!,
        unit: "UMUM",
        gradeLevel: "Umum",
        shelfLocation: "Rak R-1",
        description: "Kamus referensi bahasa Arab untuk siswa dan guru.",
        copies: ["JHB-UMM-0002-01", "JHB-UMM-0002-02"],
      },
    ];

    for (const item of bookSeeds) {
      const { copies, ...bookData } = item;
      const [insertedBook] = await db.insert(books).values(bookData).returning();
      for (const copyCode of copies) {
        await db.insert(bookCopies).values({
          bookId: insertedBook.id,
          copyCode,
          status: "AVAILABLE",
          condition: "GOOD",
        });
      }
    }
  }

  // 6. Sample Members
  const memberSeeds = [
    {
      memberCode: "MIS-2026-0001",
      identifier: "0151234001",
      fullName: "Aisyah Humaira",
      memberType: "SISWA_MIS",
      unit: "MIS",
      classOrRole: "4A",
      phoneWa: "6281271001001",
      status: "ACTIVE",
    },
    {
      memberCode: "MIS-2026-0002",
      identifier: "0151234002",
      fullName: "Muhammad Al-Fatih",
      memberType: "SISWA_MIS",
      unit: "MIS",
      classOrRole: "5B",
      phoneWa: "6281271001002",
      status: "ACTIVE",
    },
    {
      memberCode: "MIS-2026-0003",
      identifier: "0151234003",
      fullName: "Zahra Salsabila",
      memberType: "SISWA_MIS",
      unit: "MIS",
      classOrRole: "6A",
      phoneWa: "",
      status: "ACTIVE",
    },
    {
      memberCode: "SMP-2026-0001",
      identifier: "0119876001",
      fullName: "Ahmad Fauzan",
      memberType: "SISWA_SMP",
      unit: "SMP",
      classOrRole: "8A",
      phoneWa: "6281373002001",
      status: "ACTIVE",
    },
    {
      memberCode: "SMP-2026-0002",
      identifier: "0119876002",
      fullName: "Nadia Putri Rahma",
      memberType: "SISWA_SMP",
      unit: "SMP",
      classOrRole: "7B",
      phoneWa: "6281373002002",
      status: "ACTIVE",
    },
    {
      memberCode: "SMP-2026-0003",
      identifier: "0119876003",
      fullName: "Rizky Pratama",
      memberType: "SISWA_SMP",
      unit: "SMP",
      classOrRole: "9A",
      phoneWa: "",
      status: "ACTIVE",
    },
    {
      memberCode: "GRU-2026-0001",
      identifier: "198503122010",
      fullName: "Ustadzah Siti Aminah, S.Pd.I",
      memberType: "GURU",
      unit: "MIS",
      classOrRole: "Guru Kelas IV",
      phoneWa: "6281178003001",
      status: "ACTIVE",
    },
    {
      memberCode: "GRU-2026-0002",
      identifier: "198907192014",
      fullName: "Bapak Hendra Wijaya, S.Pd",
      memberType: "GURU",
      unit: "SMP",
      classOrRole: "Guru IPA SMP",
      phoneWa: "6281178003002",
      status: "ACTIVE",
    },
  ];

  for (const m of memberSeeds) {
    await db.insert(members).values(m).onConflictDoNothing();
  }

  // 7. Sample Active Loans (1 on-time, 1 overdue 3 days for testing hybrid fine return)
  const existingLoans = await db.select().from(loans);
  if (existingLoans.length === 0) {
    const [smpMember] = await db
      .select()
      .from(members)
      .where(eq(members.memberCode, "SMP-2026-0001"));
    const [misMember] = await db
      .select()
      .from(members)
      .where(eq(members.memberCode, "MIS-2026-0001"));
    const [smpCopy] = await db
      .select()
      .from(bookCopies)
      .where(eq(bookCopies.copyCode, "JHB-SMP-0002-01"));
    const [misCopy] = await db
      .select()
      .from(bookCopies)
      .where(eq(bookCopies.copyCode, "JHB-MIS-0001-03"));

    if (smpMember && smpCopy) {
      const tenDaysAgo = new Date(Date.now() - 10 * 86400000);
      const threeDaysAgo = new Date(Date.now() - 3 * 86400000);
      const [loan1] = await db
        .insert(loans)
        .values({
          loanCode: "TRX-SAMPLE-0001",
          memberId: smpMember.id,
          processedBy: adminId,
          borrowedAt: tenDaysAgo,
          notes: "Contoh transaksi terlambat untuk uji input denda hibrida",
        })
        .returning();

      await db.insert(loanItems).values({
        loanId: loan1.id,
        bookCopyId: smpCopy.id,
        dueDate: threeDaysAgo,
        finePerDaySnapshot: 1000,
        status: "BORROWED",
      });
      await db
        .update(bookCopies)
        .set({ status: "BORROWED" })
        .where(eq(bookCopies.id, smpCopy.id));
    }

    if (misMember && misCopy) {
      const twoDaysAgo = new Date(Date.now() - 2 * 86400000);
      const fiveDaysLater = new Date(Date.now() + 5 * 86400000);
      const [loan2] = await db
        .insert(loans)
        .values({
          loanCode: "TRX-SAMPLE-0002",
          memberId: misMember.id,
          processedBy: adminId,
          borrowedAt: twoDaysAgo,
          notes: "Contoh transaksi aktif tepat waktu",
        })
        .returning();

      await db.insert(loanItems).values({
        loanId: loan2.id,
        bookCopyId: misCopy.id,
        dueDate: fiveDaysLater,
        finePerDaySnapshot: 500,
        status: "BORROWED",
      });
      await db
        .update(bookCopies)
        .set({ status: "BORROWED" })
        .where(eq(bookCopies.id, misCopy.id));
    }
  }

  // 8. Sample Curated Digital Books (Kemenag Madrasah & SIBI highlights)
  const existingDigital = await db.select().from(digitalBooks);
  if (existingDigital.length === 0) {
    await db.insert(digitalBooks).values([
      {
        title: "Fikih MI Kelas V (Kurikulum Madrasah)",
        author: "Direktorat KSKK Madrasah",
        publisher: "Kementerian Agama RI",
        source: "KEMENAG",
        curriculumCategory: "MADRASAH",
        format: "PDF",
        unit: "MIS",
        gradeLevel: "Kelas 5",
        subject: "Fikih",
        externalUrl: "https://madrasah.kemenag.go.id/buku/",
        clickCount: 14,
      },
      {
        title: "Akidah Akhlak MI Kelas IV (Kurikulum Madrasah)",
        author: "Direktorat KSKK Madrasah",
        publisher: "Kementerian Agama RI",
        source: "KEMENAG",
        curriculumCategory: "MADRASAH",
        format: "PDF",
        unit: "MIS",
        gradeLevel: "Kelas 4",
        subject: "Akidah Akhlak",
        externalUrl: "https://madrasah.kemenag.go.id/buku/",
        clickCount: 9,
      },
      {
        title: "Matematika untuk SD/MI Kelas II",
        author: "Dara Retno Wulan, Rasfaniwaty",
        publisher: "Pusat Perbukuan Kemendikdasmen",
        source: "SIBI",
        curriculumCategory: "KURIKULUM_MERDEKA",
        format: "PDF",
        unit: "MIS",
        gradeLevel: "Kelas 2",
        subject: "Matematika",
        externalUrl: "https://buku.kemendikdasmen.go.id/katalog/matematika-untuk-sdmi-kelas-ii",
        clickCount: 28,
      },
      {
        title: "Ilmu Pengetahuan Alam untuk SMP Kelas VIII",
        author: "Okky Fajar Tri Maryana dkk.",
        publisher: "Pusat Perbukuan Kemendikdasmen",
        source: "SIBI",
        curriculumCategory: "KURIKULUM_MERDEKA",
        format: "PDF",
        unit: "SMP",
        gradeLevel: "Kelas 8",
        subject: "IPA",
        externalUrl: "https://buku.kemendikdasmen.go.id/katalog/ilmu-pengetahuan-alam-untuk-smp-kelas-viii",
        clickCount: 31,
      },
    ]);
  }

  console.log("Seed selesai! Admin login: admin / jihadiyah2026");
  await pool.end();
}

seed().catch((err) => {
  console.error("Seed gagal:", err);
  process.exit(1);
});
