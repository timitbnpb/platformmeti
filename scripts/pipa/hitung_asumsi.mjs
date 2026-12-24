// Bangun public/data/hitung_asumsi.json dari data/hitung/asumsi.json (kurasi tangan).
// Menolak angka tanpa sumber, rentang terbalik, satuan kosong, hipotesis tanpa alasan. Jalankan: node scripts/pipa/hitung_asumsi.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const BUKTI = new Set(["resmi", "kajian", "media", "kata-pihak", "turunan", "hipotesis"]);
const isi = (s) => typeof s === "string" && s.trim() !== "";

/** Daftar galat; kosong = lolos. */
export function periksa({ sumber = [], asumsi = {} }) {
  const galat = [];
  const ids = new Set();
  for (const s of sumber) {
    if (!isi(s.id) || ids.has(s.id)) galat.push(`sumber ${s.id}: id kosong atau ganda`);
    if (!isi(s.judul) || !isi(s.penerbit) || !/^https?:\/\//.test(s.url ?? "")) galat.push(`sumber ${s.id}: judul, penerbit, atau url kurang`);
    ids.add(s.id);
  }
  for (const [k, a] of Object.entries(asumsi)) {
    const g = (t) => galat.push(`${k}: ${t}`);
    if (!/^[a-z][a-z0-9_]*$/.test(k)) g("kunci bukan snake_case");
    if (![a.nilai, a.rendah, a.tinggi].every(Number.isFinite)) g("nilai, rendah, tinggi harus angka");
    else if (!(a.rendah <= a.nilai && a.nilai <= a.tinggi)) g("rentang terbalik");
    if (!isi(a.satuan)) g("satuan kosong");
    if (!ids.has(a.sumber_id)) g("tanpa sumber");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(a.tanggal ?? "")) g("tanggal kosong");
    if (!BUKTI.has(a.tingkat_bukti)) g("tingkat_bukti tidak dikenal");
    if ((a.catatan || a.catatan_en) && !(isi(a.catatan) && isi(a.catatan_en))) g("catatan dan catatan_en harus berpasangan");
    if (["hipotesis", "turunan"].includes(a.tingkat_bukti) && !a.catatan) g(`${a.tingkat_bukti} tanpa alasan`);
  }
  return galat;
}

export function bangun(kurasi) {
  const galat = periksa(kurasi);
  if (galat.length) throw new Error(galat.join("\n"));
  return { lapis: "publik", dibangun_pada: kurasi.dikurasi_pada, sumber: kurasi.sumber, asumsi: kurasi.asumsi };
}

export const MASUK = new URL("../../data/hitung/asumsi.json", import.meta.url);
export const KELUAR = new URL("../../public/data/hitung_asumsi.json", import.meta.url);

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const hasil = bangun(JSON.parse(readFileSync(MASUK, "utf8")));
  writeFileSync(KELUAR, JSON.stringify(hasil) + "\n");
  console.log(`hitung_asumsi: ${Object.keys(hasil.asumsi).length} asumsi, ${hasil.sumber.length} sumber`);
}
