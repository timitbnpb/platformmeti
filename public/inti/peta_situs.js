/* Peta situs: satu-satunya daftar halaman (KEPUTUSAN-METI E-05). Menu, subnav, remah roti, dan pencarian membacanya dari sini.
   Aturan MECE: tiap public/*.html punya tepat satu rumah (tests/gerbang-peta-situs.test.mjs). Pertanyaan pemutus ada di docs/perencanaan/ARSITEKTUR-INFORMASI.md.
   Subkelompok ber-satu: 1 adalah keluarga halaman: menu menampilkan satu pintu (halaman pertamanya) bernama ps.s.<sub>, saudaranya jadi tab di atas halaman (docs/perencanaan/PENYEDERHANAAN.md S-1).
   Butir halaman: [jalur, ikon, opsi]. opsi.menu = 0: tidak tampil di menu dan subnav (rincian, akun, sistem). opsi.tab = 1: hanya di subnav. opsi.publik = 1: boleh dibuka tanpa login.
   Label ada di kamus: ps.g.<grup>, ps.s.<sub>, ps.h.<halaman>. Ikon yang tampil di menu harus unik. */
const X = { menu: 0 }, TAB = { menu: 0, tab: 1 };
export const SITUS = [
  { k: "pintu", ikon: "beranda", sub: [
    { k: "beranda", hal: [["/", "beranda", { publik: 1 }]] },
    { k: "cari", hal: [["/cari", "cari", X], ["/tanya", "tanya", X], ["/baru", "bintang", X]] },
  ] },
  { k: "teknologi", ikon: "petir", sub: [
    { k: "hub", satu: 1, hal: [["/teknologi", "jenis"], ["/penerapan", "mobil"]] },
    { k: "model3d", satu: 1, hal: [["/alat-3d", "laptop"], ["/jenis-pembangkit", "pabrik"]] },
    { k: "terbarukan", hal: [["/surya", "panel-surya"], ["/angin", "angin"], ["/hidro", "hidro"], ["/panas-bumi", "panas-bumi"], ["/bioenergi", "bioenergi"], ["/sampah-energi", "sampah-energi"], ["/energi-laut", "kapal"]] },
    { k: "baru", hal: [["/hidrogen", "hidrogen"], ["/nuklir", "nuklir"], ["/baterai-ev", "baterai"], ["/gas", "gas"], ["/transisi-pltu", "pltu"]] },
  ] },
  { k: "wilayah", ikon: "peta", sub: [
    { k: "peta", hal: [["/peta", "globe"], ["/cek-lokasi", "sasaran"]] },
    { k: "daerah", satu: 1, hal: [["/wilayah", "wilayah"], ["/atlas", "status"], ["/radar", "kompas"], ["/pemda", "parlemen"], ["/potensi", "piala"]] },
    { k: "sistem", satu: 1, hal: [["/sistem", "sistem-listrik"], ["/jaringan", "menara"], ["/keandalan", "denah"], ["/kinerja", "grafik"]] },
    { k: "akses", satu: 1, hal: [["/akses-energi", "colokan"], ["/desa-energi", "desa"], ["/air-energi", "air-energi"]] },
  ] },
  { k: "proyek", ikon: "proyek", sub: [
    { k: "proyek", satu: 1, hal: [["/proyek", "beliung"], ["/risiko", "peringatan"], ["/berkas-proyek", "kartu"], ["/p", "proyek", X]] },
    { k: "pengadaan", hal: [["/lelang", "lelang"]] },
    { k: "investasi", satu: 1, hal: [["/investasi", "koper"], ["/transaksi", "transaksi"], ["/pasar", "tingkat"]] },
    { k: "karbon", satu: 1, hal: [["/karbon", "karbon"], ["/pasar-listrik-hijau", "tag"]] },
    { k: "industri", satu: 1, hal: [["/industri", "industri"], ["/kawasan", "kawasan"], ["/rantai-global", "rantai"]] },
  ] },
  { k: "kebijakan", ikon: "palu", sub: [
    { k: "aturan", satu: 1, hal: [["/regulasi", "regulasi"], ["/kebijakan", "linimasa"]] },
    { k: "izin", satu: 1, hal: [["/perizinan", "centang"], ["/sertifikasi", "berlian"]] },
    { k: "target", satu: 1, hal: [["/target", "bendera"], ["/program", "daftar2"], ["/kajian-program", "labu"], ["/jalan-uruguay", "daur"]] },
    { k: "debat", satu: 1, hal: [["/isu", "silang"], ["/dpr-energi", "mikrofon"], ["/sikap", "teks"]] },
  ] },
  { k: "pelaku", ikon: "direktori", sub: [
    { k: "direktori", satu: 1, hal: [["/direktori", "orang"], ["/jejaring", "sambung"], ["/o", "gedung", X], ["/anggota", "orang", X]] },
    { k: "petapelaku", satu: 1, hal: [["/sektor", "topik"], ["/korporat", "gedung"], ["/inovasi", "mahkota"]] },
    { k: "tenaga", hal: [["/kerja", "akademi"]] },
  ] },
  { k: "data", ikon: "analisis", sub: [
    { k: "temuan", satu: 1, hal: [["/ruang-analisis", "kalkulator"], ["/insight", "insight"], ["/analisis-lima", "kajian"], ["/cerita", "putar"]] },
    { k: "hitung", satu: 1, hal: [["/alat", "tablet"], ["/hitung", "tambah"], ["/kalkulator-dampak", "suka"]] },
    { k: "banding", satu: 1, hal: [["/indeks", "medali"], ["/banding", "banding"]] },
    { k: "metode", satu: 1, hal: [["/data", "tabel"], ["/dokumen-data", "pdf"], ["/metode", "metode"]] },
    { k: "rujukan", satu: 1, hal: [["/pustaka", "buku"], ["/topik", "wisuda"], ["/pengetahuan", "ringkasan"], ["/sejarah", "jejak"], ["/setor-dokumen", "unggah"], ["/pustaka_kebijakan", "kajian", X]] },
    { k: "belajar", satu: 1, hal: [["/panduan", "kamus"], ["/panduan-proyek", "jam"], ["/kebutuhan", "tanya"], ["/kenapa", "energi-baru"]] },
  ] },
  { k: "kabar", ikon: "berita", sub: [
    { k: "kabar", satu: 1, hal: [["/berita", "siaran"], ["/siaran-pers", "lonceng"], ["/media", "kutip"], ["/diskusi", "diskusi"], ["/siaran-pers-rinci", "siaran", X], ["/media_baca", "kutip", X], ["/media_tulis", "ubah", X]] },
    { k: "agenda", satu: 1, hal: [["/kalender", "kalender"], ["/acara", "tiket"], ["/event_detail", "kalender-bintang", X]] },
    { k: "dokumentasi", hal: [["/galeri", "kamera"], ["/video_detail", "video", X], ["/kredit-foto", "gambar", X]] },
  ] },
  { k: "meti", ikon: "perisai", sub: [
    { k: "profil", satu: 1, hal: [["/tentang", "info"], ["/roadmap", "tahun"], ["/produk-meti", "lencana"]] },
    { k: "organisasi", satu: 1, hal: [["/program-kerja", "daftar"], ["/meti-wilayah", "lokasi"], ["/bidang", "piala", X]] },
    { k: "dokumen", satu: 1, hal: [["/berkas", "unduh"], ["/arsip", "salin"], ["/ad-art", "survei"]] },
    { k: "mitra", satu: 1, hal: [["/mitra", "bagikan"], ["/sponsor", "bintang", { publik: 1 }]] },
  ] },
  { k: "akun", ikon: "kunci", sub: [
    { k: "sesi", hal: [["/masuk", "masuk", { menu: 0, publik: 1 }], ["/daftar", "daftar", { menu: 0, publik: 1 }], ["/aktivasi", "kunci", { menu: 0, publik: 1 }], ["/ganti-sandi", "kunci", { menu: 0, publik: 1 }], ["/langganan", "surel", { menu: 0, publik: 1 }]] },
    { k: "anggota", hal: [["/saya", "orang", TAB], ["/kta", "kartu", TAB], ["/ruang-kerja", "koper", TAB], ["/pemungutan-suara", "survei", TAB], ["/direktori-anggota", "direktori", TAB], ["/saran", "kutip", TAB],
      ["/profil-saya", "orang", X], ["/diikuti", "lonceng", X], ["/kotak-masuk", "surel", X], ["/pokja", "sambung", X], ["/buat-event", "tiket", X], ["/manfaat", "tag", X], ["/calon-pengurus", "piala", X], ["/isi-data", "ubah", X]] },
    { k: "verifikasi", hal: [["/kta_v", "qr", { menu: 0, publik: 1 }], ["/sertifikat_v", "qr", { menu: 0, publik: 1 }], ["/surat_v", "qr", { menu: 0, publik: 1 }]] },
    { k: "internal", hal: [["/admin", "kunci", X], ["/otorisasi", "centang", X], ["/portal", "presentasi", X], ["/meti-wilayah-kelola", "ubah", X], ["/kelola-halaman", "ubah", X], ["/persuratan", "surel", X], ["/sekretariat", "koper", X]] },
    { k: "sistemhal", hal: [["/404", "tanya", { menu: 0, publik: 1 }], ["/offline", "info", X], ["/gangguan", "peringatan", X]] },
  ] },
];
/** Kode kamus halaman: "/panas-bumi" menjadi "panas-bumi", "/" menjadi "beranda". */
export const kodeHal = (jalur) => jalur.slice(1) || "beranda";
export const SEMUA = SITUS.flatMap((g) => g.sub.flatMap((s) => s.hal.map(([jalur, ikon, o = {}]) => ({ jalur, ikon, grup: g.k, sub: s.k, menu: o.menu !== 0, tab: !!o.tab, satu: !!s.satu, publik: !!o.publik }))));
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
  // anggota keluarga selain pintunya mendapat satu tingkat lagi: Wilayah, Provinsi dan kabupaten, Atlas
  const pintu = r.satu ? g.find((x) => x.sub === r.sub && x.menu) : null;
  return { grup: r.grup, keluarga: pintu && pintu !== r && r.menu ? { sub: r.sub, jalur: pintu.jalur } : null, awal: (g.find((x) => x.menu) ?? g.find((x) => x.jalur === "/saya") ?? g[0]).jalur, daftar, hal: r, rinci: r.jalur !== jalur.replace(/\/$/, "") };
}
/** Halaman satu subkelompok dengan jalur ini (untuk subnav). */
export const saudara = (jalur) => { const r = rumah(jalur); return r ? SEMUA.filter((x) => x.grup === r.grup && x.sub === r.sub && (x.menu || x.tab)) : []; };
