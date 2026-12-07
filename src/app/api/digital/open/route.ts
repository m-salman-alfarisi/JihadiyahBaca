import { eq, sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { db, digitalAccessLogs, digitalBooks } from "@/db";
import { isSafeExternalUrl } from "@/lib/code-generator";

export async function GET(req: NextRequest) {
  const dbId = req.nextUrl.searchParams.get("id");
  const sibiId = req.nextUrl.searchParams.get("sibiId");
  const titleParam = req.nextUrl.searchParams.get("title") || "Buku Digital Resmi";
  const urlParam = req.nextUrl.searchParams.get("url") || "";
  const sourceParam = req.nextUrl.searchParams.get("source") || "SIBI";
  const unitParam = req.nextUrl.searchParams.get("unit") || "ALL";
  const mode = req.nextUrl.searchParams.get("mode") || "redirect";

  let targetUrl = urlParam;
  let bookTitle = titleParam;
  let source = sourceParam;

  if (dbId) {
    const [found] = await db
      .select()
      .from(digitalBooks)
      .where(eq(digitalBooks.id, dbId))
      .limit(1);

    if (!found || !found.isPublished) {
      return NextResponse.json({ error: "Buku digital tidak ditemukan." }, { status: 404 });
    }

    targetUrl = found.externalUrl;
    bookTitle = found.title;
    source = found.source;

    await db
      .update(digitalBooks)
      .set({ clickCount: sql`${digitalBooks.clickCount} + 1` })
      .where(eq(digitalBooks.id, found.id));

    await db.insert(digitalAccessLogs).values({
      digitalBookId: found.id,
      bookTitle,
      source,
      unitContext: unitParam,
    });
  } else {
    if (!isSafeExternalUrl(targetUrl)) {
      return NextResponse.json({ error: "URL tujuan tidak valid." }, { status: 400 });
    }
    await db.insert(digitalAccessLogs).values({
      sibiExternalId: sibiId || null,
      bookTitle: bookTitle.slice(0, 250),
      source,
      unitContext: unitParam,
    });
  }

  if (!isSafeExternalUrl(targetUrl)) {
    return NextResponse.json({ error: "URL tujuan tidak aman." }, { status: 400 });
  }

  if (mode === "json") {
    return NextResponse.json({ url: targetUrl });
  }
  return NextResponse.redirect(targetUrl, 302);
}
