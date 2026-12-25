#!/usr/bin/env node
// public/data/plts_atap_hitung.json: masukan data untuk kalkulator PLTS atap (/peluang#plts-atap): tarif PLN per golongan (dari tarif_harga.json,
// bertanggal), PVOUT per provinsi (dari potensi_atlas.json), asumsi bawaan berlabel Hipotesis/EST, dan aturan Permen ESDM 2/2024.
// Rumus tidak di sini (ADR-03): fungsi hitung ada di public/inti/plts_atap_rumus.js.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { ROOT, TGL, baca } from './dataset_lib.mjs';

const H = (nilai, satuan, catatan) => ({ nilai, satuan, label: 'Hipotesis', catatan });
export const ASUMSI = {
  rumah: { harga_per_kwp_idr: H(15e6, 'Rp/kWp', 'kisaran pasar Rp13-18 juta untuk sistem 3-10 kWp terpasang; ubah sesuai penawaran'), om_persen_per_tahun: H(1, '% capex/tahun', 'pembersihan dan inspeksi'), pakai_sendiri_persen: H(70, '% produksi', 'sisanya tidak dibayar (tanpa kompensasi ekspor)') },
  industri: { harga_per_kwp_idr: H(11e6, 'Rp/kWp', 'kisaran pasar Rp9-13 juta untuk sistem di atas 100 kWp; ubah sesuai penawaran'), om_persen_per_tahun: H(1, '% capex/tahun', ''), pakai_sendiri_persen: H(95, '% produksi', 'beban siang hari industri') },
  umum: { degradasi_persen_per_tahun: H(0.5, '%/tahun', 'garansi modul umum 0,4-0,55%/tahun'), kenaikan_tarif_persen_per_tahun: H(0, '%/tahun', 'tarif nonsubsidi tetap sejak Q4 2025; skenario kenaikan diisi pengguna'), diskonto_persen: H(8, '%/tahun', 'untuk nilai kini'), umur_tahun: H(25, 'tahun', 'garansi kinerja modul'), ganti_inverter_tahun: H(12, 'tahun ke-', 'biaya 8% capex'), ganti_inverter_persen_capex: H(8, '% capex', ''), luas_per_kwp_m2: H(6, 'm2/kWp', 'atap miring, modul 550 Wp') },
};
export const ATURAN = { id: 'permen-esdm-2-2024', regulasi_id: 'permen-esdm-2-2024', judul: 'Permen ESDM 2/2024 tentang PLTS Atap yang Terhubung pada Jaringan Tenaga Listrik Pemegang IUPTLU untuk Kepentingan Umum', status: 'berlaku', url: 'https://peraturan.bpk.go.id/Details/288519', tanggal_periksa: TGL,
  butir: ['Kapasitas PLTS atap tidak lagi dibatasi sebesar daya tersambung; kapasitas mengikuti kebutuhan pelanggan dan kuota (Pasal 12).', 'Energi yang diekspor ke jaringan PLN tidak diperhitungkan sebagai pengurang tagihan atau dibayar (tanpa skema ekspor-impor); hitung penghematan dari pemakaian sendiri.', 'Kuota pengembangan PLTS atap ditetapkan per sistem ketenagalistrikan dan dievaluasi tahunan; sambungan baru bisa ditolak bila kuota habis (RUPTL Tabel 2.6).'],
  catatan: 'Ringkasan butir ditulis dari pemahaman atas naskah dan BELUM dicocokkan pasal demi pasal dengan naskah BPK; tampilkan sebagai ringkasan, bukan kutipan, dan tinjau sebelum dirilis. Tingkat bukti: kata-pihak.' };
// Triwulan berjalan: PLN menyatakan tarif triwulan IV 2026 tetap, jadi nilai golongan nonsubsidi di tarif_harga.json (rilis ESDM) dibawa ke Q4.
export const TRIWULAN = { periode: '2026-Q4', berlaku_sejak: '2026-10-01', berlaku_sampai: '2026-12-31', dibaca: '2026-12-25', tetap_url: 'https://www.pln.co.id/tarif-listrik-triwulan-iv-2026-tetap' };
// R-1 belum ada di rilis ESDM yang terbaca (tarif_harga.json hanya memuat dokumen ESDM), jadi nilainya dari daftar tarif yang diberitakan.
const KOMPAS = 'https://money.kompas.com/read/2026/11/02/083952426/tarif-listrik-pln-november-2026-cek-daftar-lengkap-semua-golongan';
export const R1 = [['R-1/TR 1.300 VA', 1444.70], ['R-1/TR 2.200 VA', 1444.70], ['R-1/TR 900 VA (rumah tangga mampu)', 1352], ['R-1/TR 900 VA (subsidi)', 605], ['R-1/TR 450 VA (subsidi)', 415]];
const barisR1 = () => R1.map(([golongan, tarif]) => ({ id: 'tl_2026q4_' + golongan.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''), golongan, kelompok: 'rumah tangga', tarif_idr_per_kwh: tarif, periode: TRIWULAN.periode, berlaku_sejak: TRIWULAN.berlaku_sejak, berlaku_sampai: TRIWULAN.berlaku_sampai, subsidi: /subsidi/.test(golongan), sumber_url: KOMPAS, tingkat_bukti: 'media' }));

export function bangun(tarif, atlas, tanggal = TRIWULAN.dibaca) {
  const { periode, berlaku_sejak, berlaku_sampai } = TRIWULAN;
  const gol = [...barisR1(), ...tarif.baris.filter((b) => b.kelompok === 'tarif_listrik').map((b) => ({ id: b.id, golongan: b.golongan, kelompok: b.kelompok_pelanggan, tarif_idr_per_kwh: b.tarif_idr_per_kwh, periode, berlaku_sejak, berlaku_sampai, subsidi: /subsidi/i.test(b.golongan), sumber_url: b.sumber_url }))];
  const prov = atlas.baris.map((p) => ({ kode: p.kode, provinsi: p.provinsi, pvout_kwh_per_kwp_tahun: p.pvout_kwh_per_kwp_tahun }));
  return { lapis: 'publik', dibangun_pada: tanggal, jumlah: gol.length, tarif: gol, provinsi: prov, asumsi: ASUMSI, aturan: ATURAN,
    meta: { golongan_tidak_tersedia: ['B-2', 'B-3', 'I-3', 'I-4', 'L'], tarif_terbaru: gol.reduce((m, g) => (g.berlaku_sampai > m ? g.berlaku_sampai : m), ''), celah: ['Tarif R-1 berasal dari daftar yang diberitakan Kompas.com (2 November 2026), bukan dari dokumen resmi. Tarif R-2, R-3, dan pemerintah berasal dari rilis ESDM 2022 dan dinyatakan tetap untuk triwulan IV 2026 oleh PLN.', 'Golongan bisnis, industri, dan layanan khusus belum ada di kalkulator ini.', 'PVOUT satu titik per provinsi (ibu kota), bukan per kota; indikasi relatif.', 'Harga per kWp dan seluruh asumsi berstatus Hipotesis, bukan data pasar tersumber.'] } };
}
export function selftest() {
  const h = bangun({ baris: [{ id: 'a', kelompok: 'tarif_listrik', golongan: 'R-1/TR 900 VA (subsidi)', kelompok_pelanggan: 'rumah tangga', tarif_idr_per_kwh: 605, periode: '2026-Q3', berlaku_sampai: '2026-09-30' }, { id: 'b', kelompok: 'harga_bbm' }] }, { baris: [{ kode: '11', provinsi: 'Aceh', pvout_kwh_per_kwp_tahun: 1422 }] });
  assert.equal(h.tarif.length, R1.length + 1); assert.equal(h.tarif.at(-1).subsidi, true); assert.equal(h.tarif.at(-1).periode, TRIWULAN.periode); assert.equal(h.provinsi[0].pvout_kwh_per_kwp_tahun, 1422);
  assert.ok(Object.values(ASUMSI.umum).every((a) => a.label === 'Hipotesis'));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  selftest();
  if (process.argv.includes('--selftest')) console.log('selftest ok'); else {
    const h = bangun(baca('public/data/tarif_harga.json'), baca('public/data/potensi_atlas.json'));
    assert.ok(TRIWULAN.berlaku_sampai >= h.dibangun_pada); fs.writeFileSync(path.join(ROOT, 'public/data/plts_atap_hitung.json'), JSON.stringify(h) + '\n', 'utf8'); console.log('plts_atap_hitung.json:', h.jumlah, 'golongan,', h.provinsi.length, 'provinsi');
  }
}
