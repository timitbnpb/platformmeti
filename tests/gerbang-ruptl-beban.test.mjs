// Gerbang rentang wajar Tabel x.8 RUPTL per provinsi: salah baca pemisah ribuan/desimal tidak boleh sampai ke kartu.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

// Loncatan antar tahun yang memang tertulis di sumber: "lampiran deret tahun".
const KECUALI = new Set(["A4 penjualan_gwh 2031", "A4 produksi_gwh 2031", "A4 beban_puncak_mw 2031"]); // Kepulauan Riau, Tabel A4.8

export function janggal(p) {
  const salah = [];
  p.pertumbuhan_ekonomi_pct.forEach((v, i) => { if (!(v >= -10 && v <= 30)) salah.push(`${p.lampiran} ekonomi ${2025 + i}: ${v}%`); });
  for (const k of ["penjualan_gwh", "produksi_gwh", "beban_puncak_mw"]) p[k].forEach((v, i, a) => {
    if (i && !(v / a[i - 1] >= 0.4 && v / a[i - 1] <= 2.5) && !KECUALI.has(`${p.lampiran} ${k} ${2025 + i}`)) salah.push(`${p.lampiran} ${k} ${2025 + i}: ${a[i - 1]} ke ${v}`);
  });
  // faktor beban tersirat: menangkap satu kolom yang seluruhnya salah seribu kali
  p.produksi_gwh.forEach((v, i) => { const f = (v * 1000) / (p.beban_puncak_mw[i] * 8760); if (!(f > 0.2 && f <= 1)) salah.push(`${p.lampiran} faktor beban ${2025 + i}: ${f}`); });
  return salah;
}

const P = JSON.parse(fs.readFileSync(new URL("../data/kembaran/ruptl_beban.json", import.meta.url), "utf8")).provinsi;

test("deret provinsi RUPTL dalam rentang wajar", () => assert.deepEqual(P.flatMap(janggal), []));

test("gerbang MENOLAK salah baca", () => {
  const p = P.find((x) => x.kode === "64"), ubah = (k, f) => janggal({ ...p, [k]: p[k].map(f) });
  assert.ok(ubah("pertumbuhan_ekonomi_pct", (v, i) => (i ? v : v * 100)).length);
  assert.ok(ubah("beban_puncak_mw", (v, i) => (i === 9 ? v / 1000 : v)).length);
  assert.ok(ubah("produksi_gwh", (v) => v / 1000).length);
});
