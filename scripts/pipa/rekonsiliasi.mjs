#!/usr/bin/env node
// G45-403: rekonsiliasi angka beda sumber (fitur 57). Membaca data/rekonsiliasi/{besaran,putusan}.json + public/data/*.json,
// menulis public/data/rekonsiliasi.json (DESAIN-TEKNIS gelombang-4 §5). Rumus hanya di public/inti/rekon_rumus.js.
// Tanpa jaringan, tanpa jam (tanggal bangun = tanggal_periksa terbaru dari sumber), tanpa tulis D1: dua kali jalan = byte sama.
//   node scripts/pipa/rekonsiliasi.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { rekonsiliasi, cekCakupan, cakupanRegistri, AMBANG_SELARAS, AMBANG_KECIL } from '../../public/inti/rekon_rumus.js';

const AKAR = fileURLToPath(new URL('../../', import.meta.url));
const baca = (rel) => JSON.parse(fs.readFileSync(AKAR + rel, 'utf8'));
export const bacaData = (nama) => baca('public/data/' + nama);
const WAJIB = ['url', 'tanggal_periksa', 'tingkat_bukti'];   // KEPUTUSAN D5: tanpa ketiganya baris ditolak dan dihitung

/** Jalur: segmen dipisah titik; segmen "[k=v;k2=v2]" memilih TEPAT SATU elemen larik. Mengembalikan undefined bila tak ada atau ambigu. */
export function ambil(obj, jalur) {
  let x = obj;
  for (const seg of jalur.split('.')) {
    if (x == null) return undefined;
    if (seg.startsWith('[') && seg.endsWith(']')) {
      const f = seg.slice(1, -1).split(';').map((p) => p.split('='));
      const cocok = (Array.isArray(x) ? x : []).filter((e) => f.every(([k, v]) => String(e?.[k]) === v));
      if (cocok.length !== 1) return undefined;
      x = cocok[0];
    } else x = x[seg];
  }
  return x;
}
const bulat = (v, d) => Math.round(v * 10 ** d) / 10 ** d;

/** Periksa registri terhadap berkas data: `asal` tiap sumber dan `dipakai_di` tiap besaran. Kosong = konsisten. */
export function periksaRegistri(registri, bacaBerkas, hasil = null) {
  const selisih = [];
  for (const b of registri.besaran ?? []) {
    for (const s of b.sumber ?? []) {
      if (!s.asal) continue;
      const v = ambil(bacaBerkas(s.asal.berkas), s.asal.jalur);
      if (v !== s.nilai) selisih.push({ besaran: b.id, jenis: 'asal', sumber: s.id, registri: s.nilai, berkas: v });
    }
    const rujukan = hasil?.find((h) => h.id === b.id)?.rujukan;
    const sumberRuj = rujukan && b.sumber.find((s) => s.id === rujukan.id);
    for (const d of b.dipakai_di ?? []) {
      const v = ambil(bacaBerkas(d.berkas), d.jalur);
      const dec = d.desimal ?? 2;
      if (!sumberRuj) selisih.push({ besaran: b.id, jenis: 'dipakai_di', berkas: d.berkas, jalur: d.jalur, catatan: 'rujukan tidak ada' });
      else if (typeof v !== 'number' || bulat(v, dec) !== bulat(sumberRuj.nilai, dec)) selisih.push({ besaran: b.id, jenis: 'dipakai_di', berkas: d.berkas, jalur: d.jalur, rujukan: sumberRuj.nilai, layar: v ?? null });
    }
  }
  return selisih;
}

export function bangun(registri, putusanBerkas, bacaBerkas) {
  const putusan = putusanBerkas.putusan ?? {};
  const ditolak = [];
  const besaran = (registri.besaran ?? []).map((b) => {
    const sumber = [];
    for (const s of b.sumber ?? []) {
      const kurang = WAJIB.filter((k) => !s[k]);
      if (kurang.length) ditolak.push({ besaran: b.id, sumber: s.id, kurang }); else sumber.push(s);
    }
    return { ...b, sumber };
  });
  let kurs = null;
  try { kurs = bacaBerkas('pendanaan.json').kurs ?? null; } catch { /* kurs hanya perlu untuk satuan uang */ }
  const hasil = besaran.map((b) => {
    const r = rekonsiliasi(b, { kurs, putusan: putusan[b.id] });
    const ruj = b.sumber.find((s) => s.id === r.rujukan);
    return {
      id: b.id, nama: b.nama, satuan: b.satuan, kelas: r.kelas, n: r.n, selisih_rel: r.selisih_rel, median: r.median, sebab: r.sebab,
      belum_dijelaskan: r.belum_dijelaskan === true, satu_sumber: r.satu_sumber, dasar_rujukan: r.dasar_rujukan, beda_tahun: r.beda_tahun,
      rujukan: ruj ? { id: ruj.id, nilai: ruj.nilai, satuan: ruj.satuan, tahun_data: ruj.tahun_data, url: ruj.url, tanggal_periksa: ruj.tanggal_periksa, tingkat_bukti: ruj.tingkat_bukti } : null,
      alasan_putusan: r.dasar_rujukan === 'putusan' ? putusan[b.id].alasan : undefined,
      sumber: b.sumber.map(({ asal, ...s }) => s), kalah: r.kalah, dipakai_di: b.dipakai_di ?? [],
    };
  });
  const cakupan = (registri.cakupan ?? []).map((c) => {
    const f = bacaBerkas(c.berkas), terlacak = ambil(f, c.jalur_terlacak), nasional = ambil(f, c.jalur_nasional);
    return { id: c.id, terlacak, nasional, ...cekCakupan(terlacak, nasional), berkas: c.berkas };
  });
  const hitung = (k) => hasil.filter((h) => h.kelas === k).length;
  const tanggal = besaran.flatMap((b) => b.sumber.map((s) => s.tanggal_periksa)).sort().at(-1) ?? null;
  return {
    lapis: 'publik', dibangun_pada: tanggal,
    ambang: { selaras: AMBANG_SELARAS, kecil: AMBANG_KECIL, status: 'Hipotesis' },
    cakupan_registri: { persen_dua_sumber: cakupanRegistri(besaran), besaran: hasil.length, satu_sumber: hasil.filter((h) => h.satu_sumber).length },
    ringkasan: { selaras: hitung('selaras'), kecil: hitung('kecil'), besar: hitung('besar'), satu_sumber: hitung('satu_sumber'), beda_tahun: hitung('beda_tahun'), tak_sebanding: hitung('tak_sebanding'), belum_dijelaskan: hasil.filter((h) => h.belum_dijelaskan).length },
    besaran: hasil, cakupan,
    antrean: [...hasil.filter((h) => h.belum_dijelaskan).map((h) => ({ id: h.id, alasan: 'belum_dijelaskan' })), ...cakupan.filter((c) => c.melebihi).map((c) => ({ id: c.id, alasan: 'terlacak_melebihi_nasional' }))],
    selisih_registri: periksaRegistri({ ...registri, besaran }, bacaBerkas, hasil),
    ditolak,
    batas: 'Angka rujukan dipilih menurut tingkat bukti lalu tanggal data (atau putusan kurator berikut alasannya), tidak pernah dirata-rata; sumber yang kalah tetap ditampilkan. Ambang selaras dan kecil berstatus Hipotesis.',
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const d = bangun(baca('data/rekonsiliasi/besaran.json'), baca('data/rekonsiliasi/putusan.json'), bacaData);
  fs.writeFileSync(AKAR + 'public/data/rekonsiliasi.json', JSON.stringify(d) + '\n');
  console.log(JSON.stringify(d.ringkasan), 'selisih_registri', d.selisih_registri.length, 'ditolak', d.ditolak.length);
}
