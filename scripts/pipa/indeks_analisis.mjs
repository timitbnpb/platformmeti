#!/usr/bin/env node
// Indeks grafik (id analisis -> berkas katalognya, supaya satu kartu cukup memuat satu katalog) dan daftar ringan per bahasa untuk /ruang-analisis.
//   node scripts/pipa/indeks_analisis.mjs      -> public/data/indeks_grafik.json + analisis_indeks_{id,en,zh}.json (kesegarannya dijaga tests/analisis-halaman.test.mjs)
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const DATA = new URL("../../public/data/", import.meta.url);
const baca = (f) => JSON.parse(fs.readFileSync(new URL(f + ".json", DATA)));
export function susun() {
  const berkas = fs.readdirSync(DATA).filter((f) => /^ruang_analisis.*\.json$/.test(f)).map((f) => f.slice(0, -5)).toSorted();
  return { lapis: "publik", berkas, id: Object.fromEntries(berkas.flatMap((f, i) => baca(f).baris.map((b) => [b.id, i]))) };
}
/* Daftar ringan /ruang-analisis per bahasa: hanya yang dipakai daftar, saringan, pencarian, terkait, dan papan. Katalog penuh dimuat saat kartu digambar. */
export const BAHASA = ["id", "en", "zh"];
export function daftar(bahasa) {
  const teks = (x) => ({ [bahasa]: x[bahasa] ?? x.en ?? x.id });
  const baris = susun().berkas.flatMap((f) => baca(f).baris.map((a) => ({
    id: a.id, grup: a.grup, tema: a.tema ?? f.match(/^ruang_analisis_info_(.+)$/)?.[1], bentuk: a.bentuk, bukti: a.bukti,
    judul: teks(a.judul), tanya: teks(a.tanya), inti: teks(a.inti), sumber: a.sumber,
    pilihan: a.pilihan?.map((p) => ({ k: p.k, opsi: p.opsi === "provinsi" ? p.opsi : undefined })),
  })));
  return { lapis: "publik", dibangun_pada: baca("ruang_analisis").dibangun_pada, baris };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const d = susun();
  fs.writeFileSync(new URL("indeks_grafik.json", DATA), JSON.stringify(d));
  for (const b of BAHASA) fs.writeFileSync(new URL(`analisis_indeks_${b}.json`, DATA), JSON.stringify(daftar(b)));
  console.log(`indeks analisis: ${Object.keys(d.id).length} grafik, ${d.berkas.length} katalog`);
}
