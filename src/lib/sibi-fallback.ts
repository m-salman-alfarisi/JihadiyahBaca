export interface RawSibiBook {
  id: string;
  judul: string;
  image?: string;
  tipe_file?: string;
  jenis_buku?: string;
  jenjang?: string;
  slug?: string;
  attachment?: string;
  writer?: string;
  publisher?: string;
  published_year?: string;
  isbn?: string;
  description?: string;
  unit?: string;
  kelas?: string;
  peruntukan?: string;
  mapel?: string;
  source?: string;
}

export const SIBI_FALLBACK_BOOKS: RawSibiBook[] = [
  {
    id: "3257",
    judul: "Bahasa Indonesia Aku Bisa! untuk SD/MI Kelas I (Edisi Revisi)",
    image: "https://static-sc.cloudapp.web.id/content/image/coverteks/coverkurikulum21/Bahasa_Indonesia_BS_KLS_I_Rev_Cover.png",
    tipe_file: "pdf",
    jenis_buku: "kurmer",
    jenjang: "SD/MI",
    slug: "bahasa-indonesia-aku-bisa-untuk-sd-mi-kelas-i-edisi-revisi",
    attachment: "https://static-sc.cloudapp.web.id/content/pdf/bukuteks/kurikulum21/Bahasa_Indonesia_BS_KLS_I_Rev.pdf",
    writer: "Sofie Dewayani",
    isbn: "978-623-118-362-0",
  },
  {
    id: "3700",
    judul: "Pendidikan Jasmani, Olahraga, dan Kesehatan untuk SD/MI Kelas I",
    image: "https://static-sc.cloudapp.web.id/content/image/coverteks/coverkurikulum21/PJOK_R_BS_KLS_I_Rev_Cover.png",
    tipe_file: "pdf",
    jenis_buku: "kurmer",
    jenjang: "SD/MI",
    slug: "pendidikan-jasmani-olahraga-dan-kesehatan-untuk-sd-mi-kelas-i",
    attachment: "https://static-sc.cloudapp.web.id/content/pdf/bukuteks/kurikulum21/PJOK_R_BS_KLS_I_Rev.pdf",
    writer: "Puji Rahayu, Umi Hariyani",
    isbn: "978-623-388-543-0",
  },
  {
    id: "3942",
    judul: "Bahasa Indonesia: Kawan Seiring untuk SD/MI Kelas III (Edisi Revisi)",
    image: "https://static-sc.cloudapp.web.id/content/image/coverteks/coverkurikulum21/Indonesia_BS_KLS_III_Rev_Cover.PNG",
    tipe_file: "pdf",
    jenis_buku: "kurmer",
    jenjang: "SD/MI",
    slug: "bahasa-indonesia-kawan-seiring-untuk-sdmi-kelas-iii-edisi-revisi",
    attachment: "https://static-sc.cloudapp.web.id/content/pdf/bukuteks/kurikulum21/Indonesia_BS_KLS_III_Revv.pdf",
    writer: "Gantino Habibi, S. Nailul Muna Aljamaliah",
    isbn: "978-634-00-3315-1",
  },
  {
    id: "1500",
    judul: "Matematika untuk SD/MI Kelas IV",
    image: "https://static-sc.cloudapp.web.id/content/image/coverteks/coverkurikulum21/Matematika-BS-KLS-IV-cover.png",
    tipe_file: "pdf",
    jenis_buku: "kurmer",
    jenjang: "SD/MI",
    slug: "Matematika-untuk-SDMI-Kelas-IV",
    attachment: "https://static-sc.cloudapp.web.id/content/pdf/bukuteks/kurikulum21/Matematika-BS-KLS-IV.pdf",
    writer: "Hobri dkk.",
    isbn: "978-602-244-908-9",
  },
  {
    id: "3261",
    judul: "Bahasa Indonesia Lihat Sekitar untuk SD/MI Kelas IV (Edisi Revisi)",
    image: "https://static-sc.cloudapp.web.id/content/image/coverteks/coverkurikulum21/Bahasa_Indonesia_BS_KLS_IV_Rev_Cover.png",
    tipe_file: "pdf",
    jenis_buku: "kurmer",
    jenjang: "SD/MI",
    slug: "bahasa-indonesia-lihat-sekitar-untuk-sdmi-kelas-iv-edisi-revisi",
    attachment: "https://static-sc.cloudapp.web.id/content/pdf/bukuteks/kurikulum21/Bahasa_Indonesia_BS_KLS_IV_Rev.pdf",
    writer: "Eva Yulia Nukman, Cicilia Erni Setyowati",
    isbn: "978-623-118-363-7",
  },
  {
    id: "3848",
    judul: "Koding dan Kecerdasan Artifisial untuk SD/MI Kelas V",
    image: "https://static-sc.cloudapp.web.id/content/image/coverteks/coverkurikulum21/KKA_BS_KLS_5_Cover.PNG",
    tipe_file: "pdf",
    jenis_buku: "kurmer",
    jenjang: "SD/MI",
    slug: "koding-dan-kecerdasan-artifisial-untuk-sdmi-kelas-v",
    attachment: "https://static-sc.cloudapp.web.id/content/pdf/bukuteks/kurikulum21/KKA_BS_KLS_5.pdf",
    writer: "Cahaya Arifin, Fedora, Muhammad Muslim Machbub Sulthony",
    isbn: "978-634-00-2037-3",
  },
  {
    id: "3885",
    judul: "Ilmu Pengetahuan Alam dan Sosial untuk SD/MI Kelas VI (Edisi Revisi)",
    image: "https://static-sc.cloudapp.web.id/content/image/coverteks/coverkurikulum21/IPAS_BS_KLS_VI_Rev_Cover.png",
    tipe_file: "pdf",
    jenis_buku: "kurmer",
    jenjang: "SD/MI",
    slug: "ilmu-pengetahuan-alam-dan-sosial-untuk-sdmi-kelas-vi-edisi-revisi",
    attachment: "https://static-sc.cloudapp.web.id/content/pdf/bukuteks/kurikulum21/IPAS_BS_KLS_VI_Rev_.pdf",
    writer: "Amalia Fitri dkk.",
    isbn: "978-634-00-2164-6",
  },
  {
    id: "1535",
    judul: "English for Nusantara untuk SMP/MTs Kelas VII",
    image: "https://static-sc.cloudapp.web.id/content/image/coverteks/coverkurikulum21/Bahasa-Inggris-BS-KLS-VII-cover.png",
    tipe_file: "pdf",
    jenis_buku: "kurmer",
    jenjang: "SMP/MTS",
    slug: "English-for-Nusantara-untuk-SMPMTs-Kelas-VII",
    attachment: "https://static-sc.cloudapp.web.id/content/pdf/bukuteks/kurikulum21/Bahasa-Inggris-BS-KLS-VII.pdf",
    writer: "Ika Lestari Damayanti dkk.",
    isbn: "978-602-244-885-3",
  },
  {
    id: "3861",
    judul: "Koding dan Kecerdasan Artifisial untuk SMP/MTs Kelas VII",
    image: "https://static-sc.cloudapp.web.id/content/image/coverteks/coverkurikulum21/KKA_BS_KLS_7_Cover_.PNG",
    tipe_file: "pdf",
    jenis_buku: "kurmer",
    jenjang: "SMP/MTS",
    slug: "koding-dan-kecerdasan-artifisial-untuk-smpmts-kelas-vii",
    attachment: "https://static-sc.cloudapp.web.id/content/pdf/bukuteks/kurikulum21/KKA_BS_KLS_7.pdf",
    writer: "Indra Budi Aji, Iman Budiman, Des Erita Fenti",
    isbn: "978-634-00-2043-4",
  },
  {
    id: "1844",
    judul: "English for Nusantara untuk SMP/MTs Kelas VIII",
    image: "https://static-sc.cloudapp.web.id/content/image/coverteks/coverkurikulum21/Bahasa-inggris-BS-KLS-VIII-nsn-Cover.png",
    tipe_file: "pdf",
    jenis_buku: "kurmer",
    jenjang: "SMP/MTS",
    slug: "english-for-nusantara-untuk-smpmts-kelas-viii",
    attachment: "https://static-sc.cloudapp.web.id/content/pdf/bukuteks/kurikulum21/Bahasa-Inggris-BS-KLS-VIII-nsn.pdf",
    writer: "Ika Lestari Damayanti dkk.",
    isbn: "978-602-427-941-7",
  },
  {
    id: "2484",
    judul: "Matematika untuk SMP/MTs Kelas IX",
    image: "https://static-sc.cloudapp.web.id/content/image/coverteks/coverkurikulum21/Matematika_BS_KLS_IX_Cover.png",
    tipe_file: "pdf",
    jenis_buku: "kurmer",
    jenjang: "SMP/MTS",
    slug: "matematika-untuk-smpmts-kelas-ix",
    attachment: "https://static-sc.cloudapp.web.id/content/pdf/bukuteks/kurikulum21/Matematika_BS_KLS_IX.pdf",
    writer: "Yosep Dwi Kristanto dkk.",
    isbn: "978-602-427-918-9",
  },
  {
    id: "3923",
    judul: "Informatika untuk SMP/MTs Kelas IX (Edisi Revisi)",
    image: "https://static.sc.cloudapp.web.id/content/image/coverteks/coverkurikulum21/Informatika_BS_IX_Rev.PNG",
    tipe_file: "pdf",
    jenis_buku: "kurmer",
    jenjang: "SMP/MTS",
    slug: "informatika-untuk-smpmts-kelas-ix-edisi-revisi",
    attachment: "https://static-sc.cloudapp.web.id/content/pdf/bukuteks/kurikulum21/Informatika_BS_KLS_IX_Rev.pdf",
    writer: "Erna Piantari, Erlangga, Khairur Rosyidi",
    isbn: "978-634-00-3299-4",
  },
  {
    id: "3341",
    judul: "Pulang",
    image: "https://static-sc.cloudapp.web.id/content/image/covernonteks/coverpusbuk/Pulang_Cover.png",
    tipe_file: "pdf",
    jenis_buku: "nonteks",
    jenjang: "A",
    slug: "pulang",
    attachment: "https://static-sc.cloudapp.web.id/content/pdf/bukunonteks/pusbuk/Pulang_Rev.pdf",
    writer: "Sketsa Ultra Pelangi",
    isbn: "978-623-118-713-0",
  },
];
