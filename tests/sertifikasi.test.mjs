// P10 dan P11: tiap isian sertifikasi menunjuk sumber https bertanggal, teks id dan en setara, dan deret tren sepanjang sumbu tahunnya.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const baca = (f) => JSON.parse(readFileSync(new URL(`../public/data/${f}.json`, import.meta.url), "utf8"));
const ISIAN = ["prinsip", "kriteria", "dokumen", "cara", "lembaga", "lama", "biaya", "masa"];
const sah = (s) => /^https:\/\//.test(s?.url) && /^\d{4}-\d{2}-\d{2}$/.test(s?.tanggal_periksa) && !!s.judul;
export const cacat = (d) => d.skema.flatMap((k) => ISIAN.filter((f) => k[f] && !(k[f].id && k[f].en && sah(d.sumber[k[f].s]))).map((f) => `${k.id}.${f}`));

test("sertifikasi: isian bersumber dan dwibahasa; yang tanpa sumber ditolak", () => {
  const d = baca("sertifikasi");
  assert.deepEqual(cacat(d), []);
  assert.equal(new Set(d.skema.map((s) => s.id)).size, d.skema.length);
  assert.deepEqual(cacat({ sumber: d.sumber, skema: [{ id: "x", biaya: { id: "Rp1", en: "Rp1", s: "tak-ada" } }] }), ["x.biaya"]);
});

test("kamus sertifikasi dan tren: kunci id sama dengan en", () => {
  for (const f of ["teks_sertifikasi", "teks_tren"]) { const k = baca(f); assert.deepEqual(Object.keys(k.id), Object.keys(k.en), f); }
});

test("tren dunia: deret sepanjang tahun, angka bersumber", () => {
  const d = baca("tren_dunia");
  for (const v of [...Object.values(d.pangsa), ...Object.values(d.kapasitas_gw)]) assert.equal(v.length, d.tahun.length);
  for (const s of Object.values(d.sumber)) assert.ok(sah(s));
  assert.ok(d.sumber[d.target.sumber] && d.sumber[d.proyeksi.sumber]);
});
