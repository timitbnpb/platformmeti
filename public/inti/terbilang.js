/* Terbilang rupiah untuk kuitansi (butir 63). Murni, tanpa impor (diuji tests/terbilang.test.mjs).
   Bilangan bulat 0 sampai di bawah seribu triliun; di luar itu "" (kuitansi cukup menampilkan angkanya). */
const SATU = ["", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan", "sepuluh", "sebelas"];
const sambung = (a, b) => (b ? a + " " + b : a);
function sebut(n) {
  if (n < 12) return SATU[n];
  if (n < 20) return sebut(n - 10) + " belas";
  if (n < 100) return sambung(sebut(Math.floor(n / 10)) + " puluh", sebut(n % 10));
  if (n < 200) return sambung("seratus", sebut(n - 100));
  if (n < 1000) return sambung(sebut(Math.floor(n / 100)) + " ratus", sebut(n % 100));
  if (n < 2000) return sambung("seribu", sebut(n - 1000));
  for (const [batas, nama] of [[1e6, "ribu"], [1e9, "juta"], [1e12, "miliar"], [1e15, "triliun"]]) {
    if (n < batas) { const d = batas / 1000; return sambung(sebut(Math.floor(n / d)) + " " + nama, sebut(n % d)); }
  }
  return "";
}
/** terbilang(1500000) -> "satu juta lima ratus ribu rupiah"; masukan bukan bilangan bulat tak negatif -> "". */
export function terbilang(n) {
  if (typeof n !== "number" || !Number.isSafeInteger(n) || n < 0 || n >= 1e15) return "";
  return (n === 0 ? "nol" : sebut(n)) + " rupiah";
}
