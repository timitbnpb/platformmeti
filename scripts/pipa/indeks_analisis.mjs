#!/usr/bin/env node
// Indeks grafik: id analisis -> berkas katalognya, supaya kartu di kaki halaman cukup memuat satu katalog, bukan semuanya.
//   node scripts/pipa/indeks_analisis.mjs      -> public/data/indeks_grafik.json (kesegarannya dijaga tests/analisis-halaman.test.mjs)
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const DATA = new URL("../../public/data/", import.meta.url);
export function susun() {
  const berkas = fs.readdirSync(DATA).filter((f) => /^ruang_analisis.*\.json$/.test(f)).map((f) => f.slice(0, -5)).toSorted();
  return { lapis: "publik", berkas, id: Object.fromEntries(berkas.flatMap((f, i) => JSON.parse(fs.readFileSync(new URL(f + ".json", DATA))).baris.map((b) => [b.id, i]))) };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const d = susun();
  fs.writeFileSync(new URL("indeks_grafik.json", DATA), JSON.stringify(d));
  console.log(`indeks analisis: ${Object.keys(d.id).length} grafik, ${d.berkas.length} katalog`);
}
