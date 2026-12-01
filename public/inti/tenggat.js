/* tenggat.js (G45-602): kelas tenggat konsultasi. Murni; ALGORITMA §6. Hari dihitung kalender WIB (UTC+7), tenggat berlaku sampai 23:59 WIB.
   sisa = tanggal tenggat - tanggal hari ini (WIB), dalam hari kalender: hari tenggat itu sendiri = 0 (masih bisa), sehari sesudahnya = -1 (lewat). */

export const BATAS_KRITIS = 3;
export const BATAS_DEKAT = 14;
export const HARI_LONCENG = [14, 7, 3, 1];
const WIB_MS = 7 * 3600 * 1000, HARI_MS = 86400000;
const hariWib = (ms) => Math.floor((ms + WIB_MS) / HARI_MS);

/** tanggal: 'YYYY-MM-DD' atau kosong; sekarang: Date atau ms. Hasil { kelas, sisa } (sisa null bila tanpa tenggat). */
export function kelasTenggat(tanggal, sekarang) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(tanggal ?? ''));
  if (!m) return { kelas: 'belum_diumumkan', sisa: null };
  const sisa = Date.UTC(+m[1], +m[2] - 1, +m[3]) / HARI_MS - hariWib(+sekarang);
  const kelas = sisa < 0 ? 'lewat' : sisa <= BATAS_KRITIS ? 'kritis' : sisa <= BATAS_DEKAT ? 'dekat' : 'ada';
  return { kelas, sisa };
}

/** Butir lonceng muncul saat sisa termasuk {14, 7, 3, 1}. */
export const adaLonceng = (sisa) => HARI_LONCENG.includes(sisa);
