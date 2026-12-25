#!/usr/bin/env node
// public/data/insentif_fiskal.json: insentif FISKAL EBT/kendaraan listrik (tax holiday, tax allowance, bea masuk, PPN DTP KBLBB, PPnBM).
// Tiap dasar hukum dibaca dari halaman JDIH BPK (judul, tanggal, status). Syarat kelayakan tetap dinilai dari judul (basis_syarat = 'judul'); besaran yang dibaca dari PDF ada di RINCI.
//   node scripts/pipa/insentif_fiskal.mjs --ambil | --bangun | --perkaya | --selftest      (mentah: $PANEN_B2 atau data-panen/b2, di-.gitignore)
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { ROOT, bacaAda, bungkus, tulis, saring } from './dataset_lib.mjs';
import { ambil } from './_panen_sopan.mjs';

export const TGL = '2026-11-08';
export const RAW = path.join(process.env.PANEN_B2 || path.join(ROOT, 'data-panen/b2'), 'insentif_fiskal');
const SUMBER = [{ id: 's-bpk', judul: 'JDIH BPK: Database Peraturan (peraturan.bpk.go.id)', penerbit: 'Badan Pemeriksa Keuangan RI', tahun: 2026, url: 'https://peraturan.bpk.go.id', lisensi: 'Dokumen peraturan perundang-undangan (publik); hanya fakta dan tautan', tanggal_akses: TGL }];
// [id, bpk, jenis_insentif, instrumen, teknologi, regulasi_id|null]
export const SEED = [
  ['if_tax_holiday', '148016/pmk-no-130pmk0102020', 'tax-holiday', 'Pengurangan PPh badan (tax holiday) untuk industri pionir', ['pembangkit', 'industri komponen EBT (bila termasuk sektor pionir)'], null],
  ['if_tax_allowance_pmk11', '136789/pmk-no-11pmk0102020', 'tax-allowance', 'Pelaksanaan PP 78/2019 (tax allowance) oleh Kemenkeu (riwayat; cek status)', ['pembangkit listrik', 'panas bumi'], null],
  ['if_tax_allowance_pp78', '126141/pp-no-78-tahun-2019', 'tax-allowance', 'Fasilitas PPh penanaman modal bidang usaha/daerah tertentu (tax allowance): pengurangan penghasilan neto, penyusutan dipercepat, PPh dividen, kompensasi kerugian', ['pembangkit listrik', 'panas bumi', 'industri'], null],
  ['if_bea_masuk_pembangkit', '146740/pmk-no-66pmk0102015', 'bea-masuk', 'Pembebasan bea masuk barang modal untuk pembangkitan tenaga listrik untuk kepentingan umum', ['semua pembangkit'], null],
  ['if_bea_masuk_mesin', '167732/pmk-no-176pmk0112009', 'bea-masuk', 'Pembebasan bea masuk mesin, barang, dan bahan untuk pembangunan/pengembangan industri', ['industri komponen EBT'], null],
  ['if_bea_masuk_panbum_177', '137071/pmk-no-177pmk0112007', 'bea-masuk', 'Pembebasan bea masuk barang hulu migas dan panas bumi (riwayat)', ['panas bumi'], null],
  ['if_bea_masuk_154_2008', '146741/pmk-no-154pmk0112008', 'bea-masuk', 'Pembebasan bea masuk barang modal pembangkit (riwayat)', ['pembangkit'], null],
  ['if_ppn_panas_bumi_pp49', '232943/pp-no-49-tahun-2022', 'ppn', 'PPN tidak dipungut/dibebaskan untuk kegiatan panas bumi', ['panas bumi'], null],
  ['if_ppn_dtp_kbl_38_2023', '246542/pmk-no-38-tahun-2023', 'ppn-dtp', 'PPN ditanggung pemerintah atas kendaraan listrik roda empat tertentu dan bus (KBLBB)', ['kendaraan listrik'], 'permen-kemenkeu-38-2023'],
  ['if_ppn_dtp_kbl_8_2024', '279522/pmk-no-8-tahun-2024', 'ppn-dtp', 'PPN DTP kendaraan listrik roda empat tertentu dan bus, tahun 2024', ['kendaraan listrik'], 'permen-kemenkeu-8-2024'],
  ['if_ppn_dtp_kbl_12_2025', '313577/pmk-no-12-tahun-2025', 'ppn-dtp', 'PPN atas kendaraan listrik roda empat tertentu dan bus, tahun 2025', ['kendaraan listrik'], 'permen-kemenkeu-12-2025'],
  ['if_ppnbm_kbl_9_2024', '279857/pmk-no-9-tahun-2024', 'ppnbm-dtp', 'PPnBM DTP atas impor/penyerahan kendaraan listrik berbasis baterai', ['kendaraan listrik'], 'permen-kemenkeu-9-2024'],
  ['if_impor_kbl_investasi_1_2024', '323555/permen-investasi-kepala-bkpm-no-1-tahun-2024', 'bea-masuk', 'Perubahan Permen Investasi/BKPM 6/2023 tentang pedoman insentif impor kendaraan listrik berbasis baterai', ['kendaraan listrik'], 'permen-b323555-1-2024'],
  ['if_impor_kbl_verifikasi_37_2024', '299437/permenperin-no-37-tahun-2024', 'bea-masuk', 'Tata cara verifikasi industri atas insentif impor KBLBB (Kemenperin)', ['kendaraan listrik'], 'permen-kemenperin-37-2024'],
].filter((s, i, a) => a.findIndex((x) => x[1] === s[1]) === i);

// Halaman Details BPK: pasangan label -> nilai pada teks bersih.
export function parseDetail(html) {
  const t = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, '\n').split('\n').map((s) => s.replace(/&#x2022;/g, '•').replace(/\s+/g, ' ').trim()).filter(Boolean);
  const v = (l) => { const i = t.indexOf(l); return i < 0 ? null : t[i + 1]; };
  return { judul: v('Judul'), status: v('Status'), tanggal_penetapan: v('Tanggal Penetapan'), tanggal_berlaku: v('Tanggal Berlaku'), nomor: v('Nomor'), tahun: v('Tahun') };
}
const berkas = (bpk) => path.join(RAW, bpk.split('/')[0] + '.json');
async function cmdAmbil() {
  fs.mkdirSync(RAW, { recursive: true });
  for (const [, bpk] of SEED) {
    if (fs.existsSync(berkas(bpk))) continue;
    const url = 'https://peraturan.bpk.go.id/Details/' + bpk;
    try { fs.writeFileSync(berkas(bpk), JSON.stringify({ url, tanggal: TGL, ...parseDetail(await ambil(url)) })); console.log('ok', bpk); }
    catch (e) { console.log('GAGAL', bpk, e.message); if (/403/.test(e.message)) process.exit(2); }
  }
}
export function bangun(regIds = null, baca = (bpk) => (fs.existsSync(berkas(bpk)) ? JSON.parse(fs.readFileSync(berkas(bpk), 'utf8')) : null)) {
  const baris = [];
  for (const [id, bpk, jenis, instrumen, teknologi, reg] of SEED) {
    const d = baca(bpk);
    if (!d || !d.judul || !d.status) continue; // tanpa bukti halaman, tidak diterbitkan
    baris.push({
      id, kelompok: 'insentif-fiskal', jenis_insentif: jenis, instrumen, nomor_aturan: d.judul.split(' tentang ')[0],
      judul_resmi: d.judul.includes(' tentang ') ? d.judul.split(' tentang ').slice(1).join(' tentang ') : d.judul,
      teknologi, regulasi_id: reg && (regIds === null || regIds.has(reg)) ? reg : null,
      tanggal_penetapan: d.tanggal_penetapan, tanggal_berlaku: d.tanggal_berlaku, status_berlaku: d.status.toLowerCase(),
      basis_syarat: 'judul', sumber_id: 's-bpk', sumber_url: d.url, tanggal: d.tanggal, tingkat_bukti: 'resmi',
    });
  }
  return baris;
}
// Besaran, ambang, durasi, dan batas pengajuan yang DIBACA dari PDF naskah di JDIH BPK pada 25 Des 2026 (satu per baris; yang tidak dibaca dibiarkan kosong).
// Dipasang perkaya(): berlaku juga pada --bangun, sehingga tidak hilang saat dibangun ulang. --perkaya memasangnya pada berkas terbit tanpa data panen.
export const DIBACA = '2026-12-25';
const bi = (id, en) => ({ id, en });
export const RINCI = {
  if_tax_holiday: {
    besaran: bi('PPh badan dikurangi 100% (investasi baru paling sedikit Rp500 miliar) atau 50% (Rp100 miliar sampai di bawah Rp500 miliar); sesudahnya 50% atau 25% selama 2 tahun pajak.', 'Corporate income tax cut by 100% (new investment of at least Rp500 billion) or 50% (Rp100 billion to below Rp500 billion); then 50% or 25% for 2 tax years.'),
    ambang: bi('Penanaman modal baru paling sedikit Rp100 miliar pada industri pionir.', 'New investment of at least Rp100 billion in a pioneer industry.'),
    durasi: bi('5 sampai 20 tahun pajak menurut nilai investasi (tarif 50%: 5 tahun).', '5 to 20 tax years by investment value (50% rate: 5 years).'),
    pasal: 'Pasal 2, Pasal 21',
    batas_usulan: '2025-12-31',
    batas_catatan: bi('PMK 130/2020 membatasi usulan 4 tahun sejak berlaku; PMK 69/2024 memperpanjangnya sampai 31 Desember 2025 (DDTCNews, 22 Desember 2025). Per 4 November 2026 analis DJSEF Kemenkeu menyatakan tax holiday belum akan diperpanjang karena tidak selaras dengan pajak minimum global (DDTCNews, 4 November 2026), jadi usulan baru ditutup.', 'PMK 130/2020 limited applications to 4 years from entry into force; PMK 69/2024 extended this to 31 December 2025 (DDTCNews, 22 December 2025). As of 4 November 2026, a Ministry of Finance analyst said the tax holiday will not be extended for now because it does not fit the global minimum tax (DDTCNews, 4 November 2026), so new applications are closed.'),
    batas_sumber_url: 'https://news.ddtc.co.id/berita/nasional/1823849/tak-sesuai-rezim-gmt-kemenkeu-sebut-fasilitas-tax-holiday-disetop',
  },
  if_tax_allowance_pp78: {
    besaran: bi('Pengurangan penghasilan neto 30% dari nilai penanaman modal (5% per tahun selama 6 tahun), penyusutan dipercepat, PPh dividen ke luar negeri 10%, kompensasi kerugian lebih dari 5 sampai 10 tahun.', 'Net income reduction of 30% of the investment (5% a year for 6 years), accelerated depreciation, 10% tax on dividends paid abroad, loss carry-forward of more than 5 and up to 10 years.'),
    ambang: bi('Bidang usaha dan persyaratan di Lampiran I atau II (lampiran tidak diperiksa di sini).', 'Business fields and requirements in Annex I or II (annexes not checked here).'),
    durasi: bi('Pengurangan penghasilan neto dibebankan 6 tahun.', 'The net income reduction is spread over 6 years.'),
    pasal: 'Pasal 2, Pasal 3',
  },
  if_bea_masuk_pembangkit: {
    besaran: bi('Pembebasan bea masuk barang modal pembangkit.', 'Import duty exemption on power plant capital goods.'),
    ambang: bi('PLN, pemegang IUPTL berwilayah usaha, atau pembangkit dengan perjanjian jual beli listrik; barang belum diproduksi, belum memenuhi spesifikasi, atau belum mencukupi di dalam negeri.', 'PLN, holders of a business-area licence, or generators with a power purchase agreement; goods not produced, not up to specification, or insufficient domestically.'),
    durasi: bi('Realisasi impor paling lama 24 bulan, dapat diperpanjang 12 bulan.', 'Imports to be realised within 24 months, extendable by 12 months.'),
    pasal: 'Pasal 2, Pasal 3, Pasal 6',
  },
  if_bea_masuk_mesin: {
    besaran: bi('Pembebasan bea masuk mesin, barang, dan bahan.', 'Import duty exemption on machinery, goods and materials.'),
    ambang: bi('Belum diproduksi, belum memenuhi spesifikasi, atau belum mencukupi di dalam negeri. Perubahan sesudahnya (PMK 188/2015) tidak diperiksa di sini.', 'Not produced, not up to specification, or insufficient domestically. The later amendment (PMK 188/2015) was not checked here.'),
    durasi: bi('Jangka pengimporan 2 tahun, dapat diperpanjang.', 'Import period of 2 years, extendable.'),
    pasal: 'Pasal 2, Pasal 3, Pasal 4',
  },
  if_ppn_panas_bumi_pp49: {
    besaran: bi('PPN tidak dipungut atas impor barang untuk kegiatan panas bumi pemanfaatan tidak langsung.', 'VAT not collected on imports of goods for indirect-use geothermal activities.'),
    ambang: bi('Barang dipakai kontraktor kontrak kerja sama, dari survei pendahuluan sampai pemanfaatan.', 'Goods used by cooperation-contract contractors, from preliminary survey to utilisation.'),
    pasal: 'Pasal 25 ayat (1) huruf h',
  },
  if_ppn_dtp_kbl_12_2025: {
    besaran: bi('PPN ditanggung pemerintah 10% dari harga jual (mobil listrik dan bus, TKDN paling rendah 40%) atau 5% (bus TKDN 20% sampai di bawah 40%).', 'Government-borne VAT of 10% of the sale price (electric cars and buses with at least 40% local content) or 5% (buses with 20% to below 40%).'),
    durasi: bi('Masa pajak Januari sampai Desember 2025.', 'Tax periods January to December 2025.'),
    pasal: 'Pasal 4 sampai Pasal 6',
  },
  if_impor_kbl_investasi_1_2024: {
    besaran: bi('Bea masuk 0% dan PPnBM ditanggung pemerintah untuk impor mobil listrik peserta program investasi.', 'Zero import duty and government-borne luxury tax for electric cars imported under the investment programme.'),
    durasi: bi('Pemanfaatan sampai 31 Desember 2025.', 'Usable until 31 December 2025.'),
  },
};
/** "Peraturan Menteri Keuangan Nomor 154/PMK.011/2008 Tahun 2008" -> "PMK 154/PMK.011/2008"; gaya sama dengan insentif.json. */
export function nomorRingkas(n) {
  return String(n)
    .replace(/^Peraturan Menteri Keuangan Nomor (\S+\/\S+) Tahun \d{4}$/, 'PMK $1')
    .replace(/^Peraturan Menteri Keuangan Nomor (\d+) Tahun (\d{4})$/, 'PMK $1/$2')
    .replace(/^Peraturan Pemerintah \(PP\) Nomor (\d+) Tahun (\d{4})$/, 'PP $1/$2')
    .replace(/^Peraturan Menteri Perindustrian Nomor (\d+) Tahun (\d{4})$/, 'Permenperin $1/$2')
    .replace(/^Peraturan Menteri Investasi .* Nomor (\d+) Tahun (\d{4})$/, 'Permen Investasi/BKPM $1/$2');
}
export const perkaya = (baris) => baris.map((b) => ({ ...b, nomor_aturan: nomorRingkas(b.nomor_aturan), ...(RINCI[b.id] ? { ...RINCI[b.id], basis_besaran: 'teks', besaran_dibaca: DIBACA } : {}) }));
export const CELAH = [
  'Besaran, ambang, dan durasi hanya diisi untuk fasilitas yang naskahnya dibaca (PDF di JDIH BPK, 25 Desember 2026); baris tanpa kolom itu belum dibaca.',
  'Lampiran PP 78/2019 dan daftar industri pionir tidak diperiksa di sini; perubahan sesudah naskah yang dibaca mungkin belum tercatat.',
  'Peraturan BKPM 11/2020 (tata cara PP 78/2019) tidak dimasukkan: nomor itu pada JDIH BPK ternyata Klasifikasi Arsip BKPM; tata cara tax allowance terbaru belum teridentifikasi.',
  'Status berlaku mengikuti JDIH BPK dan tidak menjamin tidak ada aturan pengganti; sumber Kemenkeu/DJP/BKPM langsung (pajak.go.id, bkpm.go.id) belum diperiksa.',
  'Insentif PPN DTP kendaraan listrik berlaku per tahun anggaran; periode terkini perlu dicek ke PMK terbaru.',
];
function selftest() {
  const html = '<p>Judul</p><p> PP No 78 tentang Fasilitas Pajak</p><p>Status</p><p>Berlaku</p><p>Tanggal Penetapan</p><p> 12 November 2019</p>';
  const d = parseDetail(html);
  assert.equal(d.status, 'Berlaku'); assert.equal(d.tanggal_penetapan, '12 November 2019');
  const b = bangun(null, (bpk) => (bpk.startsWith('126141') ? { url: 'https://peraturan.bpk.go.id/Details/126141', tanggal: TGL, ...d } : null));
  assert.equal(b.length, 1); assert.equal(b[0].nomor_aturan, 'PP No 78'); assert.equal(saring(b).ok.length, 1);
  assert.equal(new Set(SEED.map((s) => s[0])).size, SEED.length);
  console.log('selftest ok');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const a = process.argv[2];
  if (a === '--selftest') selftest();
  else if (a === '--ambil') await cmdAmbil();
  else if (a === '--bangun') {
    const reg = bacaAda('public/data/regulasi.json');
    const { ok, ditolak } = saring(perkaya(bangun(reg ? new Set(reg.baris.map((r) => r.id)) : null)));
    const o = bungkus({ baris: ok, sumber: SUMBER, celah: CELAH, ditolak }); o.dibangun_pada = TGL; o.meta.diperbarui = TGL;
    console.log(tulis('insentif_fiskal', o), ok.length, 'baris');
  } else if (a === '--perkaya') {
    const d = bacaAda('public/data/insentif_fiskal.json');
    d.baris = perkaya(d.baris); d.meta.celah = CELAH; d.meta.diperbarui = DIBACA; d.dibangun_pada = DIBACA;
    console.log(tulis('insentif_fiskal', d), d.baris.length, 'baris');
  } else console.log('pakai: --ambil | --bangun | --perkaya | --selftest');
}
