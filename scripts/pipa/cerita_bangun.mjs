// Membekukan angka /cerita dari JSON METI: node scripts/pipa/cerita_bangun.mjs -> public/data/cerita.json. Hitungan di public/cerita_hitung.js.
import { readFileSync, writeFileSync } from "node:fs";
import { hitungCerita, SUMBER } from "../../public/cerita_hitung.js";

const data = (f) => new URL("../../public/data/" + f, import.meta.url);
export const bangun = (dibekukan = new Date().toISOString().slice(0, 10)) =>
  hitungCerita(Object.fromEntries(Object.entries(SUMBER).map(([k, f]) => [k, JSON.parse(readFileSync(data(f), "utf8"))])), dibekukan);

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const d = bangun();
  writeFileSync(data("cerita.json"), JSON.stringify(d));
  console.log("cerita.json", d.cerita.map((c) => `${c.slug}:${c.panel.length}`).join(" "));
}
