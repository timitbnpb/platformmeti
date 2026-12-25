// Strategi wilayah (K-6 PENGETAHUAN-MITRA): berkas terbitan sama dengan hasil pembangun, tiap provinsi tepat satu wilayah,
// tiap butir membawa halaman dan tiga bahasa, angka potensi konsisten, sumber publik bukan antaranews.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bangun } from "../scripts/pipa/strategi_wilayah.mjs";

const J = (f) => JSON.parse(readFileSync(new URL("../public/data/" + f, import.meta.url), "utf8"));
const d = J("strategi_wilayah.json");
const tiga = (o) => o && ["id", "en", "zh"].every((b) => typeof o[b] === "string" && o[b].trim());

test("berkas terbitan = hasil pembangun", () => assert.deepEqual(d, JSON.parse(JSON.stringify(bangun()))));
test("tiap provinsi situs masuk tepat satu wilayah", () => {
  const kode = d.wilayah.flatMap((w) => w.provinsi);
  assert.equal(new Set(kode).size, kode.length, "provinsi ganda");
  assert.deepEqual([...kode].sort(), J("wilayah.json").baris.map((p) => p.kode).sort());
});
test("tiap wilayah: halaman, arah tiga bahasa, potensi dan skenario bertanda halaman", () => {
  assert.equal(d.jumlah, 7);
  for (const w of d.wilayah) {
    assert.match(w.hal, /^\d+-\d+$/, w.id);
    assert.ok(tiga(w.nama) && w.arah.length >= 3 && w.arah.every(tiga), w.id);
    assert.ok(w.tema === null || tiga(w.tema), w.id);
    for (const k of ["potensi_gw", "permintaan_mtoe", "pasokan_mtoe"]) assert.match(w[k].hal, /^\d+/, `${w.id} ${k}`);
    for (const k of ["base", "trans", "accel"]) { assert.ok(w.pasokan_mtoe[k + "_2045"] > 0, w.id); assert.ok(tiga(w.pasokan_mtoe.penopang[k]), w.id); }
    for (const c of [w.potensi_gw.catatan, w.permintaan_mtoe.catatan]) assert.ok(c === null || tiga(c), w.id);
    assert.equal(w.sumber_id, d.sumber[0].id);
  }
});
test("potensi: jumlah rincian dekat dengan total buku, selisih yang nyata wajib bercatatan", () => {
  for (const w of d.wilayah) {
    const p = w.potensi_gw, s = Math.abs(p.jumlah_rincian - p.total);
    assert.ok(s <= 0.25, `${w.id}: selisih ${s}`);
    if (s > 0.02) assert.ok(p.catatan, `${w.id}: selisih ${s} tanpa catatan`);
  }
  assert.equal(d.nasional.potensi_gw.total, Math.round(d.wilayah.reduce((x, w) => x + w.potensi_gw.total, 0) * 100) / 100);
});
test("angka kosong hanya di permintaan dan selalu dijelaskan", () => {
  for (const w of d.wilayah) {
    const m = w.permintaan_mtoe, kosong = ["tahun_2022", "base_2045", "trans_2045", "accel_2045"].filter((k) => m[k] == null);
    if (kosong.includes("tahun_2022")) assert.ok(m.catatan, w.id);
    assert.ok(kosong.length <= 3, w.id);
  }
});
test("sumber: terbitan resmi bertahun, tautan https, bukan antaranews, punya entri pustaka", () => {
  const s = d.sumber[0], pustaka = new Set(J("pustaka.json").baris.map((x) => x.id));
  assert.match(s.url, /^https:\/\//); assert.doesNotMatch(s.url, /antaranews/); assert.equal(s.tahun, 2026);
  assert.ok(pustaka.has(s.pustaka_id), "pustaka_id tidak ada di pustaka.json");
  assert.ok(d.skenario.every((k) => tiga(k.nama) && tiga(k.ket)) && d.meta.celah.length);
});
