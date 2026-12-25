// public/data/kelistrikan.json: 38 provinsi. Tanpa jaringan; tanggal dari masukan.
// Masukan: data/strategis/kelistrikan_2024.json (Statistik Ketenagalistrikan 2024: Tabel 7, 37, 42, 38) + public/data/wilayah.json (penduduk, PDRB, kapasitas 2025).
//   node scripts/pipa/data_kelistrikan.mjs <tgl>
import { pertahankanDiperbarui } from './transaksi.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pasang, bacaPelengkap } from './pelengkap.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const baca = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const URL_STAT = 'https://gatrik.esdm.go.id/gatrik/gatrik-api//storage/migrasi/download_index/files/91fa8-buku-statistik-ketenagalistrikan-2024.pdf';
export const SUMBER = [
  { id: 'stat-ketenagalistrikan-2024', judul: 'Statistik Ketenagalistrikan Tahun 2024 (Tabel 7, 22, 37, 38, 42)', penerbit: 'Direktorat Jenderal Ketenagalistrikan, Kementerian ESDM', tahun: 2024, url: URL_STAT },
  { id: 'stat-ketenagalistrikan-2025', judul: 'Statistik Ketenagalistrikan Tahun 2025 (Tabel 16, kapasitas terpasang)', penerbit: 'Direktorat Jenderal Ketenagalistrikan, Kementerian ESDM', tahun: 2025, url: 'https://gatrik.esdm.go.id/gatrik/gatrik-api//storage/2026/download/dokumen/7VS0EaZOxl_02122026022802.pdf' },
  { id: 'wilayah-json', judul: 'Penduduk dan PDRB provinsi 2025 (tabel BPS, dirangkum di data wilayah METI)', penerbit: 'Badan Pusat Statistik', tahun: 2025, url: '/data/wilayah.json' },
];
export function bangun(seed, wilayah, tanggal) {
  const wp = new Map(); for (const g of seed.wilayah_pln) for (const p of g.provinsi) if (g.id !== 'batam') wp.set(p, g);
  const wil = new Map(wilayah.baris.map((b) => [b.nama, b]));
  const baris = seed.rasio_elektrifikasi.map((r) => {
    const w = wil.get(r.provinsi); const g = wp.get(r.provinsi); const tunggal = g && g.provinsi.length === 1;
    const penduduk = w?.identitas?.penduduk ?? null;
    // PLN Batam menjual di Kepulauan Riau tetapi tercatat terpisah: Kepri tidak dihitung tunggal (Riau+Kepri sudah gabungan).
    const penjualan = tunggal ? g.penjualan_gwh : null;
    return {
      kode: w?.kode ?? null, provinsi: r.provinsi, tahun: seed.tahun,
      rasio_elektrifikasi_persen: r.rasio_persen, rumah_tangga_berlistrik_pln: r.rt_pln, rumah_tangga_berlistrik_non_pln: r.rt_non_pln, rumah_tangga_berlistrik_jumlah: r.rt_jumlah,
      wilayah_pln_id: g?.id ?? null, wilayah_pln_gabungan: g ? !tunggal : null,
      penjualan_pln_gwh: penjualan, pelanggan_pln: tunggal ? g.pelanggan : null,
      penduduk, penduduk_tahun: w?.identitas?.penduduk_tahun ?? null, pdrb_triliun_rp: w?.identitas?.pdrb?.triliun ?? null, pdrb_tahun: w?.identitas?.pdrb?.tahun ?? null,
      kapasitas_terpasang_mw: w?.listrik?.kapasitas_jenis_mw?.total ?? null, kapasitas_tahun: w?.listrik?.kapasitas_jenis_mw?.tahun ?? null,
      konsumsi_per_kapita_kwh_est: null,
      sumber: { rasio_elektrifikasi: { sumber_id: 'stat-ketenagalistrikan-2024', tahun: 2024, halaman: seed.halaman.rasio }, penjualan_pelanggan: { sumber_id: 'stat-ketenagalistrikan-2024', tahun: 2024, halaman: seed.halaman.penjualan + '; ' + seed.halaman.pelanggan }, penduduk_pdrb: { sumber_id: 'wilayah-json', tahun: 2025 }, kapasitas: { sumber_id: 'stat-ketenagalistrikan-2025', tahun: 2025, halaman: 'Tabel 16 hlm 34' } },
      penerangan_bps: w?.penerangan ? { pln: w.penerangan.pln, non_pln: w.penerangan.non_pln, tanpa: w.penerangan.tanpa, tahun: w.penerangan.tahun, url: w.penerangan.url } : null,
      tingkat_bukti: 'resmi',
    };
  });
  // Penjualan provinsi di wilayah PLN gabungan datang dari pelengkap (BPS), jadi konsumsi dihitung sesudahnya.
  for (const x of bacaPelengkap('kelistrikan.json')) pasang({ baris: baris.map((b) => Object.assign(b, { id: b.kode })) }, x);
  for (const b of baris) { delete b.id; if (b.penjualan_pln_gwh && b.penduduk) b.konsumsi_per_kapita_kwh_est = Math.round((b.penjualan_pln_gwh * 1e6) / b.penduduk); }
  return {
    meta: {
      diperbarui: tanggal, tahun_data: seed.tahun, jumlah: baris.length,
      nasional: { rasio_elektrifikasi_persen: seed.total.rasio_nasional, penjualan_pln_gwh: seed.total.penjualan_pln_gwh, pelanggan_pln: seed.total.pelanggan, rumah_tangga_berlistrik: seed.total.rt_berlistrik, konsumsi_per_kapita: seed.konsumsi_per_kapita_nasional, sumber_id: 'stat-ketenagalistrikan-2024' },
      wilayah_pln: seed.wilayah_pln,
      rumus: { konsumsi_per_kapita_kwh_est: 'penjualan_pln_gwh x 1.000.000 / penduduk (EST; penjualan PLN 2024, penduduk 2025; tanpa listrik non-PLN)' },
      celah: [
        'Buku ESDM (Tabel 37 dan 42) menerbitkan penjualan dan pelanggan per wilayah PLN, sebagian gabungan beberapa provinsi; angka per provinsi di wilayah gabungan diambil dari tabel BPS. Kalimantan Timur, Kalimantan Utara, Maluku, Maluku Utara, Papua, dan pemekarannya belum punya angka penjualan sendiri. Tahun 2024 saja.',
        'Konsumsi per kapita resmi hanya nasional (1.411 kWh, 2024); angka provinsi di sini EST dari penjualan PLN per penduduk, hanya untuk provinsi yang angka penjualannya terbit sendiri, dan lebih rendah dari konsumsi sebenarnya (tanpa non-PLN).',
        'Penduduk dan PDRB 2025 dari tabel BPS; penduduk adalah jumlah enam kolom generasi pada tabel BPS 2025.',
        'Rasio elektrifikasi PLN Batam termasuk Kepulauan Riau; Kepulauan Riau digabung dengan Riau pada wilayah PLN.',
      ],
    },
    sumber: SUMBER, baris,
  };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const tgl = process.argv[2] || process.env.TANGGAL_BANGUN; if (!/^\d{4}-\d\d-\d\d$/.test(tgl || '')) throw new Error('pakai: data_kelistrikan.mjs YYYY-MM-DD');
  fs.writeFileSync(path.join(ROOT, 'public/data/kelistrikan.json'), JSON.stringify(pertahankanDiperbarui(bangun(baca('data/strategis/kelistrikan_2024.json'), baca('public/data/wilayah.json'), tgl), baca('public/data/kelistrikan.json'))) + '\n');
  console.log('kelistrikan.json ok');
}
