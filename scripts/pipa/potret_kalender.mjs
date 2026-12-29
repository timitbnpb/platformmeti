#!/usr/bin/env node
// Kalender publik: data-panen/arsip-meti/agenda.jsonl + terbitan regulasi (public/data/regulasi.json) -> public/data/kalender.json.
//   node scripts/pipa/potret_kalender.mjs            bangun
//   node scripts/pipa/potret_kalender.mjs --selftest
// Lapis publik HANYA judul, tanggal, mitra, jenis, sumber. Tidak pernah peran_meti, catatan, atau nama dokumen internal.
// Tenggat regulasi dan jadwal ConEx berikutnya tidak ada di masukan; baris baru masuk lewat tenggat.jsonl bila pemilik menyediakannya.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { gabung } from './kalender_perkaya.mjs';
import { tenggatDari } from './data_konsultasi.mjs';
import { pasang, bacaPelengkap } from './pelengkap.mjs';
import { sumberDaftar } from '../../public/kalender_fmt.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const AGENDA = path.join(ROOT, 'data-panen/arsip-meti/agenda.jsonl'), TENGGAT = path.join(ROOT, 'data-panen/arsip-meti/tenggat.jsonl');
const REGULASI = path.join(ROOT, 'public/data/regulasi.json'), KELUAR = path.join(ROOT, 'public/data/kalender.json'), KONSUL = path.join(ROOT, 'public/data/konsultasi.json');
const baca = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);

/** Judul publik: sebelum titik dua pertama; bila terlalu pendek, sampai koma/titik koma pertama. Angka rinci di belakangnya ikut dibuang. */
export function judulPublik(topik) {
  const s = String(topik).trim(), a = s.split(':')[0].trim();
  const b = a.length >= 20 ? a : s.split(/[,;]/)[0].trim();
  return b.slice(0, 120);
}
export const mitraPublik = (m) => String(m).replace(/\s*\([^)]*\)/g, '').replace(/\s*\([^)]*$/, '').trim().slice(0, 90);
export function jenisAcara(topik) {
  if (/audiensi|courtesy|rdpu/i.test(topik)) return 'audiensi';
  if (/workshop|kick-off|scoping|fgd/i.test(topik)) return 'lokakarya';
  if (/conex|summit|cop\d|forum|sarasehan/i.test(topik)) return 'konferensi';
  return 'seminar';
}

const namaSumber = (u) => { const h = new URL(u).hostname.replace(/^www\./, ''); return h === 'peraturan.bpk.go.id' ? 'bpk' : h; }; // 'bpk' punya terjemahan; domain lain ditulis apa adanya
const NAMA_JENIS = { ojk: 'POJK', lainnya: 'PERATURAN' };
/** Nomor ac_ dipakai catatan rapat dan daftar hadir di D1 (src/agenda.js), tautan /kalender#acara-, UID kalender.ics, dan data/pelengkap/kalender.json.
    Baris yang sudah terbit mempertahankan nomornya; baris baru memakai nomor sesudah yang terbesar. */
export function nomori(baris, lama = [], terbesar = 0) {
  const kunci = (b) => b.regulasi_id || `${b.tanggal} ${b.judul}`, ada = new Map(lama.filter((b) => /^ac_\d+$/.test(b.id)).map((b) => [kunci(b), b.id]));
  let n = Math.max(terbesar, ...[...ada.values()].map((id) => Number(id.slice(3))));
  // acara yang tanggalnya dikoreksi tetap acara yang sama, selama judulnya hanya dipakai satu kali
  const tunggal = (d) => new Map(d.filter((b) => !b.regulasi_id && d.filter((x) => x.judul === b.judul).length === 1).map((b) => [b.judul, b])), dulu = tunggal(lama), kini = tunggal(baris);
  for (const b of baris) b.id = ada.get(kunci(b)) ?? (kini.has(b.judul) && !b.regulasi_id && /^ac_/.test(dulu.get(b.judul)?.id) ? dulu.get(b.judul).id : 'ac_' + String(++n).padStart(3, '0'));
  return baris;
}
/** Acara dari arsip METI yang sudah terbit. Arsipnya (data-panen) tidak ikut repo; di komputer tanpa arsip itu, acara yang sudah terbit dipertahankan, bukan dihapus. */
export const acaraTerbit = (lama) => lama.filter((b) => /^ac_\d+$/.test(b.id) && !['regulasi', 'tenggat'].includes(b.jenis));

export function bangun(agenda, regulasi, tenggat, tanggalBangun, lama = [], terbesar = 0) {
  const baris = agenda ? [] : acaraTerbit(lama);
  for (const a of agenda || []) baris.push({ tanggal: a.tanggal, judul: judulPublik(a.topik), mitra: mitraPublik(a.mitra), jenis: jenisAcara(a.topik), sumber: { label: 'arsip-meti', tanggal: tanggalBangun } });
  for (const r of regulasi) {
    if (!r.tanggal_ditetapkan || r.tanggal_ditetapkan < '2025-01-01' || !r.url_sumber) continue;
    baris.push({ tanggal: r.tanggal_ditetapkan, judul: `${NAMA_JENIS[r.jenis] ?? String(r.bentuk || r.jenis).toUpperCase()} ${r.nomor}/${r.tahun}: ${r.judul}`, mitra: r.instansi_penerbit, jenis: 'regulasi', regulasi_id: r.id, sumber: { label: namaSumber(r.url_sumber), url: r.url_sumber, tanggal: r.tanggal_ambil || tanggalBangun } });
  }
  for (const t of tenggat) baris.push({ tanggal: t.tanggal, judul: t.judul, mitra: t.mitra || '', jenis: 'tenggat', sumber: { label: 'tenggat', url: t.url, tanggal: tanggalBangun } });
  baris.sort((x, y) => x.tanggal.localeCompare(y.tanggal) || x.judul.localeCompare(y.judul));
  // "Surya Sembada" adalah perusahaan air minum, bukan energi
  const tampil = nomori(baris.filter((b) => !/perusahaan (umum )?daerah air minum/i.test(b.judul)), lama, terbesar);
  // nomor yang barisnya hilang tidak dipakai lagi oleh peraturan lain
  return { lapis: 'publik', dibangun_pada: tanggalBangun, jumlah: tampil.length, nomor_terbesar: Math.max(terbesar, 0, ...tampil.map((b) => Number(b.id.slice(3)))), baris: tampil };
}

/** Edisi forum dunia berikutnya (Indonesia, ASEAN, global) yang belum ada di kalender. Ganda = mulai berselisih paling banyak 3 hari
    DAN singkatan muncul di judul, atau dua kata penting sama. Idempoten: baris 'fd_' lama dibuang dan dibuat ulang. */
const KAWASAN_KALENDER = new Set(['indonesia', 'asean', 'global']);
const UMUM_KATA = new Set(['the', 'and', 'conference', 'international', 'world', 'exhibition', 'expo', 'forum', 'annual', 'global', 'summit']);
const kata = (s) => new Set(String(s).toLowerCase().split(/[^a-z0-9]+/).filter((k) => k.length > 2 && !UMUM_KATA.has(k)));
export function samaAcara(f, k) {
  if (Math.abs(Date.parse(f.edisi_berikut.mulai) - Date.parse(k.tanggal)) > 3 * 864e5) return false;
  if (f.singkatan && new RegExp(`(^|[^a-z])${f.singkatan.toLowerCase().replace(/[^a-z0-9 ]/g, '.')}([^a-z]|$)`).test(k.judul.toLowerCase())) return true;
  const judul = kata(k.judul);
  return [...kata(f.nama)].filter((x) => judul.has(x)).length >= 2;
}
export function dariForum(kal, forum, hariIni) {
  const asli = kal.baris.filter((b) => !b.id.startsWith('fd_'));
  const baru = forum.filter((f) => KAWASAN_KALENDER.has(f.kawasan) && f.edisi_berikut?.mulai >= hariIni && /^https:\/\//.test(f.edisi_berikut.sumber_url || '') && !asli.some((k) => samaAcara(f, k)))
    .map((f) => {
      const e = f.edisi_berikut, judul = `${f.nama} ${e.mulai.slice(0, 4)}`;
      const slug = judul.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 79).replace(/-$/, '');
      return { id: 'fd_' + slug, tanggal: e.mulai, ...(e.selesai && e.selesai !== e.mulai ? { tanggal_selesai: e.selesai } : {}), judul, mitra: [].concat(f.penyelenggara || []).join(', '), jenis: 'konferensi',
        sumber: [{ url: e.sumber_url, label: new URL(e.sumber_url).hostname.replace(/^www\./, ''), tanggal_periksa: f.tanggal_periksa }],
        lokasi: { tempat: null, kota: e.kota || null, lat: null, lon: null }, penyelenggara: [].concat(f.penyelenggara || []), slug };
    });
  const baris = [...asli, ...baru].sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  return { ...kal, jumlah: baris.length, baris };
}
const forumDunia = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/forum_dunia.json'), 'utf8')).baris;

export function selftest() {
  assert.equal(judulPublik('IndoEBTKE ConEx ke-12, JIEXPO, 2-4 Sep: 944 delegasi, 21 MoU'), 'IndoEBTKE ConEx ke-12, JIEXPO, 2-4 Sep');
  assert.equal(judulPublik('Courtesy call: peran METI, 22 usulan RUU EBET, rencana kerja 90 hari'), 'Courtesy call: peran METI');
  assert.equal(mitraPublik('METI (penyelenggara)'), 'METI');
  const h = bangun([{ tanggal: '2026-09-08', topik: 'Audiensi/RDPU: 22 substansi', mitra: 'Komisi XII DPR RI (pimpinan rapat)', peran_meti: 'RAHASIA', sumber: 'deck', catatan: 'RAHASIA' }], [], [], '2026-11-07');
  assert.doesNotMatch(JSON.stringify(h), /RAHASIA|deck/);
  assert.equal(h.baris[0].jenis, 'audiensi');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--selftest')) { selftest(); console.log('selftest ok'); } else if (process.argv.includes('--forum')) {
    // pasang forum dunia ke berkas terbit tanpa arsip panen
    const h = dariForum(JSON.parse(fs.readFileSync(KELUAR, 'utf8')), forumDunia(), new Date().toISOString().slice(0, 10));
    fs.writeFileSync(KELUAR, JSON.stringify(h));
    console.log(`kalender.json: ${h.jumlah} baris (${h.baris.filter((b) => b.id.startsWith('fd_')).length} dari forum dunia)`);
  } else {
    selftest();
    const reg = JSON.parse(fs.readFileSync(REGULASI, 'utf8')), terbit = JSON.parse(fs.readFileSync(KELUAR, 'utf8'));
    const hasil = bangun(fs.existsSync(AGENDA) ? baca(AGENDA) : null, reg.baris, [...baca(TENGGAT), ...tenggatDari(fs.existsSync(KONSUL) ? JSON.parse(fs.readFileSync(KONSUL, 'utf8')) : { baris: [] }).map((t) => ({ tanggal: t.tanggal, judul: t.judul, mitra: t.mitra, url: t.sumber.url }))], process.env.TANGGAL_BANGUN || reg.dibangun_pada, terbit.baris, terbit.nomor_terbesar);
    const perkaya = path.join(ROOT, 'data/kalender_perkaya.json');
    const akhir = fs.existsSync(perkaya) ? gabung(hasil, JSON.parse(fs.readFileSync(perkaya, 'utf8'))) : hasil;
    const h = dariForum(akhir, forumDunia(), process.env.TANGGAL_BANGUN || reg.dibangun_pada);
    for (const p of bacaPelengkap('kalender.json')) pasang(h, p);
    // umur kalender mengikuti sumber terbarunya, bukan hari bangun: kalau tidak, peringatan basi tidak pernah menyala
    h.dibangun_pada = h.baris.flatMap((b) => sumberDaftar(b.sumber).map((s) => s.tanggal)).concat(reg.dibangun_pada).filter((t) => /^\d{4}-\d{2}-\d{2}$/.test(t)).sort().at(-1);
    fs.writeFileSync(KELUAR, JSON.stringify(h));
    console.log(`kalender.json: ${h.jumlah} baris`);
  }
}
