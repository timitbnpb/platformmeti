#!/usr/bin/env node
// npm run turunan: bangun ulang semua data turunan tanpa internet, mengikuti satu daftar urutan: data/rangkai.json (langkah bangun, salin, akhir).
// Pakai sesudah mengubah berkas sumber di data/, public/data, atau public/i18n. Turunan yang basi = sebab CI merah terbanyak (docs/perencanaan/RANJAU-DEPLOY.md R-01 dan R-26).
//   TANGGAL_BANGUN=2026-12-30 npm run turunan    tanggal dikunci (bawaan: hari ini)
//   node scripts/mesin/turunan.mjs --cek         satu putaran; keluar 1 bila ada isi yang berubah (tests/segar-turunan.test.mjs menjalankannya di salinan)
// Langkah yang butuh internet, berkas mentah, atau riwayat git ditandai "butuh" di daftar itu dan dilewati.
// Beberapa turunan saling membaca, jadi daftarnya diulang sampai tidak ada yang berubah lagi.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

process.chdir(fileURLToPath(new URL("../..", import.meta.url)));
const cek = process.argv.includes("--cek"), T = process.env.TANGGAL_BANGUN || new Date().toLocaleDateString("sv-SE"), TGL = /^\d{4}-\d{2}-\d{2}$/;
if (!TGL.test(T)) { console.error("TANGGAL_BANGUN harus YYYY-MM-DD."); process.exit(1); }
const langkah = JSON.parse(fs.readFileSync("data/rangkai.json", "utf8")).langkah.filter((l) => ["bangun", "salin", "akhir"].includes(l.id)).flatMap((l) => l.skrip).filter((k) => !k.butuh);
// Jam dibekukan di T: banyak pembangun memakai tanggal UTC, yang masih kemarin sampai jam 7 pagi WIB.
const JAM = "data:text/javascript," + encodeURIComponent(`const A=Date,t=A.parse("${T}T05:00:00Z");globalThis.Date=class extends A{constructor(...a){a.length?super(...a):super(t)}static now(){return t}}`);
const env = { ...process.env, TANGGAL_BANGUN: T, NODE_OPTIONS: `${process.env.NODE_OPTIONS || ""} --import=${JAM}`.trim() };

/** Sama selain cap tanggal bangun. ponytail: tanggal data yang kebetulan hari ini, bila itu satu-satunya perubahan di berkasnya, ikut dianggap cap; terbaca benar pada putaran hari berikutnya. */
const sama = (a, b) => a === b || (b === T && TGL.test(a)) || (!!a && !!b && typeof a === "object" && typeof b === "object" && Object.keys(a).length === Object.keys(b).length && Object.keys(b).every((k) => k in a && sama(a[k], b[k])));
const hanyaCap = (a, b) => { try { return sama(JSON.parse(a), JSON.parse(b)); } catch { return false; } };
const berkas = () => ["data", "public/data"].flatMap((d) => fs.readdirSync(d, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => path.join(e.parentPath, e.name))).concat("public/kalender.ics");

// ponytail: seluruh data (sekitar 100 MB) disimpan di memori supaya berkas yang hanya berganti cap bisa dikembalikan
const baca = () => new Map(berkas().map((f) => [f, fs.readFileSync(f)])), asal = baca();
let awal = asal, sisa = 1;
for (let putaran = 1; sisa && putaran <= (cek ? 1 : 5); putaran++) {
  for (const k of langkah) {
    const t0 = Date.now() - 1000, r = spawnSync(process.execPath, [k.skrip, ...(k.args ?? []).filter((a) => a !== "--kurs")], { env, encoding: "utf8", maxBuffer: 64e6 });
    if (r.status !== 0) { console.error(`${r.stdout}${r.stderr}\nBerhenti di ${k.skrip}. Perbaiki, lalu ulangi.`); process.exit(1); }
    if (process.env.RINCI) console.log(((Date.now() - 1000 - t0) / 1000).toFixed(1).padStart(6), k.skrip);
    for (const f of berkas()) {
      const lama = awal.get(f);
      if (!lama || fs.statSync(f).mtimeMs < t0) continue;
      const kini = fs.readFileSync(f);
      if (!lama.equals(kini) && hanyaCap(lama, kini)) fs.writeFileSync(f, lama);
    }
  }
  // dibandingkan di akhir putaran: sebagian berkas ditulis mentah dulu, lalu isian bersumbernya dipasang lagi oleh pelengkap.mjs
  const kini = baca(); sisa = [...kini].filter(([f, b]) => !awal.get(f)?.equals(b)).length; awal = kini;
}
const berubah = [...awal].filter(([f, b]) => !asal.get(f)?.equals(b)).map(([f]) => f).sort();
console.log(`Turunan selesai. ${berubah.length} berkas berubah isinya.`);
for (const f of berubah.slice(0, 60)) console.log("  " + f);
if (sisa && !cek) { console.error("Belum stabil sesudah 5 putaran: ada turunan yang saling mengubah."); process.exit(1); }
if (cek && berubah.length) process.exit(1);
