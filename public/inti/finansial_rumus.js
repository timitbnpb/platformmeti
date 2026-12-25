/* Kelayakan finansial per proyek (E-19). Bukan mesin kedua: asumsi bawaan dari /investasi (modelProyek, data investasi.json),
   hitungan arus kas dari model_keuangan_rumus. Berkas ini hanya menambah pendanaan (untuk DSCR) dan sensitivitas. */
import { hitungModel } from "./model_keuangan_rumus.js";

/** Pendanaan: tidak ada sumber data, ini asumsi platform yang terlihat dan bisa diubah. */
export const PENDANAAN = { utang: 70, bunga: 10, tenor: 10 };
export const PAJAK = 22; // PPh badan, UU 7/2021
export const SENSITIF = ["tarif", "fk", "capexUsdKw", "opexUsdKwThn", "bunga", "diskonto"];

/** v memakai satuan layar (persen sebagai angka, tarif Rp/kWh). */
export function parameter(v) {
  return {
    mw: v.mw, capexUsdKw: v.capexUsdKw, opexUsdKwThn: v.opexUsdKwThn, kurs: v.kurs, fk: v.fk / 100, degr: (v.degr || 0) / 100, umur: v.umur,
    tarif: v.tarif, tarifTahun2: v.tarif11 > 0 ? v.tarif11 : null, tarifGanti: 11, eskTarif: 0, eskOpex: 0, porsiBayar: 1,
    utang: v.utang / 100, bunga: v.bunga / 100, tenor: v.tenor, pajak: PAJAK / 100, libur: 0, susut: v.umur, diskonto: v.diskonto / 100,
  };
}
export const hitung = (v) => hitungModel(parameter(v)).ringkas;
/** Geser tiap asumsi -20% dan +20%; ukuran = NPV ekuitas (selalu terdefinisi, tidak seperti IRR, dan ikut berubah oleh bunga).
 *  "tarif" menggeser tarif tahun 1 dan tarif sesudah tahun ke-10 bersamaan. */
export function sensitivitas(v, w = 0.2) {
  const p = parameter(v), nilai = (q) => hitungModel(q).ringkas.npvEkuitas;
  const geser = (k, f) => ({ ...p, [k]: p[k] * f, ...(k === "tarif" && p.tarifTahun2 != null ? { tarifTahun2: p.tarifTahun2 * f } : {}) });
  const baris = SENSITIF.map((kunci) => ({ kunci, rendah: nilai(geser(kunci, 1 - w)), tinggi: nilai(geser(kunci, 1 + w)) }))
    .map((b) => ({ ...b, ayun: Math.abs(b.tinggi - b.rendah) }));
  return { dasar: nilai(p), baris: baris.sort((a, b) => b.ayun - a.ayun) };
}
