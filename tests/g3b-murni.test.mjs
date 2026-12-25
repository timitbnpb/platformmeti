// Fungsi murni gelombang 3b: sitasi grafik (56), saran cari (92), terakhir dilihat (93), terbilang kuitansi (63),
// saringan lelang tersimpan (77), templat laporan kegiatan (88), garis waktu peraturan (82), ringkasan keanggotaan (61).
import test from "node:test";
import assert from "node:assert/strict";
import { sitasiTeks } from "../public/inti/bagi.js";
import { saranKetik, norm } from "../public/inti/cari_rumus.js";
import { bolehCatat, judulLihat, tambahLihat, MAKS_LIHAT } from "../public/inti/terakhir.js";
import { terbilang } from "../public/inti/terbilang.js";
import { kunciSaringan, rapikanSaringan, tambahSaringan, MAKS_SARINGAN } from "../public/lelang_hitung.js";
import { ringkasanLaporan, MAKS_RINGKASAN, MAKS_HASIL } from "../public/meti-wilayah_laporan.js";
import { garisWaktu, tahunDariId } from "../public/hukum_garis.js";
import { ringkasAnggota } from "../public/saya_cocok.js";

test("sitasiTeks: urutan judul, sumber, tanggal data, tautan ber-hash, tanggal akses; awalan Sumber rangkap dan titik ganda dibuang", () => {
  const s = sitasiTeks({ judul: "Kapasitas PLTS per provinsi.", sumber: "Sumber: HEESI 2025. | Sumber: ESDM.", per: "8 Nov 2026", merek: "Direktori METI", url: "https://contoh.id/surya#kapasitas", diakses: "1 Des 2026" });
  assert.equal(s, "Kapasitas PLTS per provinsi. Sumber: HEESI 2025. | Sumber: ESDM. Data per 8 Nov 2026. Direktori METI, https://contoh.id/surya#kapasitas. Diakses 1 Des 2026.");
  assert.ok(!s.includes(".."));
});
test("sitasiTeks: bagian kosong dilewati (tanggal data tidak dikarang), label bisa diterjemahkan", () => {
  assert.equal(sitasiTeks({ judul: "A", url: "https://x/y#z" }), "A. https://x/y#z.");
  assert.equal(sitasiTeks({ judul: "A", sumber: "Source: B", diakses: "1 Dec 2026" }, { sumber: "Source", per: "Data as of", diakses: "Accessed" }), "A. Source: B. Accessed 1 Dec 2026.");
});

const IDX = ["PLTS Terapung Cirata", "PLTS Terapung Saguling", "PLTS Atap Pabrik", "Program PLTS Atap Nasional", "PLTA Cirata", "Énergie Solaire"].map((j) => ({ j: norm(j) }));
test("saranKetik: lanjutan kueri satu kata, frasa terbanyak dulu, di awal atau tengah judul", () => {
  assert.deepEqual(saranKetik(IDX, "plts"), ["plts atap", "plts terapung"]);
  assert.deepEqual(saranKetik(IDX, "PLTS ter"), ["plts terapung cirata", "plts terapung saguling"]);
  assert.deepEqual(saranKetik(IDX, "energie"), ["energie solaire"]);
});
test("saranKetik: kueri terlalu pendek, tanpa cocok, atau persis sama dengan judul tidak memberi saran; dibatasi n", () => {
  assert.deepEqual(saranKetik(IDX, "p"), []);
  assert.deepEqual(saranKetik(IDX, "geotermal"), []);
  assert.deepEqual(saranKetik([{ j: "plta cirata" }], "plta cirata"), []);
  assert.equal(saranKetik(IDX, "pl", 2).length, 2);
});

test("terakhir dilihat: hanya halaman profil yang dicatat", () => {
  for (const p of ["/o/ix_arko", "/p/pj_1", "/wilayah/32", "/teknologi/surya", "/event/munas-2022"]) assert.ok(bolehCatat(p), p);
  for (const p of ["/", "/proyek", "/admin", "/saya", "/profil-saya", "/o/", "/o/a/b", "/masuk"]) assert.ok(!bolehCatat(p), p);
});
test("terakhir dilihat: terbaru di depan, satu entri per alamat, dibatasi, isi rusak dibuang", () => {
  let d = [];
  for (let i = 0; i < MAKS_LIHAT + 3; i++) d = tambahLihat(d, { u: "/p/" + i, j: "Proyek " + i, w: i });
  assert.equal(d.length, MAKS_LIHAT);
  assert.equal(d[0].u, "/p/" + (MAKS_LIHAT + 2));
  d = tambahLihat(d, { u: d[3].u, j: "Judul baru", w: 99 });
  assert.equal(d.length, MAKS_LIHAT);
  assert.equal(d[0].j, "Judul baru");
  assert.equal(new Set(d.map((x) => x.u)).size, d.length);
  assert.deepEqual(tambahLihat([null, 3, { u: 1 }, { u: "/o/a", j: "A" }], null), [{ u: "/o/a", j: "A" }]);
  assert.deepEqual(tambahLihat("rusak", { u: "/o/a", j: "" }), []);
  assert.equal(judulLihat("PLTS  Cirata | Direktori METI"), "PLTS Cirata");
  assert.equal(judulLihat("x".repeat(300)).length, 120);
});

test("terbilang: belas, puluh, se-, ribu, juta, miliar; masukan tak sah kosong", () => {
  const T = { 0: "nol", 11: "sebelas", 15: "lima belas", 21: "dua puluh satu", 100: "seratus", 101: "seratus satu", 1000: "seribu", 1100: "seribu seratus", 2000: "dua ribu", 11000: "sebelas ribu",
    100000: "seratus ribu", 1500000: "satu juta lima ratus ribu", 2500000: "dua juta lima ratus ribu", 1000000000: "satu miliar", 1234567: "satu juta dua ratus tiga puluh empat ribu lima ratus enam puluh tujuh" };
  for (const [n, s] of Object.entries(T)) assert.equal(terbilang(Number(n)), s + " rupiah", n);
  for (const x of [-1, 1.5, NaN, "1000", null, 1e15]) assert.equal(terbilang(x), "", String(x));
});

test("saringan lelang: kosong ditolak, kembar tidak digandakan, terbaru di depan, dibatasi, isi rusak dibuang", () => {
  const a = { tahap: "pemenang", skema: "", tek: "surya", tahun: "2024", kat: "" };
  assert.equal(kunciSaringan(a), "pemenang||surya|2024|");
  assert.deepEqual(tambahSaringan([], { tahap: "", skema: "", tek: "", tahun: "", kat: "" }), []);
  let d = tambahSaringan([], a);
  d = tambahSaringan(d, { ...a });
  assert.equal(d.length, 1);
  d = tambahSaringan(d, { tek: "bayu" });
  assert.deepEqual(d[0], { tahap: "", skema: "", tek: "bayu", tahun: "", kat: "" });
  for (let i = 0; i < 10; i++) d = tambahSaringan(d, { tahun: String(2010 + i) });
  assert.equal(d.length, MAKS_SARINGAN);
  assert.deepEqual(rapikanSaringan([null, "x", 5, { tek: { a: 1 } }, { tahun: 2024, asing: "<b>" }]), [{ tahap: "", skema: "", tek: "", tahun: "2024", kat: "" }]);
  assert.deepEqual(rapikanSaringan("rusak"), []);
});

test("laporan kegiatan: dirangkai berlabel, bagian kosong dilewati, selalu muat di batas rute (600 huruf)", () => {
  assert.equal(ringkasanLaporan({ lokasi: " Aula  Bappeda,\nPangkalpinang ", peserta: "40", hasil: "Disepakati peta jalan PLTS atap." }), "Lokasi: Aula Bappeda, Pangkalpinang\nPeserta: 40 orang\nHasil: Disepakati peta jalan PLTS atap.");
  assert.equal(ringkasanLaporan({ hasil: "Selesai" }), "Hasil: Selesai");
  assert.equal(ringkasanLaporan({ lokasi: "Bandung", peserta: "-3" }), "Lokasi: Bandung");
  assert.equal(ringkasanLaporan({ lokasi: "Bandung", peserta: "2.5" }), "Lokasi: Bandung");
  assert.equal(ringkasanLaporan(), "");
  const maks = ringkasanLaporan({ lokasi: "L".repeat(500), peserta: "999999", hasil: "H".repeat(2000) });
  assert.ok(maks.length <= MAKS_RINGKASAN, String(maks.length));
  assert.ok(maks.endsWith("H".repeat(MAKS_HASIL)));
});

test("garis waktu peraturan: mengubah/mencabut di tanggal naskah ini, diubah/dicabut di tanggal naskah lain; mengingat dilewati", () => {
  const dok = { id: "permen-esdm-4-2020", judul: "Perubahan Kedua", tgl_tetap: "2020-02-24", tahun: 2020, status: "dicabut" };
  const keluar = [{ id: "permen-esdm-50-2017", jenis: "mengubah", judul: "Pemanfaatan EBT", status: "dicabut", terdaftar: 1 }, { id: "uu-30-2009", jenis: "mengingat", judul: "Ketenagalistrikan" }, { id: "x-luar", jenis: "mencabut", judul: "Aturan lama", terdaftar: 0 }];
  const masuk = [{ id: "perpres-112-2022", jenis: "mencabut", judul: "Percepatan EBT", status: "berlaku" }, { id: "permen-esdm-9-2021", jenis: "mengubah", judul: "Perubahan Ketiga" }, { id: "pp-1-2023", jenis: "merujuk", judul: "Lain" }];
  const g = garisWaktu(dok, keluar, masuk, (id) => (id === "perpres-112-2022" ? { tgl: "2022-09-13", tahun: 2022 } : null));
  assert.deepEqual(g.map((e) => [e.ini, e.pasif, e.jenis, e.id, e.tgl, e.tahun]), [
    [true, false, "terbit", "permen-esdm-4-2020", "2020-02-24", 2020],
    [false, false, "mencabut", "x-luar", "2020-02-24", 2020],
    [false, false, "mengubah", "permen-esdm-50-2017", "2020-02-24", 2020],
    [false, true, "mengubah", "permen-esdm-9-2021", null, 2021],
    [false, true, "mencabut", "perpres-112-2022", "2022-09-13", 2022],
  ]);
  assert.equal(g[1].terdaftar, false);
  assert.ok(!("lapis" in g[0]));
});
test("garis waktu peraturan: tanpa relasi perubahan kosong; tanpa tahun diletakkan paling akhir", () => {
  assert.deepEqual(garisWaktu({ tgl_tetap: "2020-01-01" }, [{ id: "a", jenis: "mengingat" }], []), []);
  const g = garisWaktu({ id: "a", tgl_tetap: "2020-01-01", tahun: 2020 }, [], [{ id: "tanpa-tahun", jenis: "mengganti", judul: "Z" }]);
  assert.equal(g.at(-1).id, "tanpa-tahun");
  assert.equal(g.at(-1).tahun, null);
  const dobel = garisWaktu({ id: "a", tahun: 2018 }, [], [{ id: "b-2021", jenis: "mengganti", judul: "B" }, { id: "b-2021", jenis: "mencabut", judul: "B" }, { id: "b-2021", jenis: "mencabut", judul: "B" }]);
  assert.deepEqual(dobel.map((e) => [e.id, e.jenis, e.juga]), [["a", "terbit", []], ["b-2021", "mencabut", ["mengganti"]]]);
  assert.equal(tahunDariId("permen-esdm-4-2020"), 2020);
  assert.equal(tahunDariId("uu-30"), null);
  assert.equal(tahunDariId("no-120201"), null);
});

const HARI = "2026-12-01";
test("ringkasan keanggotaan: sumber yang tak tersedia tidak menghasilkan kartu", () => {
  assert.deepEqual(ringkasAnggota({ hariIni: HARI }), {});
  assert.deepEqual(ringkasAnggota({ kta: null, iuran: null, akademi: null, event: null, hariIni: HARI }), { kta: { st: "belum" } });
});
test("ringkasan keanggotaan: KTA aktif, segera habis (<= 60 hari), habis, tertunda, dicabut", () => {
  const st = (kta) => ringkasAnggota({ kta, hariIni: HARI }).kta;
  assert.deepEqual(st({ status: "aktif", berlaku_sampai: "2027-12-31", nomor_kta: "A-1" }), { st: "aktif", sampai: "2027-12-31", sisa: 395, nomor: "A-1" });
  assert.equal(st({ status: "aktif", berlaku_sampai: "2026-12-31" }).st, "segera");
  assert.equal(st({ status: "aktif", berlaku_sampai: "2026-12-31" }).sisa, 30);
  assert.equal(st({ status: "kedaluwarsa", berlaku_sampai: "2026-06-30" }).st, "habis");
  assert.equal(st({ status: "tertunda", berlaku_sampai: "2026-06-30" }).st, "tertunda");
  assert.equal(st({ status: "dicabut" }).st, "dicabut");
  assert.equal(st({ status: "aktif", berlaku_sampai: "bukan-tanggal" }).st, "aktif");
});
test("ringkasan keanggotaan: iuran menunggu, perlu perpanjang, lunas, belum, tanpa iuran tahunan", () => {
  const st = (iuran) => ringkasAnggota({ iuran, hariIni: HARI }).iuran;
  const lunas = { status: "lunas", dibuat: 1700000000 };
  assert.equal(st({ boleh: true, tarif: 500000, riwayat: [{ status: "menunggu" }, lunas] }).st, "menunggu");
  assert.deepEqual(st({ boleh: true, tarif: 500000, kta: { berlaku_sampai: "2026-12-31" }, riwayat: [lunas] }), { st: "perlu", tarif: 500000, lunasPada: 1700000000 });
  assert.equal(st({ boleh: true, tarif: 500000, kta: { berlaku_sampai: "2027-12-31" }, riwayat: [{ status: "ditolak" }, lunas] }).st, "lunas");
  assert.equal(st({ boleh: true, tarif: 500000, kta: { berlaku_sampai: "2027-12-31" }, riwayat: [] }).st, "belum");
  assert.equal(st({ boleh: false, tarif: null, riwayat: [] }), undefined);   // belum punya KTA dan belum pernah membayar: status iuran belum diketahui, kartunya tidak tampil
  assert.equal(st({ boleh: false, tarif: null, kta: { berlaku_sampai: "2027-12-31" }, riwayat: [] }).st, "tanpa");
  assert.equal(st({ boleh: false, riwayat: [lunas] }).st, "lunas");
});
test("ringkasan keanggotaan: sertifikat akademi hanya tautan /sertifikat/, acara berikutnya dari kalender", () => {
  const r = ringkasAnggota({ akademi: { lulus: 2, wajib: 5, sertifikat: null }, event: { saya: [{ event_id: "munas-2027", status: "terdaftar" }, { event_id: "lalu-2022", status: "terdaftar" }, { event_id: "batal", status: "batal" }, { event_id: "tak-dikenal", status: "terdaftar" }] },
    kalender: [{ slug: "munas-2027", judul: "Munas 2027", tanggal: "2027-03-01" }, { slug: "lalu-2022", judul: "Lalu", tanggal: "2022-06-22" }, { judul: "tanpa slug", tanggal: "2027-01-01" }], hariIni: HARI });
  assert.deepEqual(r.sertifikat, { lulus: 2, wajib: 5, url: null });
  assert.deepEqual(r.acara, { n: 3, lalu: 1, berikut: { slug: "munas-2027", judul: "Munas 2027", tanggal: "2027-03-01" }, hadir: [] });
  assert.equal(ringkasAnggota({ akademi: { lulus: 5, wajib: 5, sertifikat: "/sertifikat/a/tok" }, hariIni: HARI }).sertifikat.url, "/sertifikat/a/tok");
  assert.equal(ringkasAnggota({ akademi: { lulus: 5, wajib: 5, sertifikat: "javascript:alert(1)" }, hariIni: HARI }).sertifikat.url, null);
  assert.deepEqual(ringkasAnggota({ event: { saya: [] }, hariIni: HARI }).acara, { n: 0, lalu: 0, berikut: null, hadir: [] });
});
test("ringkasan keanggotaan: kehadiran terbaru dulu; sertifikat hanya jalur /sertifikat/v/, null tetap null, batal tidak dihitung", () => {
  const saya = [{ event_id: "a", status: "terdaftar", hadir_pada: 100, sertifikat: null }, { event_id: "b", status: "terdaftar", hadir_pada: 200, sertifikat: "https://contoh.id/sertifikat/v/tok" },
    { event_id: "c", status: "terdaftar", hadir_pada: 300, sertifikat: "javascript:alert(1)" }, { event_id: "d", status: "batal", hadir_pada: 400, sertifikat: "/sertifikat/v/x" }, { event_id: "e", status: "terdaftar", hadir_pada: null, sertifikat: null }];
  assert.deepEqual(ringkasAnggota({ event: { saya }, kalender: [{ slug: "b", judul: "Acara B", tanggal: "2026-01-01" }], hariIni: HARI }).acara.hadir, [
    { slug: "c", judul: "c", hadir_pada: 300, sertifikat: null }, { slug: "b", judul: "Acara B", hadir_pada: 200, sertifikat: "/sertifikat/v/tok" }, { slug: "a", judul: "a", hadir_pada: 100, sertifikat: null }]);
});
