/* Dampak regulasi (E-19): penambahan kapasitas dan proyek mulai operasi sebelum dan sesudah aturan. Deskriptif, BUKAN sebab akibat.
   Data tahunan, jadi jendela 24 bulan = dua tahun kalender penuh; tahun terbit dilewati. */
export const N_JENDELA = 2, N_TREN = 5;

/** Regresi linear sederhana [[x, y]] lalu nilai di x. */
export function garisTren(titik, x) {
  const n = titik.length, mx = titik.reduce((s, p) => s + p[0], 0) / n, my = titik.reduce((s, p) => s + p[1], 0) / n;
  const sxx = titik.reduce((s, p) => s + (p[0] - mx) ** 2, 0);
  const m = sxx ? titik.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / sxx : 0;
  return my + m * (x - mx);
}
/** deret = [[tahun, MW kumulatif]]; null bila data tidak cukup (perlu Y-6 sampai Y+2) .
 *  Jendela latih yang memuat tambahan negatif (kapasitas susut = loncatan pencatatan) merusak garis tren,
 *  jadi harapan memakai median tambahan jendela itu (`median: true`). */
export function jendela(deret, tahun) {
  const k = new Map(deret);
  for (let y = tahun - N_TREN - 1; y <= tahun + N_JENDELA; y++) if (!k.has(y)) return null;
  const add = (y) => k.get(y) - k.get(y - 1);
  const latih = Array.from({ length: N_TREN }, (_, i) => [tahun - N_TREN + i, add(tahun - N_TREN + i)]);
  const sebelum = add(tahun - 2) + add(tahun - 1), sesudah = add(tahun + 1) + add(tahun + 2);
  const median = latih.some((p) => p[1] < 0);
  const harapan = median ? N_JENDELA * latih.map((p) => p[1]).sort((x, y) => x - y)[(N_TREN - 1) >> 1] : garisTren(latih, tahun + 1) + garisTren(latih, tahun + 2);
  return { sebelum, sesudah, harapan, selisih: sesudah - harapan, median };
}
/** Pembanding: seberapa jauh kenyataan biasanya meleset dari tren di SEMUA tahun yang bisa dihitung (median mutlak). */
export function kebiasaan(deret) {
  const a = deret.map(([y]) => jendela(deret, y)).filter(Boolean).map((j) => Math.abs(j.selisih)).sort((x, y) => x - y);
  return a.length ? (a[(a.length - 1) >> 1] + a[a.length >> 1]) / 2 : null;
}
/** Jumlah proyek mulai operasi pada dua tahun sebelum dan sesudah. */
export const proyekMulai = (tahunMulai, tahun) => ({
  sebelum: tahunMulai.filter((y) => y >= tahun - N_JENDELA && y < tahun).length,
  sesudah: tahunMulai.filter((y) => y > tahun && y <= tahun + N_JENDELA).length,
});
