// Olahan tambahan kartu info tema lingkungan-lahan-dan-air -> public/data/informasi/lingkungan_kota.json
// Pakai: node scripts/pipa/informasi/lingkungan-lahan-dan-air_rinci.mjs
// Hanya memakai data repo: pltu.json (GEM) dan titik pusat kota di global/potensi_atlas.json.
import fs from "node:fs";

const D = new URL("../../../public/data/", import.meta.url);
const repo = (f) => JSON.parse(fs.readFileSync(new URL(f, D), "utf8"));
const kota = repo("global/potensi_atlas.json").baris.filter((b) => b.jenis === "kota" || b.nama.startsWith("Kota "));
if (kota.length < 90) throw new Error(`kota: ${kota.length}`);
/* jarak garis lurus, proyeksi datar lokal (cukup untuk puluhan sampai ratusan km di khatulistiwa) */
const km = (a, b) => Math.hypot((a.lng - b.lng) * 111.32 * Math.cos((a.lat * Math.PI) / 180), (a.lat - b.lat) * 110.57);
const pltu = repo("pltu.json").baris.filter((b) => b.mw_operasi > 0);
if (pltu.some((b) => !Number.isFinite(b.lat))) throw new Error("PLTU tanpa koordinat");
const dekat = pltu.map((p) => ({ mw: p.mw_operasi, d: Math.min(...kota.map((k) => km(p, k.titik))) }));
const BATAS = [0, 10, 25, 50, 100, Infinity];
const pita = BATAS.slice(0, -1).map((a, i) => { const x = dekat.filter((p) => p.d >= a && p.d < BATAS[i + 1]); return { dari: a, sampai: Number.isFinite(BATAS[i + 1]) ? BATAS[i + 1] : null, mw: Math.round(x.reduce((s, p) => s + p.mw, 0)), n: x.length }; });
fs.writeFileSync(new URL("informasi/lingkungan_kota.json", D), JSON.stringify({ meta: { sumber: "Hitungan dari Global Coal Plant Tracker (Global Energy Monitor) dan titik pusat kota", url: "https://globalenergymonitor.org/projects/global-coal-plant-tracker/", lisensi: "CC BY 4.0 (GEM)", diakses: "2026-12-25", periode: "PLTU beroperasi, rilis GEM 2026-07", catatan: "Jarak garis lurus dari titik lokasi PLTU ke titik pusat kota terdekat (kota administratif, bukan ibu kota kabupaten). Termasuk PLTU captive. Perkiraan, bukan ukuran paparan." }, kota: kota.length, pita }) + "\n");
console.log(kota.length, JSON.stringify(pita));
