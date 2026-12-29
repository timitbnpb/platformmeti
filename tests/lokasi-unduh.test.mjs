// Rekomendasi 62, 63, 68-73: skor per teknologi, laporan pra-studi, tautan radar/dedieselisasi/panduan, CSV rencana kerja dan proyek investasi.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { skorSumberTek, skorLokasi, tautanHitung, TEKNOLOGI, ALAT_TEK } from "../public/cek_lokasi_hitung.js";
import { barisLaporan } from "../public/cek_lokasi_laporan.js";
import { tautanKab, tautanDesa, TEK, gabungTitik } from "../public/radar_rumus.js";
import { hitungPanduan } from "../public/inti/panduan_taut.js";
import { barisRencana } from "../public/inti/panduan_rencana.js";
import { barisProyek } from "../public/inv_unduh.js";
import { keCsv } from "../public/inti/tabel_data.js";
import { dariAlamat } from "../public/hitung/nalar.js";

const baca = (f) => JSON.parse(readFileSync(new URL("../public/" + f, import.meta.url), "utf8"));
const KAMUS = baca("i18n/id.json");
const t = (k, p = {}) => { assert.ok(k in KAMUS, "kunci kamus: " + k); return KAMUS[k].replace(/\{(\w+)\}/g, (_, x) => p[x]); };
const adaAlat = (href) => existsSync(new URL(`../public/hitung/rumus/${href.match(/#([\w-]+)/)[1]}.js`, import.meta.url));

test("62: memilih angin mengubah komponen sumber dan skor; tanpa data tidak dikarang", () => {
  assert.deepEqual(TEKNOLOGI, TEK);
  const data = { pvout: 1400, anginNorma: 0.9, potensi: 50, potensiSemua: [0, 50, 100] };
  const surya = skorSumberTek("surya", data), angin = skorSumberTek("bayu", data);
  assert.notEqual(surya, angin);
  assert.equal(angin, 90);
  const dasar = { jaringanKm: 10, lahan: [], bahaya: 0.2, bpp: 1000, bppSemua: [900, 1000] };
  assert.notEqual(skorLokasi({ ...dasar, sumber: surya }).skor, skorLokasi({ ...dasar, sumber: angin }).skor);
  for (const tek of TEKNOLOGI) assert.equal(skorSumberTek(tek, {}), null, tek);
  const kosong = skorLokasi({ ...dasar, pvout: 1600, sumber: null });
  assert.equal(kosong.kom.sumber, undefined, "sumber null tidak boleh jatuh ke PVOUT");
  assert.equal(skorSumberTek("hidro", { potensi: 0, potensiSemua: [0, 0, 5] }), 0, "potensi nol bernilai 0");
});

test("62: tautan hitung mengikuti teknologi dan alatnya ada", () => {
  for (const tek of TEKNOLOGI) {
    const x = tautanHitung({ prov: "32", tek });
    assert.deepEqual(x.map((a) => a.alat), ALAT_TEK[tek]);
    for (const a of x) assert.ok(adaAlat(a.href), a.href);
  }
});

test("63: laporan memuat koordinat, semua komponen, sumber, batasan; komponen kosong ditulis tidak ada data", () => {
  const H = { p: { lat: -6.2, lng: 106.8 }, kode: "31", j: { tercakup: false, gardu: null, saluran: null }, l: { galat: true }, b: { indeks: null }, pj: { daftar: [{ km: 3, item: { nama: "PLTS Uji", kapasitas: [{ nilai: 5 }], lokasi: { presisi: "kabupaten" } } }], tanggal: "2026-11-08" } };
  const x = { atlas: null, angin: null, potensi: null, wkp: null };
  const r = skorLokasi({ sumber: null, jaringanKm: null, lahan: null, bahaya: null, bpp: null });
  const rows = barisLaporan({ t, N: (n) => String(n), tek: "bayu", H, x, r, kab: null, prov: "DKI Jakarta", bpp: null, tgl: { atlas: "a", angin: "2026-11-08", potensi: "p", proyek: "2026-11-08", hari: "2026-12-29", alamat: "u" } });
  assert.ok(rows.every((b) => b.length === 4));
  const teks = keCsv(rows, "id");
  for (const s of ["-6,2", "106,8", "tidak ada data", "PLTS Uji", "Global Wind Atlas, 2026-11-08", t("cl.rumus.bpp"), t("cl.celah.5"), t("cl.m.r1")]) assert.ok(teks.includes(s), s);
  assert.equal(rows.find((b) => b[1] === t("cl.lap.total"))[2], "tidak ada data");
  assert.ok(!teks.includes("NaN") && !teks.includes("undefined"));
});

test("68 dan 69: tautan radar dan dedieselisasi mengisi alat tujuan", () => {
  const b = gabungTitik(baca("data/radar_kabupaten.json"), baca("data/radar_titik.json")).baris.find((k) => k.titik);
  const x = tautanKab(b, "semua");
  assert.deepEqual(x.hitung.map((h) => h.tek), ["surya", "bayu"]);
  assert.match(x.periksa, /^\/cek-lokasi\?lat=-?[\d.]+&lng=[\d.]+$/);
  assert.match(tautanKab(b, "bayu").periksa, /tek=bayu$/);
  for (const h of x.hitung) { assert.ok(adaAlat(h.href)); assert.ok(h.href.includes("prov=" + b.prov)); }
  assert.equal(tautanKab({ ...b, titik: null }, "semua").periksa, null);
  const alat = { isian: [{ id: "prov", jenis: "provinsi" }] };
  assert.deepEqual(dariAlamat(alat, tautanDesa("91").split("?")[1]), { prov: "91" });
});

test("70: tiap energi panduan yang punya alat menaut ke alat dan berkas yang ada; laut dan nuklir kosong", () => {
  const berkas = new Set(baca("data/berkas_proyek/indeks.json").baris.map((b) => b.id));
  for (const e of Object.keys(baca("data/panduan_proyek/ringkas.json").energi)) {
    const x = hitungPanduan(e);
    if (["energi_laut", "nuklir"].includes(e)) { assert.deepEqual(x, { alat: [], berkas: [] }, e); continue; }
    assert.ok(x.alat.length >= 1, e);
    for (const id of x.alat) assert.ok(adaAlat("#" + id), `${e}: ${id}`);
    for (const id of x.berkas) assert.ok(berkas.has(id), `${e}: ${id}`);
  }
});

test("71: rencana kerja memuat semua butir, status, dan lama tahap", () => {
  const studi = baca("data/panduan_proyek/studi.json"), konsorsium = baca("data/panduan_proyek/konsorsium.json"), energi = baca("data/panduan_proyek/energi/surya.json");
  const butir = studi.komponen.flatMap((k) => k.daftar_periksa);
  const rows = barisRencana({ studi, konsorsium, energi, centang: { studi: new Set([butir[0].id]), kons: new Set() }, L: (x) => x.id, t });
  assert.equal(rows.length, 1 + energi.skala[0].tahap.length + butir.length + konsorsium.daftar_periksa.length);
  assert.equal(rows.filter((r) => r[6] === "sudah").length, 1);
  assert.equal(rows.filter((r) => r[6] === "belum").length, butir.length + konsorsium.daftar_periksa.length - 1);
  assert.ok(rows.find((r) => r[2] === butir[0].id)[7].includes("bulan"));
  assert.ok(!rows.some((r) => r[7] === "0 bulan"), "tonggak tidak ditulis 0 bulan");
});

test("73: CSV proyek hanya memuat baris yang diberikan (tersaring), dengan skor, model, presisi, dan label hipotesis", () => {
  const D = baca("data/investasi.json"), KOMP = ["izin", "harga", "lahan", "sumber", "pendanaan", "jaringan"];
  const saring = D.baris.filter((b) => b.tek === "bayu");
  const rows = barisProyek(saring, D, t, KOMP);
  assert.equal(rows.length, saring.length + 1);
  assert.ok(rows.every((r) => r.length === rows[0].length));
  assert.deepEqual(rows.slice(1).map((r) => r[0]), saring.map((b) => b.nama));
  assert.ok(rows.slice(1).every((r) => r.includes(t("iv.csv.hipotesis"))));
  const kosong = barisProyek([{ ...saring[0], model: { galat: "x" }, k: {}, presisi: null }], D, t, KOMP)[1];
  assert.ok(!kosong.some((v) => v === undefined || Number.isNaN(v)));
});
