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

/** Sama selain cap tanggal bangun. Hanya kunci cap yang dikenal ("tanggal" hanya di tingkat teratas): tanggal lain yang kebetulan hari ini adalah data, dan perubahannya nyata. */
const CAP = new Set(["dibangun_pada", "dibangun", "diperbarui", "dibekukan"]);
const sama = (a, b, atas = true) => a === b || (!!a && !!b && typeof a === "object" && typeof b === "object" && Object.keys(a).length === Object.keys(b).length
  && Object.keys(b).every((k) => k in a && (((CAP.has(k) || (atas && k === "tanggal")) && b[k] === T && TGL.test(a[k])) || sama(a[k], b[k], false))));
const hanyaCap = (a, b) => { try { return sama(JSON.parse(a), JSON.parse(b)); } catch { return false; } };
// Yang dikembalikan hanya cap dari jam pembangunnya. Pembangun tanpa jam mewarisi cap sumbernya: itu isi, dan uji tiap turunan membandingkannya. Konstanta bernama TANGGAL bukan jam, kecuali yang diimpor dari _panen_umum.mjs.
const JAM_SENDIRI = /TANGGAL_BANGUN|import\s*\{[^}]*\bTANGGAL\b[^}]*\}|new Date\(\)|Date\.now/, berjam = new Set();
const berkas = () => ["data", "public/data"].flatMap((d) => fs.readdirSync(d, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => path.join(e.parentPath, e.name))).concat("public/kalender.ics");

// Alur panen menulis cap hari ini sebelum langkah ini: berkas yang isinya masih sama dengan commit dikembalikan dulu.
const git = (...a) => spawnSync("git", a, { maxBuffer: 1 << 28 }).stdout ?? "";
if (!cek) for (const f of String(git("diff", "--name-only", "--diff-filter=M", "HEAD", "--", "data", "public/data")).split("\n").filter(Boolean)) { const h = git("show", "HEAD:" + f); if (hanyaCap(h, fs.readFileSync(f))) fs.writeFileSync(f, h); }

// ponytail: seluruh data (sekitar 100 MB) disimpan di memori supaya berkas yang hanya berganti cap bisa dikembalikan
const baca = () => new Map(berkas().map((f) => [f, fs.readFileSync(f)])), asal = baca();
// berkas yang dihapus pembangun juga perubahan
const beda = (a, b) => [...new Set([...a.keys(), ...b.keys()])].filter((f) => !a.has(f) || !b.has(f) || !a.get(f).equals(b.get(f)));
let awal = asal, sisa = 1;
for (let putaran = 1; sisa && putaran <= (cek ? 1 : 5); putaran++) {
  for (const k of langkah) {
    const t0 = Date.now(), cap0 = new Map(berkas().map((f) => [f, fs.statSync(f).mtimeMs])), r = spawnSync(process.execPath, [k.skrip, ...(k.args ?? []).filter((a) => a !== "--kurs")], { env, encoding: "utf8", maxBuffer: 64e6 });
    if (r.status !== 0) { console.error(`${r.stdout}${r.stderr}\nBerhenti di ${k.skrip}. Perbaiki, lalu ulangi.`); process.exit(1); }
    const jam = JAM_SENDIRI.test(fs.readFileSync(k.skrip, "utf8"));
    if (process.env.RINCI) console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(6), k.skrip);
    for (const f of berkas()) {
      const lama = awal.get(f);
      if (!lama || fs.statSync(f).mtimeMs === cap0.get(f)) continue; // ditulis langkah ini, bukan langkah sebelumnya di detik yang sama
      if (jam) berjam.add(f);
      const kini = fs.readFileSync(f);
      if (berjam.has(f) && !lama.equals(kini) && hanyaCap(lama, kini)) fs.writeFileSync(f, lama);
    }
  }
  // dibandingkan di akhir putaran: sebagian berkas ditulis mentah dulu, lalu isian bersumbernya dipasang lagi oleh pelengkap.mjs
  const kini = baca(); sisa = beda(awal, kini).length; awal = kini;
}
const berubah = beda(asal, awal).sort();
console.log(`Turunan selesai. ${berubah.length} berkas berubah isinya.`);
for (const f of berubah.slice(0, 60)) console.log("  " + f);
if (sisa && !cek) { console.error("Belum stabil sesudah 5 putaran: ada turunan yang saling mengubah."); process.exit(1); }
if (cek && berubah.length) process.exit(1);
