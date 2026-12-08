import { eq, sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { db, digitalAccessLogs, digitalBooks } from "@/db";
import {
  isAllowedDigitalRedirectUrl,
  isSafeExternalUrl,
  isUuid,
} from "@/lib/code-generator";

const ALLOWED_UNITS = new Set(["ALL", "MIS", "SMP", "UMUM", "LITERASI"]);
const LOG_WINDOW_MS = 60_000;
const LOG_MAX_PER_WINDOW = 30;
const ipLogBuckets = new Map<string, { count: number; resetAt: number }>();

function canRecordAccessLog(ip: string): boolean {
  const now = Date.now();
  const bucket = ipLogBuckets.get(ip);
  if (!bucket || now >= bucket.resetAt) {
    if (ipLogBuckets.size > 1000) {
      ipLogBuckets.clear();
    }
    ipLogBuckets.set(ip, { count: 1, resetAt: now + LOG_WINDOW_MS });
    return true;
  }
  if (bucket.count >= LOG_MAX_PER_WINDOW) {
    return false;
  }
  bucket.count += 1;
  return true;
}

export async function GET(req: NextRequest) {
  const dbId = req.nextUrl.searchParams.get("id")?.trim() || null;
  const sibiId = req.nextUrl.searchParams.get("sibiId")?.trim() || null;
  const titleParam = (req.nextUrl.searchParams.get("title") || "Buku Digital Resmi").trim();
  const urlParam = (req.nextUrl.searchParams.get("url") || "").trim();
  const sourceParam = (req.nextUrl.searchParams.get("source") || "SIBI").trim().slice(0, 40);
  const rawUnit = (req.nextUrl.searchParams.get("unit") || "ALL").trim().toUpperCase();
  const unitParam = ALLOWED_UNITS.has(rawUnit) ? rawUnit : "ALL";
  const mode = req.nextUrl.searchParams.get("mode") || "redirect";

  const clientIp =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";
  const allowLog = canRecordAccessLog(clientIp);

  let targetUrl = urlParam;
  let bookTitle = titleParam;
  let source = sourceParam;

  if (dbId) {
    if (!isUuid(dbId)) {
      return NextResponse.json({ error: "Format ID buku digital tidak valid." }, { status: 400 });
    }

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

    if (!isSafeExternalUrl(targetUrl)) {
      return NextResponse.json({ error: "URL tujuan tidak aman." }, { status: 400 });
    }

    if (allowLog) {
      await db
        .update(digitalBooks)
        .set({ clickCount: sql`${digitalBooks.clickCount} + 1` })
        .where(eq(digitalBooks.id, found.id));

      await db.insert(digitalAccessLogs).values({
        digitalBookId: found.id,
        bookTitle: bookTitle.slice(0, 250),
        source: source.slice(0, 40),
        unitContext: unitParam,
      });
    }
  } else {
    if (!isAllowedDigitalRedirectUrl(targetUrl)) {
      return NextResponse.json(
        { error: "URL tujuan tidak termasuk domain resmi SIBI/Kemenag yang diizinkan." },
        { status: 400 }
      );
    }
    if (allowLog) {
      await db.insert(digitalAccessLogs).values({
        sibiExternalId: sibiId ? sibiId.slice(0, 64) : null,
        bookTitle: bookTitle.slice(0, 250),
        source: source.slice(0, 40),
        unitContext: unitParam,
      });
    }
  }

  if (mode === "json") {
    return NextResponse.json({ url: targetUrl });
  }
  return NextResponse.redirect(targetUrl, 302);
}
