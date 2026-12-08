"use client";

import {
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Grid,
  Image as ImageIcon,
  List,
  Lock,
  MapPin,
  QrCode,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ThemeToggle } from "@/components/ThemeToggle";
import type { SibiBook, SibiDetail } from "@/lib/sibi";

export interface OpacPhysicalCopy {
  id: string;
  copyCode: string;
  status: string;
  condition: string;
  notes: string;
}

export interface OpacPhysicalBook {
  id: string;
  isbn: string;
  title: string;
  author: string;
  publisher: string;
  publishYear: number | null;
  categoryName: string;
  categoryColor: string;
  unit: string;
  gradeLevel: string;
  shelfLocation: string;
  coverUrl?: string;
  description: string;
  copies: OpacPhysicalCopy[];
}

export interface OpacCuratedDigitalBook {
  id: string;
  title: string;
  author: string;
  publisher: string;
  source: string;
  curriculumCategory: string;
  format: string;
  unit: string;
  gradeLevel: string;
  subject: string;
  externalUrl: string;
  clickCount: number;
}

export interface OpacSettings {
  appName: string;
  foundationName: string;
  misName: string;
  misNpsn: string;
  smpName: string;
  smpNpsn: string;
  address: string;
}

interface OpacCatalogProps {
  settings: OpacSettings;
  physicalBooks: OpacPhysicalBook[];
  curatedDigital: OpacCuratedDigitalBook[];
  initialSibi: {
    books: SibiBook[];
    source: "live" | "fallback";
  };
}

type OpacTab = "ALL" | "MIS" | "SMP" | "UMUM" | "DIGITAL";

interface GalleryItem {
  src: string;
  title: string;
  tag: string;
  caption: string;
  featured?: boolean;
}

const SCHOOL_GALLERY: GalleryItem[] = [
  {
    src: "/images/kampus-upacara.jpg",
    title: "Lingkungan Sekolah MIS & SMP Jihadiyah Palembang",
    tag: "Kampus Jihadiyah",
    caption:
      "Siswa-siswi MIS Jihadiyah (SD/MI) dan SMP Jihadiyah (SMP/MTs) dalam kegiatan apel pagi bersama di halaman Yayasan Jihadiyah Palembang.",
    featured: true,
  },
  {
    src: "/images/pengimbasan-literasi.jpg",
    title: "Pengimbasan Penguatan Literasi & Numerasi",
    tag: "Gerakan Literasi",
    caption:
      "Workshop dan pengimbasan program penguatan budaya literasi dan numerasi bagi pendidik di lingkungan Yayasan Jihadiyah.",
  },
  {
    src: "/images/prestasi-numerasi.jpg",
    title: "Prestasi Kompetisi Numerasi Siswa",
    tag: "Prestasi Siswa",
    caption:
      "Para pemenang Perlombaan dan Kompetisi Numerasi SMP Jihadiyah bersama dewan guru pembimbing.",
  },
  {
    src: "/images/dewan-guru.jpg",
    title: "Dewan Guru Yayasan Jihadiyah",
    tag: "Pendidik",
    caption:
      "Jajaran dewan guru dan tenaga kependidikan yang mendukung pembiasaan membaca di sekolah.",
  },
  {
    src: "/images/hari-guru-pgri.jpg",
    title: "Kebersamaan Dewan Guru PGRI",
    tag: "Komunitas Sekolah",
    caption:
      "Semangat kebersamaan guru SMP Jihadiyah Palembang dalam peringatan Hari Guru.",
  },
];

function BookCoverThumb({
  src,
  alt,
  unit,
  label,
}: {
  src?: string;
  alt: string;
  unit: string;
  label?: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const fallbackBg =
    unit === "MIS"
      ? "linear-gradient(145deg, #0b3b24, #198754)"
      : unit === "SMP"
      ? "linear-gradient(145deg, #075985, #0284c7)"
      : "linear-gradient(145deg, #92400e, #d97706)";

  if (src && !failed) {
    return (
      <div
        className="relative h-28 w-20 shrink-0 overflow-hidden rounded-lg border shadow-sm"
        style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface-alt)" }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className="relative flex h-28 w-20 shrink-0 flex-col justify-between overflow-hidden rounded-lg p-2 text-white shadow-sm"
      style={{ background: fallbackBg }}
    >
      <div className="absolute inset-y-0 left-0 w-1.5 bg-black/20" />
      <span className="pl-1 text-[10px] font-extrabold uppercase tracking-wider text-[#fde68a]">
        {unit}
      </span>
      <BookOpen className="mx-auto h-6 w-6 opacity-80" />
      <span className="truncate pl-1 text-[10px] font-semibold opacity-90">
        {label || "Pustaka"}
      </span>
    </div>
  );
}

export function OpacCatalog({
  settings,
  physicalBooks,
  curatedDigital,
  initialSibi,
}: OpacCatalogProps) {
  const [activeTab, setActiveTab] = useState<OpacTab>("ALL");
  const [query, setQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sortBy, setSortBy] = useState<"title-asc" | "title-desc" | "stock-desc">("title-asc");

  // Physical filters
  const [kelasFilter, setKelasFilter] = useState("");
  const [kategoriFilter, setKategoriFilter] = useState("");
  const [availFilter, setAvailFilter] = useState<"ALL" | "AVAILABLE">("ALL");

  // Digital SIBI state & filters
  const [sibiBooks, setSibiBooks] = useState<SibiBook[]>(initialSibi.books);
  const [sibiSource, setSibiSource] = useState<"live" | "fallback">(initialSibi.source);
  const [syncing, setSyncing] = useState(false);
  const [digitalUnit, setDigitalUnit] = useState("");
  const [digitalKurikulum, setDigitalKurikulum] = useState("");
  const [digitalFormat, setDigitalFormat] = useState("");
  const [digitalLimit, setDigitalLimit] = useState(24);

  // Modals
  const [selectedPhysical, setSelectedPhysical] = useState<OpacPhysicalBook | null>(null);
  const [selectedSibi, setSelectedSibi] = useState<SibiBook | null>(null);
  const [sibiDetail, setSibiDetail] = useState<SibiDetail | null>(null);
  const [loadingSibiDetail, setLoadingSibiDetail] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState<GalleryItem | null>(null);

  const searchRef = useRef<HTMLInputElement>(null);
  const sibiRequestIdRef = useRef(0);
  const sibiAbortRef = useRef<AbortController | null>(null);

  const anyModalOpen = Boolean(selectedPhysical || selectedSibi || lightboxPhoto);

  useEffect(() => {
    if (!anyModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [anyModalOpen]);

  useEffect(() => {
    return () => {
      sibiAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(tag)) {
        e.preventDefault();
        searchRef.current?.focus();
      }
      if (e.key === "Escape") {
        setSelectedPhysical(null);
        setSelectedSibi(null);
        setLightboxPhoto(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  async function refreshSibi() {
    setSyncing(true);
    try {
      const res = await fetch("/api/sibi/catalog");
      if (res.ok) {
        const data = (await res.json()) as { books: SibiBook[]; source: "live" | "fallback" };
        if (Array.isArray(data.books)) {
          setSibiBooks(data.books);
          setSibiSource(data.source);
        }
      }
    } finally {
      setSyncing(false);
    }
  }

  async function openSibiDetailModal(book: SibiBook) {
    sibiAbortRef.current?.abort();
    const controller = new AbortController();
    sibiAbortRef.current = controller;
    const reqId = ++sibiRequestIdRef.current;

    setSelectedSibi(book);
    setSibiDetail(null);
    setLoadingSibiDetail(true);
    try {
      const res = await fetch(`/api/sibi/detail?id=${encodeURIComponent(book.id)}`, {
        signal: controller.signal,
      });
      if (res.ok && reqId === sibiRequestIdRef.current) {
        const data = (await res.json()) as { detail?: SibiDetail };
        if (data.detail && reqId === sibiRequestIdRef.current) {
          setSibiDetail(data.detail);
        }
      }
    } catch {
      // Ignore abort / transient fetch errors
    } finally {
      if (reqId === sibiRequestIdRef.current) {
        setLoadingSibiDetail(false);
      }
    }
  }

  const counts = useMemo(() => {
    const mis = physicalBooks.filter((b) => b.unit === "MIS").length;
    const smp = physicalBooks.filter((b) => b.unit === "SMP").length;
    const umum = physicalBooks.filter((b) => b.unit === "UMUM").length;
    const availCopies = physicalBooks.reduce(
      (sum, b) => sum + b.copies.filter((c) => c.status === "AVAILABLE").length,
      0
    );
    return {
      all: physicalBooks.length,
      mis,
      smp,
      umum,
      availCopies,
      digitalTotal: curatedDigital.length + sibiBooks.length,
    };
  }, [physicalBooks, curatedDigital.length, sibiBooks.length]);

  const gradeOptions = useMemo(() => {
    const set = new Set(physicalBooks.map((b) => b.gradeLevel).filter(Boolean));
    return Array.from(set).sort();
  }, [physicalBooks]);

  const categoryOptions = useMemo(() => {
    const set = new Set(physicalBooks.map((b) => b.categoryName).filter(Boolean));
    return Array.from(set).sort();
  }, [physicalBooks]);

  const filteredPhysical = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = physicalBooks.filter((b) => {
      if (activeTab !== "ALL" && activeTab !== "DIGITAL" && b.unit !== activeTab) return false;
      if (kelasFilter && b.gradeLevel !== kelasFilter) return false;
      if (kategoriFilter && b.categoryName !== kategoriFilter) return false;
      const avail = b.copies.filter((c) => c.status === "AVAILABLE").length;
      if (availFilter === "AVAILABLE" && avail === 0) return false;
      if (q) {
        const hay = `${b.title} ${b.author} ${b.categoryName} ${b.shelfLocation} ${b.isbn} ${b.gradeLevel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === "title-asc") list.sort((a, b) => a.title.localeCompare(b.title));
    if (sortBy === "title-desc") list.sort((a, b) => b.title.localeCompare(a.title));
    if (sortBy === "stock-desc") {
      list.sort(
        (a, b) =>
          b.copies.filter((c) => c.status === "AVAILABLE").length -
          a.copies.filter((c) => c.status === "AVAILABLE").length
      );
    }
    return list;
  }, [physicalBooks, activeTab, kelasFilter, kategoriFilter, availFilter, query, sortBy]);

  const filteredCuratedDigital = useMemo(() => {
    const q = query.trim().toLowerCase();
    return curatedDigital.filter((d) => {
      if (digitalUnit && d.unit !== digitalUnit) return false;
      if (digitalFormat && d.format.toLowerCase() !== digitalFormat) return false;
      if (digitalKurikulum) {
        const mapKur: Record<string, string> = {
          kurmer: "KURIKULUM_MERDEKA",
          k13: "K13",
          nonteks: "NONTEKS",
          kemenag: "MADRASAH",
        };
        if (d.curriculumCategory !== mapKur[digitalKurikulum]) return false;
      }
      if (q && !`${d.title} ${d.subject} ${d.author} ${d.gradeLevel}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [curatedDigital, digitalUnit, digitalFormat, digitalKurikulum, query]);

  const filteredSibi = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = sibiBooks.filter((b) => {
      if (digitalUnit && b.unit !== digitalUnit) return false;
      if (digitalKurikulum && b.jenis_buku !== digitalKurikulum) return false;
      if (digitalFormat && b.tipe_file !== digitalFormat) return false;
      if (q) {
        const hay = `${b.judul} ${b.mapel} ${b.writer} ${b.kelas} ${b.kurikulumLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (sortBy === "title-asc") list.sort((a, b) => a.judul.localeCompare(b.judul));
    if (sortBy === "title-desc") list.sort((a, b) => b.judul.localeCompare(a.judul));
    return list;
  }, [sibiBooks, digitalUnit, digitalKurikulum, digitalFormat, query, sortBy]);

  const isDigital = activeTab === "DIGITAL";

  function unitBadgeStyle(unit: string) {
    if (unit === "MIS") {
      return {
        backgroundColor: "var(--emerald-50)",
        color: "var(--emerald-700)",
        borderColor: "var(--emerald-100)",
      };
    }
    if (unit === "SMP") {
      return {
        backgroundColor: "var(--sky-100)",
        color: "var(--sky-700)",
        borderColor: "transparent",
      };
    }
    return {
      backgroundColor: "var(--gold-100)",
      color: "var(--gold-600)",
      borderColor: "transparent",
    };
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* STICKY GLASS TOPBAR WITH OFFICIAL LOGO YAYASAN JIHADIYAH */}
      <header className="jb-topbar sticky top-0 z-40">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="jb-logo-badge flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl p-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo-yayasan-jihadiyah.jpg"
                alt="Logo Yayasan Jihadiyah Palembang"
                className="h-full w-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-extrabold leading-tight truncate">
                  {settings.appName}
                </h1>
                <span
                  className="hidden md:inline-block rounded-full px-2 py-0.5 text-[11px] font-bold"
                  style={{
                    backgroundColor: "var(--emerald-50)",
                    color: "var(--emerald-800)",
                  }}
                >
                  Perpustakaan Resmi
                </span>
              </div>
              <p className="text-xs truncate" style={{ color: "var(--text-muted)" }}>
                MIS &amp; SMP Jihadiyah Palembang &bull; Buku Fisik &amp; Bacaan Digital SIBI
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isDigital && (
              <button
                type="button"
                onClick={refreshSibi}
                disabled={syncing}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer transition"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border)",
                }}
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
                <span>{sibiSource === "live" ? "SIBI Terhubung" : "Mode Cadangan"}</span>
              </button>
            )}

            <a
              href="#galeri-sekolah"
              className="hidden lg:inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition hover:opacity-85"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border)",
              }}
            >
              <ImageIcon className="h-3.5 w-3.5" style={{ color: "var(--emerald-700)" }} />
              <span>Galeri Literasi</span>
            </a>

            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:opacity-95"
              style={{ backgroundColor: "var(--emerald-700)" }}
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Portal Pustakawan</span>
            </Link>
            <ThemeToggle />
          </div>
        </div>

        {/* PILL NAV TABS BAR */}
        <div
          className="border-t"
          style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface)" }}
        >
          <div className="mx-auto max-w-7xl px-4">
            <nav
              className="no-scrollbar flex items-center gap-1.5 overflow-x-auto whitespace-nowrap py-2"
              aria-label="Navigasi Koleksi Perpustakaan"
            >
              {(
                [
                  { key: "ALL", label: "Semua Buku Fisik", count: counts.all },
                  { key: "MIS", label: "MIS Jihadiyah (Kelas 1–6)", count: counts.mis },
                  { key: "SMP", label: "SMP Jihadiyah (Kelas 7–9)", count: counts.smp },
                  { key: "UMUM", label: "Umum & Referensi", count: counts.umum },
                  {
                    key: "DIGITAL",
                    label: "Bacaan Digital (SIBI)",
                    count: counts.digitalTotal,
                    isAddon: true,
                  },
                ] as const
              ).map((tab) => {
                const active = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className="inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer"
                    style={
                      active
                        ? { backgroundColor: "var(--emerald-800)", color: "#ffffff" }
                        : { backgroundColor: "transparent", color: "var(--text-secondary)" }
                    }
                  >
                    <span>{tab.label}</span>
                    {"isAddon" in tab && tab.isAddon && (
                      <span
                        className="rounded-full px-2 py-0.5 text-[11px] font-bold"
                        style={{
                          backgroundColor: "var(--gold-100)",
                          color: "var(--gold-600)",
                        }}
                      >
                        Tambahan
                      </span>
                    )}
                    <span
                      className="rounded-full px-2 py-0.5 text-[11px] font-bold"
                      style={
                        active
                          ? { backgroundColor: "rgba(255,255,255,0.22)", color: "#ffffff" }
                          : { backgroundColor: "var(--bg-surface-alt)" }
                      }
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      </header>

      {/* RICH EMERALD HERO BANNER WITH AUTHENTIC LIBRARY BACKDROP PHOTO */}
      <section className="jb-hero py-7 sm:py-10 text-white">
        {/* Atmospheric Library Shelves Photo */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/library-shelves.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20 mix-blend-luminosity"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(120deg, rgba(6,40,24,0.92) 0%, rgba(11,59,36,0.84) 55%, rgba(20,108,67,0.78) 100%)",
          }}
        />

        <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-center gap-7 px-4 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
                style={{
                  background: "rgba(245, 158, 11, 0.22)",
                  border: "1px solid rgba(245, 158, 11, 0.5)",
                  color: "#fde68a",
                }}
              >
                <MapPin className="h-3.5 w-3.5" />
                <span>{settings.foundationName}</span>
              </span>
              {isDigital && (
                <span
                  className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold"
                  style={{
                    background: "rgba(255, 255, 255, 0.14)",
                    border: "1px solid rgba(255, 255, 255, 0.25)",
                  }}
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#fde68a]" />
                  <span>Gratis &amp; Legal Tanpa Login</span>
                </span>
              )}
            </div>

            <h2 className="font-display text-2xl font-bold leading-tight sm:text-4xl">
              {isDigital
                ? "Bacaan Digital Terintegrasi SIBI Kemendikdasmen"
                : "Perpustakaan Buku Fisik JihadiyahBaca"}
            </h2>

            <p className="max-w-2xl text-xs sm:text-sm leading-relaxed" style={{ color: "rgba(236, 253, 245, 0.92)" }}>
              {isDigital
                ? "Menu tambahan berisi ribuan e-book resmi Kurikulum Merdeka, K-13, bacaan literasi SIBI Kemendikdasmen, serta koleksi Kemenag untuk siswa MIS & SMP Jihadiyah."
                : "Cek ketersediaan buku paket, kisah teladan, dan lokasi rak perpustakaan MIS & SMP Jihadiyah secara real-time sebelum meminjam langsung ke meja pustakawan."}
            </p>

            {/* Elevated Search Input */}
            <div className="flex items-center gap-2 rounded-xl border-2 border-transparent bg-white px-3.5 py-2.5 shadow-xl focus-within:border-[#f59e0b]">
              <Search className="h-4 w-4 shrink-0 text-[#6b7280]" />
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  isDigital
                    ? "Cari e-book SIBI/Kemenag (contoh: Matematika, IPAS, Fikih, Bahasa Inggris)..."
                    : "Cari judul buku fisik, pengarang, mapel, atau rak (contoh: Matematika, Rak A-1)..."
                }
                className="min-w-0 flex-1 bg-transparent text-xs sm:text-sm text-[#111827] placeholder-[#9ca3af] outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="rounded-full bg-[#f3f4f6] px-2 py-0.5 text-xs font-bold text-[#4b5563] cursor-pointer"
                >
                  &times;
                </button>
              )}
              <span className="hidden sm:inline-block rounded border border-[#e5e7eb] bg-[#f3f4f6] px-2 py-0.5 text-xs font-bold text-[#6b7280]">
                /
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="mr-1 text-xs" style={{ color: "rgba(236, 253, 245, 0.8)" }}>
                Pencarian cepat:
              </span>
              {["Matematika", "IPA", "Bahasa Indonesia", "English", "Kisah", "Kamus"].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setQuery(chip)}
                  className="rounded-full border border-white/25 bg-white/10 px-2.5 py-1 text-xs font-semibold backdrop-blur-xs transition hover:bg-white/20 cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          {/* Right Column: Featured School Campus Card + 2x2 Glassmorphic Stats */}
          <div className="space-y-3 lg:col-span-5">
            <button
              type="button"
              onClick={() => setLightboxPhoto(SCHOOL_GALLERY[0])}
              className="group relative block w-full overflow-hidden rounded-2xl border border-white/25 text-left shadow-lg cursor-pointer"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/kampus-upacara.jpg"
                alt="Kampus MIS dan SMP Jihadiyah Palembang"
                className="h-36 w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(to top, rgba(6,40,24,0.92) 0%, rgba(6,40,24,0.25) 55%, transparent 100%)",
                }}
              />
              <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between gap-2">
                <div>
                  <div className="text-xs font-extrabold text-white">
                    MIS &amp; SMP Jihadiyah Palembang
                  </div>
                  <div className="text-[11px] font-medium text-[#fde68a]">
                    NPSN {settings.misNpsn} (MIS) &bull; NPSN {settings.smpNpsn} (SMP)
                  </div>
                </div>
                <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-xs">
                  Lihat Foto
                </span>
              </div>
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setActiveTab("MIS")}
                className="rounded-xl border border-white/20 bg-white/10 p-3 text-left backdrop-blur-sm transition hover:bg-white/15 cursor-pointer"
              >
                <div className="text-xl font-extrabold">{counts.mis}</div>
                <div className="text-xs font-medium text-emerald-50">Buku Unit MIS</div>
                <div className="mt-0.5 text-[11px] font-semibold text-[#fde68a]">Kelas 1–6</div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("SMP")}
                className="rounded-xl border border-white/20 bg-white/10 p-3 text-left backdrop-blur-sm transition hover:bg-white/15 cursor-pointer"
              >
                <div className="text-xl font-extrabold">{counts.smp}</div>
                <div className="text-xs font-medium text-emerald-50">Buku Unit SMP</div>
                <div className="mt-0.5 text-[11px] font-semibold text-[#fde68a]">Kelas 7–9</div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("ALL")}
                className="rounded-xl border border-white/20 bg-white/10 p-3 text-left backdrop-blur-sm transition hover:bg-white/15 cursor-pointer"
              >
                <div className="text-xl font-extrabold">{counts.availCopies}</div>
                <div className="text-xs font-medium text-emerald-50">Eksemplar Tersedia</div>
                <div className="mt-0.5 text-[11px] font-semibold text-[#fde68a]">Siap Pinjam</div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("DIGITAL")}
                className="rounded-xl border border-[#f59e0b]/55 bg-white/15 p-3 text-left backdrop-blur-sm transition hover:bg-white/20 cursor-pointer"
              >
                <div className="text-xl font-extrabold">{counts.digitalTotal}</div>
                <div className="text-xs font-medium text-emerald-50">Bacaan Digital SIBI</div>
                <div className="mt-0.5 text-[11px] font-semibold text-[#fde68a]">Buka Katalog &rarr;</div>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* MAIN CONTENT */}
      <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 py-6 sm:py-8">
        {/* Filter Panel */}
        <section className="jb-card rounded-2xl p-4 shadow-xs space-y-3">
          {!isDigital ? (
            <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
                  Kelas / Level
                </label>
                <select
                  value={kelasFilter}
                  onChange={(e) => setKelasFilter(e.target.value)}
                  className="jb-input rounded-lg px-3 py-2 text-xs font-medium"
                >
                  <option value="">Semua Kelas</option>
                  {gradeOptions.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
                  Kategori
                </label>
                <select
                  value={kategoriFilter}
                  onChange={(e) => setKategoriFilter(e.target.value)}
                  className="jb-input rounded-lg px-3 py-2 text-xs font-medium"
                >
                  <option value="">Semua Kategori</option>
                  {categoryOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
                  Ketersediaan
                </label>
                <select
                  value={availFilter}
                  onChange={(e) => setAvailFilter(e.target.value as "ALL" | "AVAILABLE")}
                  className="jb-input rounded-lg px-3 py-2 text-xs font-medium"
                >
                  <option value="ALL">Semua Status</option>
                  <option value="AVAILABLE">Tersedia di Rak Saja</option>
                </select>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setKelasFilter("");
                    setKategoriFilter("");
                    setAvailFilter("ALL");
                    setQuery("");
                  }}
                  className="w-full sm:w-auto rounded-lg border px-4 py-2 text-xs font-semibold cursor-pointer"
                  style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface)" }}
                >
                  Reset Filter
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
                  Jenjang
                </label>
                <select
                  value={digitalUnit}
                  onChange={(e) => setDigitalUnit(e.target.value)}
                  className="jb-input rounded-lg px-3 py-2 text-xs font-medium"
                >
                  <option value="">Semua Jenjang</option>
                  <option value="MIS">MIS (SD/MI)</option>
                  <option value="SMP">SMP (SMP/MTs)</option>
                  <option value="LITERASI">Literasi &amp; Non-Teks</option>
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
                  Kurikulum
                </label>
                <select
                  value={digitalKurikulum}
                  onChange={(e) => setDigitalKurikulum(e.target.value)}
                  className="jb-input rounded-lg px-3 py-2 text-xs font-medium"
                >
                  <option value="">Semua Kurikulum</option>
                  <option value="kurmer">Kurikulum Merdeka</option>
                  <option value="k13">Kurikulum 2013</option>
                  <option value="nonteks">Buku Non-Teks / Literasi</option>
                  <option value="kemenag">Madrasah Kemenag</option>
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
                  Format
                </label>
                <select
                  value={digitalFormat}
                  onChange={(e) => setDigitalFormat(e.target.value)}
                  className="jb-input rounded-lg px-3 py-2 text-xs font-medium"
                >
                  <option value="">Semua Format</option>
                  <option value="pdf">PDF Digital</option>
                  <option value="audio">Buku Audio</option>
                  <option value="interactive">Buku Interaktif</option>
                </select>
              </div>
              <div>
                <a
                  href={`https://buku.kemendikdasmen.go.id/katalog?cari=${encodeURIComponent(query.trim() || "matematika")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white transition hover:opacity-90"
                  style={{ backgroundColor: "var(--gold-500)" }}
                >
                  <span>Cari Langsung di SIBI</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          )}

          {/* Meta bar */}
          <div
            className="flex flex-wrap items-center justify-between gap-3 border-t border-dashed pt-3"
            style={{ borderColor: "var(--border)" }}
          >
            <div className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
              {isDigital ? (
                <>
                  Menampilkan <strong>{filteredCuratedDigital.length}</strong> koleksi kurasi sekolah &amp;{" "}
                  <strong>{filteredSibi.length}</strong> buku katalog SIBI Kemendikdasmen
                </>
              ) : (
                <>
                  Menampilkan <strong>{filteredPhysical.length}</strong> judul buku fisik perpustakaan
                </>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                aria-label="Urutkan buku"
                className="jb-input rounded-lg px-2.5 py-1.5 text-xs font-medium"
              >
                <option value="title-asc">Judul (A – Z)</option>
                <option value="title-desc">Judul (Z – A)</option>
                {!isDigital && <option value="stock-desc">Stok Terbanyak</option>}
              </select>

              <div
                className="inline-flex overflow-hidden rounded-lg border"
                style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface-alt)" }}
              >
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  title="Tampilan Grid"
                  className="p-1.5 cursor-pointer"
                  style={
                    viewMode === "grid"
                      ? { backgroundColor: "var(--emerald-700)", color: "#ffffff" }
                      : { color: "var(--text-muted)" }
                  }
                >
                  <Grid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  title="Tampilan Daftar"
                  className="p-1.5 cursor-pointer"
                  style={
                    viewMode === "list"
                      ? { backgroundColor: "var(--emerald-700)", color: "#ffffff" }
                      : { color: "var(--text-muted)" }
                  }
                >
                  <List className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* PHYSICAL CATALOG */}
        {!isDigital && (
          <div className="space-y-6">
            {filteredPhysical.length === 0 ? (
              <div className="jb-card rounded-2xl p-8 text-center text-xs" style={{ color: "var(--text-muted)" }}>
                Tidak ada buku fisik yang cocok dengan filter pencarian Anda.
              </div>
            ) : (
              <section
                className={
                  viewMode === "list"
                    ? "grid grid-cols-1 gap-3"
                    : "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
                }
              >
                {filteredPhysical.map((b) => {
                  const avail = b.copies.filter((c) => c.status === "AVAILABLE").length;
                  const total = b.copies.length;
                  const isList = viewMode === "list";

                  return (
                    <article
                      key={b.id}
                      className={`jb-card jb-card-hover rounded-2xl p-4 flex ${
                        isList ? "flex-col sm:flex-row sm:items-center justify-between gap-4" : "flex-col justify-between gap-3.5"
                      }`}
                    >
                      <div className="flex gap-3.5 min-w-0 flex-1">
                        <BookCoverThumb
                          src={b.coverUrl}
                          alt={b.title}
                          unit={b.unit}
                          label={b.shelfLocation}
                        />
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className="rounded border px-2 py-0.5 text-[11px] font-bold"
                              style={unitBadgeStyle(b.unit)}
                            >
                              {b.unit} &bull; {b.gradeLevel}
                            </span>
                            <span
                              className="rounded px-2 py-0.5 text-[11px] font-semibold"
                              style={{ backgroundColor: "var(--bg-surface-alt)", color: "var(--text-secondary)" }}
                            >
                              {b.shelfLocation}
                            </span>
                          </div>
                          <h3 className="text-sm font-bold leading-snug line-clamp-2">{b.title}</h3>
                          <p className="truncate text-xs" style={{ color: "var(--text-secondary)" }}>
                            {b.author}
                          </p>
                          <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                            {b.categoryName}
                          </p>
                        </div>
                      </div>

                      <div
                        className={
                          isList
                            ? "flex items-center gap-3 shrink-0"
                            : "border-t pt-3 flex items-center justify-between gap-2"
                        }
                        style={{ borderColor: "var(--border)" }}
                      >
                        <span
                          className="inline-flex items-center gap-1.5 text-xs font-bold"
                          style={{ color: avail > 0 ? "var(--emerald-700)" : "var(--rose-600)" }}
                        >
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{
                              backgroundColor: avail > 0 ? "var(--emerald-600)" : "var(--rose-600)",
                            }}
                          />
                          {avail > 0 ? `Tersedia ${avail}/${total} eks` : `Dipinjam (0/${total})`}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedPhysical(b)}
                          className="rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer transition hover:opacity-85"
                          style={{
                            borderColor: "var(--border)",
                            backgroundColor: "var(--bg-surface-alt)",
                          }}
                        >
                          Eksemplar &amp; Rak
                        </button>
                      </div>
                    </article>
                  );
                })}
              </section>
            )}

            {/* Subtle Strip to Digital Tab */}
            <section className="jb-school-strip rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className="rounded-full px-2.5 py-0.5 text-xs font-bold"
                    style={{ backgroundColor: "var(--gold-100)", color: "var(--gold-600)" }}
                  >
                    Menu Tambahan
                  </span>
                  <h3 className="text-sm font-bold">
                    Ingin membaca buku pelajaran secara online di rumah?
                  </h3>
                </div>
                <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                  Buka tab <strong>Bacaan Digital (SIBI)</strong> untuk mengakses buku resmi Kemendikdasmen &amp; Kemenag secara gratis dan legal.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("DIGITAL")}
                className="shrink-0 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-xs cursor-pointer"
                style={{ backgroundColor: "var(--emerald-700)" }}
              >
                Buka Bacaan Digital (SIBI) &rarr;
              </button>
            </section>
          </div>
        )}

        {/* DIGITAL CATALOG (CURATED + LIVE SIBI WITH REAL COVER IMAGES) */}
        {isDigital && (
          <div className="space-y-6">
            {filteredCuratedDigital.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold">Koleksi Digital Terkurasi Sekolah (Kemenag &amp; Pilihan)</h3>
                  <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                    {filteredCuratedDigital.length} judul
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredCuratedDigital.map((d) => (
                    <article key={d.id} className="jb-card jb-card-hover rounded-2xl p-4 flex flex-col justify-between gap-3">
                      <div className="flex gap-3.5">
                        <BookCoverThumb alt={d.title} unit={d.unit} label={d.source} />
                        <div className="space-y-1.5 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <span
                              className="rounded border px-2 py-0.5 text-[11px] font-bold"
                              style={unitBadgeStyle(d.unit)}
                            >
                              {d.unit} &bull; {d.gradeLevel}
                            </span>
                            <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                              {d.clickCount} klik
                            </span>
                          </div>
                          <h4 className="text-sm font-bold leading-snug line-clamp-2">{d.title}</h4>
                          <p className="text-xs font-semibold" style={{ color: "var(--emerald-700)" }}>
                            Sumber Resmi: {d.source} &bull; {d.format}
                          </p>
                        </div>
                      </div>
                      <a
                        href={`/api/digital/open?id=${encodeURIComponent(d.id)}&unit=${encodeURIComponent(d.unit)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white transition hover:opacity-90"
                        style={{ backgroundColor: "var(--emerald-700)" }}
                      >
                        <span>Baca / Unduh Resmi</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </article>
                  ))}
                </div>
              </section>
            )}

            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold">Katalog Resmi SIBI Kemendikdasmen</h3>
                <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                  Menampilkan {Math.min(digitalLimit, filteredSibi.length)} dari {filteredSibi.length} judul
                </span>
              </div>

              {filteredSibi.length === 0 ? (
                <div className="jb-card rounded-2xl p-8 text-center text-xs" style={{ color: "var(--text-muted)" }}>
                  Tidak ada buku SIBI yang cocok dengan filter ini. Coba ubah kata kunci atau klik <strong>Cari Langsung di SIBI</strong>.
                </div>
              ) : (
                <>
                  <div
                    className={
                      viewMode === "list"
                        ? "grid grid-cols-1 gap-3"
                        : "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
                    }
                  >
                    {filteredSibi.slice(0, digitalLimit).map((b) => {
                      const trackUrl = `/api/digital/open?sibiId=${encodeURIComponent(b.id)}&title=${encodeURIComponent(b.judul)}&url=${encodeURIComponent(b.sibiUrl)}&source=SIBI&unit=${encodeURIComponent(b.unit)}`;
                      return (
                        <article
                          key={b.id}
                          className="jb-card jb-card-hover rounded-2xl p-4 flex flex-col justify-between gap-3.5"
                        >
                          <div className="flex gap-3.5">
                            <BookCoverThumb
                              src={b.image}
                              alt={b.judul}
                              unit={b.unit}
                              label={b.kelas ? `Kls ${b.kelas}` : b.tipe_file.toUpperCase()}
                            />
                            <div className="space-y-1.5 min-w-0 flex-1">
                              <div className="flex flex-wrap items-center justify-between gap-1.5">
                                <span
                                  className="rounded border px-2 py-0.5 text-[11px] font-bold"
                                  style={unitBadgeStyle(b.unit)}
                                >
                                  {b.unit} {b.kelas ? `• Kls ${b.kelas}` : ""}
                                </span>
                                <span
                                  className="rounded px-2 py-0.5 text-[11px] font-bold uppercase"
                                  style={{ backgroundColor: "var(--violet-100)", color: "var(--violet-700)" }}
                                >
                                  {b.tipe_file}
                                </span>
                              </div>
                              <h4 className="text-sm font-bold leading-snug line-clamp-2">{b.judul}</h4>
                              <p className="text-xs truncate" style={{ color: "var(--text-secondary)" }}>
                                {b.mapel} &bull; {b.kurikulumLabel}
                              </p>
                              <p className="text-[11px] font-semibold" style={{ color: "var(--emerald-700)" }}>
                                Sumber Resmi: SIBI &ndash; Kemendikdasmen
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 pt-1 border-t" style={{ borderColor: "var(--border)" }}>
                            <a
                              href={trackUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-white transition hover:opacity-90"
                              style={{ backgroundColor: "var(--emerald-700)" }}
                            >
                              <span>Baca / Unduh di SIBI</span>
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                            <button
                              type="button"
                              onClick={() => openSibiDetailModal(b)}
                              className="rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer"
                              style={{
                                borderColor: "var(--border)",
                                backgroundColor: "var(--bg-surface-alt)",
                              }}
                            >
                              Detail
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  {filteredSibi.length > digitalLimit && (
                    <div className="text-center pt-2">
                      <button
                        type="button"
                        onClick={() => setDigitalLimit((n) => n + 24)}
                        className="rounded-xl border px-5 py-2.5 text-xs font-bold cursor-pointer"
                        style={{
                          borderColor: "var(--border)",
                          backgroundColor: "var(--bg-surface)",
                        }}
                      >
                        Muat Lebih Banyak ({filteredSibi.length - digitalLimit} buku lainnya)
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>
          </div>
        )}

        {/* 3-STEP LIBRARY WORKFLOW STRIP */}
        <section className="jb-card rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span
                className="rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider"
                style={{ backgroundColor: "var(--emerald-50)", color: "var(--emerald-800)" }}
              >
                Panduan Layanan
              </span>
              <h2 className="font-display mt-1 text-lg sm:text-xl font-bold">
                Alur Mudah Peminjaman Buku di JihadiyahBaca
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div
              className="rounded-xl border p-4 space-y-2"
              style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface-alt)" }}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-extrabold text-white"
                  style={{ backgroundColor: "var(--emerald-700)" }}
                >
                  <Search className="h-4 w-4" />
                </span>
                <h3 className="text-sm font-bold">1. Cari Buku &amp; Cek Rak</h3>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                Siswa atau guru mencari judul buku di katalog OPAC ini untuk memastikan eksemplar tersedia dan melihat kode raknya.
              </p>
            </div>

            <div
              className="rounded-xl border p-4 space-y-2"
              style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface-alt)" }}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-extrabold text-white"
                  style={{ backgroundColor: "var(--gold-500)" }}
                >
                  <QrCode className="h-4 w-4" />
                </span>
                <h3 className="text-sm font-bold">2. Scan di Meja Pustakawan</h3>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                Bawa buku fisik dan kartu anggota perpustakaan ke meja pustakawan untuk di-scan kode barcode eksemplar secara cepat.
              </p>
            </div>

            <div
              className="rounded-xl border p-4 space-y-2"
              style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface-alt)" }}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-extrabold text-white"
                  style={{ backgroundColor: "var(--emerald-800)" }}
                >
                  <CheckCircle2 className="h-4 w-4" />
                </span>
                <h3 className="text-sm font-bold">3. Baca &amp; Kembalikan Tepat Waktu</h3>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                Kembalikan buku sesuai tanggal jatuh tempo, atau manfaatkan tab <strong>Bacaan Digital (SIBI)</strong> untuk belajar gratis dari rumah.
              </p>
            </div>
          </div>
        </section>

        {/* BENTO PHOTO GALLERY — PROFIL & KEGIATAN LITERASI YAYASAN JIHADIYAH */}
        <section id="galeri-sekolah" className="space-y-4 scroll-mt-28">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <span
                className="rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider"
                style={{ backgroundColor: "var(--gold-100)", color: "var(--gold-600)" }}
              >
                Dokumentasi Sekolah
              </span>
              <h2 className="font-display mt-1 text-xl sm:text-2xl font-bold">
                Galeri Literasi &amp; Profil Yayasan Jihadiyah Palembang
              </h2>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                Klik foto mana saja untuk melihat tampilan penuh kegiatan literasi, prestasi siswa, dan dewan guru MIS &amp; SMP Jihadiyah.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-6">
            {SCHOOL_GALLERY.map((item, idx) => {
              const spanClass =
                idx === 0
                  ? "md:col-span-4 md:row-span-2 min-h-[260px] md:min-h-[360px]"
                  : idx === 1 || idx === 2
                  ? "md:col-span-2 min-h-[172px]"
                  : "md:col-span-3 min-h-[210px]";

              return (
                <button
                  key={item.src}
                  type="button"
                  onClick={() => setLightboxPhoto(item)}
                  className={`group relative overflow-hidden rounded-2xl border text-left shadow-xs cursor-pointer ${spanClass}`}
                  style={{ borderColor: "var(--border)" }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.src}
                    alt={item.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        "linear-gradient(to top, rgba(6,40,24,0.92) 0%, rgba(6,40,24,0.28) 52%, transparent 100%)",
                    }}
                  />
                  <div className="absolute bottom-3 left-3.5 right-3.5 text-white space-y-1">
                    <span
                      className="inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide"
                      style={{ backgroundColor: "rgba(245, 158, 11, 0.9)", color: "#062818" }}
                    >
                      {item.tag}
                    </span>
                    <h3 className="text-xs sm:text-sm font-bold leading-snug">{item.title}</h3>
                    {idx === 0 && (
                      <p className="hidden sm:block text-xs text-emerald-100 line-clamp-2">
                        {item.caption}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </main>

      {/* FOOTER YAYASAN JIHADIYAH PALEMBANG WITH OFFICIAL CREST */}
      <footer
        className="mt-auto border-t"
        style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border)" }}
      >
        <div className="mx-auto max-w-7xl space-y-5 px-4 py-8 text-xs">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="flex items-start gap-3">
              <div className="jb-logo-badge h-14 w-14 shrink-0 overflow-hidden rounded-xl p-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/logo-yayasan-jihadiyah.jpg"
                  alt="Logo Yayasan Jihadiyah"
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold">{settings.foundationName}</h3>
                <p style={{ color: "var(--text-secondary)" }}>
                  <strong>{settings.misName}</strong> &mdash; NPSN {settings.misNpsn}
                </p>
                <p style={{ color: "var(--text-secondary)" }}>
                  <strong>{settings.smpName}</strong> &mdash; NPSN {settings.smpNpsn}
                </p>
                <p style={{ color: "var(--text-muted)" }}>{settings.address}</p>
              </div>
            </div>
            <div className="space-y-1.5">
              <h3 className="text-sm font-bold">Sumber Bacaan Digital Resmi</h3>
              <ul className="space-y-1.5" style={{ color: "var(--emerald-700)" }}>
                <li>
                  <a
                    href="https://buku.kemendikdasmen.go.id/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline"
                  >
                    SIBI &mdash; Pusat Perbukuan Kemendikdasmen
                  </a>
                </li>
                <li>
                  <a
                    href="https://buku.kemendikdasmen.go.id/katalog/buku-kurikulum-merdeka"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline"
                  >
                    Katalog Kurikulum Merdeka SIBI
                  </a>
                </li>
                <li>
                  <a
                    href="https://madrasah.kemenag.go.id/buku/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline"
                  >
                    E-Book Madrasah Kemenag RI
                  </a>
                </li>
              </ul>
            </div>
            <div className="space-y-1.5">
              <h3 className="text-sm font-bold">Catatan Layanan &amp; Hak Cipta</h3>
              <p style={{ color: "var(--text-secondary)" }}>
                Peminjaman buku fisik dikelola oleh pustakawan sekolah. Tautan bacaan digital mengarah langsung ke portal resmi pemerintah secara gratis dan legal tanpa penyimpanan ulang file PDF.
              </p>
            </div>
          </div>
          <div
            className="flex flex-wrap items-center justify-between gap-2 border-t pt-4"
            style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}
          >
            <span>
              {settings.appName} &mdash; Perpustakaan MIS &amp; SMP Jihadiyah Palembang
            </span>
            <span>Portal OPAC Publik &amp; Sirkulasi Pustakawan</span>
          </div>
        </div>
      </footer>

      {/* MODAL DETAIL BUKU FISIK & EKSEMPLAR */}
      {selectedPhysical && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Detail buku ${selectedPhysical.title}`}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: "rgba(6, 40, 24, 0.6)", backdropFilter: "blur(4px)" }}
          onClick={() => setSelectedPhysical(null)}
        >
          <div
            className="jb-card w-full max-w-lg rounded-2xl overflow-hidden shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="flex items-center justify-between gap-2 border-b px-4 py-3"
              style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface-alt)" }}
            >
              <h3 className="truncate text-sm font-bold">{selectedPhysical.title}</h3>
              <button
                type="button"
                aria-label="Tutup detail buku fisik"
                onClick={() => setSelectedPhysical(null)}
                className="rounded-lg border p-1 cursor-pointer"
                style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface)" }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[75vh] overflow-y-auto p-4 space-y-3 text-xs">
              <div
                className="rounded-xl border p-3 space-y-1"
                style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface-alt)" }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className="rounded border px-2 py-0.5 font-bold"
                    style={unitBadgeStyle(selectedPhysical.unit)}
                  >
                    {selectedPhysical.unit} &bull; {selectedPhysical.gradeLevel}
                  </span>
                  <span className="font-bold">{selectedPhysical.shelfLocation}</span>
                </div>
                <p className="pt-1">
                  <strong>Pengarang:</strong> {selectedPhysical.author}
                </p>
                <p>
                  <strong>Penerbit:</strong> {selectedPhysical.publisher}{" "}
                  {selectedPhysical.publishYear ? `(${selectedPhysical.publishYear})` : ""}
                </p>
                {selectedPhysical.isbn && (
                  <p>
                    <strong>ISBN:</strong> {selectedPhysical.isbn}
                  </p>
                )}
                {selectedPhysical.description && (
                  <p style={{ color: "var(--text-secondary)" }}>{selectedPhysical.description}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="font-bold">Daftar Eksemplar Unik:</div>
                <div className="overflow-hidden rounded-xl border" style={{ borderColor: "var(--border)" }}>
                  {selectedPhysical.copies.length === 0 ? (
                    <div className="p-3 text-center" style={{ color: "var(--text-muted)" }}>
                      Belum ada eksemplar terdaftar.
                    </div>
                  ) : (
                    selectedPhysical.copies.map((c) => (
                      <div
                        key={c.id}
                        className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2 last:border-b-0"
                        style={{ borderColor: "var(--border)" }}
                      >
                        <span className="font-mono font-bold">{c.copyCode}</span>
                        <span
                          className="rounded-full px-2.5 py-0.5 font-bold"
                          style={
                            c.status === "AVAILABLE"
                              ? { backgroundColor: "var(--emerald-100)", color: "var(--emerald-800)" }
                              : c.status === "BORROWED"
                              ? { backgroundColor: "var(--gold-100)", color: "var(--gold-600)" }
                              : { backgroundColor: "var(--rose-100)", color: "var(--rose-600)" }
                          }
                        >
                          {c.status === "AVAILABLE"
                            ? "Tersedia"
                            : c.status === "BORROWED"
                            ? "Dipinjam"
                            : c.status === "DAMAGED"
                            ? "Rusak"
                            : "Hilang"}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DETAIL SIBI */}
      {selectedSibi && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Detail buku digital ${selectedSibi.judul}`}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: "rgba(6, 40, 24, 0.6)", backdropFilter: "blur(4px)" }}
          onClick={() => setSelectedSibi(null)}
        >
          <div
            className="jb-card w-full max-w-lg rounded-2xl overflow-hidden shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="flex items-center justify-between gap-2 border-b px-4 py-3"
              style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface-alt)" }}
            >
              <h3 className="truncate text-sm font-bold">{selectedSibi.judul}</h3>
              <button
                type="button"
                aria-label="Tutup detail buku SIBI"
                onClick={() => setSelectedSibi(null)}
                className="rounded-lg border p-1 cursor-pointer"
                style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-surface)" }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 text-xs">
              <div className="flex gap-3.5">
                <BookCoverThumb
                  src={sibiDetail?.image || selectedSibi.image}
                  alt={selectedSibi.judul}
                  unit={selectedSibi.unit}
                  label={selectedSibi.tipe_file.toUpperCase()}
                />
                <div className="flex-1 space-y-1.5">
                  {loadingSibiDetail ? (
                    <p style={{ color: "var(--text-muted)" }}>Mengambil detail resmi dari SIBI...</p>
                  ) : (
                    <>
                      <p>
                        <strong>Jenjang / Mapel:</strong> {selectedSibi.jenjang} &bull; {selectedSibi.mapel}
                      </p>
                      <p>
                        <strong>Penulis:</strong> {sibiDetail?.writer || selectedSibi.writer || "-"}
                      </p>
                      <p>
                        <strong>Penerbit:</strong> {sibiDetail?.publisher || selectedSibi.publisher}
                      </p>
                      <p>
                        <strong>ISBN:</strong> {sibiDetail?.isbn || selectedSibi.isbn || "-"}
                      </p>
                    </>
                  )}
                </div>
              </div>
              {sibiDetail?.description && (
                <p
                  className="rounded-xl border p-3 leading-relaxed"
                  style={{
                    borderColor: "var(--border)",
                    backgroundColor: "var(--bg-surface-alt)",
                    color: "var(--text-secondary)",
                  }}
                >
                  {sibiDetail.description}
                </p>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                <a
                  href={`/api/digital/open?sibiId=${encodeURIComponent(selectedSibi.id)}&title=${encodeURIComponent(selectedSibi.judul)}&url=${encodeURIComponent(sibiDetail?.sibiUrl || selectedSibi.sibiUrl)}&source=SIBI&unit=${encodeURIComponent(selectedSibi.unit)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 font-bold text-white"
                  style={{ backgroundColor: "var(--emerald-700)" }}
                >
                  <span>Buka Halaman Resmi SIBI</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PHOTO LIGHTBOX MODAL */}
      {lightboxPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Foto ${lightboxPhoto.title}`}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: "rgba(6, 40, 24, 0.82)", backdropFilter: "blur(6px)" }}
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="jb-card w-full max-w-3xl overflow-hidden rounded-2xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative bg-black">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={lightboxPhoto.src}
                alt={lightboxPhoto.title}
                className="max-h-[70vh] w-full object-contain"
              />
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                className="absolute right-3 top-3 rounded-full bg-black/60 p-2 text-white hover:bg-black/80 cursor-pointer"
                aria-label="Tutup foto"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-4 space-y-1">
              <div className="flex items-center gap-2">
                <span
                  className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                  style={{ backgroundColor: "var(--gold-100)", color: "var(--gold-600)" }}
                >
                  {lightboxPhoto.tag}
                </span>
                <h3 className="text-sm font-bold">{lightboxPhoto.title}</h3>
              </div>
              <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                {lightboxPhoto.caption}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
