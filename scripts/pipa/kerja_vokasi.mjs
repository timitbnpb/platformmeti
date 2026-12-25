#!/usr/bin/env node
// Pasokan SDM vokasi untuk /kerja -> public/data/kerja_vokasi.json.
//   prodi : daftar kurasi dari halaman resmi kampus / Kementerian ESDM (setiap baris bertautan sumber + tanggal periksa).
//           PDDikti TIDAK dipanen: situsnya SPA yang memanggil api-pddikti tanpa kredensial (401) dan robots melarang /search/ (lihat meta.celah).
//   lsp   : LSP berlisensi BNSP bersekema EBT/konservasi energi, dari public/data/prodi_pelatihan.json (panen BNSP 8 Nov 2026), dipetakan ke provinsi lewat alamat badan.
//   smk   : kosong; Dapodik/referensi Kemdikbud tidak terjangkau dan belum ada sumber publik terstruktur yang sopan (meta.celah).
//   node scripts/pipa/kerja_vokasi.mjs [--selftest]
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { kodeProvLokasi } from './kerja_panen.mjs';

const AKAR = fileURLToPath(new URL('../..', import.meta.url));
const TGL = '2026-11-08';
const DIPERBARUI = '2026-12-25';
const ESDM = 'https://esdm.go.id/id/media-center/arsip-berita/program-d4-spesialisasi-1-tahun-energi-terbarukan-dibuka-di-5-politeknik-ini';
export const PRODI = [
  { nama: 'D4 Spesialisasi Energi Terbarukan (1 tahun)', kampus: 'Politeknik Negeri Bali', jenis: 'politeknik', provinsi: '51', sumber_url: ESDM, catatan: 'Spesialisasi surya, hidro, dan hibrida bagi lulusan D3 teknik; kuliah perdana September 2022' },
  { nama: 'D4 Spesialisasi Energi Terbarukan (1 tahun)', kampus: 'Politeknik Energi dan Mineral Akamigas Cepu', jenis: 'politeknik', provinsi: '33', sumber_url: ESDM, catatan: 'Spesialisasi surya, hidro, dan hibrida bagi lulusan D3 teknik; kuliah perdana September 2022' },
  { nama: 'D4 Spesialisasi Energi Terbarukan (1 tahun)', kampus: 'Politeknik Negeri Jakarta', jenis: 'politeknik', provinsi: '31', sumber_url: ESDM, catatan: 'Spesialisasi surya, hidro, dan hibrida bagi lulusan D3 teknik; kuliah perdana September 2022' },
  { nama: 'D4 Spesialisasi Energi Terbarukan (1 tahun)', kampus: 'Politeknik Negeri Manado', jenis: 'politeknik', provinsi: '71', sumber_url: ESDM, catatan: 'Spesialisasi surya, hidro, dan hibrida bagi lulusan D3 teknik; kuliah perdana September 2022' },
  { nama: 'D4 Spesialisasi Energi Terbarukan (1 tahun)', kampus: 'Politeknik Negeri Ujung Pandang', jenis: 'politeknik', provinsi: '73', sumber_url: ESDM, catatan: 'Spesialisasi surya, hidro, dan hibrida bagi lulusan D3 teknik; kuliah perdana September 2022' },
  { nama: 'D4 Teknologi Rekayasa Konversi Energi', kampus: 'Institut Teknologi Sepuluh Nopember (Departemen Teknik Mesin Industri)', jenis: 'perguruan-tinggi', provinsi: '35', sumber_url: 'https://www.its.ac.id/tmi/?p=6614', catatan: 'Pembangkitan energi listrik dan energi terbarukan' },
  { nama: 'D4 Teknologi Pembangkit Tenaga Listrik', kampus: 'Politeknik Negeri Bandung', jenis: 'politeknik', provinsi: '32', sumber_url: 'https://www.polban.ac.id/upload/profil/D4_Teknologi_Pembangkit_Tenaga%20Listrik_POLBAN.pdf', catatan: 'Profil lulusan mencakup energi baru dan terbarukan' },
  { nama: 'D4 Teknologi Rekayasa Pembangkit Energi', kampus: 'Politeknik Negeri Batam', jenis: 'politeknik', provinsi: '21', sumber_url: 'https://polibatam.ac.id/wp-content/uploads/2021/12/Sarjana-Terapan-Teknologi-Rekayasa-Pembangkit-Energi.pdf', catatan: '' },
  { nama: 'D4 Teknik Energi Terbarukan', kampus: 'Politeknik Negeri Jember', jenis: 'politeknik', provinsi: '35', sumber_url: 'https://sipora.polije.ac.id/view/divisions/tet-3/2021.default.html', catatan: 'Sumber hanya repositori publikasi prodi; periksa langsung ke kampus' },
  { nama: 'S1 Teknik Energi Terbarukan', kampus: 'Universitas Pendidikan Indonesia', jenis: 'perguruan-tinggi', provinsi: '32', sumber_url: 'https://kurikulum.upi.edu/struktur/prodi/E575', catatan: 'Fakultas Pendidikan Teknologi dan Industri', tanggal_periksa: '2026-12-25' },
  { nama: 'S1 Renewable Energy Engineering', kampus: 'Universitas Prasetiya Mulya', jenis: 'perguruan-tinggi', provinsi: '36', sumber_url: 'https://www.prasetiyamulya.ac.id/en/undergraduate-programs/s1-renewable-energy-engineering/', catatan: 'Kampus BSD', tanggal_periksa: '2026-12-25' },
  { nama: 'S1 Teknik Sistem Energi', kampus: 'Institut Teknologi PLN', jenis: 'perguruan-tinggi', provinsi: '31', sumber_url: 'https://infopmb.itpln.ac.id/s1-teknik-sistem-energi/', catatan: 'Ketenagalistrikan dan energi terbarukan', tanggal_periksa: '2026-12-25' },
  { nama: 'Magister Teknik Energi Terbarukan', kampus: 'Universitas Malikussaleh', jenis: 'perguruan-tinggi', provinsi: '11', sumber_url: 'https://news.unimal.ac.id/index/cetakberita/98', catatan: '', tanggal_periksa: '2026-12-25' },
].map((p) => ({ ...p, lulusan_per_tahun: null, tanggal_periksa: p.tanggal_periksa ?? TGL, tingkat_bukti: 'resmi' }));

// SMK berkonsentrasi Teknik Energi Surya, Hidro, dan Angin atau program Teknik Energi Terbarukan, menurut halaman sekolahnya sendiri.
export const SMK = [
  ['SMK Negeri 2 Sukorejo', '35', 'Teknik Energi Surya, Hidro, dan Angin', 'https://smknegeri2sukorejo.sch.id/?page_id=306'],
  ['SMK Negeri 1 Wonosari (Malang)', '35', 'Teknik Energi Surya, Hidro, dan Angin', 'https://smknegeri1wonosari.sch.id/courses/tesha/'],
  ['SMK Negeri 5 Bojonegoro', '35', 'Teknik Energi Terbarukan', 'https://smkn5bojonegoro.sch.id/teknik-energi-terbarukan/'],
  ['SMK Negeri 3 Mataram', '52', 'Teknik Energi Terbarukan', 'https://www.smkn3mataram.sch.id/detail/ukk-teknik-energi-terbarukan-menguji-3-kompetensi'],
  ['SMK Negeri 2 Ende', '53', 'Teknik Energi Surya, Hidro, dan Angin', 'https://smkn2-ende.sch.id/kompetensi-keahlian/'],
  ['SMK Negeri 2 Banjarbaru', '63', 'Teknik Energi Terbarukan', 'https://smkn2banjarbaru.sch.id/skendabjb/jurusan/detail?id=4'],
].map(([sekolah, provinsi, nama, sumber_url]) => ({ sekolah, provinsi, nama, sumber_url, tanggal_periksa: '2026-12-25', tingkat_bukti: 'resmi' }));

// Lisensi yang dibaca ulang di bnsp.go.id sesudah panen potret (menimpa potret prodi_pelatihan.json).
const CEK_ULANG = {
  'geo-mineral-batubara-dan-energi': { berlaku_sampai: '2031-12-04', tanggal_periksa: '2026-12-25' },
  'teknik-listrik': { status_lisensi: 'Kedaluwarsa', tanggal_periksa: '2026-12-25' },
};
// Alamat BNSP yang hanya menyebut jalan, desa, atau kecamatan: provinsinya dibaca dari alamat itu sendiri.
const PROV_ALAMAT = {
  'balai-pelatihan-vokasi-dan-produktivitas-bpvp-lombok-timur': '52', 'bbppmpv-bidang-mesin-dan-teknik-industri': '32', 'bbpvp-serang': '36',
  'ebtke-indonesia': '32', 'energi-terbarukan': '32', 'lsp-pama': '31', 'lsp-politeknik-ati-padang': '13',
  'politeknik-negeri-jember': '35', 'politeknik-negeri-ujung-pandang': '73', 'universitas-mataram': '52',
};
export function lspBaris(pp) {
  return pp.lsp.map((l) => ({ ...l, ...CEK_ULANG[l.slug] })).filter((l) => l.status_lisensi === 'Aktif' && l.skema_ebt?.length).map((l) => ({
    nama: l.nama, jenis: l.jenis, provinsi: PROV_ALAMAT[l.slug] || kodeProvLokasi(l.alamat) || '', skema_ebt: l.skema_ebt.slice(0, 6), ...(l.berlaku_sampai ? { berlaku_sampai: l.berlaku_sampai } : {}),
    sumber_url: l.sumber_url, tanggal_periksa: l.tanggal_periksa, tingkat_bukti: 'resmi',
  }));
}

function utama() {
  const pp = JSON.parse(fs.readFileSync(AKAR + 'public/data/prodi_pelatihan.json', 'utf8'));
  const lsp = lspBaris(pp);
  const out = {
    diperbarui: DIPERBARUI, prodi: PRODI, lsp, smk: SMK,
    sumber: [
      { id: 'esdm-d4', judul: 'Program D4 spesialisasi 1 tahun energi terbarukan dibuka di 5 politeknik', penerbit: 'Kementerian ESDM', url: ESDM },
      { id: 'bnsp', judul: 'Daftar LSP berlisensi', penerbit: 'BNSP', url: 'https://bnsp.go.id/lsp' },
    ],
    meta: { catatan: 'Titik pasokan = prodi tercatat + SMK tercatat + LSP aktif bersekema EBT per provinsi. Bukan jumlah lulusan; jumlah lulusan tidak diterbitkan di sumber yang dipakai . Daftar prodi adalah kurasi, bukan sensus lengkap.',
      celah: ['Data PDDikti belum tersedia sebagai data terbuka. Daftar prodi lengkap dan jumlah lulusan menunggu data terbuka resmi atau izin tertulis.', 'Daftar SMK berasal dari halaman sekolah yang ditemukan, bukan seluruh Dapodik.', ...(lsp.some((l) => !l.provinsi) ? [`${lsp.filter((l) => !l.provinsi).length} LSP tanpa provinsi terbaca dari alamat badan.`] : [])] },
  };
  fs.writeFileSync(AKAR + 'public/data/kerja_vokasi.json', JSON.stringify(out, null, 1) + '\n');
  console.log('prodi', PRODI.length, 'smk', SMK.length, 'lsp', lsp.length, 'tanpa provinsi', lsp.filter((l) => !l.provinsi).length);
}
function selftest() {
  assert.ok([...PRODI, ...SMK].every((p) => /^https:\/\//.test(p.sumber_url) && /^\d{2}$/.test(p.provinsi)));
  assert.equal(lspBaris({ lsp: [{ nama: 'X', status_lisensi: 'Aktif', skema_ebt: ['a'], alamat: 'Jl. A, Bandung', sumber_url: 'u' }, { nama: 'Y', status_lisensi: 'Mati', skema_ebt: ['a'], alamat: '' }] })[0].provinsi, '32');
  console.log('selftest ok');
}
if (process.argv.includes('--selftest')) selftest(); else if (process.argv[1] === fileURLToPath(import.meta.url)) utama();
