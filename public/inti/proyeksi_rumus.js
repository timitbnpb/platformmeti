/* Proyeksi bauran dan kapasitas (E-19). Murni, tanpa DOM; dipakai scripts/pipa/analisis_lima.mjs, layar, dan uji.
   deret = [[tahun, nilai], ...] urut naik, tanpa lompatan tahun. */
import { garisTren } from "./dampak_rumus.js";

export const tambahan = (deret) => deret.slice(1).map(([t, v], i) => [t, v - deret[i][1]]);
export function kuantil(a, q) {
  if (!a.length) return null;
  const s = a.toSorted((x, y) => x - y), i = (s.length - 1) * q, b = Math.floor(i);
  return s[b] + (s[Math.min(b + 1, s.length - 1)] - s[b]) * (i - b);
}
/** Laju historis = kemiringan kuadrat terkecil atas maksimal n pengamatan terakhir (cara yang sama dengan /target). */
export function lajuTren(deret, n = 10) {
  const p = deret.slice(-n), x = p.at(-1)[0];
  return garisTren(p, x + 1) - garisTren(p, x);
}
/** Garis lurus dari nilai terakhir: [[tahun, nilai]] mulai tahun terakhir sampai `sampai`. */
export function proyeksi(deret, laju, sampai) {
  const [t0, v0] = deret.at(-1);
  return Array.from({ length: Math.max(0, sampai - t0) + 1 }, (_, h) => [t0 + h, v0 + laju * h]);
}
/** Pita dari sebaran tambahan per tahun (persentil 10 dan 90 pada `jendela` tahun terakhir), selalu memuat laju historis: [[tahun, bawah, atas]].
 *  `awal` = titik mulai lain (mis. angka ESDM yang hanya satu), sebarannya tetap dari `deret`. */
export function pita(deret, sampai, jendela = 10, awal = deret.at(-1)) {
  const d = tambahan(deret).slice(-jendela).map((x) => x[1]), lo = kuantil(d, 0.1), hi = kuantil(d, 0.9);
  const med = lajuTren(deret);
  return proyeksi([awal], 0, sampai).map(([t, v], h) => [t, v + Math.min(lo, med) * h, v + Math.max(hi, med) * h]);
}
/** Tahun saat sisa kebutuhan terpenuhi dengan laju tetap setelah tahun awal; null bila laju <= 0. */
export const tahunTercapai = (sisa, laju, tahunAwal) => (sisa <= 0 ? tahunAwal : laju > 0 ? tahunAwal + Math.ceil(sisa / laju) : null);

/** Jumlah beberapa komponen: pita = jumlah pita tiap komponen (selalu memuat lajunya sendiri). */
export function pitaJumlah(komponen, sampai) {
  const p = komponen.map((d) => pita(d, sampai));
  return p[0].map(([t], i) => [t, p.reduce((s, x) => s + x[i][1], 0), p.reduce((s, x) => s + x[i][2], 0)]);
}
/** Uji balik: latih sampai T-h, ukur galat di T, bandingkan tebakan naif (nilai terakhir tetap).
 *  `komponen` = daftar deret bertahun sama yang diproyeksikan sendiri-sendiri lalu dijumlah (sama dengan layar).
 *  Lolos = galat rata-rata lebih kecil dari naif. cakupan = bagian kenyataan yang jatuh di dalam pita. */
export function ujiBalik(komponen, h = 5, minLatih = 4) {
  const tahunSama = komponen.map((d) => new Set(d.map((x) => x[0]))), sama = komponen.map((d) => d.filter((x) => tahunSama.every((s) => s.has(x[0]))));
  const baris = [], jumlah = (f) => sama.reduce((s, d) => s + f(d), 0);
  for (let i = minLatih - 1 + h; i < sama[0].length; i++) {
    const t = sama[0][i][0], latih = (d) => d.slice(0, i - h + 1), akhir = (d) => latih(d).at(-1)[1];
    const nyata = jumlah((d) => d[i][1]), naif = jumlah(akhir), tebak = jumlah((d) => akhir(d) + lajuTren(latih(d)) * h);
    const lo = jumlah((d) => pita(latih(d), t).at(-1)[1]), hi = jumlah((d) => pita(latih(d), t).at(-1)[2]);
    baris.push({ tahun: t, nyata, tebak, naif, lo, hi, galat: Math.abs(tebak - nyata), galatNaif: Math.abs(naif - nyata), diPita: nyata >= lo && nyata <= hi });
  }
  const rata = (f) => (baris.length ? baris.reduce((s, b) => s + f(b), 0) / baris.length : null);
  const galat = rata((b) => b.galat), galatNaif = rata((b) => b.galatNaif);
  return { h, n: baris.length, galat, galatNaif, cakupan: rata((b) => (b.diPita ? 1 : 0)), lolos: baris.length >= 3 && galat < galatNaif, baris };
}
