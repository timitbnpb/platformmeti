/* anon.js (G45-301): supresi sel kecil + komplementer. Murni (tanpa DOM, tanpa fetch); dipakai Worker (klub pembeli 80, statistik 70) dan uji.
   ALGORITMA §4. Ambang adalah konstanta tunggal berstatus Hipotesis (Q-19). */

export const K_ANON_KLUB = 3;
export const K_ANON_STAT = 5;

/** Satu baris (atau kolom) sel. n = jumlah pembeli/anggota per sel, sel = nilai per sel (mis. MWh), k = ambang.
 *  Sel dengan 0 < n < k ditekan. Bila tepat SATU sel tertekan, sel tampil terbesar berikutnya (menurut nilai, lalu indeks terkecil)
 *  ikut ditekan (komplementer) supaya total baris tidak membuka sel itu. Total baris hanya boleh tampil bila tertekan = 0 atau >= 2.
 *  Mengembalikan { sel: [{ n, nilai, tampil, komplementer }], total, totalTampil }. */
export function tekan(n, sel, k = K_ANON_KLUB) {
  if (!Array.isArray(n) || !Array.isArray(sel) || n.length !== sel.length) throw new TypeError('n and sel must be same-length arrays');
  if (!(k >= 1)) throw new RangeError('k must be >= 1');
  const hasil = n.map((c, i) => ({ n: c, nilai: sel[i], tampil: !(c > 0 && c < k), komplementer: false }));
  const tertekan = hasil.filter((s) => !s.tampil).length;
  if (tertekan === 1) {
    let pilih = -1;
    hasil.forEach((s, i) => { if (s.tampil && s.n > 0 && (pilih < 0 || s.nilai > hasil[pilih].nilai)) pilih = i; });
    if (pilih >= 0) { hasil[pilih].tampil = false; hasil[pilih].komplementer = true; }
  }
  const t = hasil.filter((s) => !s.tampil).length;
  return { sel: hasil, total: sel.reduce((a, b) => a + (Number(b) || 0), 0), totalTampil: t === 0 || t >= 2 };
}
