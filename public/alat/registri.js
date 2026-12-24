/* Registri Kotak alat. Alat baru: tambahkan entri di berkas kelompoknya (4 sampai 8 alat per berkas) atau berkas baru yang didaftarkan di sini,
   lalu kamus alat.<ID>.judul, .ringkas, .r1.. (rumus), alat.m.<medan>, alat.h.<hasil>, alat.sat.<satuan>.
   Bentuk entri: { id, ikon, untuk, data: [nama public/data], rumus: jumlah baris, medan(D, v), hitung(v, D), sumber(D) }.
   Daftar periksa: periksa: [[kelompok, [[kunci, [[dasar, idRegulasi]]]]]] menggantikan medan dan hitung. */
import { ALAT_SURYA } from "./surya.js";
import { ALAT_INVESTOR } from "./investor.js";
import { ALAT_UMUM } from "./umum.js";
import { ALAT_TEKNIS } from "./teknis.js";
import { ALAT_USAHA } from "./usaha.js";
import { ALAT_PERIKSA } from "./periksa.js";
import { ALAT_LANJUTAN } from "./lanjutan.js";
import { ALAT_LANJUTAN2 } from "./lanjutan2.js";
import { ALAT_LANJUTAN3 } from "./lanjutan3.js";

export const KELOMPOK = ["warga", "desa", "investor", "industri", "umum"];
export const ALAT = [...ALAT_SURYA, ...ALAT_INVESTOR, ...ALAT_UMUM, ...ALAT_TEKNIS, ...ALAT_USAHA, ...ALAT_PERIKSA, ...ALAT_LANJUTAN, ...ALAT_LANJUTAN2, ...ALAT_LANJUTAN3].sort((a, b) => a.id.localeCompare(b.id));

/** Nilai efektif: isian pengguna/URL bila sah, selain itu bawaan. Angka kosong = null (bukan 0). */
export function nilaiMedan(alat, D, isian = {}) {
  const v = {};
  /* dua lintasan: daftar medan bisa bergantung pada pilihan (teknologi, jenis) */
  for (let i = 0; i < 2; i++) {
    for (const m of alat.medan(D, v)) {
      let x = isian[m.k];
      if (m.opsi) v[m.k] = m.opsi.some((o) => o.v === x) ? x : m.nilai;
      else if (x === undefined) v[m.k] = m.nilai ?? null;
      else {
        const n = x === "" ? NaN : Number(x);
        v[m.k] = Number.isFinite(n) && n >= (m.min ?? 0) && (m.maks == null || n <= m.maks) ? n : null;
      }
    }
  }
  return v;
}
