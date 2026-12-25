#!/usr/bin/env node
// Indeks grafik (id analisis -> berkas katalognya, supaya satu kartu cukup memuat satu katalog) dan daftar ringan per bahasa untuk /ruang-analisis.
//   node scripts/pipa/indeks_analisis.mjs      -> public/data/indeks_grafik.json + analisis_indeks_{id,en,zh}.json + analisis_teks_{id,en,zh}.json (kesegarannya dijaga tests/analisis-halaman.test.mjs)
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const DATA = new URL("../../public/data/", import.meta.url);
const baca = (f) => JSON.parse(fs.readFileSync(new URL(f + ".json", DATA)));
export function susun() {
  const berkas = fs.readdirSync(DATA).filter((f) => /^ruang_analisis.*\.json$/.test(f)).map((f) => f.slice(0, -5)).toSorted();
  return { lapis: "publik", berkas, id: Object.fromEntries(berkas.flatMap((f, i) => baca(f).baris.map((b) => [b.id, i]))) };
}
/* Daftar ringan /ruang-analisis per bahasa: hanya yang dipakai daftar, saringan, terkait, dan papan; sumber = nomor urut di daftar `berkas`.
   Tanya dan inti dipisah ke analisis_teks_*.json karena baru dipakai saat orang mencari. Katalog penuh dimuat saat kartu digambar. */
export const BAHASA = ["id", "en", "zh"];
export function daftar(bahasa) {
  const teks = (x) => ({ [bahasa]: x[bahasa] ?? x.en ?? x.id });
  const berkas = [], no = (s) => { const i = berkas.indexOf(s); return i < 0 ? berkas.push(s) - 1 : i; };
  const baris = susun().berkas.flatMap((f) => baca(f).baris.map((a) => ({
    id: a.id, grup: a.grup, tema: a.tema ?? f.match(/^ruang_analisis_info_(.+)$/)?.[1], bentuk: a.bentuk, bukti: a.bukti,
    judul: teks(a.judul), sumber: a.sumber.map(no),
    pilihan: a.pilihan?.map((p) => ({ k: p.k, opsi: p.opsi === "provinsi" ? p.opsi : undefined })),
  })));
  return { lapis: "publik", dibangun_pada: baca("ruang_analisis").dibangun_pada, berkas, baris };
}
/** Teks pencarian: id analisis -> tanya dan inti dalam bahasa itu. */
export function teksCari(bahasa) {
  const teks = (x) => x[bahasa] ?? x.en ?? x.id;
  return { lapis: "publik", teks: Object.fromEntries(susun().berkas.flatMap((f) => baca(f).baris.map((a) => [a.id, `${teks(a.tanya)} ${teks(a.inti)}`]))) };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const d = susun();
  fs.writeFileSync(new URL("indeks_grafik.json", DATA), JSON.stringify(d));
  for (const b of BAHASA) {
    fs.writeFileSync(new URL(`analisis_indeks_${b}.json`, DATA), JSON.stringify(daftar(b)));
    fs.writeFileSync(new URL(`analisis_teks_${b}.json`, DATA), JSON.stringify(teksCari(b)));
  }
  console.log(`indeks analisis: ${Object.keys(d.id).length} grafik, ${d.berkas.length} katalog`);
}
