/* Peta situs: satu-satunya daftar halaman (KEPUTUSAN-METI E-05). Menu, subnav, remah roti, dan pencarian membacanya dari sini.
   Aturan MECE: tiap public/*.html punya tepat satu rumah (tests/gerbang-peta-situs.test.mjs). Pertanyaan pemutus ada di docs/perencanaan/ARSITEKTUR-INFORMASI.md.
   Butir halaman: [jalur, ikon, opsi]. opsi.menu = 0: tidak tampil di menu dan subnav (rincian, akun, sistem). opsi.publik = 1: boleh dibuka tanpa login.
   Label ada di kamus: ps.g.<grup>, ps.s.<sub>, ps.h.<halaman>. Ikon yang tampil di menu harus unik. */
const X = { menu: 0 };
export const SITUS = [
  { k: "pintu", ikon: "beranda", sub: [
    { k: "beranda", hal: [["/", "beranda", { publik: 1 }]] },
    { k: "cari", hal: [["/cari", "cari", X], ["/tanya", "tanya", X], ["/baru", "bintang", X]] },
  ] },
  { k: "teknologi", ikon: "petir", sub: [
    { k: "hub", hal: [["/teknologi", "jenis"], ["/penerapan", "mobil"]] },
    { k: "terbarukan", hal: [["/surya", "panel-surya"], ["/angin", "angin"], ["/hidro", "hidro"], ["/panas-bumi", "panas-bumi"], ["/bioenergi", "bioenergi"], ["/sampah-energi", "sampah-energi"], ["/energi-laut", "kapal"]] },
    { k: "baru", hal: [["/hidrogen", "hidrogen"], ["/nuklir", "nuklir"], ["/baterai-ev", "baterai"], ["/gas", "gas"], ["/transisi-pltu", "pltu"]] },
  ] },
  { k: "wilayah", ikon: "peta", sub: [
    { k: "peta", hal: [["/peta", "globe"], ["/wilayah", "wilayah"], ["/atlas", "status"], ["/cek-lokasi", "sasaran"], ["/radar", "kompas"], ["/kawasan", "kawasan"], ["/pemda", "parlemen"], ["/potensi", "piala"]] },
    { k: "sistem", hal: [["/sistem", "sistem-listrik"], ["/jaringan", "menara"], ["/keandalan", "denah"], ["/kinerja", "grafik"]] },
    { k: "akses", hal: [["/akses-energi", "colokan"], ["/desa-energi", "desa"], ["/air-energi", "air-energi"], ["/risiko", "peringatan"]] },
  ] },
  { k: "proyek", ikon: "proyek", sub: [
    { k: "proyek", hal: [["/proyek", "beliung"], ["/lelang", "lelang"], ["/berkas-proyek", "kartu"], ["/p", "proyek", X]] },
    { k: "investasi", hal: [["/investasi", "koper"], ["/transaksi", "transaksi"], ["/karbon", "karbon"], ["/pasar-listrik-hijau", "tag"]] },
    { k: "industri", hal: [["/industri", "industri"], ["/rantai-global", "rantai"]] },
  ] },
  { k: "kebijakan", ikon: "palu", sub: [
    { k: "aturan", hal: [["/regulasi", "regulasi"], ["/kebijakan", "linimasa"], ["/perizinan", "centang"], ["/sertifikasi", "berlian"]] },
    { k: "target", hal: [["/target", "bendera"], ["/program", "daftar2"], ["/kajian-program", "labu"], ["/jalan-uruguay", "daur"]] },
    { k: "debat", hal: [["/isu", "silang"], ["/dpr-energi", "mikrofon"], ["/sikap", "teks"]] },
  ] },
  { k: "pelaku", ikon: "direktori", sub: [
    { k: "direktori", hal: [["/direktori", "orang"], ["/o", "gedung", X], ["/anggota", "orang", X]] },
    { k: "petapelaku", hal: [["/sektor", "topik"], ["/korporat", "gedung"], ["/inovasi", "mahkota"], ["/jejaring", "sambung"]] },
    { k: "tenaga", hal: [["/kerja", "akademi"]] },
  ] },
  { k: "data", ikon: "analisis", sub: [
    { k: "temuan", hal: [["/pasar", "tingkat"], ["/insight", "insight"], ["/ruang-analisis", "kalkulator"], ["/analisis-lima", "kajian"], ["/indeks", "medali"], ["/banding", "banding"], ["/cerita", "putar"], ["/kalkulator-dampak", "suka"]] },
    { k: "metode", hal: [["/data", "tabel"], ["/dokumen-data", "pdf"], ["/metode", "metode"]] },
    { k: "rujukan", hal: [["/pustaka", "buku"], ["/topik", "wisuda"], ["/sejarah", "jejak"], ["/setor-dokumen", "unggah"], ["/pustaka_kebijakan", "kajian", X]] },
    { k: "belajar", hal: [["/kenapa", "energi-baru"], ["/pengetahuan", "ringkasan"], ["/kebutuhan", "tanya"], ["/panduan", "kamus"], ["/panduan-proyek", "jam"], ["/alat", "tablet"], ["/alat-3d", "laptop"], ["/jenis-pembangkit", "pabrik"], ["/hitung", "tambah"]] },
  ] },
  { k: "kabar", ikon: "berita", sub: [
    { k: "kabar", hal: [["/berita", "siaran"], ["/siaran-pers", "lonceng"], ["/diskusi", "diskusi"], ["/siaran-pers-rinci", "siaran", X], ["/media", "kutip"], ["/media_baca", "kutip", X], ["/media_tulis", "ubah", X]] },
    { k: "agenda", hal: [["/kalender", "kalender"], ["/event_detail", "kalender-bintang", X], ["/acara", "tiket"]] },
    { k: "dokumentasi", hal: [["/galeri", "kamera"], ["/video_detail", "video", X], ["/kredit-foto", "gambar", X]] },
  ] },
  { k: "meti", ikon: "perisai", sub: [
    { k: "profil", hal: [["/tentang", "info", { publik: 1 }], ["/roadmap", "tahun"]] },
    { k: "organisasi", hal: [["/bidang", "piala", X], ["/produk-meti", "lencana"], ["/meti-wilayah", "lokasi"], ["/program-kerja", "daftar"], ["/ad-art", "survei"], ["/isi-data", "ubah"], ["/berkas", "unduh"], ["/arsip", "salin"], ["/mitra", "bagikan"], ["/sponsor", "bintang", { publik: 1 }]] },
  ] },
  { k: "akun", ikon: "kunci", sub: [
    { k: "sesi", hal: [["/masuk", "masuk", { menu: 0, publik: 1 }], ["/daftar", "daftar", { menu: 0, publik: 1 }], ["/aktivasi", "kunci", { menu: 0, publik: 1 }], ["/ganti-sandi", "kunci", { menu: 0, publik: 1 }], ["/langganan", "surel", { menu: 0, publik: 1 }]] },
    { k: "anggota", hal: [["/saya", "orang", X], ["/profil-saya", "orang", X], ["/diikuti", "lonceng", X], ["/kotak-masuk", "surel", X], ["/pemungutan-suara", "survei", X], ["/ruang-kerja", "koper", X], ["/pokja", "sambung", X], ["/direktori-anggota", "direktori", X], ["/saran", "kutip", X], ["/buat-event", "tiket", X], ["/kta", "kartu", X], ["/manfaat", "tag", X], ["/calon-pengurus", "piala", X]] },
    { k: "verifikasi", hal: [["/kta_v", "qr", { menu: 0, publik: 1 }], ["/sertifikat_v", "qr", { menu: 0, publik: 1 }], ["/surat_v", "qr", { menu: 0, publik: 1 }]] },
    { k: "internal", hal: [["/admin", "kunci", X], ["/otorisasi", "centang", X], ["/portal", "presentasi", X], ["/meti-wilayah-kelola", "ubah", X], ["/kelola-halaman", "ubah", X], ["/persuratan", "surel", X], ["/sekretariat", "koper", X]] },
    { k: "sistemhal", hal: [["/404", "tanya", { menu: 0, publik: 1 }], ["/offline", "info", X], ["/gangguan", "peringatan", X]] },
  ] },
];
/** Kode kamus halaman: "/panas-bumi" menjadi "panas-bumi", "/" menjadi "beranda". */
export const kodeHal = (jalur) => jalur.slice(1) || "beranda";
export const SEMUA = SITUS.flatMap((g) => g.sub.flatMap((s) => s.hal.map(([jalur, ikon, o = {}]) => ({ jalur, ikon, grup: g.k, sub: s.k, menu: o.menu !== 0, publik: !!o.publik }))));
/* rute turunan yang cangkangnya berkas lain */
const TURUNAN = [[/^\/event\/./, "/kalender"], [/^\/pustaka\/kebijakan\/./, "/pustaka_kebijakan"], [/^\/video\/./, "/galeri"], [/^\/siaran-pers\/./, "/siaran-pers"], [/^\/media\/tulis$/, "/media_tulis"], [/^\/media\/./, "/media_baca"], [/^\/bidang\/./, "/bidang"], [/^\/acara\/./, "/acara"], [/^\/index\.html$/, "/"]];
/** Rumah sebuah jalur: entri SEMUA, atau null. "/wilayah/35" dan "/program/x" ikut induknya. */
export function rumah(jalur) {
  const t = TURUNAN.find(([re]) => re.test(jalur)), j = t ? t[1] : jalur;
  return SEMUA.find((x) => x.jalur === j) ?? SEMUA.find((x) => x.jalur !== "/" && j.startsWith(x.jalur + "/")) ?? null;
}
/** Jalur induk untuk remah roti: [grup, halaman daftar, halaman ini]. Halaman rincian yang tidak tampil di menu ikut halaman pertama subkelompoknya. */
export function induk(jalur) {
  const r = rumah(jalur);
  if (!r || r.jalur === "/") return null;
  const g = SEMUA.filter((x) => x.grup === r.grup), daftar = r.menu ? r : g.find((x) => x.sub === r.sub && x.menu) ?? null;
  return { grup: r.grup, awal: (g.find((x) => x.menu) ?? g.find((x) => x.jalur === "/saya") ?? g[0]).jalur, daftar, hal: r, rinci: r.jalur !== jalur.replace(/\/$/, "") };
}
/** Halaman menu satu subkelompok dengan jalur ini (untuk subnav). */
export const saudara = (jalur) => { const r = rumah(jalur); return r ? SEMUA.filter((x) => x.grup === r.grup && x.sub === r.sub && x.menu) : []; };
