// P6 sampai P9 dan P20: tiap butir arah.json menunjuk sumber https bertanggal, teks id dan en setara, usulan bertenggat terpisah dari kewajiban.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const baca = (f) => JSON.parse(readFileSync(new URL(`../public/data/${f}.json`, import.meta.url), "utf8"));
const sah = (s) => /^https?:\/\//.test(s?.url) && /^\d{4}-\d{2}-\d{2}$/.test(s?.tanggal_periksa) && !!s.judul;

/* semua daftar rujukan "s" di berkas, berikut jalurnya */
function rujukan(o, jalur = "", out = []) {
  if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) (k === "s" && Array.isArray(v) ? out.push([jalur, v]) : rujukan(v, `${jalur}.${k}`, out));
  return out;
}
const yatim = (d) => rujukan({ ...d, sumber: null }).filter(([, a]) => !a.length || !a.every((k) => sah(d.sumber[k]))).map(([j]) => j);

test("arah: tiap angka dan klaim bersumber; yang tidak ditolak", () => {
  const d = baca("arah");
  assert.deepEqual(yatim(d), []);
  for (const b of [...d.potensi.flatMap((p) => [p.potensi, p.pasang, p.r2034, p.r2060, p.kendala]).filter(Boolean), ...d.skenario, ...d.praktik, ...d.langkah, ...d.celah, ...d.penyebab]) assert.ok(b.s?.length, JSON.stringify(b).slice(0, 80));
  assert.deepEqual(yatim({ sumber: d.sumber, langkah: [{ s: ["tak-ada"] }] }), [".langkah.0"]);
});

test("arah: tanpa koma desimal di skenario Inggris, \"berlaku sekarang\" hanya untuk yang diatur", () => {
  for (const s of baca("arah").skenario) for (const v of Object.values(s.nilai)) assert.doesNotMatch(v.en ?? v, /\d,\d/);
  const js = readFileSync(new URL("../public/arah.js", import.meta.url), "utf8");
  assert.equal(js.split('"berjalan"').length - 1, 2); // penentu tenggat() dan opsi saringan; tampilan lain wajib lewat tenggat()
  const t = new Function("tt", js.match(/const kunciTenggat[\s\S]*?(?=const gw)/)[0] + "return [kunciTenggat, tenggat];")((k) => k);
  assert.deepEqual([t[0]({ tahun: null, jenis: "usulan" }), t[1]({ tahun: null, jenis: "usulan" }), t[1]({ tahun: null, jenis: "diatur" })], ["-", "tanpa_tenggat", "berjalan"]);
});

test("arah: India, Vietnam, dan RUKN 2060 bersumber yang mutakhir", () => {
  const d = baca("arah"), p = (id) => d.praktik.find((x) => x.id === id);
  assert.match(p("lelang").isi.id, /menghentikan target tahunan itu pada Januari 2026/);
  assert.ok(p("lelang").s.includes("in3") && p("dppa").s.includes("vn2"));
  assert.match(p("dppa").isi.id, /Decree 243\/2026/);
  assert.match(d.sumber.rukn60.judul, /Permen ESDM 10\/2025/);
});

test("arah: id dan en terisi berpasangan, kamus setara", () => {
  const timpang = (o) => (o && typeof o === "object" ? ("id" in o && "en" in o ? (o.id && o.en ? [] : [o]) : Object.values(o).flatMap(timpang)) : []);
  assert.deepEqual(timpang(baca("arah")), []);
  const k = baca("teks_arah");
  assert.deepEqual(Object.keys(k.id), Object.keys(k.en));
});

test("arah: langkah berstatus, delapan pihak semuanya punya langkah", () => {
  const d = baca("arah");
  assert.ok(d.langkah.every((l) => ["diatur", "usulan"].includes(l.jenis)));
  assert.equal(new Set(d.langkah.map((l) => l.pihak)).size, 8);
  assert.equal(new Set(d.langkah.map((l) => l.id)).size, d.langkah.length);
});
