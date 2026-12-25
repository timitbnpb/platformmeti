/* Pembantu skrip informasi (dipakai tiga skrip tema: perbandingan-negara, emisi-iklim-dan-karbon, sosial-kesehatan-dan-akses). */
import fs from "node:fs";
export const masukan = () => { const d = process.argv[2]; if (!d) { console.error("Pakai: node <skrip> <folder masukan>"); process.exit(1); } return (f) => fs.readFileSync(`${d}/${f}`, "utf8"); };
export function csv(teks) {
  const baris = []; let r = [], s = "", q = false;
  for (let i = 0; i < teks.length; i++) {
    const c = teks[i];
    if (q) { if (c !== '"') s += c; else if (teks[i + 1] === '"') { s += '"'; i++; } else q = false; }
    else if (c === '"') q = true; else if (c === ",") { r.push(s); s = ""; } else if (c === "\n") { r.push(s.replace(/\r$/, "")); baris.push(r); r = []; s = ""; } else s += c;
  }
  if (s || r.length) baris.push([...r, s]);
  const k = baris.shift();
  return baris.map((b) => Object.fromEntries(k.map((h, i) => [h, b[i] ?? ""])));
}
/** Kosong bukan nol. */
export const angka = (x, d = 3) => (x === "" || x === null || x === undefined || !Number.isFinite(Number(x)) ? null : Number(Number(x).toFixed(d)));
const DN = ["id", "en", "zh"].map((b) => new Intl.DisplayNames([b], { type: "region" }));
const ISO = { IDN: "ID", VNM: "VN", THA: "TH", MYS: "MY", PHL: "PH", SGP: "SG", MMR: "MM", KHM: "KH", LAO: "LA", BRN: "BN", CHN: "CN", IND: "IN", JPN: "JP", KOR: "KR", BGD: "BD", PAK: "PK", LKA: "LK", NPL: "NP", AUS: "AU", USA: "US", BRA: "BR", ZAF: "ZA", TUR: "TR", DEU: "DE", GBR: "GB", FRA: "FR", ITA: "IT", CAN: "CA", MEX: "MX", RUS: "RU", SAU: "SA", ARG: "AR", CHL: "CL", DNK: "DK", GRC: "GR", POL: "PL", ESP: "ES", MAR: "MA", KEN: "KE" };
export function negara(iso) {
  if (iso === "DUNIA") return { id: "Dunia", en: "World", zh: "全球" };
  const [id, en, zh] = DN.map((d) => d.of(ISO[iso]));
  return { id, en, zh };
}
export function tulis(nama, meta, isi) {
  const t = JSON.stringify({ meta: { diakses: "2026-12-25", ...meta }, ...isi }) + "\n";
  if (Buffer.byteLength(t) > 60 * 1024) throw new Error(`${nama}: ${Buffer.byteLength(t)} byte`);
  fs.writeFileSync(new URL(`../../../public/data/informasi/${nama}.json`, import.meta.url), t);
  console.log(nama, Buffer.byteLength(t));
}
