// Pemeriksa bersama isi bersumber (dipakai uji /kenapa dan /berkas-proyek).
import { SEMUA } from "../public/inti/peta_situs.js";

const RUTE = new Set(SEMUA.map((x) => x.jalur));
/** Galat satu berkas /kenapa: butir tanpa sumber, bahasa kosong, tautan mati, deret timpang. */
export function periksa(d) {
  const g = [];
  const jalan = (x, di) => {
    if (Array.isArray(x)) return x.forEach((y, i) => jalan(y, `${di}[${i}]`));
    if (!x || typeof x !== "object") return;
    if ("id" in x && "en" in x) { for (const b of ["id", "en", "zh"]) if (!x[b]?.trim()) g.push(`${di}: ${b} kosong`); if (/[\u2013\u2014\u00b7]/.test(x.id + x.en)) g.push(`${di}: tanda terlarang`); return; }
    if ("sumber" in x && (!Array.isArray(x.sumber) || !x.sumber.length || x.sumber.some((s) => !/^https:\/\//.test(s.url) || !s.nama || !/^\d{4}(-\d\d(-\d\d)?)?$/.test(s.tanggal)))) g.push(`${di}: sumber`);
    if (x.href && !RUTE.has(x.href.split(/[?#]/)[0])) g.push(`${di}: ${x.href} tidak ada`);
    if (x.seri) for (const s of x.seri) if (s.y.length !== x.x.length) g.push(`${di}: panjang seri`);
    if (x.hasil && x.angka) { const n = x.angka.map((a) => a.rendah + a.tinggi); if ((x.hasil === "lebih-murah" && n[0] >= n[1]) || (x.hasil === "lebih-mahal" && n[0] <= n[1])) g.push(`${di}: simpulan tidak sesuai angkanya`); }
    for (const [k, v] of Object.entries(x)) if (k !== "sumber") jalan(v, `${di}.${k}`);
  };
  jalan(d, "");
  return g;
}
