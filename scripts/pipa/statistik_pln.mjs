// Statistik PLN/ESDM per provinsi: kapasitas terpasang (Tabel 22), produksi PLN (Tabel 35), penjualan + pelanggan per wilayah PLN (Tabel 37, 42).
// Sumber: Statistik Ketenagalistrikan Tahun 2024 (ESDM Gatrik). Pakai: node scripts/pipa/statistik_pln.mjs [pdf]
// Kapasitas terpasang per jenis memakai edisi 2025 (data/strategis/kelistrikan_2025.json, Tabel 16); produksi, penjualan, pelanggan tetap 2024.
// Kapasitas 2024 disimpan di kapasitas_2024_mw: faktor kapasitas WAJIB memakainya supaya tahunnya sama. Tanpa PDF 2024 skrip hanya memperbarui bagian kapasitas berkas terbit.
// Tabel 37/42 berbentuk sel gabungan per wilayah PLN (bukan provinsi): disalin dari data/strategis/kelistrikan_2024.json (sudah diaudit terhadap total nasional).
import fs from 'node:fs';
import path from 'node:path';
import { AKAR, TANGGAL, kodeProvinsi, halamanPdf, barisTabel, tulis, bacaRef } from './_panen_umum.mjs';

const URL_PDF = 'https://gatrik.esdm.go.id/gatrik/gatrik-api//storage/migrasi/download_index/files/91fa8-buku-statistik-ketenagalistrikan-2024.pdf';
const JENIS_KAP = ['PLTU/MT', 'PLTG/GU/MG/MGU', 'PLTD', 'PLTA/M', 'PLTB', 'PLT Bio', 'PLTP', 'PLTS', 'PLTGB', 'PLT Lain', 'total'];
const JENIS_PROD = ['PLTA', 'PLTB', 'PLTBg', 'PLTBm', 'PLTD', 'PLTG', 'PLTGU', 'PLTM', 'PLTMG', 'PLTMH', 'PLTP', 'PLTS', 'PLTSa', 'PLTU', 'total'];
const peta = (kunci, nilai) => Object.fromEntries(kunci.map((k, i) => [k, nilai[i]]));

/** Jenis pada benih 2025 -> kunci kapasitas yang dipakai situs. */
export function petaKapasitas(k) {
  const j = (...a) => a.reduce((s, x) => s + k[x], 0);
  return peta(JENIS_KAP, [k.PLTU, j('PLTG', 'PLTGU', 'PLTMG'), k.PLTD, j('PLTA', 'PLTM', 'PLTMH'), k.PLTB, j('PLTBg', 'PLTBm', 'PLTBn', 'PLTSa'), k.PLTP, k.PLTS, k.PLTGB, k.Lainnya, k.total]);
}

/** Pasang kapasitas edisi baru; aman dijalankan berulang (kapasitas 2024 tidak tertimpa). */
export function perbaruiKapasitas(o, benih) {
  const per = new Map(benih.baris.map((r) => [r.kode, r.kapasitas_mw]));
  o.baris = o.baris.map((b) => {
    if (!per.has(b.kode)) throw new Error('kapasitas ' + benih.tahun + ' tidak ada: ' + b.kode);
    return { ...b, kapasitas_terpasang_mw: petaKapasitas(per.get(b.kode)), kapasitas_tahun: benih.tahun, kapasitas_2024_mw: b.kapasitas_2024_mw ?? b.kapasitas_terpasang_mw };
  });
  o.sumber = `Statistik Ketenagalistrikan, Ditjen Ketenagalistrikan ESDM: edisi ${benih.tahun} untuk kapasitas terpasang (${benih.halaman.kapasitas_mw}); edisi 2024 untuk produksi, penjualan, pelanggan, dan kapasitas 2024 (Tabel 22 hlm 22, 35 hlm 43, 37 hlm 45, 42 hlm 52)`;
  o.url_kapasitas = benih.url;
  o.tanggal_ambil_kapasitas = benih.tanggal_ambil;
  o.satuan = { ...o.satuan, kapasitas_terpasang_mw: `MW ${benih.tahun} (semua pengusaha: PLN + non-PLN)`, kapasitas_2024_mw: 'MW 2024 (semua pengusaha); penyebut faktor kapasitas karena produksi tahun 2024' };
  o.meta.celah = o.meta.celah.map((c) => c.replace(/^Hanya tahun 2024\./, `Produksi, penjualan, dan pelanggan hanya tahun 2024; kapasitas terpasang tahun ${benih.tahun} dan 2024.`));
  return o;
}

export function bangun(pdf) {
  const kap = barisTabel(halamanPdf(pdf, 36), 11);
  const prod = barisTabel(halamanPdf(pdf, 57), 15);
  const wilayah = bacaRef('data/strategis/kelistrikan_2024.json').wilayah_pln;
  const wilOf = nama => wilayah.filter(w => w.provinsi.includes(nama) && w.id !== 'batam').map(w => w.id);
  const per = new Map();
  const ambil = (nama) => { const p = kodeProvinsi(nama); if (!p) return null; if (!per.has(p.kode)) per.set(p.kode, { kode: p.kode, provinsi: p.nama }); return per.get(p.kode); };
  for (const b of kap) { const r = ambil(b.nama); if (r) r.kapasitas_terpasang_mw = peta(JENIS_KAP, b.nilai); }
  for (const b of prod) { const r = ambil(b.nama); if (r) r.produksi_pln_gwh = peta(JENIS_PROD, b.nilai); }
  const baris = [...per.values()].sort((a, b) => a.kode.localeCompare(b.kode)).map(r => ({
    ...r, tahun: 2024, wilayah_pln: wilOf(r.provinsi),
    beban_puncak_mw: null, bpp_rp_per_kwh: null,
    sumber_url: URL_PDF, tanggal_periksa: TANGGAL, tingkat_bukti: 'situs-sendiri',
  }));
  const o = {
    sumber: 'Statistik Ketenagalistrikan Tahun 2024, Ditjen Ketenagalistrikan ESDM (Tabel 22 hlm 22, 35 hlm 43, 37 hlm 45, 42 hlm 52)',
    url: URL_PDF, tanggal_ambil: TANGGAL, tingkat_bukti: 'situs-sendiri', lisensi: 'publikasi pemerintah terbuka; hanya angka, atribusi ESDM', tahun: 2024,
    satuan: { kapasitas_terpasang_mw: 'MW (semua pengusaha: PLN + non-PLN)', produksi_pln_gwh: 'GWh (produksi PLN termasuk sewa dan beli IPP, termasuk PLN Batam)', penjualan_gwh: 'GWh', pelanggan: 'jumlah' },
    wilayah_pln: wilayah,
    meta: {
      catatan: 'Penjualan dan pelanggan hanya tersedia per wilayah PLN (gabungan beberapa provinsi), maka disajikan per wilayah PLN, bukan per provinsi. Pelanggan PLN Batam tidak terbit terpisah.',
      celah: [
        'Beban puncak per sistem/provinsi dan BPP per sistem: tidak ada di buku ESDM 2024; web.pln.co.id (Statistik PLN) tidak dapat diakses , dan RUPTL belum diolah untuk angka ini.',
        'Hanya tahun 2024. Buku 2020-2023 tersedia di gatrik (daftar di download-index) tetapi belum diurai.',
      ],
    },
    baris,
  };
  return perbaruiKapasitas(o, bacaRef('data/strategis/kelistrikan_2025.json'));
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const pdf = process.argv.find(a => a.endsWith('.pdf')) || path.join(AKAR, 'pdf/statistik-ketenagalistrikan-2024.pdf');
  const terbit = path.join(AKAR, 'public/data/statistik_pln.json');
  const o = fs.existsSync(pdf) ? bangun(pdf) : perbaruiKapasitas(JSON.parse(fs.readFileSync(terbit, 'utf8')), bacaRef('data/strategis/kelistrikan_2025.json'));
  tulis(terbit, o);
  console.log('statistik_pln:', o.baris.length, 'provinsi');
}
