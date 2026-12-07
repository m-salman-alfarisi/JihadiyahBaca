import { RawSibiBook, SIBI_FALLBACK_BOOKS } from "./sibi-fallback";

export const SIBI_API_BASE = "https://api.buku.cloudapp.web.id";
export const SIBI_WEB_BASE = "https://buku.kemendikdasmen.go.id/katalog/";

export type SibiUnit = "MIS" | "SMP" | "LITERASI";

export interface SibiBook {
  id: string;
  judul: string;
  image: string;
  tipe_file: string;
  jenis_buku: string;
  kurikulumLabel: string;
  jenjang: string;
  unit: SibiUnit;
  kelas: string;
  peruntukan: "siswa" | "guru";
  mapel: string;
  slug: string;
  attachment: string;
  writer: string;
  publisher: string;
  published_year: string;
  isbn: string;
  description: string;
  sibiUrl: string;
}

export interface SibiDetail {
  id: string;
  title: string;
  slug: string;
  sibiUrl: string;
  image: string;
  attachment: string;
  description: string;
  publishedYear: string;
  classNum: string;
  level: string;
  writer: string;
  publisher: string;
  isbn: string;
  edition: string;
  type: string;
  hetZona2: number | null;
  totalRead: number;
  totalDownload: number;
}

const ROMAN_TO_NUM: Record<string, string> = {
  IX: "9",
  VIII: "8",
  VII: "7",
  VI: "6",
  V: "5",
  IV: "4",
  III: "3",
  II: "2",
  I: "1",
};

const KURIKULUM_MAP: Record<string, string> = {
  kurmer: "Kurikulum Merdeka",
  k13: "Kurikulum 2013",
  nonteks: "Buku Nonteks",
  kemenag: "Madrasah Kemenag",
};

export function mapUnit(jenjangRaw?: string | null): SibiUnit | null {
  const norm = String(jenjangRaw || "").trim().toUpperCase();
  if (norm === "SD/MI" || norm === "SD") return "MIS";
  if (norm === "SMP/MTS" || norm === "SMP") return "SMP";
  if (["A", "B1", "B2", "B3", "C", "D", "D1"].includes(norm)) return "LITERASI";
  return null;
}

export function parseKelas(judul: string, unit: SibiUnit, jenjangRaw?: string): string {
  if (unit === "LITERASI") {
    const code = String(jenjangRaw || "").trim().toUpperCase();
    return code === "D1" ? "D" : code;
  }
  const text = String(judul || "");
  let match = text.match(/\b(?:kelas|kls)\s*(IX|VIII|VII|VI|IV|V|III|II|I|9|8|7|6|5|4|3|2|1)\b/i);
  if (!match) {
    match = text.match(/\b(?:SD\/MI|SMP\/MTs|SD|SMP)\s+(IX|VIII|VII|VI|IV|V|III|II|I|9|8|7|6|5|4|3|2|1)\b/i);
  }
  if (!match) return "";
  const token = match[1].toUpperCase();
  return ROMAN_TO_NUM[token] || token;
}

export function parsePeruntukan(judul: string, explicit?: string): "siswa" | "guru" {
  if (explicit === "guru" || explicit === "siswa") return explicit;
  if (/panduan\s+guru|buku\s+guru|\bbg\b/i.test(String(judul || ""))) return "guru";
  return "siswa";
}

export function parseMapel(judul: string, jenisBuku: string, explicitMapel?: string): string {
  if (explicitMapel) return explicitMapel;
  if (jenisBuku === "nonteks") return "Literasi & Pengayaan";
  const t = String(judul || "").toLowerCase();
  if (/\bmatematika\b/.test(t)) return "Matematika";
  if (/bahasa\s+indonesia/.test(t)) return "Bahasa Indonesia";
  if (/bahasa\s+inggris|english\s+for\s+nusantara|my\s+next\s+words/.test(t)) return "Bahasa Inggris";
  if (/ilmu\s+pengetahuan\s+alam\s+dan\s+sosial|\bipas\b/.test(t)) return "IPAS";
  if (/ilmu\s+pengetahuan\s+alam|\bipa\b/.test(t)) return "IPA";
  if (/ilmu\s+pengetahuan\s+sosial|\bips\b/.test(t)) return "IPS";
  if (/pendidikan\s+agama\s+islam|\bpai\b|budi\s+pekerti/.test(t)) return "PAI & Budi Pekerti";
  if (/pendidikan\s+pancasila|\bppkn\b/.test(t)) return "Pendidikan Pancasila";
  if (/jasmani|\bpjok\b|olahraga/.test(t)) return "PJOK";
  if (/\binformatika\b|\bkoding\b|kecerdasan\s+artifisial/.test(t)) return "Informatika & Koding";
  if (/seni\s+(rupa|musik|tari|teater|budaya)/.test(t)) return "Seni Budaya";
  if (/\bprakarya\b/.test(t)) return "Prakarya";
  if (/\btematik\b|\btema\s+\d+/.test(t)) return "Tematik K-13";
  return "Mata Pelajaran Lainnya";
}

export function normalizeSibiBook(raw: RawSibiBook): SibiBook | null {
  if (!raw || !raw.id || !raw.judul) return null;
  const jenjangNorm = String(raw.jenjang || "").trim();
  const unit = (raw.unit ? String(raw.unit).toUpperCase() : mapUnit(jenjangNorm)) as SibiUnit | null;
  if (!unit || !["MIS", "SMP", "LITERASI"].includes(unit)) return null;

  const jenis = String(raw.jenis_buku || "kurmer").toLowerCase();
  const kelas = raw.kelas ? String(raw.kelas) : parseKelas(raw.judul, unit, jenjangNorm);
  const peruntukan = parsePeruntukan(raw.judul, raw.peruntukan);
  const mapel = parseMapel(raw.judul, jenis, raw.mapel);
  const slug = raw.slug ? String(raw.slug) : "";
  const sibiUrl = slug
    ? `${SIBI_WEB_BASE}${encodeURIComponent(slug)}`
    : `${SIBI_WEB_BASE.replace(/\/$/, "")}?cari=${encodeURIComponent(raw.judul)}`;

  return {
    id: String(raw.id),
    judul: String(raw.judul).trim(),
    image: String(raw.image || "").trim(),
    tipe_file: String(raw.tipe_file || "pdf").toLowerCase(),
    jenis_buku: jenis,
    kurikulumLabel: KURIKULUM_MAP[jenis] || "Kurikulum Merdeka",
    jenjang: jenjangNorm || (unit === "MIS" ? "SD/MI" : unit === "SMP" ? "SMP/MTs" : kelas),
    unit,
    kelas,
    peruntukan,
    mapel,
    slug,
    attachment: String(raw.attachment || "").trim(),
    writer: String(raw.writer || "").trim(),
    publisher: String(raw.publisher || "Pusat Perbukuan Kemendikdasmen").trim(),
    published_year: String(raw.published_year || "").trim(),
    isbn: String(raw.isbn || "").trim(),
    description: String(raw.description || "").trim(),
    sibiUrl,
  };
}

export function computeSibiCounts(books: SibiBook[]) {
  const counts = { total: 0, MIS: 0, SMP: 0, LITERASI: 0, kurmer: 0, k13: 0, nonteks: 0 };
  for (const b of books) {
    counts.total++;
    counts[b.unit]++;
    if (b.jenis_buku === "kurmer") counts.kurmer++;
    else if (b.jenis_buku === "k13") counts.k13++;
    else if (b.jenis_buku === "nonteks") counts.nonteks++;
  }
  return counts;
}

export async function fetchSibiCatalog(): Promise<{
  books: SibiBook[];
  source: "live" | "fallback";
  counts: ReturnType<typeof computeSibiCounts>;
}> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`${SIBI_API_BASE}/katalog/books`, {
      signal: controller.signal,
      next: { revalidate: 21600 },
    });
    clearTimeout(timer);

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as RawSibiBook[];
    if (!Array.isArray(data)) throw new Error("Invalid SIBI response");

    const books = data.map(normalizeSibiBook).filter((b): b is SibiBook => b !== null);
    if (books.length === 0) throw new Error("Empty SIBI catalog");

    return { books, source: "live", counts: computeSibiCounts(books) };
  } catch {
    const fallback = SIBI_FALLBACK_BOOKS.map(normalizeSibiBook).filter(
      (b): b is SibiBook => b !== null
    );
    return { books: fallback, source: "fallback", counts: computeSibiCounts(fallback) };
  }
}

export async function fetchSibiDetail(id: string): Promise<SibiDetail | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`${SIBI_API_BASE}/api/catalogue/getDetails?id=${encodeURIComponent(id)}`, {
      signal: controller.signal,
      next: { revalidate: 21600 },
    });
    clearTimeout(timer);

    if (!res.ok) return null;
    const json = (await res.json()) as { results?: Record<string, unknown> };
    const raw = json?.results;
    if (!raw) return null;

    const slug = String(raw.slug || "");
    const hetArr = Array.isArray(raw.het) ? (raw.het as Array<{ zone?: string; price?: number }>) : [];
    const zona2 = hetArr.find((h) => String(h.zone) === "2")?.price ?? hetArr[0]?.price ?? null;
    const yearRaw = String(raw.published_year || "").trim();
    const yearMatch = yearRaw.startsWith("0000") ? null : yearRaw.match(/^(\d{4})/);

    return {
      id: String(raw.id || id),
      title: String(raw.title || "").trim(),
      slug,
      sibiUrl: slug ? `${SIBI_WEB_BASE}${encodeURIComponent(slug)}` : SIBI_WEB_BASE,
      image: String(raw.image || "").trim(),
      attachment: String(raw.attachment || "").trim(),
      description: String(raw.description || "").trim(),
      publishedYear: yearMatch ? yearMatch[1] : "-",
      classNum: String(raw.class || "").trim(),
      level: String(raw.level || "").trim(),
      writer: String(raw.writer || "-").trim() || "-",
      publisher: String(raw.publisher || "Pusat Perbukuan").trim() || "Pusat Perbukuan",
      isbn: String(raw.isbn || "-").trim() || "-",
      edition: String(raw.edition || "").trim(),
      type: String(raw.type || "pdf").toLowerCase(),
      hetZona2: zona2 ? Number(zona2) : null,
      totalRead: Number(raw.total_read) || 0,
      totalDownload: Number(raw.total_download) || 0,
    };
  } catch {
    return null;
  }
}
