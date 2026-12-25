/* Pemeriksa gaya tulis (docs/perencanaan/GAYA-TULIS.md): pola tulisan bergaya AI di teks antarmuka id/en dan data/teks_*.json.
   Hanya pola yang bisa diperiksa mesin; sisanya dibaca orang. Pakai: node scripts/mesin/periksa_tulisan.mjs [--ringkas] */
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { POLA, periksa } from "../../public/inti/gaya_tulis.js";

export { POLA, periksa };
/* Nama resmi dan istilah hukum yang memuat kata terlarang: tulis kuncinya berikut sebab, bukan melonggarkan polanya. */
export const KECUALI = {
  "sur.g.u.gb": { "kosakata AI": "groundbreaking = peletakan batu pertama, istilah proyek" }, "sur.g.t.groundbreaking": { "kosakata AI": "groundbreaking = peletakan batu pertama" },
  "pz2.k.oss": { "ajakan iklan": "one-stop service = PTSP, nama layanan perizinan" }, "pz2.m.oss": { "ajakan iklan": "one-stop service = PTSP" },
  "adm.anggota.awalan.luar-biasa": { "kata sanjung": "jenis keanggotaan METI" }, "kta.jenis.luar-biasa": { "kata sanjung": "jenis keanggotaan METI" },
  "poin.223.j.id": { "kata sanjung": "stabilitas dinamis = istilah teknik sistem tenaga" },
};
/* Data berteks di luar teks_*.json. Judul dan nama resmi dari sumber tidak ikut (kunci selain id/en tidak diperiksa). */
export const DATA_LAIN = ["arah.json", "sertifikasi.json", "poin300.json", "global/lanskap_dunia.json"];
const AKAR = fileURLToPath(new URL("../../public/", import.meta.url));
export function* teksSitus(akar = AKAR) {
  for (const b of ["id", "en"]) for (const [k, v] of Object.entries(JSON.parse(readFileSync(`${akar}i18n/${b}.json`, "utf8")))) if (typeof v === "string") yield { berkas: `i18n/${b}.json`, kunci: k, bahasa: b, teks: v };
  for (const f of [...readdirSync(`${akar}data`).filter((f) => /^teks_.*\.json$/.test(f)), ...DATA_LAIN]) {
    const d = JSON.parse(readFileSync(`${akar}data/${f}`, "utf8")), jalan = function* (o, jejak, b) {
      if (typeof o === "string") { if (b) yield { berkas: `data/${f}`, kunci: jejak, bahasa: b, teks: o }; return; }
      if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) yield* jalan(v, jejak ? `${jejak}.${k}` : k, k === "id" || k === "en" ? k : b);
    };
    yield* jalan(d, "", null);
  }
}
export function semuaPelanggaran(akar) {
  const out = [];
  for (const x of teksSitus(akar)) for (const p of periksa(x.teks, x.bahasa)) if (!(KECUALI[x.kunci] || {})[p.aturan]) out.push({ ...x, ...p });
  return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const h = semuaPelanggaran(), n = {}; for (const p of h) (n[`${p.bahasa} ${p.aturan}`] ??= []).push(p);
  for (const [a, l] of Object.entries(n).sort((x, y) => y[1].length - x[1].length)) { console.log(`\n${a}: ${l.length}`); if (!process.argv.includes("--ringkas")) for (const p of l.slice(0, 5)) console.log(`  ${p.kunci} [${p.kata}] ${p.teks.slice(0, 130)}`); }
  console.log(`\n${h.length} pelanggaran`); process.exitCode = h.length ? 1 : 0;
}
