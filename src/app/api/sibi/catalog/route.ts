import { NextResponse } from "next/server";
import { fetchSibiCatalog } from "@/lib/sibi";

export async function GET() {
  const result = await fetchSibiCatalog();
  return NextResponse.json(result);
}
