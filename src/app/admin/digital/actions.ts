"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, digitalBooks } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { isSafeExternalUrl } from "@/lib/code-generator";

export async function createDigitalBookAction(input: {
  title: string;
  author?: string;
  publisher?: string;
  source: string;
  curriculumCategory: string;
  format: string;
  unit: string;
  gradeLevel: string;
  subject: string;
  externalUrl: string;
}) {
  await requireAdmin();
  if (!input.title.trim()) return { error: "Judul bacaan digital wajib diisi." };
  if (!isSafeExternalUrl(input.externalUrl)) {
    return { error: "URL harus diawali https:// atau http:// yang valid." };
  }

  await db.insert(digitalBooks).values({
    title: input.title.trim(),
    author: (input.author || "-").trim(),
    publisher: (input.publisher || "Kemendikdasmen / Kemenag").trim(),
    source: input.source,
    curriculumCategory: input.curriculumCategory,
    format: input.format,
    unit: input.unit,
    gradeLevel: input.gradeLevel.trim() || "Umum",
    subject: input.subject.trim() || "Umum",
    externalUrl: input.externalUrl.trim(),
    isPublished: true,
  });

  revalidatePath("/");
  revalidatePath("/admin/digital");
  return { ok: true };
}

export async function deleteDigitalBookAction(id: string) {
  await requireAdmin();
  await db.delete(digitalBooks).where(eq(digitalBooks.id, id));
  revalidatePath("/");
  revalidatePath("/admin/digital");
  return { ok: true };
}
