#!/usr/bin/env node
// Sumber riset data/karbon/ dan data/pusat_data/ menjadi empat berkas layar: karbon_bursa.json, karbon_pajak.json (/karbon),
// pusat_data.json (/industri#pusat-data), wtp.json (/pasar-listrik-hijau#wtp). Kolom kerja internal dibuang, kalimat berbahasa
// berkas diganti kalimat pembaca, dan data tanpa sumber ditolak. Pakai: node scripts/pipa/karbon_pusat_data.mjs (offline).
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const AKAR = fileURLToPath(new URL('../../', import.meta.url));
const baca = (f) => JSON.parse(fs.readFileSync(AKAR + 'data/' + f, 'utf8'));
const dua = (id, en) => ({ id, en });
const BUANG = new Set(['diperiksa', 'masukan', 'sambungan', 'rujukan', 'rujukan_repo', 'fungsi', 'data_bulanan', 'cara_baca', 'akses', 'rumus']);
/* simpan "masukan" skenario pajak dan contoh 50 MW: itu angka yang tampil, bukan catatan kerja */
const bersih = (x, simpan = new Set()) => {
  if (Array.isArray(x)) return x.map((y) => bersih(y, simpan));
  if (!x || typeof x !== 'object') return x;
  if (x.judul && x.url) x = { ...x, judul: String(x.judul).replace(/[,;]? (dirangkum |nilai dibawa maju |sudah dipakai )?di \S+\.json$/, '') };
  return Object.fromEntries(Object.entries(x).filter(([k]) => !BUANG.has(k) || simpan.has(k)).map(([k, v]) => [k, bersih(v, simpan)]));
};

const sah = (s) => !!s && /^https:\/\//.test(s.url || '') && !!s.penerbit && Number.isInteger(s.tahun);
/** Tiap angka ({nilai, satuan}) harus punya sumber bertautan dan bertahun; angka kosong harus punya alasan atau tanda tidak ada. */
export function periksa(x, jalur = '', galat = []) {
  if (Array.isArray(x)) { x.forEach((y, i) => periksa(y, `${jalur}[${i}]`, galat)); return galat; }
  if (!x || typeof x !== 'object') return galat;
  if ('nilai' in x) {
    if (x.nilai === null) { if (!x.alasan && x.bukti !== 'tidak ada') galat.push(jalur + ': kosong tanpa alasan'); }
    else if (('satuan' in x || 'bukti' in x) && !sah(x.sumber) && x.tanda !== 'EST' && x.bukti !== 'EST') galat.push(jalur + ': angka tanpa sumber');
  }
  if (x.sumber && typeof x.sumber === 'object' && 'url' in x.sumber && !sah(x.sumber)) galat.push(jalur + ': sumber rusak');
  for (const [k, v] of Object.entries(x)) periksa(v, jalur + '.' + k, galat);
  return galat;
}
/* kolom yang tampil di layar: kata Indonesia tidak boleh berupa teks tunggal, harus {id,en} */
const INDONESIA = /\b(dan|dunia|rumah|bisnis|industri|pusat|dikutip|paparan|tahun|hari|kerja|miliar|triliun|pelanggan|perusahaan|transaksi|pihak|nilai|sen|TI|baja|batas|pajak|triwulan|subsidi|Utara|Selatan|Filipina|Swiss|Tiongkok|Jepang|Singapura|Prancis)\b/;
export function periksaBahasa(x, jalur = '', galat = []) {
  if (!x || typeof x !== 'object') return galat;
  for (const [k, v] of Object.entries(x)) {
    const j = `${jalur}.${k}`;
    if (typeof v !== 'string') { periksaBahasa(v, j, galat); continue; }
    if (['wilayah', 'kelompok', 'negara'].includes(k) || (k === 'jenis' && 'butir' in x)) galat.push(j + ': harus {id,en}');
    else if (['satuan', 'besaran', 'lembaga', 'nama'].includes(k) && INDONESIA.test(v)) galat.push(j + ': teks Indonesia tunggal');
    else if (k === 'id' && 'tarifRpPerKwh' in x && !x.label && INDONESIA.test(v)) galat.push(j + ': golongan tanpa label {id,en}');
  }
  return galat;
}
/** tarif tidak boleh ditopang sumber yang lebih tua daripada tahun angkanya */
const sumberUsang = (arr) => arr.filter((x) => x.sumber && x.tahun && x.sumber.tahun < x.tahun).map((x) => `${x.label.id}: sumber ${x.sumber.tahun} lebih tua dari angka ${x.tahun}`);
const kepala = (tanggal, judul, deskripsi, sumber) => ({ dibangun_pada: tanggal, judul, deskripsi, sumber: { penerbit: sumber.penerbit, url: sumber.url, tahun: sumber.tahun } });

export function bangun(k = baca('karbon/karbon_hulu_hilir.json'), p = baca('pusat_data/pusat_data.json'), w = baca('pusat_data/wtp.json')) {
  const galat = [...periksa(k.bursa, 'bursa'), ...periksa(k.pajak, 'pajak'), ...periksa(k.kaitan, 'kaitan'), ...periksa(p, 'pusat'), ...periksa(w, 'wtp'),
    ...periksaBahasa(k), ...periksaBahasa(p), ...periksaBahasa(w), ...sumberUsang([...p.biaya_per_kwh, ...p.contoh_50mw.masukan])];
  if (galat.length) throw new Error(galat.slice(0, 10).join('\n'));
  const b = bersih(k.bursa), pj = bersih(k.pajak);
  pj.simulasi = bersih(k.pajak.simulasi, new Set(['masukan']));
  delete pj.simulasi.masukan_dasar.faktor_emisi.masukan;
  const cg = pj.simulasi.catatan_golongan;
  pj.simulasi.catatan_golongan = dua(cg.id.replace('; pengguna mengisi sendiri.', '.'), cg.en.replace(/; [^.;]*(enter|fill)[^.]*\./i, '.'));
  const bursa = { ...kepala(k.dibangun_pada, dua('Bursa karbon Indonesia dari hulu ke hilir', 'Indonesia carbon exchange end to end'), dua('Aturan, volume tahunan IDXCarbon, tahapan penerbitan unit, hambatan, dan pembanding negara lain.', 'Rules, yearly IDXCarbon volume, unit issuance steps, barriers and other countries.'), b.aturan[0].sumber), ...b };
  const pajak = { ...kepala(k.dibangun_pada, dua('Pajak karbon Indonesia dan simulasinya', 'Indonesia carbon tax and its simulation'), dua('Status pajak karbon, masukan simulasi, CBAM, pelajaran negara lain, dan usulan yang ditandai analisis.', 'Carbon tax status, simulation inputs, CBAM, lessons abroad and proposals marked as analysis.'), pj.dasar_hukum.sumber), pajak: pj, kaitan: bersih(k.kaitan), usulan: bersih(k.usulan) };

  const pd = bersih(p);
  pd.contoh_50mw = bersih(p.contoh_50mw, new Set(['masukan']));
  pd.pasokan_per_provinsi.cara = dua('Jumlah MW proyek dalam daftar METI menurut provinsi dan status. Daftarnya belum lengkap, terutama PLTS atap dan pembangkit kecil. Kapasitas ini sudah melayani pelanggan lain, bukan sisa untuk pusat data.', 'MW of projects in the METI list by province and status. The list is incomplete, especially rooftop solar and small plants. This capacity already serves other customers and is not spare for data centres.');
  pd.jalur_hukum.find((j) => j.id === 'tarif-hijau').alasan = dua('Tidak ditemukan tarif hijau yang terbit.', 'No published green tariff was found.');
  const sb = pd.sumber_24_jam.find((s) => s.sumber === 'surya+baterai');
  sb.batas = dua(sb.batas.id.replace('simulasi contoh_50mw', 'simulasi contoh 50 MW'), sb.batas.en.replace(/contoh_50mw/g, '50 MW example'));
  pd.proyeksi.find((x) => /^Ember/.test(x.lembaga.id ?? x.lembaga)).catatan = dua('Angka kawasan berbeda antar kutipan.', 'Regional figures differ between citations.');
  const tarif = dua('Belum dicocokkan ke tabel tarif resmi.', 'Not yet checked against the official tariff table.');
  for (const x of [...pd.biaya_per_kwh, ...pd.contoh_50mw.masukan]) {
    if (x.nilai === 1114.74 || x.nilai === 996.74) { x.belum_cocok = true; x.catatan = tarif; }
  }
  const twh = pd.kebutuhan_kini.find((x) => x.label.id.includes('perkiraan kami'));
  twh.cara = dua('580 MW TI x pemakaian 0,6 x PUE 1,4 x 8.760 jam. Pemakaian dan PUE adalah asumsi.', '580 MW IT x 0.6 utilisation x PUE 1.4 x 8,760 hours. Utilisation and PUE are assumptions.');
  const pusat = { ...kepala(p.diperiksa, dua('Listrik untuk pusat data di Indonesia', 'Power for Indonesian data centres'), dua('Kebutuhan daya, sumber terbarukan 24 jam, jalur hukum, biaya per kWh, contoh 50 MW, dan contoh nyata.', 'Power demand, round-the-clock renewables, legal routes, cost per kWh, a 50 MW example and real cases.'), pd.kebutuhan_kini[0].sumber), ...pd };

  const wp = bersih(w);
  wp.niat_survei = wp.niat_survei.filter((s) => s.hasil);
  const prat = wp.niat_survei.find((s) => s.id === 'id-pratikto');
  prat.batas[1] = dua('Besaran premi belum terbaca.', 'The size of the premium could not be read.');
  const wtp = { ...kepala(w.diperiksa, dua('Kesediaan membayar listrik hijau per kWh', 'Willingness to pay for green power per kWh'), dua('Niat dalam survei dipisahkan dari pembelian REC yang benar-benar terjadi.', 'Survey intentions kept apart from actual REC purchases.'), wp.niat_survei[0].sumber), ...wp };
  const [a, b2] = wp.pembelian_nyata.harga_rp_kwh.nilai;
  wtp.jawab = dua(`Yang benar-benar dibayar lewat REC hanya Rp${a} sampai Rp${String(b2).replace('.', ',')} per kWh, jauh di bawah tambahan biaya pasokan terbarukan sepanjang hari.`, `What is actually paid through RECs is only Rp${a} to Rp${b2} per kWh, far below the extra cost of round-the-clock renewable supply.`);
  return { karbon_bursa: bursa, karbon_pajak: pajak, pusat_data: pusat, wtp };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [n, o] of Object.entries(bangun())) fs.writeFileSync(`${AKAR}public/data/${n}.json`, JSON.stringify(o) + '\n');
  console.log('karbon_pusat_data: 4 berkas');
}
