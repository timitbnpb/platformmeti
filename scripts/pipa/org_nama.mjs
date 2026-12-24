// public/data/org_nama.json: indeks nama organisasi untuk penautan dan saran isian (turunan organisasi.json, tanpa jaringan).
//   node scripts/pipa/org_nama.mjs
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const jalur = (n) => fileURLToPath(new URL(`../../public/data/${n}`, import.meta.url));

export const turunkan = (d) => ({
  dibangun_pada: d.dibangun_pada,
  baris: d.baris.map(({ id, nama, nama_lain, singkatan }) => ({ id, nama, ...(nama_lain?.length ? { nama_lain } : {}), ...(singkatan ? { singkatan } : {}) })),
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = turunkan(JSON.parse(fs.readFileSync(jalur("organisasi.json"), "utf8")));
  fs.writeFileSync(jalur("org_nama.json"), JSON.stringify(out) + "\n");
  console.log(out.baris.length, "organisasi");
}
