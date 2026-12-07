import { NextRequest, NextResponse } from "next/server";
import { fetchSibiDetail } from "@/lib/sibi";

export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json({ error: "Parameter id wajib diisi." }, { status: 400 });
  }
  const detail = await fetchSibiDetail(id);
  if (!detail) {
    return NextResponse.json({ error: "Detail buku SIBI tidak ditemukan." }, { status: 404 });
  }
  return NextResponse.json({ detail });
}
