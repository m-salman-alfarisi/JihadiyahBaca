import { sql } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const admins = pgTable("admins", {
  id: uuid("id").defaultRandom().primaryKey(),
  username: text("username").notNull().unique(),
  fullName: text("full_name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("LIBRARIAN"), // 'SUPER_ADMIN' | 'LIBRARIAN'
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const adminSessions = pgTable(
  "admin_sessions",
  {
    tokenHash: text("token_hash").primaryKey(),
    adminId: uuid("admin_id")
      .notNull()
      .references(() => admins.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("admin_sessions_admin_idx").on(t.adminId)]
);

export const librarySettings = pgTable("library_settings", {
  id: text("id").primaryKey().default("default"),
  appName: text("app_name").notNull().default("JihadiyahBaca"),
  foundationName: text("foundation_name").notNull().default("Yayasan Jihadiyah Palembang"),
  misName: text("mis_name").notNull().default("MIS Jihadiyah Palembang"),
  misNpsn: text("mis_npsn").notNull().default("60705163"),
  smpName: text("smp_name").notNull().default("SMP Jihadiyah Palembang"),
  smpNpsn: text("smp_npsn").notNull().default("10609521"),
  address: text("address")
    .notNull()
    .default(
      "Jl. Sultan Agung No. 228, RT 09 / RW 03, Kel. 1 Ilir, Kec. Ilir Timur II, Kota Palembang, Sumatera Selatan 30117"
    ),
  headLibrarianName: text("head_librarian_name").notNull().default("Kepala Perpustakaan Jihadiyah"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const borrowingRules = pgTable("borrowing_rules", {
  memberType: text("member_type").primaryKey(), // 'SISWA_MIS' | 'SISWA_SMP' | 'GURU'
  maxBooks: integer("max_books").notNull().default(2),
  loanDurationDays: integer("loan_duration_days").notNull().default(7),
  maxRenewals: integer("max_renewals").notNull().default(1),
  renewalDays: integer("renewal_days").notNull().default(3),
  finePerDay: integer("fine_per_day").notNull().default(500),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const members = pgTable(
  "members",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    memberCode: text("member_code").notNull().unique(),
    identifier: text("identifier").notNull().default(""), // NISN / NIS / NIP
    fullName: text("full_name").notNull(),
    memberType: text("member_type")
      .notNull()
      .references(() => borrowingRules.memberType),
    unit: text("unit").notNull().default("MIS"), // 'MIS' | 'SMP' | 'UMUM'
    classOrRole: text("class_or_role").notNull().default(""),
    phoneWa: text("phone_wa").notNull().default(""),
    status: text("status").notNull().default("ACTIVE"), // 'ACTIVE' | 'INACTIVE' | 'GRADUATED'
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("members_unit_idx").on(t.unit),
    index("members_name_idx").on(t.fullName),
  ]
);

export const categories = pgTable("categories", {
  id: uuid("id").defaultRandom().primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  colorHex: text("color_hex").notNull().default("#146c43"),
});

export const books = pgTable(
  "books",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    isbn: text("isbn").notNull().default(""),
    title: text("title").notNull(),
    author: text("author").notNull().default("-"),
    publisher: text("publisher").notNull().default("-"),
    publishYear: integer("publish_year"),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id),
    unit: text("unit").notNull().default("MIS"), // 'MIS' | 'SMP' | 'UMUM'
    gradeLevel: text("grade_level").notNull().default("Umum"),
    shelfLocation: text("shelf_location").notNull().default("Rak A-1"),
    coverUrl: text("cover_url").notNull().default(""),
    description: text("description").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("books_unit_idx").on(t.unit),
    index("books_title_idx").on(t.title),
  ]
);

export const bookCopies = pgTable(
  "book_copies",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    bookId: uuid("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    copyCode: text("copy_code").notNull().unique(),
    status: text("status").notNull().default("AVAILABLE"), // 'AVAILABLE' | 'BORROWED' | 'DAMAGED' | 'LOST'
    condition: text("condition").notNull().default("GOOD"), // 'GOOD' | 'FAIR' | 'POOR'
    acquiredAt: date("acquired_at").defaultNow(),
    notes: text("notes").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("book_copies_book_idx").on(t.bookId),
    index("book_copies_status_idx").on(t.status),
  ]
);

export const loans = pgTable(
  "loans",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    loanCode: text("loan_code").notNull().unique(),
    memberId: uuid("member_id")
      .notNull()
      .references(() => members.id),
    processedBy: uuid("processed_by")
      .notNull()
      .references(() => admins.id),
    borrowedAt: timestamp("borrowed_at", { withTimezone: true }).defaultNow().notNull(),
    notes: text("notes").notNull().default(""),
  },
  (t) => [index("loans_member_idx").on(t.memberId)]
);

export const loanItems = pgTable(
  "loan_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    loanId: uuid("loan_id")
      .notNull()
      .references(() => loans.id, { onDelete: "cascade" }),
    bookCopyId: uuid("book_copy_id")
      .notNull()
      .references(() => bookCopies.id),
    dueDate: timestamp("due_date", { withTimezone: true }).notNull(),
    returnedAt: timestamp("returned_at", { withTimezone: true }),
    renewalCount: integer("renewal_count").notNull().default(0),
    finePerDaySnapshot: integer("fine_per_day_snapshot").notNull().default(500),
    status: text("status").notNull().default("BORROWED"), // 'BORROWED' | 'RETURNED' | 'LOST'
    returnCondition: text("return_condition"), // 'GOOD' | 'DAMAGED' | 'LOST' | null
  },
  (t) => [
    index("loan_items_loan_idx").on(t.loanId),
    index("loan_items_copy_idx").on(t.bookCopyId),
    index("loan_items_status_idx").on(t.status),
    uniqueIndex("loan_items_active_copy_uniq")
      .on(t.bookCopyId)
      .where(sql`${t.status} = 'BORROWED'`),
  ]
);

export const fines = pgTable(
  "fines",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    loanItemId: uuid("loan_item_id")
      .notNull()
      .references(() => loanItems.id),
    memberId: uuid("member_id")
      .notNull()
      .references(() => members.id),
    lateDays: integer("late_days").notNull().default(0),
    suggestedAmount: integer("suggested_amount").notNull().default(0),
    amount: integer("amount").notNull().default(0), // Final amount input/confirmed by librarian
    status: text("status").notNull().default("UNPAID"), // 'UNPAID' | 'PAID' | 'WAIVED'
    notes: text("notes").notNull().default(""),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    handledBy: uuid("handled_by")
      .notNull()
      .references(() => admins.id),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("fines_member_idx").on(t.memberId),
    index("fines_status_idx").on(t.status),
  ]
);

export const digitalBooks = pgTable(
  "digital_books",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: text("title").notNull(),
    author: text("author").notNull().default("-"),
    publisher: text("publisher").notNull().default("Kemendikdasmen / Kemenag"),
    source: text("source").notNull().default("SIBI"), // 'SIBI' | 'KEMENAG' | 'BUDI' | 'LAINNYA'
    curriculumCategory: text("curriculum_category").notNull().default("KURIKULUM_MERDEKA"),
    format: text("format").notNull().default("PDF"), // 'PDF' | 'AUDIO' | 'INTERAKTIF'
    unit: text("unit").notNull().default("MIS"), // 'MIS' | 'SMP' | 'UMUM'
    gradeLevel: text("grade_level").notNull().default("Umum"),
    subject: text("subject").notNull().default("Umum"),
    externalUrl: text("external_url").notNull(),
    coverUrl: text("cover_url").notNull().default(""),
    clickCount: integer("click_count").notNull().default(0),
    isPublished: boolean("is_published").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("digital_books_unit_idx").on(t.unit)]
);

export const digitalAccessLogs = pgTable(
  "digital_access_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    digitalBookId: uuid("digital_book_id").references(() => digitalBooks.id, {
      onDelete: "set null",
    }),
    sibiExternalId: text("sibi_external_id"),
    bookTitle: text("book_title").notNull(),
    source: text("source").notNull().default("SIBI"),
    unitContext: text("unit_context").notNull().default("ALL"),
    accessedAt: timestamp("accessed_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("digital_access_logs_date_idx").on(t.accessedAt)]
);
