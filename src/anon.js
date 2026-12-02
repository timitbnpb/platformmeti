// anon.js (G45-302): adaptor server di atas public/inti/anon.js (G45-301, satu sumber aturan). Murni, tanpa D1.
// Ambang dan algoritma supresi hidup di berkas layar; di sini hanya bentuk keluaran per-baris yang dipakai hak.js.
import { tekan, K_ANON_KLUB, K_ANON_STAT } from "../public/inti/anon.js";
export { K_ANON_KLUB, K_ANON_STAT };

/** Satu angka tunggal: kecil (0 < n < k) tidak ditampilkan. 0 tetap 0. */
export const tekanAngka = (n, k = K_ANON_STAT) => (n > 0 && n < k ? null : n);

/**
 * sel: [{ ...apa saja, n }]. Sel 0 < n < k ditekan (n -> null, tekan: true); bila tepat satu tertekan,
 * sel tampil terbesar berikutnya ikut ditekan (komplementer: true). Total = jumlah asli, atau null
 * bila tidak aman ditampilkan (totalTampil false di berkas layar).
 */
export function tekanBaris(sel, k = K_ANON_STAT) {
  const n = sel.map((s) => s.n || 0);
  const h = tekan(n, n, k);
  return {
    sel: sel.map((s, i) => (h.sel[i].tampil ? { ...s, tekan: false, komplementer: false } : { ...s, n: null, tekan: true, komplementer: h.sel[i].komplementer })),
    total: h.totalTampil ? h.total : null,
  };
}
