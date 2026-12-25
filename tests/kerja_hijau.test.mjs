// Tenaga kerja hijau (K-7 PENGETAHUAN-MITRA): berkas terbitan sama dengan hasil pembangun; tiap jabatan, angka, dan proyeksi
// membawa halaman dan sumber; proyeksi naik tiap tahun dan urut antarskenario; teknologi dan provinsi yang ditautkan memang ada di situs.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bangun } from "../scripts/pipa/kerja_hijau.mjs";

const J = (f) => JSON.parse(readFileSync(new URL("../public/data/" + f, import.meta.url), "utf8"));
const d = J("kerja_hijau.json");
const tiga = (o) => o && ["id", "en", "zh"].every((b) => typeof o[b] === "string" && o[b].trim());
const TEK = ["surya", "bayu", "hidro", "panas-bumi", "bioenergi", "biomassa-sampah", "penyimpanan", "hidrogen", "nuklir"]; // sama dengan /kerja

test("berkas terbitan = hasil pembangun", () => assert.deepEqual(d, JSON.parse(JSON.stringify(bangun()))));
test("jabatan: delapan sektor, status sah, halaman, tiga bahasa, id unik", () => {
  const sektor = new Set(d.sektor.map((s) => s.id));
  assert.equal(sektor.size, 8);
  assert.equal(new Set(d.jabatan.map((j) => j.id)).size, d.jumlah);
  for (const j of d.jabatan) {
    assert.ok(sektor.has(j.sektor) && tiga(j.nama), j.id);
    assert.ok(["ada", "belum", "belum_spesifik"].includes(j.skkni), j.id);
    if (j.skkni === "ada") assert.ok(j.standar, `${j.id}: standar ada tanpa nama`);
    if (j.skkni === "belum") assert.equal(j.standar, null, j.id);
    assert.match(j.hal, /^\d+/, j.id);
    assert.ok(j.teknologi === null || TEK.includes(j.teknologi), `${j.id}: teknologi ${j.teknologi}`);
  }
  for (const s of sektor) assert.ok(d.jabatan.some((j) => j.sektor === s), "sektor kosong " + s);
  const r = d.ringkas; assert.equal(r.ada + r.belum + r.belum_spesifik, r.jabatan);
});
test("angka: bernilai, bertahun, berhalaman; beda di dalam dokumen ditampilkan dan dijelaskan", () => {
  for (const a of d.angka) { assert.ok(tiga(a.nama) && a.nilai > 0 && a.tahun === 2022 && /^\d+/.test(a.hal) && a.sumber_data, a.id); }
  const p = d.angka.find((a) => a.id === "porsi_hijau");
  assert.notEqual(p.pembanding.nilai, p.nilai); assert.ok(tiga(p.pembanding.beda));
});
test("proyeksi: disebut proyeksi dokumen bertahun, naik tiap tahun, rendah <= moderat <= tinggi", () => {
  const p = d.proyeksi, [r, m, t] = p.skenario;
  assert.equal(d.tahun_dokumen, 2025); assert.ok(tiga(p.asumsi)); assert.deepEqual(p.tahun, [2025, 2026, 2027, 2028, 2029]);
  for (const s of p.skenario) { assert.equal(s.nilai.length, 5); s.nilai.forEach((v, i) => i && assert.ok(v > s.nilai[i - 1], s.id)); assert.ok(s.listrik_gas.akhir > s.listrik_gas.awal); }
  p.tahun.forEach((_, i) => assert.ok(r.nilai[i] <= m.nilai[i] && m.nilai[i] <= t.nilai[i]));
});
test("pekerjaan per investasi dan pelatihan menaut ke teknologi dan provinsi yang ada", () => {
  const prov = new Set(J("wilayah.json").baris.map((x) => x.kode));
  for (const b of d.per_investasi.baris) assert.ok(TEK.includes(b.teknologi) && b.nilai > 0 && tiga(b.nama));
  assert.ok(tiga(d.per_investasi.catatan));
  for (const p of d.pelatihan) { assert.ok(tiga(p.nama) && /^\d+/.test(p.hal)); for (const k of p.provinsi) assert.ok(prov.has(k), k); }
  assert.equal(d.tahap.length, 4);
});
test("sumber publik https, bukan antaranews", () => { const s = d.sumber[0]; assert.match(s.url, /^https:\/\//); assert.doesNotMatch(s.url, /antaranews/); assert.equal(s.tahun, 2025); });
