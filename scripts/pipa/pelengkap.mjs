// Memasang isian dari sumber publik (data/pelengkap/*.json) ke kolom kosong di public/data.
// Nilai yang sudah ada tidak ditimpa, kecuali kolomnya tercantum di "ganti". Aman dijalankan berulang.
//   node scripts/pipa/pelengkap.mjs            pasang semua
//   node scripts/pipa/pelengkap.mjs --cek      hitung saja, tanpa menulis
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pasangJarak } from "./kawasan_jarak.mjs";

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
    if (!r) { if (!b.buang) hilang.push(b.id); continue; }
    // "hapus": kolom yang isinya terbukti keliru dan belum ada penggantinya; bukti ada di sumber
    for (const k of b.hapus || []) if (URL_SAH.test(b.sumber?.[k] || "") && !kosong(r[k])) { r[k] = Array.isArray(r[k]) ? [] : null; terpasang++; }
    for (const [k, v] of Object.entries(b.isi || {})) {
      if (kosong(v) || !URL_SAH.test(b.sumber?.[k] || "")) continue;
      if (!kosong(r[k]) && !(b.ganti || []).includes(k)) continue;
      if (r.titik_cocok && /^(lat|lng|presisi)$/.test(k)) continue;   // titik tepat OSM/GEM tidak diturunkan lagi
      if (JSON.stringify(r[k]) === JSON.stringify(v)) continue;
      r[k] = v;
      if (k === "ringkasan") delete r.ringkasan_otomatis;   // ringkasan bersumber tidak dibangun ulang oleh orang_bersih.mjs
      if (k === "pemrakarsa" && r.pemrakarsa_dirahasiakan) r.pemrakarsa_dirahasiakan = false;
      if (!pelengkap.tanpa_jejak && !k.endsWith("_id")) r.sumber_isian = { ...r.sumber_isian, [k]: b.sumber[k] };   // tanpa_jejak: barisnya sudah membawa tautan sumber (DOI)
      terpasang++;
    }
  }
  return { terpasang, hilang };
}

/** "buang": baris yang terbukti bukan data di cakupan berkas ini; wajib bersumber. Mengembalikan jumlah baris yang keluar. */
export function buangBaris(akar, pelengkap) {
  const ids = new Set(pelengkap.baris.filter((b) => b.buang && URL_SAH.test(b.sumber?.buang || "")).map((b) => b.id));
  let n = 0;
  // barisnya sendiri dan rujukan ke barisnya
  const jalan = (x) => { for (const v of Object.values(x)) { if (Array.isArray(v)) for (let i = v.length - 1; i >= 0; i--) if (ids.has(v[i]?.id) || ids.has(v[i]?.organisasi_id) && Object.keys(v[i]).length <= 2 || ids.has(v[i])) { v.splice(i, 1); n++; } if (v && typeof v === "object") jalan(v); } };
  if (ids.size) { jalan({ akar }); const [k, larik] = Object.entries(akar).find(([k, v]) => ["baris", "inovasi", "pendanaan"].includes(k) && Array.isArray(v)) || []; if (n && k) akar.jumlah = larik.length; }
  return n;
}

/** Semua berkas pelengkap untuk satu berkas data; dipakai pembangun yang menulis ulang berkasnya (proyek_terpadu.mjs). */
export const bacaPelengkap = (berkas) => fs.readdirSync(path.join(AKAR, "data/pelengkap")).filter((x) => x.endsWith(".json")).sort()
  .map((f) => JSON.parse(fs.readFileSync(path.join(AKAR, "data/pelengkap", f), "utf8"))).filter((p) => p.berkas === berkas);

const intiNama = (s) => String(s).replace(/\(.*?\)/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").split(" ")
  .filter((k) => k && !/^(pt|tbk|persero|ltd|co|inc|limited|corporation|corp)$/.test(k)).join(" ");
const TAUT = [["pendanaan_internasional.json", "baris", "pemberi", "pemberi_org_id"], ["global/pembiayaan_luar.json", "baris", "pemberi", "pemberi_org_id"],
  ["global/pembiayaan_luar.json", "baris", "penerima", "penerima_org_id"], ["karbon_registri.json", "baris", "pengembang", "organisasi_id"],
  ["kawasan_industri.json", "baris", "pengelola", "pengelola_org_id"], ["korporat.json", "perusahaan", "nama", "organisasi_id"],
  ["wkp.json", "baris", "pemegang", "organisasi_id"]];

/** Sambungkan baris ke profil lembaga bila namanya sama persis (tanpa bentuk badan usaha) dan hanya satu lembaga yang cocok. */
export function tautkan(baris, organisasi, kolomNama, kolomId) {
  const peta = new Map();
  for (const o of organisasi) for (const x of [o.nama, ...(o.nama_lain || [])]) { const k = intiNama(x); if (k.length > 5) peta.set(k, peta.has(k) && peta.get(k) !== o.id ? null : o.id); }
  let n = 0;
  for (const r of baris) if (kosong(r[kolomId]) && typeof r[kolomNama] === "string") { const id = peta.get(intiNama(r[kolomNama])); if (id) { r[kolomId] = id; n++; } }
  return n;
}

/** Langkah sesudah isian terpasang, per berkas; mengembalikan jumlah yang berubah. */
export const RAPIKAN = {
  // kawasan yang tenant, listrik, atau rencananya sudah bersumber tidak lagi disebut belum diriset
  "kawasan_industri.json": (d) => {
    let n = 0;
    for (const r of d.baris) if (!r.diriset && ["tenant", "listrik_kini", "rencana_ebt", "status_ops"].some((k) => r.sumber_isian?.[k])) {
      const baru = [...new Set(Object.values(r.sumber_isian))].filter((u) => !r.sumber.some((s) => s.url === u));
      r.sumber.push(...baru.map((url) => ({ judul: new URL(url).hostname.replace(/^www\./, ""), url, tingkat: "media", tingkat_bukti: "media", tanggal: "2026-12-25" })));
      r.diriset = true; n++;
    }
    d.meta.jumlah_diriset = d.baris.filter((r) => r.diriset).length;
    return n + pasangJarak(d);
  },
  // kalimat otomatis "Tercatat di direktori ini ..." tidak perlu diunduh lagi bila deskripsi bersumber sudah ada
  "organisasi.json": (d) => {
    let n = 0;
    for (const o of d.baris) if (o.deskripsi && /direktori ini/.test(o.profil?.ringkasan || "")) { delete o.profil.ringkasan; n++; }
    return n;
  },
};

/** "berkas" di pelengkap relatif terhadap public/data; yang berawalan data/ adalah masukan pipa. */
export const jalurBerkas = (berkas) => path.join(AKAR, berkas.startsWith("data/") ? "" : "public/data", berkas);

/** Tulis balik dengan lekukan yang sama seperti aslinya supaya selisih git kecil. */
function tulis(jalur, asli, data) {
  const spasi = /^[\[{]\n(\s+)/.exec(asli)?.[1]?.length || 0;
  fs.writeFileSync(jalur, JSON.stringify(data, null, spasi) + (asli.endsWith("\n") ? "\n" : ""));
}

function utama(cek) {
  const dir = path.join(AKAR, "data/pelengkap"), per = new Map();
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json")).sort()) {
    const p = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    per.set(p.berkas, [...(per.get(p.berkas) || []), [f, p]]);
  }
  for (const [berkas, daftar] of per) {
    const jalur = jalurBerkas(berkas), asli = fs.readFileSync(jalur, "utf8"), data = JSON.parse(asli);
    let n = 0;
    for (const [f, p] of daftar) { const h = pasang(data, p); n += h.terpasang + buangBaris(data, p); if (h.hilang.length) console.warn(`${f}: ${h.hilang.length} id tidak ada di ${berkas}`); }
    if (RAPIKAN[berkas]) n += RAPIKAN[berkas](data);
    if (n && !cek) tulis(jalur, asli, data);
    console.log(`${berkas}: ${n} kolom ${cek ? "siap dipasang" : "terpasang"}`);
  }
  const org = JSON.parse(fs.readFileSync(path.join(AKAR, "public/data/organisasi.json"), "utf8")).baris;
  for (const [berkas, larik, nama, id] of TAUT) {
    const jalur = path.join(AKAR, "public/data", berkas), asli = fs.readFileSync(jalur, "utf8"), data = JSON.parse(asli), n = tautkan(data[larik], org, nama, id);
    if (n && !cek) tulis(jalur, asli, data);
    if (n) console.log(`${berkas}: ${n} ${id} ${cek ? "siap disambung" : "tersambung"}`);
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) utama(process.argv.includes("--cek"));
