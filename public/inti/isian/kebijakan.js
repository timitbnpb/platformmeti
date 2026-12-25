/* Spek isian kelompok kebijakan (bentuknya di spek.js). */
import { PROV } from "../prov_singkat.js";

const buang = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v != null));
/* Nilai lama yang akan ditolak pemeriksa (di luar pilihan, bukan tanggal ISO, teks yang menyebut NIK kepabeanan) tidak ikut
   ke formulir: barisnya tetap bisa dibetulkan dan nilai itu tidak tersentuh. Spasi ganda dirapikan seperti pemeriksa, supaya tidak terhitung beda. */
const uraiMedan = (medan, b) => buang(Object.fromEntries(medan.map(({ nama, jenis, opsi }) => {
  const v = b[nama];
  if ((jenis === "pilih" && !opsi.includes(v)) || (jenis === "tanggal" && !/^\d{4}-\d{2}-\d{2}$/.test(v))) return [nama, null];
  if (jenis === "banyak") return [nama, v?.filter((x) => opsi.includes(x))];
  if ((jenis === "teks" || jenis === "panjang") && typeof v === "string") return [nama, /\bNIK\b/i.test(v) ? null : jenis === "teks" ? v.replace(/\s+/g, " ").trim() : v];
  return [nama, v];
})));
const jejak = (b, isi, meta) => ({ ...b.sumber_isian, ...Object.fromEntries(Object.keys(isi).map((k) => [k, meta.sumber_url])) });
const host = (u) => new URL(u).hostname.replace(/^www\./, "");
/** Spek satu berkas: kolom baris sama dengan nama medan; `tambah` kolom wajib halaman untuk baris baru, `turunan` kolom yang ikut berubah saat dibetulkan. */
const spek = ({ tambah = () => ({}), turunan = () => ({}), ...s }) => ({
  kelompok: "kebijakan", jalur: ["baris"], kunci: "id",
  susun: (isi, meta) => ({ id: meta.id, ...tambah(isi, meta), ...isi, sumber_isian: jejak({}, isi, meta) }),
  urai: (b) => uraiMedan(s.medan, b),
  ubah: (b, isi, meta) => ({ ...b, ...isi, ...turunan(b, isi, meta), sumber_isian: jejak(b, isi, meta) }),
  ...s,
});

const SEKTOR = ["surya", "bayu", "hidro", "panas-bumi", "bioenergi", "biomassa-sampah", "nuklir", "hidrogen", "laut", "penyimpanan", "jaringan", "efisiensi", "elektrifikasi", "karbon", "pembiayaan", "kebijakan", "industri", "transisi-adil", "riset-data"];
const TAHAP_PROYEK = ["rencana", "izin", "konstruksi", "beroperasi", "ditunda", "dibatalkan"];
const LANGKAH = ["usul", "prolegnas", "pembahasan", "pengesahan", "diundangkan"];

const regulasi = [
  { nama: "jenis", jenis: "pilih", wajib: true, opsi: ["uu", "perppu", "pp", "perpres", "keppres", "inpres", "permen", "kepmen", "ojk", "perda", "lainnya"] },
  { nama: "nomor", jenis: "teks", wajib: true, maks: 60 },
  { nama: "tahun", jenis: "angka", bulat: true, wajib: true, min: 1945, maks: 2100 },
  { nama: "judul", jenis: "teks", wajib: true, maks: 600 },
  { nama: "instansi_penerbit", jenis: "teks", wajib: true, maks: 160 },
  { nama: "status", jenis: "pilih", wajib: true, opsi: ["berlaku", "diubah", "dicabut", "rancangan"] },
  { nama: "tanggal_ditetapkan", jenis: "tanggal" },
  { nama: "tanggal_diundangkan", jenis: "tanggal" },
  { nama: "topik", jenis: "banyak", wajib: true, opsi: ["energi_umum", "perencanaan", "perizinan", "harga", "insentif", "jaringan", "efisiensi", "karbon", "tkdn", "surya", "angin", "hidro", "panas_bumi", "bioenergi", "hidrogen", "nuklir", "energi_baru_umum", "kendaraan_listrik"] },
  { nama: "ringkasan", jenis: "panjang", wajib: true, maks: 1500 },
  { nama: "url_sumber", jenis: "tautan" },
  { nama: "url_pdf", jenis: "tautan" },
];

const pendanaan = [
  { nama: "jenis_entri", jenis: "pilih", wajib: true, opsi: ["skema", "proyek"] },
  { nama: "nama", jenis: "teks", wajib: true, maks: 200 },
  { nama: "pemberi", jenis: "teks", wajib: true, maks: 160 },
  { nama: "jenis", jenis: "pilih", wajib: true, opsi: ["hibah", "hibah G2G", "hibah multilateral", "pinjaman", "pinjaman lunak", "blended", "obligasi hijau", "JETP", "dana iklim", "dana riset", "instrumen domestik", "asuransi risiko", "kredit karbon", "insentif fiskal"] },
  { nama: "status", jenis: "pilih", opsi: ["persiapan", "disetujui", "berjalan", "selesai", "batal", "terbit", "konstruksi", "beroperasi", "tersertifikasi", "terdaftar", "terdaftar terlambat verifikasi", "desain tersertifikasi", "pengajuan registrasi", "terdaftar daftar awal"] },
  { nama: "sektor", jenis: "banyak", wajib: true, opsi: SEKTOR },
  { nama: "sasaran", jenis: "banyak", opsi: ["pemerintah", "kementerian", "pemerintah daerah", "BUMN", "BUMD", "swasta", "pelaku usaha", "industri", "pengembang proyek", "lembaga keuangan", "investor", "perguruan tinggi", "lembaga riset", "peneliti", "dosen", "LSM", "masyarakat"] },
  { nama: "uraian", jenis: "panjang", maks: 1500 },
  { nama: "cara", jenis: "daftar", maks: 10 },
  { nama: "url", jenis: "tautan", label: "is.m.url_resmi" },
  { nama: "nilai", jenis: "angka", maks: 1e16 },
  { nama: "mata_uang", jenis: "pilih", opsi: ["USD", "IDR"] },
  { nama: "besaran", jenis: "teks", maks: 160 },
  { nama: "tahun", jenis: "angka", bulat: true, min: 1945, maks: 2100 },
  { nama: "selesai", jenis: "angka", bulat: true, min: 1945, maks: 2100, label: "is.m.tahun_selesai" },
  { nama: "penerima", jenis: "teks", maks: 200 },
  { nama: "negara", jenis: "teks", maks: 60 },
];

const profil = [
  { nama: "nama", jenis: "teks", wajib: true, maks: 160 },
  { nama: "jenis_pendana", jenis: "pilih", wajib: true, opsi: ["pemerintah donor", "multilateral", "skema publik", "swasta", "JETP"] },
  { nama: "instrumen", jenis: "banyak", opsi: ["hibah", "utang", "ekuitas", "campuran"] },
  { nama: "teknologi", jenis: "banyak", opsi: ["surya", "bayu", "hidro", "panas-bumi", "bioenergi", "biomassa-sampah", "penyimpanan", "hidrogen", "nuklir"] },
  { nama: "wilayah", jenis: "banyak", opsi: ["nasional", ...Object.keys(PROV)] },
  { nama: "tahap", jenis: "banyak", opsi: TAHAP_PROYEK },
  { nama: "tiket_min_usd", jenis: "angka" },
  { nama: "tiket_maks_usd", jenis: "angka" },
];

const insentif = [
  { nama: "jenis", jenis: "pilih", wajib: true, opsi: ["fiskal", "nonfiskal"] },
  { nama: "instrumen", jenis: "teks", wajib: true, maks: 200 },
  { nama: "nomor_aturan", jenis: "teks", wajib: true, maks: 160 },
  { nama: "status_berlaku", jenis: "pilih", wajib: true, opsi: ["berlaku", "berlaku-belum-dicek", "dicabut"] },
  { nama: "teknologi", jenis: "daftar", wajib: true, maks: 10 },
  { nama: "syarat_ringkas", jenis: "panjang", wajib: true, maks: 1500 },
  { nama: "basis_syarat", jenis: "pilih", opsi: ["judul", "teks"] },
  { nama: "berlaku_sampai", jenis: "tanggal" },
  { nama: "regulasi_id", jenis: "teks", maks: 120 },
];

/* jenis_insentif hanya yang punya pil di /investasi (keuangan_hijau.js JIF); nilai lain menggagalkan halaman. Tanggal ditulis seperti di JDIH ("23 Oktober 2008"). */
const fiskal = [
  { nama: "jenis_insentif", jenis: "pilih", wajib: true, opsi: ["bea-masuk", "ppn-dtp", "ppn", "ppnbm-dtp", "tax-allowance", "tax-holiday"] },
  { nama: "instrumen", jenis: "teks", wajib: true, maks: 240 },
  { nama: "nomor_aturan", jenis: "teks", wajib: true, maks: 160 },
  { nama: "judul_resmi", jenis: "teks", wajib: true, maks: 600 },
  { nama: "status_berlaku", jenis: "pilih", wajib: true, opsi: ["berlaku", "tidak-berlaku"] },
  { nama: "teknologi", jenis: "daftar", wajib: true, maks: 10 },
  { nama: "tanggal_berlaku", jenis: "teks", wajib: true, maks: 40 },
  { nama: "tanggal_penetapan", jenis: "teks", maks: 40 },
  { nama: "regulasi_id", jenis: "teks", maks: 120 },
];

const hibah = [
  { nama: "nama", jenis: "teks", wajib: true, maks: 200 },
  { nama: "sektor", jenis: "banyak", wajib: true, opsi: SEKTOR },
];
/* Tautan di tab Riset berlabel "OpenAlex", jadi sumber lain hanya dicatat di sumber_isian. */
const openalex = (meta) => (host(meta.sumber_url) === "openalex.org" ? { sumber_url: meta.sumber_url } : {});

const proses = [
  { nama: "nama", jenis: "teks", wajib: true, maks: 200 },
  { nama: "instansi", jenis: "teks", wajib: true, maks: 160 },
  { nama: "tahap", jenis: "pilih", wajib: true, opsi: LANGKAH },
  { nama: "tanggal", jenis: "tanggal", wajib: true },
  { nama: "catatan", jenis: "panjang", maks: 600 },
];
const sumberProses = (meta) => ({ label: host(meta.sumber_url), url: meta.sumber_url, diverifikasi_ke_dpr: false });
const tanpaInstansi = ({ instansi, ...isi }) => isi;
/* Pelacak /kebijakan (kebijakan_info.json) memuat entri yang sama dengan /regulasi (kebijakan_proses.json). */
const pelacak = {
  berkas: "kebijakan_info", jalur: ["pelacak"], kunci: "id",
  susun: (isi, meta) => ({ id: meta.id, jenis: "ruu", instansi: isi.instansi, nama: isi.nama, tahap: isi.tahap, tanggal: isi.tanggal, catatan: isi.catatan ?? null, url: meta.sumber_url, label: host(meta.sumber_url), dpr_terverifikasi: false, langkah: LANGKAH }),
  // catatan "resmi" DPR menyebut tahap lama, jadi dibuang saat tahap berubah
  ubah(b, isi, meta) {
    const h = { ...b, ...isi, ...((isi.tahap || isi.tanggal) && { url: meta.sumber_url, label: host(meta.sumber_url) }) };
    if (isi.tahap) { delete h.resmi; h.dpr_terverifikasi = false; }
    return h;
  },
};

const masukan = [
  { nama: "tanggal", jenis: "tanggal", wajib: true },
  { nama: "judul", jenis: "teks", wajib: true, maks: 300 },
  { nama: "mitra", jenis: "daftar", maks: 10 },
  { nama: "label", jenis: "teks", maks: 80 },
];

const rilis = [
  { nama: "nama", jenis: "teks", wajib: true, maks: 160 },
  { nama: "penerbit", jenis: "teks", wajib: true, maks: 160 },
  { nama: "edisi", jenis: "angka", bulat: true, wajib: true, min: 1990, maks: 2100 },
  { nama: "bulan", jenis: "angka", bulat: true, min: 1, maks: 12 },
  { nama: "perkiraan", jenis: "angka", bulat: true, min: 1990, maks: 2100 },
  { nama: "url", jenis: "tautan", label: "is.m.url_resmi" },
];
const lewat = (perkiraan, meta) => perkiraan != null && perkiraan < Number(meta.tanggal.slice(0, 4));

const libur = [
  { nama: "tanggal", jenis: "tanggal", wajib: true },
  { nama: "nama", jenis: "teks", wajib: true, maks: 160 },
  { nama: "singkat", jenis: "teks", wajib: true, maks: 30 },
  { nama: "jenis", jenis: "pilih", wajib: true, opsi: ["libur_nasional", "cuti_bersama"] },
];

export default [
  {
    kode: "regulasi", kelompok: "kebijakan", ikon: "regulasi", berkas: "regulasi", jalur: ["baris"], kunci: "id", halaman: "/regulasi", rinci: "/regulasi?id=",
    judul: (isi) => isi.judul,
    medan: regulasi,
    susun: (isi, meta) => ({
      id: meta.id, tanggal_ditetapkan: null, tanggal_diundangkan: null, url_pdf: null, ...isi, url_sumber: isi.url_sumber || meta.sumber_url,
      tanggal_ambil: meta.tanggal, tingkat_bukti: meta.bukti, sumber_isian: jejak({}, isi, meta),
    }),
    urai: (b) => uraiMedan(regulasi, b),
    ubah: (b, isi, meta) => ({ ...b, ...isi, sumber_isian: jejak(b, isi, meta) }),
  },
  spek({
    kode: "pendanaan", ikon: "kartu", berkas: "pendanaan", jalur: ["pendanaan"], halaman: "/direktori?tampil=pendanaan", judul: (isi) => isi.nama, medan: pendanaan,
    cek: (isi, cara) => (cara !== "ubah" && isi.nilai != null && !isi.mata_uang ? [{ medan: "mata_uang", kode: "wajib" }] : []),
    tambah: (isi, meta) => ({
      url: meta.sumber_url, sumber: [{ url: meta.sumber_url, tanggal: meta.tanggal }], sumber_url: meta.sumber_url, tanggal_periksa: meta.tanggal, tingkat_bukti: meta.bukti,
      ...(isi.mata_uang === "USD" && isi.nilai != null && { nilai_usd: isi.nilai }),
    }),
    // nilai_usd dipakai grafik; nilai rupiah tidak dikonversi di sini (kurs milik pipa)
    turunan: (b, isi, meta) => ({
      sumber: [...(b.sumber || []), { url: meta.sumber_url, tanggal: meta.tanggal }],
      ...((isi.nilai != null || isi.mata_uang) && { nilai_usd: (isi.mata_uang ?? b.mata_uang) === "USD" ? isi.nilai ?? b.nilai : null }),
    }),
  }),
  spek({
    kode: "pendana_profil", ikon: "gedung", berkas: "pendana_profil", halaman: "/saya", judul: (isi) => isi.nama, medan: profil,
    cek: (isi) => (isi.tiket_min_usd > isi.tiket_maks_usd ? [{ medan: "tiket_maks_usd", kode: "rentang" }] : []),
    tambah: (isi, meta) => ({
      instrumen: [], teknologi: [], wilayah: [], tahap: [], tiket_min_usd: null, tiket_maks_usd: null, asal_bidang: {}, jumlah_skema: 0, jumlah_proyek: 0,
      sumber_url: meta.sumber_url, tanggal_periksa: meta.tanggal, tingkat_bukti: meta.bukti,
    }),
    // bidang yang dibetulkan tidak lagi "teramati" dari portofolio
    turunan: (b, isi) => ({ asal_bidang: { ...b.asal_bidang, ...((isi.tiket_min_usd != null || isi.tiket_maks_usd != null) && { tiket: null }), ...(isi.tahap && { tahap: null }) } }),
  }),
  spek({
    kode: "insentif", ikon: "kalkulator", berkas: "insentif", halaman: "/investasi", judul: (isi) => isi.instrumen, medan: insentif,
    tambah: (isi, meta) => ({ kelompok: "insentif", regulasi_id: null, berlaku_sampai: null, basis_syarat: "judul", sumber_id: null, sumber_url: meta.sumber_url, tanggal: meta.tanggal, tingkat_bukti: meta.bukti }),
    turunan: (b, isi, meta) => ({ sumber_url: meta.sumber_url, tanggal: meta.tanggal }),
  }),
  spek({
    kode: "insentif_fiskal", ikon: "kalkulator", berkas: "insentif_fiskal", halaman: "/investasi#pembiayaan", judul: (isi) => isi.instrumen, medan: fiskal,
    tambah: (isi, meta) => ({ kelompok: "insentif-fiskal", regulasi_id: null, tanggal_penetapan: null, basis_syarat: "judul", sumber_id: null, sumber_url: meta.sumber_url, tanggal: meta.tanggal, tingkat_bukti: meta.bukti }),
    turunan: (b, isi, meta) => ({ sumber_url: meta.sumber_url, tanggal: meta.tanggal }),
  }),
  spek({
    kode: "hibah_riset", ikon: "buku", berkas: "hibah_riset", jalur: [], halaman: "/direktori?tampil=riset", judul: (isi) => isi.nama, medan: hibah,
    // jumlah karya adalah hitungan OpenAlex: tanpa formulir (I-6), baris baru tanpa angka
    tambah: (isi, meta) => ({ total: null, per_sektor: {}, ...openalex(meta), tanggal_periksa: meta.tanggal, tingkat_bukti: meta.bukti }),
    turunan: (b, isi, meta) => openalex(meta),
  }),
  spek({
    kode: "kebijakan_proses", ikon: "linimasa", berkas: "kebijakan_proses", halaman: "/regulasi", judul: (isi) => isi.nama, medan: proses,
    susun: (isi, meta) => ({ id: meta.id, jenis: "ruu", langkah: LANGKAH, catatan: null, ...tanpaInstansi(isi), sumber: sumberProses(meta) }),
    urai: (b, { kebijakan_info: p } = {}) => buang({ ...uraiMedan(proses, b), instansi: p?.instansi }),
    ubah: (b, isi, meta) => ({ ...b, ...tanpaInstansi(isi), ...((isi.tahap || isi.tanggal) && { sumber: sumberProses(meta) }) }),
    ikut: [pelacak],
  }),
  spek({
    // baris masukan tanpa id: kuncinya judul
    kode: "kebijakan_masukan", ikon: "bagikan", berkas: "kebijakan_info", jalur: ["masukan"], kunci: "judul", halaman: "/kebijakan", judul: (isi) => isi.judul, medan: masukan,
    susun: (isi, meta) => ({ tanggal: isi.tanggal, judul: isi.judul, mitra: isi.mitra ?? [], url: meta.sumber_url, label: isi.label ?? host(meta.sumber_url), bukti: meta.bukti }),
    ubah: (b, isi, meta) => ({ ...b, ...isi, url: meta.sumber_url }),
  }),
  spek({
    kode: "kalender_rilis", ikon: "kalender", berkas: "kalender_rilis", halaman: "/kalender", judul: (isi) => isi.nama, medan: rilis,
    tambah: (isi, meta) => ({ bulan: null, perkiraan: null, lewat: lewat(isi.perkiraan, meta), url: meta.sumber_url, berkas: null }),
    turunan: (b, isi, meta) => (isi.perkiraan != null ? { lewat: lewat(isi.perkiraan, meta) } : {}),
  }),
  spek({
    // baris libur tanpa id: kuncinya tanggal (satu baris per tanggal)
    kode: "libur", ikon: "bintang", berkas: "libur", kunci: "tanggal", halaman: "/kalender", judul: (isi) => isi.nama, medan: libur,
    susun: (isi, meta) => ({ tanggal: isi.tanggal, nama: isi.nama, singkat: isi.singkat, jenis: isi.jenis, sumber_url: meta.sumber_url, tanggal_periksa: meta.tanggal }),
    ubah: (b, isi, meta) => ({ ...b, ...isi, sumber_url: meta.sumber_url, tanggal_periksa: meta.tanggal }),
  }),
];
