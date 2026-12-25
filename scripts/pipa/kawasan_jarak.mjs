#!/usr/bin/env node
// Jarak gardu, saluran, dan proyek EBT terdekat untuk kawasan berkoordinat (hitungan turunan, garis lurus).
// acuan "titik" = titik kawasan (kantor KEK atau objek peta); "pusat" = pusat kabupaten/kota, bukan lokasi kawasan.
// Dipanggil pelengkap.mjs sesudah isian terpasang; bisa juga dijalankan sendiri: node scripts/pipa/kawasan_jarak.mjs
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { jarakKm, jarakSegmenKm, dalamBbox, RADIUS_KM } from "./lokasi_hijau.mjs";
import { aktif, kanonik, terbarukan } from "../../public/inti/agregat_proyek.js";

const AKAR = fileURLToPath(new URL("../../", import.meta.url));
const J = (f) => JSON.parse(fs.readFileSync(AKAR + "public/" + f, "utf8"));
const bulat = (x) => Math.round(x * 10) / 10;
export const acuanTitik = (r) => r.jenis === "kek" || /openstreetmap\.org\/(way|node|relation)|wikipedia\.org/.test(r.sumber_isian?.lat || "");

export function jarakSekitar(baris, { gardu, transmisi, proyek }) {
  const bbox = gardu.meta.cakupan_bbox, ebt = kanonik(proyek).filter((x) => aktif(x) && terbarukan(x) && x.presisi === "titik_persis" && x.lat != null);
  let n = 0;
  for (const r of baris) {
    const sebelum = JSON.stringify([r.gardu, r.proyek_dekat, r.acuan]);
    if (r.lat == null || r.lng == null) { r.gardu = null; r.proyek_dekat = []; delete r.acuan; }
    else {
      const p = [r.lat, r.lng];
      let g = null, l = null;
      if (dalamBbox(p, bbox)) { // di luar cakupan panen jaringan: kosong, bukan jarak ke gardu pulau lain
        for (const x of gardu.gardu) { const d = jarakKm(p, [x.lat, x.lng]); if (!g || d < g.km) g = { km: d, nama: x.nama, kv: x.teg_kv }; }
        for (const s of transmisi.garis) for (let i = 1; i < s.koordinat.length; i++) { const d = jarakSegmenKm(p, [s.koordinat[i - 1][1], s.koordinat[i - 1][0]], [s.koordinat[i][1], s.koordinat[i][0]]); if (!l || d < l.km) l = { km: d, nama: s.nama, kv: s.teg_kv }; }
      }
      r.acuan = acuanTitik(r) ? "titik" : "pusat";
      r.gardu = g && { gardu_km: bulat(g.km), gardu: g.nama || null, gardu_kv: g.kv ?? null, saluran_km: l ? bulat(l.km) : null, saluran: l?.nama || null, saluran_kv: l?.kv ?? null };
      r.proyek_dekat = ebt.map((x) => ({ x, d: jarakKm(p, [x.lat, x.lng]) })).filter((y) => y.d <= RADIUS_KM).sort((a, b) => a.d - b.d).slice(0, 8)
        .map(({ x, d }) => ({ id: x.id, nama: x.nama, tek: x.tek, mw: x.mw, status: x.status, km: bulat(d) }));
    }
    if (sebelum !== JSON.stringify([r.gardu, r.proyek_dekat, r.acuan])) n++;
  }
  return n;
}
export const pasangJarak = (d) => jarakSekitar(d.baris, { gardu: J("geo/gardu.json"), transmisi: J("geo/transmisi.json"), proyek: J("data/proyek_terpadu.json") });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const f = AKAR + "public/data/kawasan_industri.json", asli = fs.readFileSync(f, "utf8"), d = JSON.parse(asli), n = pasangJarak(d);
  fs.writeFileSync(f, JSON.stringify(d) + (asli.endsWith("\n") ? "\n" : ""));
  console.log(n, "kawasan berubah;", d.baris.filter((r) => r.gardu).length, "bergardu,", d.baris.filter((r) => r.proyek_dekat.length).length, "berproyek dekat");
}
