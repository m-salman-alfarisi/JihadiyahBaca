import { asc, eq } from "drizzle-orm";
import { bookCopies, books, db, members } from "@/db";
import { CetakHubClient } from "@/components/admin/CetakHubClient";

export const dynamic = "force-dynamic";

export default async function AdminCetakIndexPage() {
  const memberRows = await db
    .select({
      id: members.id,
      memberCode: members.memberCode,
      fullName: members.fullName,
      unit: members.unit,
      classOrRole: members.classOrRole,
      identifier: members.identifier,
    })
    .from(members)
    .where(eq(members.status, "ACTIVE"))
    .orderBy(asc(members.unit), asc(members.fullName));

  const copyRows = await db
    .select({
      id: bookCopies.id,
      copyCode: bookCopies.copyCode,
      bookTitle: books.title,
      unit: books.unit,
      shelfLocation: books.shelfLocation,
    })
    .from(bookCopies)
    .innerJoin(books, eq(bookCopies.bookId, books.id))
    .orderBy(asc(bookCopies.copyCode));

  return <CetakHubClient membersList={memberRows} copiesList={copyRows} />;
}
