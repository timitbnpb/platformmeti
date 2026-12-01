// anon.js (G45-302): supresi sel kecil dan supresi komplementer di SERVER (ALGORITMA 4). Murni, tanpa D1.
// Semantik yang sama dengan public/inti/anon.js (G45-301, pemilik layar); bila berkas itu sudah ada, berkas ini cukup mengekspor ulang darinya.
// Satu konstanta ambang per fitur (Q-19): statistik keanggotaan 5, klub pembeli 3.
export const K_ANON_STAT = 5;
export const K_ANON_KLUB = 3;

/** Satu angka tunggal: kecil (0 < n < k) tidak ditampilkan. 0 tetap 0 (tidak ada orang yang bisa dikenali). */
export const tekanAngka = (n, k = K_ANON_STAT) => (n > 0 && n < k ? null : n);

/**
 * Satu baris (atau kolom) sel yang totalnya ikut tampil. sel: [{ ...apa saja, n }].
 * - sel dengan 0 < n < k ditekan (n -> null, tekan: true);
 * - bila TEPAT SATU sel tertekan, sel tampil terkecil berikutnya ikut ditekan (komplementer: true) supaya total tidak membuka angkanya;
 * - bila hanya ada satu sel (tidak ada pendamping), total ikut disembunyikan.
 * Hasil { sel, total } dengan total = jumlah asli atau null.
 */
export function tekanBaris(sel, k = K_ANON_STAT) {
  const h = sel.map((s) => ({ ...s, tekan: s.n > 0 && s.n < k, komplementer: false }));
  let total = h.reduce((a, x) => a + (x.n || 0), 0);
  if (h.filter((x) => x.tekan).length === 1) {
    const donor = h.filter((x) => !x.tekan && x.n > 0).sort((a, b) => a.n - b.n)[0];
    if (donor) { donor.tekan = true; donor.komplementer = true; } else total = null; // satu-satunya sel bukan nol: total = sel itu
  }
  return { sel: h.map((x) => (x.tekan ? { ...x, n: null } : x)), total };
}
