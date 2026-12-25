// Menambah BARIS baru hasil riset (data/riset_lengkap/*.json) ke dataset yang sudah ada. Kolom kosong pada baris lama diisi pelengkap.mjs, bukan di sini.
// Aman diulang: baris yang id-nya sudah ada tidak disentuh. Pakai: node scripts/pipa/riset_gabung.mjs [--cek]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const baca = (p) => JSON.parse(fs.readFileSync(path.join(AKAR, p), "utf8"));
const URL_SAH = /^https?:\/\/[^\s"'<>]{4,}$/;

/** Wilayah kerja panas bumi: sumber per kolom menjadi daftar sumber bersama + sumber_ids. */
export function gabungWkp(d, t) {
  const ada = new Set(d.baris.map((b) => b.id)), perUrl = new Map(d.sumber.map((s) => [s.url, s.id]));
  let n = 0;
  for (const { sumber, ...b } of t.baris) {
    if (ada.has(b.id)) continue;
    // sumber wilayahnya sendiri; tautan koordinat tetap di sumber_isian
    const url = [...new Set([sumber.status, sumber.nama, sumber.pemegang].filter((u) => URL_SAH.test(u || "")))];
    if (!url.length) continue;
    for (const u of url) if (!perUrl.has(u)) {
      const host = new URL(u).hostname.replace(/^www\./, ""), id = `riset-${host.replace(/[^a-z0-9]+/g, "-")}-${perUrl.size}`;
      d.sumber.push({ id, judul: /ebtke/.test(host) ? "Potensi panas bumi, laman EBTKE" : host, penerbit: host, tahun: Number(t.tanggal.slice(0, 4)), url: u, tanggal: t.tanggal, tingkat_bukti: /\.go\.id$/.test(host) ? "resmi" : "media" });
      perUrl.set(u, id);
    }
    d.baris.push({ ...b, sumber_ids: url.map((u) => perUrl.get(u)), sumber_isian: sumber });
    ada.add(b.id); n++;
  }
  if (n) {
    d.meta.jumlah = d.baris.length; d.meta.diperbarui = t.tanggal;
    d.meta.keterangan = "Wilayah kerja (WKP) dan wilayah penugasan survei (PSPE) panas bumi dari laman potensi EBTKE, daftar lelang 2025 dan 2026, serta berita dan dokumen resmi.";
    d.meta.celah = ["Koordinat kebanyakan setingkat kabupaten, bukan batas wilayah kerja. Sumber batas resmi: Geoportal ESDM.", "Laman potensi EBTKE tidak mencantumkan tanggal data; pemegang dan kapasitasnya bisa sudah berubah.", "Entri yang bersumber dari berita berlabel media; status mengikuti isi berita, bukan keputusan menteri."];
  }
  return n;
}

const tglDari = (t) => t.tanggal.slice(0, 10);

/** Penyedia teknologi yang belum tercatat; hitungan ringkasnya ikut disegarkan. */
export function gabungPenyedia(d, t) {
  const ada = new Set(d.baris.map((b) => b.id)), nama = new Set(d.baris.map((b) => b.nama.toLowerCase())), org = new Set(d.baris.map((b) => b.organisasi_id).filter(Boolean));
  const baru = t.baris.filter((b) => !ada.has(b.id) && !nama.has(b.nama.toLowerCase()) && !org.has(b.organisasi_id) && b.sumber.some((s) => URL_SAH.test(s.url)));
  d.baris.push(...baru.map((b) => ({ ...b, kandidat_baru: !b.organisasi_id })));
  const hitung = (daftar) => Object.fromEntries([...daftar.reduce((m, k) => m.set(k, (m.get(k) || 0) + 1), new Map())].sort((a, b) => b[1] - a[1]));
  if (baru.length) {
    d.jumlah = d.baris.length; d.dibangun_pada = tglDari(t);
    d.terhubung = d.baris.filter((b) => b.organisasi_id).length; d.kandidat_baru = d.baris.filter((b) => b.kandidat_baru).length;
    d.per_kategori = hitung(d.baris.flatMap((b) => b.kategori_layanan)); d.per_teknologi = hitung(d.baris.flatMap((b) => b.teknologi));
    d.per_kategori_x_teknologi = hitung(d.baris.flatMap((b) => b.teknologi.flatMap((x) => b.kategori_layanan.map((k) => `${x} / ${k}`))));
  }
  return baru.length;
}

/** Paten dari laman kampus dan Google Patents, ke bentuk yang dibaca profil organisasi. */
export function gabungPaten(d, t) {
  const ada = new Set(d.baris.map((b) => b.id));
  const baru = t.baris.filter((b) => !ada.has(b.nomor) && URL_SAH.test(b.url)).map((b) => ({
    id: b.nomor, judul: b.judul, pemohon: [b.pemohon], organisasi_id: [b.organisasi_id].filter(Boolean), tahun: b.tahun, yurisdiksi: b.nomor.startsWith("US") ? "US" : "ID",
    status: b.status, teknologi: [b.teknologi].filter(Boolean), tautan: b.url, sumber_url: b.url, tanggal_periksa: tglDari(t), tingkat_bukti: "situs-sendiri" }));
  d.baris.push(...baru);
  if (baru.length) Object.assign(d, { jumlah: d.baris.length, tanggal_ambil: tglDari(t), sumber: "Dirinovki Universitas Diponegoro dan Google Patents", url: "https://dirinovki.undip.ac.id/paten/", cakupan: t.cakupan });
  return baru.length;
}

/** Lowongan bertenggat; yang sudah lewat tidak dipasang. */
export function gabungLowongan(d, t, hariIni = tglDari(t)) {
  const ada = new Set(d.lowongan.map((b) => b.tautan));
  const baru = t.baris.filter((b) => !ada.has(b.url) && /^https:/.test(b.url) && (!b.tenggat || b.tenggat >= hariIni)).map((b) => ({
    judul: b.judul, organisasi_id: b.organisasi_id, organisasi: b.organisasi, provinsi: null, lokasi: b.lokasi, teknologi: b.teknologi, jenjang: null,
    tanggal: null, batas: b.tenggat ?? null, tautan: b.url, sumber_halaman: b.url }));
  d.lowongan.push(...baru);
  return baru.length;
}

/** Perkiraan emisi per provinsi dari Climate TRACE (CC BY 4.0): model, bukan inventarisasi resmi. */
export function gabungEmisi(d, t) {
  const ada = new Set(d.provinsi.map((b) => b.kode)), baru = t.baris.filter((b) => !ada.has(b.kode) && URL_SAH.test(b.sumber_url));
  d.provinsi.push(...baru);
  if (baru.length) {
    d.provinsi_sumber = { nama: "Climate TRACE", url: "https://climatetrace.org", lisensi: "CC BY 4.0", tanggal_ambil: tglDari(t), sifat: "estimasi", catatan: t.catatan };
    d.meta.catatan = "provinsi memuat perkiraan Climate TRACE, bukan inventarisasi resmi. Emisi nasional per subsektor masih kosong. mitigasi BUKAN emisi dan tidak boleh ditampilkan sebagai emisi.";
    d.meta.celah = d.meta.celah.map((c) => (c.startsWith("Emisi sektor energi per provinsi") ? "Inventarisasi resmi emisi per provinsi dan per subsektor nasional belum ada; perlu SIGN SMART atau Laporan Inventarisasi GRK/BUR (KLHK) yang diunduh manual." : c));
  }
  return baru.length;
}

const R = "data/riset_lengkap/";
const LANGKAH = [["public/data/wkp.json", R + "wkp_tambahan.json", gabungWkp], ["public/data/penyedia_teknologi.json", R + "penyedia_tambahan.json", gabungPenyedia], ["public/data/paten.json", R + "paten.json", gabungPaten],
  ["public/data/kerja.json", R + "lowongan.json", gabungLowongan], ["public/data/emisi_provinsi.json", R + "emisi_provinsi.json", gabungEmisi]];
if (process.argv[1] === fileURLToPath(import.meta.url)) for (const [ke, dari, fn] of LANGKAH) {
  if (!fs.existsSync(path.join(AKAR, dari))) continue;
  const d = baca(ke), asli = fs.readFileSync(path.join(AKAR, ke), "utf8"), n = fn(d, baca(dari)), sela = asli.match(/^\{\n( +)/)?.[1].length;
  if (n && !process.argv.includes("--cek")) fs.writeFileSync(path.join(AKAR, ke), JSON.stringify(d, null, sela) + "\n");
  console.log(`${ke}: ${n} baris baru`);
}
