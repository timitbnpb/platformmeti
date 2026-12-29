/* Kamus kolom unduhan kumpulan utama (/data). Dimuat malas; isinya /i18n/kamus_kolom.json ("id|en|zh|satuan" per ruas nama kolom;
   "potensi.surya.mw" = tiga ruas). Kolom baru pada kumpulan utama wajib didaftarkan di sana (dijaga tests/data-150.test.mjs). */
import { keCsv } from "/data_unduh.js";
export const BERKAS_KAMUS = ["kapasitas_tren", "proyek_terpadu", "proyek", "wilayah", "peluang", "keuangan", "karbon", "regulasi", "kelistrikan", "dokumen/kepmen-bpp-pembangkitan"].map((f) => f + ".json");
export const muatKamus = () => fetch("/i18n/kamus_kolom.json").then((r) => (r.ok ? r.json() : Promise.reject(new Error("kamus"))));
const BHS = { id: 0, en: 1, zh: 2 };
export function artiKolom(kam, kolom, bahasa = "id") {
  const i = BHS[bahasa] ?? 0, ruas = kolom.split(".").map((r) => kam.kolom[r]?.split("|"));
  if (ruas.some((r) => !r)) return null;
  const kode = ruas.at(-1)[3]; // kode satuan di luar daftar ditulis apa adanya (MW, GWh)
  return { arti: ruas.map((r) => r[i]).join(" · "), satuan: kam.satuan[kode]?.split("|")[i] ?? kode };
}
/** [[kolom, arti, satuan]] untuk kolom CSV sebuah kumpulan utama; [] untuk berkas lain. rows = baris yang diunduh. */
export function kamusBerkas(kam, berkas, rows, bahasa) {
  if (!BERKAS_KAMUS.includes(berkas)) return [];
  return keCsv(rows).split("\r\n")[0].slice(1).split(",").map((k) => { const a = artiKolom(kam, k, bahasa); return [k, a?.arti ?? "", a?.satuan ?? ""]; });
}
