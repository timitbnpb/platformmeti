// Spek isian kelompok pengetahuan terhadap baris nyata public/data: bolak-balik tanpa kehilangan, baris baru berbentuk yang dibaca halaman, medan salah ditolak.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import daftarSpek from "../public/inti/isian/pengetahuan.js";
import { gabungIsian, periksaIsian, SPEK, uraiIsian } from "../public/inti/isian/spek.js";
import { saringProgram, skemaCocok, statusProgram } from "../public/kerja_rumus.js";

const data = (n) => JSON.parse(readFileSync(new URL(`../public/data/${n}.json`, import.meta.url)));
const ambil = (akar, jalur) => jalur.reduce((o, k) => o[k], akar);
const URL_SUMBER = "https://www.sumber.example.org/berita";
const META = { id: "isian-7", sumber_url: URL_SUMBER, tanggal: "2026-12-25", bukti: "klaim", gambar: ["/api/isian/berkas/uji"] };
const YT = "https://www.youtube.com/watch?v=abcdefghijk";

const CONTOH = {
  inovasi: { nama: "Alat uji", jenis: "alat", sektor: ["surya"], ringkasan: "Ringkas.", pembuat: "Kampus Uji", kota: "Bandung", prov: "32" },
  inovasi_terapan: { nama: "Teknologi uji", golongan: "surya", masalah: "Masalah.", cara_kerja: "Satu\nDua", manfaat: "Hemat solar", cocok_di: "Pulau kecil: beban siang", trl: 6, kesiapan: "2" },
  riset: { judul: "Riset uji", penulis: ["Peneliti Uji"], tahun: 2026, sektor: ["surya"], prov: "32" },
  sistem_data: { nama: "Sistem uji", pemilik: "Lembaga Uji", uraian: "Uraian.", sektor: ["surya"], akses: "terbuka", portal_url: URL_SUMBER },
  kerja_karier: { judul: "Magang uji", penyelenggara: "Lembaga Uji", jenis: "magang", tingkat: "S1", ringkas: "Ringkas.", buka: "2026-01-01", tutup: "2027-01-01" },
  kerja_prodi: { nama: "D4 Uji", kampus: "Politeknik Uji", jenis: "politeknik", prov: "32" },
  kerja_lsp: { nama: "LSP Uji", jenis: "LSP Pihak Ketiga", skema_ebt: ["Teknisi PLTS"] },
  galeri: { judul: "Foto uji", tanggal: "2026-12-01", hak: "Foto METI" },
  video: { url: YT, judul: "Video uji", kanal: "Kanal Uji", jenis: "media", terbit: "2026-12-01", menit: 5 },
  istilah: { nama: "Istilah uji", arti: "Arti uji.", kat: "teknis" },
  buku_ebt: { judul: "Buku uji", penulis: "Penulis Uji", tahun: 2026, penerbit: "Penerbit Uji", bahasa: "id", bidang: "Surya" },
  forum_dunia: { nama: "Forum uji", jenis: "konferensi", penyelenggara: ["Lembaga Uji"], teknologi: ["surya"], kawasan: "asean", mulai: "2027-03-01" },
  mitos: { mitos: "Mitos uji", vonis: "salah", fakta: "Fakta uji.", judul_sumber: "Kajian uji" },
  produk_meti: { jenis: "sikap", judul: "Sikap uji", ringkas: "Ringkas.", tanggal: "2026-12-01" },
};
const periksa = (kode, isi, cara = "baru") => periksaIsian(kode, isi, cara);
const susun = (kode) => {
  const r = periksa(kode, CONTOH[kode]);
  assert.deepEqual(r.galat, [], kode);
  return SPEK.get(kode).susun(r.isi, META);
};

test("tiap spek punya contoh, halaman, dan baris nyata", () => {
  assert.deepEqual(daftarSpek.map((s) => s.kode).sort(), Object.keys(CONTOH).sort());
  for (const s of daftarSpek) assert.ok(ambil(data(s.berkas), s.jalur).length, s.kode);
});

test("urai lalu ubah tanpa perubahan mempertahankan baris asli; nilai urai lolos pemeriksaan", () => {
  for (const s of daftarSpek) {
    const tolak = {};
    for (const b of ambil(data(s.berkas), s.jalur)) {
      assert.equal(s.ubah(b, {}, META), b, s.kode);
      const u = s.urai(b), { sumber_isian, ...hasil } = s.ubah(b, u, { ...META, gambar: [] }), { sumber_isian: _, ...asli } = b;
      assert.deepEqual(hasil, asli, `${s.kode} ${b[s.kunci]}`);
      // medan kunci dan url buku tidak dikirim layar bila tidak berubah
      for (const g of periksa(s.kode, u, "ubah").galat) if (g.kode !== "asing" && !(g.kode === "tautan" && u[g.medan].startsWith("http:")) && !(g.kode === "tanggal" && /^\d{4}-\d{2}$/.test(u[g.medan]))) tolak[`${g.medan}:${g.kode}`] = (tolak[`${g.medan}:${g.kode}`] || 0) + 1;
    }
    assert.deepEqual(Object.keys(tolak).filter((k) => !k.endsWith(":pribadi") && !k.endsWith(":tanda")), [], `${s.kode} ${JSON.stringify(tolak)}`);
    if (Object.keys(tolak).length) console.log("ditolak bila diisi ulang utuh", s.kode, tolak);
  }
});

test("kunci tiap berkas unik, jadi pembetulan mengenai satu baris", () => {
  for (const s of daftarSpek) {
    const a = ambil(data(s.berkas), s.jalur).map((b) => String(b[s.kunci]));
    assert.ok(!a.includes("undefined"), s.kode);
    assert.equal(new Set(a).size, a.length, s.kode);
  }
});

test("baris baru berbentuk seperti yang dibaca halaman", () => {
  const i = susun("inovasi");
  assert.equal(i.lokasi_uji.provinsi, "Jawa Barat"); assert.equal(i.pembuat[0].nama, "Kampus Uji"); assert.equal(i.sumber[0].url, URL_SUMBER);
  const t = susun("inovasi_terapan");
  for (const k of ["cara_kerja", "komponen", "cocok_di", "langkah_awal", "manfaat"]) assert.ok(Array.isArray(t[k]), k);
  assert.equal(t.manfaat[0].jenis_bukti, "klaim"); assert.equal(t.cocok_di[0].alasan.id, "beban siang"); assert.equal(t.kesiapan_indonesia, 2); assert.equal(t.nama.en, "Teknologi uji");
  const r = susun("riset");
  assert.deepEqual(r.wilayah, [{ prov: "32" }]); assert.equal(r.url, URL_SUMBER);
  const k = susun("kerja_karier");
  assert.equal(statusProgram(k, "2026-12-25"), "buka"); assert.equal(saringProgram([k], { jenis: "magang" }).length, 1);
  assert.equal(skemaCocok([susun("kerja_lsp")], "plts")[0].nama, "Teknisi PLTS");
  assert.equal(susun("kerja_prodi").provinsi, "32");
  assert.equal(susun("galeri").file, META.gambar[0]);
  assert.throws(() => SPEK.get("galeri").susun(CONTOH.galeri, { ...META, gambar: [] }));
  const v = susun("video");
  assert.equal(v.id, "abcdefghijk"); assert.equal(v.durasi_detik, 300); assert.equal(v.terbit, "2026-12-01T00:00:00Z");
  assert.equal(susun("buku_ebt").url, URL_SUMBER);
  assert.equal(susun("forum_dunia").edisi_berikut.selesai, "2027-03-01");
  assert.equal(susun("mitos").sumber[0].judul, "Kajian uji");
  assert.equal(susun("produk_meti").sumber.label, "sumber.example.org");
  susun("sistem_data");
});

test("penggabungan: baris baru masuk, pembetulan mengubah nilai, data asli tidak disentuh", () => {
  for (const s of daftarSpek) {
    const d = data(s.berkas), awal = JSON.stringify(d), n = ambil(d, s.jalur).length;
    const h = gabungIsian(s.berkas, d, [{ ...META, id: 1, jenis: s.kode, cara: "baru", isi: periksa(s.kode, CONTOH[s.kode]).isi }]);
    assert.equal(ambil(h, s.jalur).length, n + 1, s.kode);
    assert.equal(JSON.stringify(d), awal, s.kode);
  }
  const forum = data("forum_dunia"), nama = forum.baris[0].nama;
  const h = gabungIsian("forum_dunia", forum, [{ ...META, id: 2, jenis: "forum_dunia", cara: "ubah", sasaran: nama, isi: { kota: "Jakarta", mulai: "2028-01-05" } }]);
  assert.equal(h.baris[0].edisi_berikut.kota, "Jakarta"); assert.ok(h.baris[0].edisi_berikut.selesai >= "2028-01-05");
});

test("istilah: entri baru dan nama baru sampai ke indeks yang dibaca /istilah, muat dalam potongan terakhir", () => {
  const indeks = data("istilah/indeks"), lama = indeks.istilah[0];
  const h = gabungIsian("istilah/indeks", indeks, [
    { ...META, id: 1, jenis: "istilah", cara: "baru", isi: CONTOH.istilah },
    { ...META, id: 2, jenis: "istilah", cara: "ubah", sasaran: lama.id, isi: { nama: "Nama baru" } },
  ]);
  const b = h.istilah.at(-1);
  assert.equal(b.arti.id, "Arti uji."); assert.ok(b.sumber.length && b.terkait && b.alias.length);
  assert.equal(h.istilah[0].nama, "Nama baru"); assert.equal(h.istilah[0].arti, undefined);
  assert.ok(indeks.istilah.length % indeks.per, "potongan terakhir penuh: entri isian baru akan meminta potongan yang tidak ada");
  assert.equal(uraiIsian("istilah", lama.id, { istilah: data("istilah"), "istilah/indeks": indeks }).nama, lama.nama);
});

test("medan yang salah ditolak", () => {
  const tolak = (kode, isi, medan, g, cara = "baru") => assert.ok(periksa(kode, isi, cara).galat.some((x) => x.medan === medan && x.kode === g), `${kode} ${medan} ${g} ${JSON.stringify(periksa(kode, isi, cara).galat)}`);
  for (const s of daftarSpek) {
    const wajib = s.medan.find((m) => m.wajib).nama;
    tolak(s.kode, { ...CONTOH[s.kode], [wajib]: "" }, wajib, "wajib");
    tolak(s.kode, { ...CONTOH[s.kode], asal: "x" }, "asal", "asing");
  }
  tolak("video", { ...CONTOH.video, url: "https://vimeo.com/1" }, "url", "tautan");
  tolak("galeri", { ...CONTOH.galeri, hak: "Foto kantor berita" }, "hak", "opsi");
  tolak("forum_dunia", { ...CONTOH.forum_dunia, mulai: "", kota: "Jakarta" }, "mulai", "wajib");
  tolak("kerja_karier", { ...CONTOH.kerja_karier, tutup: "2025-01-01" }, "tutup", "rentang");
  tolak("inovasi", { ...CONTOH.inovasi, trl: 10 }, "trl", "rentang");
  tolak("kerja_lsp", { nama: "Lain" }, "nama", "asing", "ubah");
  tolak("kerja_prodi", { kampus: "Lain" }, "kampus", "asing", "ubah");
  tolak("forum_dunia", { nama: "Lain" }, "nama", "asing", "ubah");
  tolak("istilah", { arti: "Lain" }, "arti", "asing", "ubah");
});
