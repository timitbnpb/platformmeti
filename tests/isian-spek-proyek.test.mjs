// Spek isian kelompok proyek (public/inti/isian/proyek.js): baris nyata public/data diurai, dibetulkan, dan disusun; hasilnya dijalankan lewat fungsi murni halaman.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import proyek from "../public/inti/isian/proyek.js";
import { bedaIsian, gabungIsian, periksaIsian, uraiIsian } from "../public/inti/isian/spek.js";
import { SET } from "../public/keb_pantau_hitung.js";
import { periksa as periksaLelang } from "../scripts/panen/lelang_lib.mjs";

const data = (n) => JSON.parse(readFileSync(new URL(`../public/data/${n}.json`, import.meta.url)));
const murni = (berkas, nama) => new Function(`${readFileSync(new URL(`../public/${berkas}`, import.meta.url), "utf8").match(/\/\* murni:mulai[^\n]*\n([\s\S]*?)\/\* murni:selesai \*\//)[1]}; return ${nama};`)();
const URL_S = "https://sumber.example.org/berita";
const meta = { id: "isian-7", sumber_url: URL_S, tanggal: "2026-12-25", bukti: "klaim", gambar: [] };
const BARU = {
  lelang: { nama: "Putaran uji", penyelenggara: "PLN", kategori: "pln", teknologi: "surya", skema: "lelang_terbuka", tahap: "pemenang", tanggal: "2026-12-01", pemenang: ["PT Uji"], harga_ppa: 6.5 },
  transaksi: { aset: "Aset uji", jenis: "jv", status: "diumumkan", tanggal: "2026-12-01", mitra: ["PT Uji"], negara_modal: "sg", nilai_usd_juta: 5, kurs_usd_idr: 16000 },
  peristiwa_ebt: { judul: "Peresmian uji", tanggal: "2026-12-01", peristiwa: "peresmian", pembangkit: ["PLTS Uji"], prov: "32" },
  desa_energi_mandiri: { nama: "Desa Uji", jenis: "pltmh", status: "rusak", prov: "32", lat: -6.9, lng: 107.6, penyebab: ["komponen"], uraian: "Turbin rusak." },
  kawasan_industri: { nama: "KEK Uji", jenis: "kek", prov: "32", kebutuhan_mw: 100, tersedia_mw: 40, listrik_kini: "PLN" },
  hibrida: { nama: "PLTH Uji", lokasi: "Bantul", prov: "34", surya_kw: 10, status: "beroperasi", hasil: "Menyala.", pelajaran: "Rawat." },
  captive_power: { nama: "PLTU Uji", wilayah: "Sulawesi", lat: -2.8, lng: 122.1, industri: ["nikel"], status: "operasi", mw_operasi: 300, tahun_mulai: 2025 },
};
const spek = (kode) => proyek.find((s) => s.kode === kode);
const bentuk = (s) => (s.jalur[0] === "baris" ? "baris" : s.jalur[0]);
const tambah = (kode, isi = BARU[kode], m = meta) => gabungIsian(spek(kode).berkas, data(spek(kode).berkas), [{ ...m, id: 7, jenis: kode, cara: "baru", isi }]);
const baruDari = (kode) => tambah(kode)[bentuk(spek(kode))].at(-1);

test("delapan jenis terdaftar", () => assert.deepEqual(proyek.map((s) => s.kode), ["proyek", ...Object.keys(BARU)]));

for (const kode of Object.keys(BARU)) test(`${kode}: uraian baris asli sah, ubah tanpa perubahan mempertahankan baris, baris baru terurai kembali`, () => {
  const s = spek(kode), d = data(s.berkas), berkas = { [s.berkas]: d };
  assert.deepEqual(periksaIsian(kode, BARU[kode], "baru").galat, []);
  for (const b of d[bentuk(s)]) {
    const u = uraiIsian(kode, b.id, berkas), r = periksaIsian(kode, u, "ubah");
    assert.deepEqual(r.galat, [], b.id);
    assert.deepEqual(bedaIsian(u, r.isi), {}, b.id);
    assert.deepEqual(s.ubah(b, r.isi, meta), b, b.id);
  }
  const baru = baruDari(kode);
  assert.equal(baru.id, "isian-7");
  assert.deepEqual(bedaIsian(uraiIsian(kode, "isian-7", { [s.berkas]: tambah(kode) }), BARU[kode]), {});
  // baris baru membawa semua kolom yang ada di semua baris asli
  const wajib = Object.keys(d[bentuk(s)][0]).filter((k) => k !== "sumber_isian" && d[bentuk(s)].every((b) => k in b));
  assert.deepEqual(wajib.filter((k) => !(k in baru)), []);
});

test("pembetulan: hanya medan yang berubah, sumber dicatat, aman diterapkan dua kali", () => {
  const ubah = { lelang: { tahap: "cod", tanggal: "2026-12-20" }, transaksi: { nilai_usd_juta: 12, kurs_usd_idr: 16000 }, peristiwa_ebt: { judul: "Judul betul" },
    desa_energi_mandiri: { status: "mati" }, kawasan_industri: { tersedia_mw: 55, rencana_ebt: "PLTS 10 MW" }, hibrida: { hasil: "Hasil betul." }, captive_power: { mw_operasi: 111 } };
  for (const [kode, isi] of Object.entries(ubah)) {
    const s = spek(kode), asli = data(s.berkas), id = asli[bentuk(s)][0].id, d = { ...meta, id: 8, jenis: kode, cara: "ubah", sasaran: id, isi };
    const satu = gabungIsian(s.berkas, asli, [d]), dua = gabungIsian(s.berkas, satu, [d]);
    assert.deepEqual(dua, satu, kode);
    assert.equal(satu[bentuk(s)][0].sumber_isian[Object.keys(isi)[0]], URL_S, kode);
    assert.deepEqual(bedaIsian(uraiIsian(kode, id, { [s.berkas]: satu }), isi), {}, kode);
  }
  const l = data("lelang").putaran[0], baru = spek("lelang").ubah(l, ubah.lelang, meta);
  assert.equal(baru.riwayat.length, l.riwayat.length + 1);
  assert.equal(spek("lelang").ubah(l, { tahap: "batal" }, meta).riwayat.length, l.riwayat.length);
});

test("medan yang salah ditolak", () => {
  const tolak = (kode, ubah, medan, galat) => assert.ok(periksaIsian(kode, { ...BARU[kode], ...ubah }, "baru").galat.some((g) => g.medan === medan && g.kode === galat), `${kode} ${medan} ${galat}`);
  tolak("lelang", { tanggal: "2026" }, "tanggal", "tanggal");
  tolak("lelang", { harga_ppa: 0 }, "harga_ppa", "rentang");
  tolak("lelang", { sumber_id: "s-x" }, "sumber_id", "asing");
  tolak("transaksi", { kurs_usd_idr: "" }, "kurs_usd_idr", "wajib");
  tolak("transaksi", { mitra: [] }, "pembeli", "wajib");
  tolak("transaksi", { negara_modal: "Singapura" }, "negara_modal", "maks");
  tolak("transaksi", { negara_modal: "S1" }, "negara_modal", "opsi");
  tolak("peristiwa_ebt", { judul: "Hubungi 0812-3456-7890" }, "judul", "pribadi");
  tolak("desa_energi_mandiri", { penyebab: [] }, "penyebab", "wajib");
  tolak("desa_energi_mandiri", { lat: "" }, "lat", "wajib");
  tolak("kawasan_industri", { lat: -6 }, "lng", "wajib");
  tolak("hibrida", { tahun: 3000 }, "tahun", "rentang");
  tolak("captive_power", { mw_operasi: "" }, "mw_operasi", "wajib");
  tolak("captive_power", { emisi_tco2e: 1 }, "emisi_tco2e", "asing");
});

test("fungsi murni halaman menerima baris gabungan", () => {
  for (const [set, kode] of [["lelang", "lelang"], ["esdm", "peristiwa_ebt"]]) {
    // pantau resmi hanya menerima sumber .go.id
    const resmi = "https://sumber.go.id/berita", h = SET[set].olah(tambah(kode, BARU[kode], { ...meta, sumber_url: resmi }));
    assert.ok(h.baris.some((x) => x.id.startsWith("isian-7") && x.sumber === resmi), set);
  }
  const l = tambah("lelang");
  // "klaim" (bawaan isian, I-4) tidak ada di daftar bukti pipa lelang; pemeriksaan pipa memakai "media"
  assert.deepEqual(periksaLelang(tambah("lelang", BARU.lelang, { ...meta, bukti: "media" })).filter((g) => g.startsWith("isian")), []);
  assert.equal(l.sumber.at(-1).url, URL_S);
  assert.equal(l.jumlah, l.putaran.length);
  const k = murni("kawasan.js", "barisDayaKek")(tambah("kawasan_industri").baris);
  assert.deepEqual(k.rows.find((r) => r.label === "Uji"), { label: "Uji", a: 40, b: 100 });
  const tumbuh = murni("industri.js", "tumbuhCaptive");
  assert.equal(tumbuh(tambah("captive_power").pembangkit).dipakai, tumbuh(data("captive_power").pembangkit).dipakai + 1);
  const n = baruDari("transaksi").nilai;
  assert.deepEqual([n.usd_juta, n.idr_miliar, n.est_idr, n.est_usd], [5, 80, true, false]);
});
