// Inovasi ke depan (LEMBAR-LENGKAP §8): bentuk data, sumber wajib, skor menurut rubrik, penanda perkiraan, kamus, tautan internal.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const baca = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const d = JSON.parse(baca("public/data/inovasi_depan.json"));
const kamus = ["id", "en", "zh"].map((b) => JSON.parse(baca(`public/i18n/${b}.json`)));
const js = baca("public/inovasi_depan.js");
const daftar = (n) => JSON.parse(js.match(new RegExp(`const ${n} = (\\[[^\\]]*\\])`))[1]);
const [TAHAP, KELOMPOK, ARAH] = ["TAHAP", "KELOMPOK", "ARAH"].map(daftar);

const dua = (o) => !!(o?.id && o?.en);
/* https, atau halaman situs sendiri yang memuat datanya */
const bersumber = (s) => !!s?.judul && (/^https:\/\//.test(s.url) ? !/antaranews\.com/i.test(s.url) : /^\/[a-z-]+$/.test(s.url) && existsSync(new URL(`../public${s.url}.html`, import.meta.url)));
const skor = ({ A, B, C }) => Math.max(1, Math.min(5, 1 + A + B - (C ? 0 : 1)));
/* satuan, skenario, dan cakupan yang berupa kalimat Indonesia wajib punya versi Inggris */
const perluEn = (v) => typeof v === "string" && /\b(yang|dan|dari|di|dunia|sampai|batas|juta|ribu|miliar|kapasitas)\b/i.test(v);

function periksa(x) {
  const salah = [], cek = (ok, apa) => ok || salah.push(`${x.id}: ${apa}`);
  cek(KELOMPOK.includes(x.kelompok) && TAHAP.includes(x.siap.tahap), "kelompok atau tahap");
  cek(dua(x.nama) && dua(x.apa) && dua(x.siap.bukti_terpasang) && dua(x.indonesia.posisi) && dua(x.dampak.dasar) && dua(x.terasa.alasan), "teks id dan en");
  cek(x.pengaruh.length && x.pengaruh.every((p) => ARAH.includes(p.arah) && dua(p.teks) && bersumber(p.sumber)), "pengaruh bersumber");
  cek(x.siap.sumber.length && [...x.siap.sumber, ...x.indonesia.sumber].every(bersumber), "sumber kesiapan atau posisi");
  for (const a of [...x.biaya, ...x.arah]) cek(a.nilai !== undefined && a.satuan && bersumber(a.sumber), "angka biaya atau arah bersumber");
  for (const a of x.arah) cek(a.lembaga && a.skenario && a.terbit, "arah: lembaga, tahun terbit, skenario");
  if (x.indonesia.angka) cek(bersumber(x.indonesia.angka.sumber), "angka Indonesia bersumber");
  cek(x.dampak.skor === skor(x.dampak.rubrik), "skor tidak sesuai rubrik");
  cek(x.terasa.bukti === "hipotesis", "waktu terasa berlabel hipotesis");
  const { dari, sampai } = x.terasa;
  cek(x.dampak.rubrik.C ? dari <= sampai && dari <= 2036 : dari === null && sampai === null, "waktu terasa bertentangan dengan C");
  const angka = [...x.pengaruh.flatMap((p) => (p.angka ? [p.angka.satuan, p.angka.cakupan] : [])), ...[...x.biaya, ...x.arah].flatMap((a) => [a.satuan, a.skenario, a.nilai]), x.indonesia.angka?.satuan];
  cek(!angka.some(perluEn), "satuan atau skenario tanpa versi Inggris");
  return salah;
}

test("inovasi_depan: bentuk, sumber wajib, skor sesuai rubrik", () => {
  assert.ok(d.baris.length >= 26);
  assert.equal(new Set(d.baris.map((x) => x.id)).size, d.baris.length);
  assert.deepEqual(d.baris.flatMap(periksa), []);
  assert.ok(!JSON.stringify(d).includes('"via":'), "jalur berkas internal tidak ikut terbit");
});

test("inovasi_depan: yang salah ditolak", () => {
  const rusak = structuredClone(d.baris[0]);
  rusak.dampak.skor = 5; rusak.dampak.rubrik = { A: 0, B: 0, C: false }; rusak.pengaruh[0].sumber.url = ""; rusak.terasa.bukti = "resmi";
  assert.equal(periksa(rusak).length, 4);
});

test("inovasi_depan: penanda perkiraan dan klaim dipasang layar", () => {
  for (const n of ["estPil()", "p.angka?.est", 't("iv_d.konteks")', 'pil("iv_d.klaim")', 'pil("an.hipotesis")']) assert.ok(js.includes(n), n);
});

test("inovasi_depan: kunci kamus, termasuk yang dirakit, ada di id, en, zh", () => {
  const kunci = [...[...js.matchAll(/["'](iv_d\.[\w.]*\w)["']/g)].map((m) => m[1]),
    ...TAHAP.map((x) => "iv_d.tahap." + x), ...KELOMPOK.map((x) => "iv_d.kel." + x), ...ARAH.map((x) => "iv_d.arah." + x),
    ...["ev", "baterai", "ai"].map((x) => "iv_d.sorot." + x), ...["bantu", "beban", "apa", "pengaruh", "kesiapan", "biaya", "kapan", "posisi", "siapkan", "risiko", "di_situs"].map((x) => "iv_d." + x),
    ...["apa", "rumus", "a", "b", "c", "catatan"].map((x) => "iv_d.rubrik." + x), "iv_d.saring.kelompok", "iv_d.saring.arah", "iv_d.konteks", "iv_d.waktu.belum"];
  for (const k of kunci) for (const [i, m] of kamus.entries()) assert.ok(m[k], `${k} tidak ada di ${["id", "en", "zh"][i]}`);
});

test("inovasi_depan: tautan situs menunjuk halaman, tab, dan topik yang ada", () => {
  for (const x of d.baris) for (const s of x.tautan_situs) {
    const u = new URL(s.u, "https://x.test"), hal = u.pathname.slice(1);
    assert.ok(dua(s) && existsSync(new URL(`../public/${hal}.html`, import.meta.url)), s.u);
    if (hal === "topik") assert.ok(existsSync(new URL(`../public/data/topik/${u.searchParams.get("id").replaceAll("-", "_")}.json`, import.meta.url)), s.u);
  }
});

test("teknologi memuat bagian ini saat mendekati layar", () => {
  assert.match(baca("public/teknologi.html"), /id="inovasi-depan"/);
  assert.match(baca("public/teknologi.js"), /saatDekat\(\$\("inovasi-depan"\)/);
});

test("penyimpanan RUPTL: daftar proyek bernama tidak disebut sebagai total rencana", () => {
  for (const f of ["penyimpanan", "hidro"]) assert.doesNotMatch(baca(`public/data/topik/${f}.json`), /(memuat|merencanakan|plans|lists) 6080/);
});

test("inovasi_depan: judul sumber berbahasa Indonesia punya versi Inggris", () => {
  const ID = /\b(ringkasan|harga|baterai|penjualan|listrik|beroperasi|jaringan|dan|di|mulai|pasokan|rekor|target)\b|^RUPTL/i;
  const tanpa = [];
  (function jalan(o) {
    if (o?.url && typeof o.judul === "string" && ID.test(o.judul) && !o.judul_en) tanpa.push(o.judul);
    if (o && typeof o === "object") Object.values(o).forEach(jalan);
  })(d);
  assert.deepEqual(tanpa, []);
});

test("penyimpanan RUPTL: 6,0 dan 10,3 GW selalu menyebut skenario ARED", () => {
  const tanpa = [];
  for (const f of ["inovasi_depan", "topik/penyimpanan", "topik/hidro"])
    (function jalan(o) {
      if (typeof o === "string" && /(6[.,]0|10[.,]3) GW/.test(o) && !o.includes("ARED")) tanpa.push(`${f}: ${o.slice(0, 90)}`);
      else if (o && typeof o === "object") Object.values(o).forEach(jalan);
    })(JSON.parse(baca(`public/data/${f}.json`)));
  assert.deepEqual(tanpa, []);
});
