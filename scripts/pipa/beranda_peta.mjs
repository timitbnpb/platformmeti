// Jalur SVG 38 provinsi untuk peta kecil beranda: geo/provinsi.json (381 KB) dirapatkan sekali di sini, bukan di peramban tiap kali dibuka.
// Pakai: node scripts/pipa/beranda_peta.mjs -> public/data/beranda_peta.json
import { readFileSync, writeFileSync } from "node:fs";
import { jalurPerProvinsi } from "../../public/inti/peta_indonesia.js";
const akar = new URL("../../public/", import.meta.url), W = 960, H = 364;
const g = JSON.parse(readFileSync(new URL("geo/provinsi.json", akar), "utf8"));
const jalur = jalurPerProvinsi(g, W, H, [[94.6, -11.3], [141.4, 6.3]], 2.1).filter((x) => x.d).map((x) => [String(x.kode), x.d]);
const isi = JSON.stringify({ w: W, h: H, asal: "public/geo/provinsi.json", jalur });
writeFileSync(new URL("data/beranda_peta.json", akar), isi + "\n");
console.log(jalur.length, "provinsi", isi.length, "byte");
