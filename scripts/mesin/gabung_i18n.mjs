#!/usr/bin/env node
// Gabungkan kunci teks ke public/i18n/{id,en,zh}.json. Aman dipakai beberapa pengerja sekaligus (kunci folder, tulis atomik).
//   node scripts/mesin/gabung_i18n.mjs berkas.json     isi: {"id":{"a.b":"..."},"en":{...},"zh":{...}}; zh boleh kosong
//   node scripts/mesin/gabung_i18n.mjs berkas.json --ganti   izinkan mengubah teks kunci yang sudah ada
//   node scripts/mesin/gabung_i18n.mjs --hapus awalan. hapus semua kunci berawalan itu di tiga bahasa
import fs from "node:fs";
import os from "node:os";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../public/i18n");
const param = (s) => (String(s).match(/\{\w+\}/g) || []).sort().join();

/** Galat bila id/en tidak setara, kosong, parameter beda, atau memuat tanda yang dilarang (em dash, titik tengah). */
export function periksa(b) {
  const id = b.id || {}, en = b.en || {}, zh = b.zh || {}, salah = [];
  for (const k of new Set([...Object.keys(id), ...Object.keys(en), ...Object.keys(zh)])) {
    if (!id[k] || !en[k]) salah.push(`${k}: id atau en kosong`);
    else if (param(id[k]) !== param(en[k])) salah.push(`${k}: parameter beda`);
    if (k in zh && param(zh[k]) !== param(id[k] ?? "")) salah.push(`${k}: parameter zh beda`);
    if (/[\u2014\u00b7]/.test(`${id[k]}${en[k]}`)) salah.push(`${k}: em dash atau titik tengah`);
  }
  return salah;
}

export function gabung(b, { dir = DIR, hapus = "", ganti = true } = {}) {
  const salah = b ? periksa(b) : [];
  if (salah.length) throw new Error(salah.join("\n"));
  const kunci = path.join(os.tmpdir(), "gabung-i18n-" + createHash("sha1").update(path.resolve(dir)).digest("hex").slice(0, 12)); // di luar public/: berkas sesaat di sana menjatuhkan wrangler dev
  for (let i = 0; ; i++) {
    try { fs.mkdirSync(kunci); break; } catch (e) {
      if (e.code !== "EEXIST" || i > 200) throw e;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);
    }
  }
  try {
    if (!ganti && b?.id) { // kunci yang sudah dipakai halaman lain pernah tertimpa diam-diam (25 Des 2026)
      const d = JSON.parse(fs.readFileSync(path.join(dir, "id.json"), "utf8")), bentrok = Object.keys(b.id).filter((k) => k in d && d[k] !== b.id[k]);
      if (bentrok.length) throw new Error("sudah ada dengan teks lain: " + bentrok.join(", ") + "\nganti awalan kuncinya, atau tambah --ganti bila memang memperbarui teks itu");
    }
    for (const bh of ["id", "en", "zh"]) {
      const f = path.join(dir, bh + ".json"), d = JSON.parse(fs.readFileSync(f, "utf8"));
      if (hapus) for (const k of Object.keys(d)) if (k.startsWith(hapus)) delete d[k];
      Object.assign(d, b?.[bh]);
      fs.writeFileSync(f + ".baru", JSON.stringify(d, null, 1) + "\n");
      fs.renameSync(f + ".baru", f);
    }
  } finally { fs.rmdirSync(kunci); }
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const [a, b] = process.argv.slice(2);
  if (a === "--hapus" && b?.endsWith(".")) gabung(null, { hapus: b });
  else if (a && a !== "--hapus") gabung(JSON.parse(fs.readFileSync(a, "utf8")), { ganti: b === "--ganti" });
  else { console.error("pakai: gabung_i18n.mjs berkas.json | --hapus awalan."); process.exit(1); }
}
