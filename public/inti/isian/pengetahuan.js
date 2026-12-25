/* Spek isian kelompok pengetahuan (bentuknya di spek.js).
   Tidak dibuat: sertifikasi (tiap keterangan di sertifikasi.json wajib menunjuk kamus `sumber` di akar berkas, yang tidak bisa ditambah mesin;
   sertifikasi.js galat tanpa kuncinya) dan podcast (podcast.json tidak dibaca layar mana pun).
   Baris tanpa id memakai kunci dari isinya (nama, kampus, url, sumber_url); medan kunci tidak boleh dibetulkan, supaya sasaran tetap ketemu. */
import { PROV } from "../prov_singkat.js";

const buang = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v != null && v !== ""));
const pilihan = (isi, nama) => Object.fromEntries(nama.filter((k) => isi[k] != null).map((k) => [k, isi[k]]));
const host = (u) => new URL(u).hostname.replace(/^www\./, "");
/** Teks dua bahasa: tidak berubah = terjemahan lama dipertahankan; berubah = teks baru untuk keduanya, supaya terjemahan basi tidak tampil. */
const dwi = (s, lama) => (lama?.id === s ? lama : { id: s, en: s });
const larik = (baris, lama = []) => baris.map((s) => dwi(s, lama.find((o) => o.id === s)));
const lajur = (s) => s.split("\n").map((x) => x.trim()).filter(Boolean);
const gabung = (d) => (d?.length ? d.map((x) => x.id).join("\n") : undefined);
const asal = (meta) => ({ sumber_url: meta.sumber_url, tanggal_periksa: meta.tanggal, tingkat_bukti: meta.bukti });
const idBaru = (meta) => ({ id: meta.id });
const YT = /^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|live\/)|youtu\.be\/)([\w-]{11})(?![\w-])/;

/** Spek dari peta medan ke baris. sama: medan bernama sama; dua: medan sama yang disimpan {id, en}; ke dan dari: sisanya; awal: isi baris baru;
 *  tetap: medan kunci (hanya entri baru); cek: aturan tambahan. */
function jenis({ kelompok = "pengetahuan", kunci = "id", sama = [], dua = [], ke, dari, awal = idBaru, tetap = [], cek, ...s }) {
  const tulis = (isi, lama, meta) => ({
    ...pilihan(isi, sama), ...Object.fromEntries(dua.filter((k) => isi[k] != null).map((k) => [k, dwi(isi[k], lama[k])])), ...ke?.(isi, lama, meta),
  });
  return {
    kelompok, kunci, judul: (isi) => isi.nama ?? isi.judul ?? isi.mitos, rinci: s.halaman, ...s,
    cek: (isi, cara) => [...(cara === "ubah" ? tetap.filter((k) => isi[k] != null).map((medan) => ({ medan, kode: "asing" })) : []), ...(cek?.(isi, cara) ?? [])],
    susun: (isi, meta) => ({ ...awal(meta, isi), ...tulis(isi, {}, meta) }),
    urai: (b) => buang({ ...pilihan(b, sama), ...Object.fromEntries(dua.map((k) => [k, b[k]?.id])), ...dari?.(b) }),
    ubah: (b, isi, meta) => (Object.keys(isi).length
      ? { ...b, ...tulis(isi, b, meta), sumber_isian: { ...b.sumber_isian, ...Object.fromEntries(Object.keys(isi).map((k) => [k, meta.sumber_url])) } }
      : b),
  };
}

const teks = (nama, maks, lain) => ({ nama, jenis: "teks", maks, ...lain });
const panjang = (nama, maks, lain) => ({ nama, jenis: "panjang", maks, ...lain });
const pilih = (nama, opsi, lain) => ({ nama, jenis: "pilih", opsi, ...lain });
const banyak = (nama, opsi, lain) => ({ nama, jenis: "banyak", opsi, ...lain });
const daftar = (nama, maks, lain) => ({ nama, jenis: "daftar", maks, ...lain });
const tanggal = (nama, lain) => ({ nama, jenis: "tanggal", ...lain });
const tautan = (nama, lain) => ({ nama, jenis: "tautan", ...lain });
const angka = (nama, min, maks, lain) => ({ nama, jenis: "angka", bulat: true, min, maks, ...lain });
const W = { wajib: true };

const SEKTOR = ["surya", "bayu", "hidro", "panas-bumi", "bioenergi", "biomassa-sampah", "nuklir", "hidrogen", "laut", "penyimpanan", "jaringan", "efisiensi", "elektrifikasi", "karbon", "pembiayaan", "kebijakan", "industri", "transisi-adil", "riset-data"];
const TEK = ["surya", "bayu", "hidro", "panas-bumi", "bioenergi", "biomassa-sampah", "penyimpanan", "hidrogen", "nuklir"];

/* ---------- direktori: inovasi, riset, sistem data ---------- */
const inovasi = jenis({
  kode: "inovasi", ikon: "labu", berkas: "inovasi", jalur: ["inovasi"], halaman: "/direktori?tampil=inovasi", rinci: "/direktori?tampil=inovasi#in-",
  medan: [
    teks("nama", 200, W), pilih("jenis", ["alat", "sistem", "produk", "proses", "material", "layanan"], W), banyak("sektor", SEKTOR, W),
    pilih("status", ["purwarupa", "uji lapangan", "terpasang", "dikomersialkan", "berhenti"]), panjang("ringkasan", 800, W), panjang("masalah", 1200),
    panjang("cara_kerja", 1200), teks("pembuat", 200, W), { nama: "pembuat_id", jenis: "org" }, daftar("mitra", 20), angka("tahun", 1950, 2100),
    angka("trl", 1, 9), panjang("klaim", 600), teks("kota", 100), { nama: "prov", jenis: "prov" }, tautan("web"),
  ],
  sama: ["nama", "jenis", "sektor", "status", "ringkasan", "masalah", "cara_kerja", "mitra", "tahun", "trl", "klaim", "web"],
  awal: (meta) => ({ id: meta.id, status: null, mitra: [], pembuat: [], sumber: [{ url: meta.sumber_url, tanggal: meta.tanggal }], diperiksa: meta.tanggal, tingkat_bukti: meta.bukti }),
  ke(isi, lama) {
    const h = {}, [p, ...lain] = lama.pembuat || [];
    if (isi.pembuat != null || isi.pembuat_id != null) {
      const x = { ...p };
      if (isi.pembuat != null && isi.pembuat !== x.nama) { x.nama = isi.pembuat; delete x.lembaga_id; } // id lembaga milik pembuat lama
      if (isi.pembuat_id != null) x.lembaga_id = isi.pembuat_id;
      h.pembuat = [x, ...lain];
    }
    if (isi.mitra && JSON.stringify(isi.mitra) !== JSON.stringify(lama.mitra)) h.mitra_peran = []; // lembar membaca mitra_peran lebih dulu
    const prov = PROV[isi.prov]?.[0];
    if (isi.kota != null || prov) {
      const l = { ...lama.lokasi_uji };
      if ((isi.kota != null && isi.kota !== l.kota) || (prov && prov !== l.provinsi)) { delete l.lat; delete l.lng; delete l.presisi; } // titik lama milik tempat lama
      h.lokasi_uji = { ...l, ...(isi.kota != null && { kota: isi.kota }), ...(prov && { provinsi: prov }) };
    }
    return h;
  },
  dari: (b) => ({
    pembuat: b.pembuat?.[0]?.nama, pembuat_id: b.pembuat?.[0]?.lembaga_id, kota: b.lokasi_uji?.kota,
    prov: Object.keys(PROV).find((k) => PROV[k][0] === b.lokasi_uji?.provinsi),
  }),
});

const DAFTAR_DWI = ["cara_kerja", "komponen", "langkah_awal"], SATU_DWI = ["nama", "masalah", "trl_dasar", "alasan_kesiapan", "siapa_bisa_memulai", "syarat", "risiko"];
const cocokBaris = (x) => `${x.wilayah.id}: ${x.alasan.id}`;
const teknologi = jenis({
  kode: "inovasi_terapan", ikon: "tek-surya", berkas: "inovasi_terapan", jalur: ["teknologi"], halaman: "/penerapan#inovasi",
  medan: [
    teks("nama", 200, W), pilih("golongan", ["surya", "angin", "hidro", "panas-bumi", "bioenergi", "sampah-energi", "baterai", "penyimpanan", "hidrogen", "jaringan", "digital", "pasar", "transportasi"], W),
    panjang("masalah", 1500, W), panjang("cara_kerja", 2000, W), panjang("manfaat", 3000, W), panjang("komponen", 1200), panjang("cocok_di", 2000),
    panjang("langkah_awal", 2000), angka("trl", 1, 9, W), panjang("trl_dasar", 600), pilih("kesiapan", ["0", "1", "2", "3", "4"], W),
    panjang("alasan_kesiapan", 600), panjang("siapa_bisa_memulai", 600), panjang("syarat", 800), panjang("risiko", 800),
  ],
  sama: ["golongan", "trl"], dua: SATU_DWI,
  awal: (meta) => ({ id: meta.id, komponen: [], cocok_di: [], langkah_awal: [], cara_kerja: [], manfaat: [], biaya: null, lama_bulan: null, halaman: null, sumber: [] }),
  ke(isi, lama) {
    const h = {};
    for (const k of DAFTAR_DWI) if (isi[k] != null) h[k] = larik(lajur(isi[k]), lama[k]);
    if (isi.manfaat != null) h.manfaat = lajur(isi.manfaat).map((s) => lama.manfaat?.find((m) => m.isi.id === s) ?? { isi: dwi(s), jenis_bukti: "klaim", nilai: null, satuan: null, sumber: [] });
    if (isi.cocok_di != null) h.cocok_di = lajur(isi.cocok_di).map((s) => {
      const [wilayah, ...alasan] = s.split(": ");
      return lama.cocok_di?.find((x) => cocokBaris(x) === s) ?? { wilayah: dwi(wilayah), alasan: dwi(alasan.join(": ")) };
    });
    if (isi.kesiapan != null) h.kesiapan_indonesia = Number(isi.kesiapan);
    return h;
  },
  dari: (b) => ({
    ...Object.fromEntries(DAFTAR_DWI.map((k) => [k, gabung(b[k])])), manfaat: gabung(b.manfaat?.map((m) => m.isi)),
    cocok_di: b.cocok_di?.map(cocokBaris).join("\n"), kesiapan: b.kesiapan_indonesia == null ? undefined : String(b.kesiapan_indonesia),
  }),
});

const riset = jenis({
  kode: "riset", ikon: "buku", berkas: "riset", jalur: [], halaman: "/direktori?tampil=riset",
  medan: [
    teks("judul", 500, W), daftar("penulis", 500, W), teks("jurnal", 300), teks("kampus", 200), angka("tahun", 1950, 2100, W),
    banyak("sektor", SEKTOR, W), teks("doi", 120), { nama: "prov", jenis: "prov" },
  ],
  sama: ["judul", "penulis", "jurnal", "kampus", "tahun", "sektor", "doi"],
  // sumber selain "openalex" tampil sebagai repositori; url dibaca lembar rinci, sumber_url dibaca kartu
  awal: (meta) => ({ id: meta.id, penulis: [], sektor: [], wilayah: [], sumber: "isian", url: meta.sumber_url, ...asal(meta) }),
  ke: (isi, lama) => (isi.prov != null && isi.prov !== lama.wilayah?.[0]?.prov ? { wilayah: [{ prov: isi.prov }] } : {}),
  dari: (b) => ({ prov: b.wilayah?.[0]?.prov }),
});

const SD_SAMA = ["nama", "kepanjangan", "pemilik", "lembaga_id", "uraian", "sektor", "jenis_data", "cakupan", "frekuensi", "format", "akses", "portal_url", "cara_minta", "lisensi"];
const sistemData = jenis({
  kode: "sistem_data", ikon: "tabel", berkas: "sistem_data", jalur: ["sistem"], halaman: "/direktori?tampil=sistem_data",
  medan: [
    teks("nama", 200, W), teks("kepanjangan", 300), teks("pemilik", 200, W), { nama: "lembaga_id", jenis: "org" }, panjang("uraian", 1500, W),
    banyak("sektor", SEKTOR, W), daftar("jenis_data", 30), teks("cakupan", 120), teks("frekuensi", 80), daftar("format", 20),
    pilih("akses", ["terbuka", "api-terbuka", "api-kunci", "login", "permohonan", "tertutup"], W), tautan("portal_url", W), panjang("cara_minta", 800),
    panjang("lisensi", 600), { nama: "internasional", jenis: "cek" },
  ],
  sama: SD_SAMA,
  awal: (meta) => ({ id: meta.id, lembaga_id: null, jenis_data: [], format: [], cakupan_internasional: false, dipakai_pantau: false, sumber: [{ url: meta.sumber_url }], diperiksa: meta.tanggal, ...asal(meta) }),
  ke: (isi) => (isi.internasional == null ? {} : { cakupan_internasional: isi.internasional }),
  dari: (b) => ({ internasional: b.cakupan_internasional }),
});

/* ---------- kerja: program, prodi, LSP ---------- */
const karier = jenis({
  kode: "kerja_karier", ikon: "wisuda", berkas: "kerja_karier", jalur: ["program"], kunci: "sumber_url", halaman: "/kerja#program", rinci: "/kerja?entri=",
  medan: [
    teks("judul", 200, W), teks("penyelenggara", 200, W), pilih("jenis", ["kerja", "magang", "vokasi", "beasiswa"], W), banyak("bidang", TEK),
    teks("tingkat", 200, W), panjang("ringkas", 800, W), tanggal("buka"), tanggal("tutup"),
  ],
  sama: ["penyelenggara", "jenis", "bidang", "buka", "tutup"], dua: ["judul", "tingkat", "ringkas"],
  awal: (meta) => ({ bidang: [], buka: null, tutup: null, sumber_url: meta.sumber_url, tanggal_periksa: meta.tanggal }),
  cek: (isi) => (isi.buka && isi.tutup && isi.tutup < isi.buka ? [{ medan: "tutup", kode: "rentang" }] : []),
});

const prodi = jenis({
  kode: "kerja_prodi", ikon: "akademi", berkas: "kerja_vokasi", jalur: ["prodi"], kunci: "kampus", halaman: "/kerja#vokasi", rinci: "/kerja?entri=",
  medan: [teks("nama", 200, W), teks("kampus", 200, W), pilih("jenis", ["politeknik", "perguruan-tinggi"], W), { nama: "prov", jenis: "prov", wajib: true }, panjang("catatan", 400)],
  sama: ["nama", "kampus", "jenis", "catatan"], tetap: ["kampus"],
  awal: (meta) => ({ catatan: "", lulusan_per_tahun: null, ...asal(meta) }),
  ke: (isi) => (isi.prov == null ? {} : { provinsi: isi.prov }),
  dari: (b) => ({ prov: b.provinsi }),
});

const lsp = jenis({
  kode: "kerja_lsp", ikon: "lencana", berkas: "kerja_vokasi", jalur: ["lsp"], kunci: "nama", halaman: "/kerja#vokasi", rinci: "/kerja?entri=",
  medan: [teks("nama", 200, W), pilih("jenis", ["LSP Pihak Kesatu", "LSP Pihak Kedua", "LSP Pihak Ketiga"], W), { nama: "prov", jenis: "prov" }, daftar("skema_ebt", 100, W)],
  sama: ["nama", "jenis", "skema_ebt"], tetap: ["nama"],
  awal: (meta) => ({ provinsi: null, skema_ebt: [], ...asal(meta) }),
  ke: (isi) => (isi.prov == null ? {} : { provinsi: isi.prov }),
  dari: (b) => ({ prov: b.provinsi }),
});

/* ---------- media ---------- */
const galeri = jenis({
  kode: "galeri", ikon: "gambar", berkas: "galeri", jalur: ["baris"], halaman: "/galeri", rinci: "/galeri#foto-",
  medan: [teks("judul", 200, W), tanggal("tanggal", W), teks("event", 120), tautan("liputan"), teks("hak", 160, W), { nama: "foto", jenis: "gambar" }],
  sama: ["judul", "tanggal", "event", "liputan", "hak"],
  awal(meta) {
    if (!meta.gambar?.[0]) throw new Error("tanpa_foto"); // gabungIsian melewati entri ini sampai ada fotonya
    return { id: meta.id, event: null };
  },
  ke: (isi, lama, meta) => (meta?.gambar?.[0] ? { file: meta.gambar[0] } : {}),
  cek: (isi) => (isi.hak != null && !/\bMETI\b/.test(isi.hak) ? [{ medan: "hak", kode: "opsi" }] : []), // halaman hanya memuat foto berhak METI
});

const video = jenis({
  kode: "video", ikon: "video", berkas: "video", jalur: ["baris"], halaman: "/galeri#video", rinci: "/video/",
  medan: [tautan("url", { ...W, label: "is.m.url_video" }), teks("judul", 200, W), teks("kanal", 120, W), pilih("jenis", ["media", "kreator", "resmi"], W), tanggal("terbit", W), angka("menit", 1, 1000)],
  sama: ["judul", "kanal", "jenis"],
  awal: (meta) => ({ durasi_detik: 0, tanggal_ambil: meta.tanggal }),
  ke(isi, lama) {
    const h = {}, id = isi.url && YT.exec(isi.url)?.[1];
    if (id) Object.assign(h, { id, url: isi.url }); // id YouTube dipakai gambar mini dan pemutar
    if (isi.terbit != null && isi.terbit !== lama.terbit?.slice(0, 10)) h.terbit = isi.terbit + "T00:00:00Z";
    if (isi.menit != null && isi.menit !== Math.round(lama.durasi_detik / 60)) h.durasi_detik = isi.menit * 60;
    return h;
  },
  dari: (b) => ({ url: b.url, terbit: b.terbit?.slice(0, 10), menit: Math.round(b.durasi_detik / 60) || undefined }),
  cek: (isi) => (isi.url && !YT.test(isi.url) ? [{ medan: "url", kode: "tautan" }] : []),
});

/* ---------- belajar ---------- */
const KAT = ["teknis", "satuan", "aturan", "uang", "lembaga", "rencana", "metode"];
const barisIstilah = (isi, lama) => ({
  ...pilihan(isi, ["nama", "panjang", "alias", "kat"]),
  ...(isi.arti != null && { arti: dwi(isi.arti, lama.arti) }),
});
const awalIstilah = (meta, isi) => ({
  id: meta.id, panjang: "", alias: [isi.nama], resmi: false, sumber: [{ jenis: "umum", ref: meta.sumber_url, href: meta.sumber_url }], terkait: [],
});
/* /istilah membaca potongan (istilah/indeks.json dan p-<n>.json), bukan istilah.json. Entri baru ditaruh utuh di indeks; arti entri lama ada di
   p-<n>.json yang barisnya tanpa id, jadi arti tidak bisa dibetulkan dari sini.
   ponytail: paling banyak 39 entri baru sebelum indeks melewati potongan terakhir; pipa data harus membangun ulang potongan sebelum itu. */
const istilah = {
  ...jenis({
    kode: "istilah", ikon: "kamus", berkas: "istilah", jalur: ["istilah"], halaman: "/panduan#istilah", rinci: "/panduan#istilah-",
    medan: [teks("nama", 120, W), teks("panjang", 200), daftar("alias", 10), panjang("arti", 1500, W), pilih("kat", KAT, W)],
    sama: ["nama", "panjang", "alias", "kat"], tetap: ["arti"], awal: awalIstilah, ke: barisIstilah, dari: (b) => ({ arti: b.arti?.id }),
  }),
};
istilah.ikut = [{ berkas: "istilah/indeks", jalur: ["istilah"], kunci: "id", susun: istilah.susun, ubah: istilah.ubah }];

const buku = jenis({
  kode: "buku_ebt", ikon: "buku", berkas: "buku_ebt", jalur: ["buku"], kunci: "url", halaman: "/pustaka", rinci: "/pustaka?entri=",
  medan: [teks("judul", 300, W), teks("penulis", 200, W), angka("tahun", 1900, 2100, W), teks("penerbit", 200, W), teks("isbn", 40), pilih("bahasa", ["id", "en"], W), teks("bidang", 80, W), teks("lisensi", 80)],
  sama: ["judul", "penulis", "tahun", "penerbit", "isbn", "bahasa", "lisensi"], dua: ["bidang"],
  awal: (meta) => ({ isbn: null, lisensi: null, url: meta.sumber_url }),
});

const EDISI = [["mulai", "mulai"], ["selesai", "selesai"], ["kota", "kota"], ["negara", "negara_iso2"], ["peserta", "peserta"]];
const forum = jenis({
  kode: "forum_dunia", ikon: "globe", berkas: "forum_dunia", jalur: ["baris"], kunci: "nama", halaman: "/kalender#dunia", rinci: "/kalender?entri=",
  medan: [
    teks("nama", 200, W), teks("singkatan", 40), pilih("jenis", ["sidang", "konferensi", "forum-investasi", "pameran"], W), daftar("penyelenggara", 10, W),
    banyak("teknologi", ["semua", "surya", "angin", "hidro", "panas_bumi", "bioenergi", "laut", "hidrogen", "nuklir", "penyimpanan", "listrik", "efisiensi", "migas"], W),
    pilih("kawasan", ["global", "indonesia", "asean", "asia-pasifik", "asia-selatan", "tiongkok", "timur-tengah", "afrika", "eropa", "amerika-utara", "amerika-latin"], W),
    pilih("frekuensi", ["tahunan", "dua_tahunan", "tiga_tahunan", "beberapa", "tidak_tetap"]), tautan("situs"),
    tanggal("mulai"), tanggal("selesai", { label: "is.m.tanggal_selesai" }), teks("kota", 100), teks("negara", 2, { label: "is.m.negara_kode" }), angka("peserta", 1, 1e7),
  ],
  sama: ["nama", "singkatan", "jenis", "teknologi", "kawasan", "frekuensi", "situs"], tetap: ["nama"],
  awal: (meta) => ({ singkatan: "", frekuensi: null, edisi_terakhir: null, edisi_berikut: null, situs: null, sumber_url: meta.sumber_url, tanggal_periksa: meta.tanggal }),
  ke(isi, lama, meta) {
    const e = { ...lama.edisi_berikut }, h = {};
    // penyelenggara bisa teks atau {id, en}
    if (isi.penyelenggara) h.penyelenggara = isi.penyelenggara.map((s) => lama.penyelenggara?.find((o) => (o.id ?? o) === s) ?? s);
    let beda = false;
    for (const [dari, ke] of EDISI) if (isi[dari] != null && isi[dari] !== e[ke]) { e[ke] = isi[dari]; beda = true; }
    if (!beda || !e.mulai) return h;
    if (!(e.selesai >= e.mulai)) e.selesai = e.mulai;
    return { ...h, edisi_berikut: { peserta: null, ...e, sumber_url: meta.sumber_url } };
  },
  dari: (b) => ({ penyelenggara: b.penyelenggara?.map((x) => x.id ?? x), ...Object.fromEntries(EDISI.map(([ke, k]) => [ke, b.edisi_berikut?.[k]])) }),
  cek(isi, cara) {
    if (isi.mulai && isi.selesai && isi.selesai < isi.mulai) return [{ medan: "selesai", kode: "rentang" }];
    return cara === "baru" && !isi.mulai && EDISI.some(([k]) => isi[k] != null) ? [{ medan: "mulai", kode: "wajib" }] : [];
  },
});

const mitos = jenis({
  kode: "mitos", ikon: "tanya", berkas: "panduan", jalur: ["mitos"], halaman: "/panduan#mitos", rinci: "/panduan#m-",
  medan: [teks("mitos", 200, W), pilih("vonis", ["salah", "sebagian", "kedaluwarsa"], W), panjang("fakta", 1500, W), teks("judul_sumber", 200, W), teks("penerbit", 120)],
  sama: ["vonis"], dua: ["mitos", "fakta"],
  awal: (meta) => ({ id: meta.id, ikon: "tanya", taut_reg: null, sumber: [{ judul: host(meta.sumber_url), penerbit: host(meta.sumber_url), url: meta.sumber_url, bukti: meta.bukti }] }),
  ke(isi, lama, meta) {
    const s = pilihan({ judul: isi.judul_sumber, penerbit: isi.penerbit }, ["judul", "penerbit"]);
    if (!Object.keys(s).length) return {};
    const [p, ...lain] = lama.sumber || [{ judul: host(meta.sumber_url), penerbit: host(meta.sumber_url), url: meta.sumber_url, bukti: meta.bukti }];
    return { sumber: [{ ...p, ...s }, ...lain] };
  },
  dari: (b) => ({ judul_sumber: b.sumber?.[0]?.judul, penerbit: b.sumber?.[0]?.penerbit }),
});

const produk = jenis({
  kode: "produk_meti", ikon: "lencana", berkas: "produk_meti", jalur: ["baris"], halaman: "/produk-meti", rinci: "/produk-meti?entri=",
  medan: [
    pilih("jenis", ["masukan", "roadmap", "siaran", "kegiatan", "sikap", "profil"], W), teks("judul", 200, W), panjang("ringkas", 600, W), tanggal("tanggal", W),
    banyak("halaman", ["beranda", "isu", "bidang", "teknologi", "program", "regulasi"]),
  ],
  sama: ["jenis", "tanggal", "halaman"], dua: ["judul", "ringkas"],
  awal: (meta) => ({ id: meta.id, pembuat: "METI", sumber: { url: meta.sumber_url, label: host(meta.sumber_url) }, terkait: [], halaman: [] }),
});

export default [inovasi, teknologi, riset, sistemData, karier, prodi, lsp, galeri, video, istilah, buku, forum, mitos, produk];
