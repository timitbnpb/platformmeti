// Memasang isian dari sumber publik (data/pelengkap/*.json) ke kolom kosong di public/data.
// Nilai yang sudah ada tidak ditimpa, kecuali kolomnya tercantum di "ganti". Aman dijalankan berulang.
//   node scripts/pipa/pelengkap.mjs            pasang semua
//   node scripts/pipa/pelengkap.mjs --cek      hitung saja, tanpa menulis
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const kosong = (v) => v === null || v === undefined || v === "" || (Array.isArray(v) && !v.length) || (typeof v === "object" && v !== null && !Object.keys(v).length);
const URL_SAH = /^https?:\/\/[^\s"'<>]{4,}$/;

/** Semua baris ber-id di sebuah berkas, di larik mana pun letaknya. */
export function barisBerId(akar, peta = new Map()) {
  if (Array.isArray(akar)) for (const x of akar) { if (x && typeof x === "object" && typeof (x.id ?? x.kode) === "string" && !peta.has(x.id ?? x.kode)) peta.set(x.id ?? x.kode, x); }
  else if (akar && typeof akar === "object") for (const v of Object.values(akar)) if (v && typeof v === "object") barisBerId(v, peta);
  return peta;
}

/** Pasang satu berkas pelengkap ke isi data; mengembalikan jumlah kolom terpasang dan id yang tidak ada. */
export function pasang(data, pelengkap) {
  const peta = barisBerId(data), hilang = [];
  let terpasang = 0;
  for (const b of pelengkap.baris) {
    const r = peta.get(b.id);
    if (!r) { hilang.push(b.id); continue; }
    for (const [k, v] of Object.entries(b.isi || {})) {
      if (kosong(v) || !URL_SAH.test(b.sumber?.[k] || "")) continue;
      if (!kosong(r[k]) && !(b.ganti || []).includes(k)) continue;
      if (JSON.stringify(r[k]) === JSON.stringify(v)) continue;
      r[k] = v;
      if (k === "ringkasan") delete r.ringkasan_otomatis;   // ringkasan bersumber tidak dibangun ulang oleh orang_bersih.mjs
      if (k === "pemrakarsa" && r.pemrakarsa_dirahasiakan) r.pemrakarsa_dirahasiakan = false;
      r.sumber_isian = { ...r.sumber_isian, [k]: b.sumber[k] };
      terpasang++;
    }
  }
  return { terpasang, hilang };
}

/** Semua berkas pelengkap untuk satu berkas data; dipakai pembangun yang menulis ulang berkasnya (proyek_terpadu.mjs). */
export const bacaPelengkap = (berkas) => fs.readdirSync(path.join(AKAR, "data/pelengkap")).filter((x) => x.endsWith(".json")).sort()
  .map((f) => JSON.parse(fs.readFileSync(path.join(AKAR, "data/pelengkap", f), "utf8"))).filter((p) => p.berkas === berkas);

function utama(cek) {
  const dir = path.join(AKAR, "data/pelengkap"), per = new Map();
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json")).sort()) {
    const p = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    per.set(p.berkas, [...(per.get(p.berkas) || []), [f, p]]);
  }
  for (const [berkas, daftar] of per) {
    const jalur = path.join(AKAR, "public/data", berkas), asli = fs.readFileSync(jalur, "utf8"), data = JSON.parse(asli);
    let n = 0;
    for (const [f, p] of daftar) { const h = pasang(data, p); n += h.terpasang; if (h.hilang.length) console.warn(`${f}: ${h.hilang.length} id tidak ada di ${berkas}`); }
    const spasi = /^[\[{]\n(\s+)/.exec(asli)?.[1]?.length || 0;
    if (n && !cek) fs.writeFileSync(jalur, JSON.stringify(data, null, spasi) + (asli.endsWith("\n") ? "\n" : ""));
    console.log(`${berkas}: ${n} kolom ${cek ? "siap dipasang" : "terpasang"}`);
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) utama(process.argv.includes("--cek"));
