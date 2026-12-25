/* "7 dari 10 proyek ...": ubah n dari N menjadi pecahan kecil yang jujur. Murni; uji: tests/pecahan.test.mjs. */
const PENYEBUT = [2, 3, 4, 5, 10, 20, 50, 100];
export const MIN_SAMPEL = 10; // di bawah ini jumlah asli yang ditulis, bukan pecahan

/** Pecahan terkecil yang selisihnya paling banyak 2 poin persen dan 15 persen dari nilainya. persis = sama dengan n/N. */
export function pecahan(n, N) {
  if (!Number.isInteger(n) || !Number.isInteger(N) || N <= 0 || n < 0 || n > N) return null;
  const p = n / N;
  const dasar = { n, N, persen: p * 100 };
  if (N < MIN_SAMPEL || n === 0 || n === N) return { ...dasar, a: n, b: N, persis: true };
  for (const b of PENYEBUT) {
    if (b > N) break; // "44 dari 50 provinsi" padahal datanya 34: penyebut tidak boleh melebihi jumlah aslinya
    const a = Math.round(p * b);
    if (a === 0 || a === b) continue;
    const beda = Math.abs(a / b - p);
    if (beda <= 0.02 && beda <= 0.15 * Math.min(p, 1 - p)) return { ...dasar, a, b, persis: a * N === n * b };
  }
  if (p < 0.1 && n > 1) { // langka: 1 dari sekian, dibulatkan dua angka penting
    const x = N / n;
    const k = 10 ** Math.max(0, Math.floor(Math.log10(x)) - 1);
    const b = Math.round(x / k) * k;
    return { ...dasar, a: 1, b, persis: b * n === N };
  }
  return { ...dasar, a: n, b: N, persis: true };
}

/** Rentang 95 persen (Wilson) untuk proporsi, dalam persen. Dipakai untuk memberi tahu bahwa sampel kecil tidak pasti. */
export function rentangWilson(n, N) {
  if (!N) return null;
  const z = 1.96;
  const p = n / N;
  const d = 1 + (z * z) / N;
  const t = (p + (z * z) / (2 * N)) / d;
  const l = (z * Math.sqrt((p * (1 - p)) / N + (z * z) / (4 * N * N))) / d;
  return [Math.max(0, t - l) * 100, Math.min(1, t + l) * 100];
}

/** Rasio keberhasilan proyek: hanya yang nasibnya sudah jelas. Rencana, izin, dan konstruksi belum gagal dan belum berhasil. */
export function rasioBerhasil(baris) {
  const h = { beroperasi: 0, dibatalkan: 0, ditunda: 0, berjalan: 0, 'tidak-diketahui': 0 };
  for (const b of baris) h[b.status in h ? b.status : 'berjalan'] += 1;
  const jelas = h.beroperasi + h.dibatalkan + h.ditunda;
  return { ...h, jelas, persen: jelas ? (h.beroperasi / jelas) * 100 : null, rentang: rentangWilson(h.beroperasi, jelas) };
}
