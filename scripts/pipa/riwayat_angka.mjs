#!/usr/bin/env node
// B52: riwayat angka kunci. data/riwayat_angka_kunci.json hanya bertambah: satu baris tiap kali nilai, tahun, atau satuan
// sebuah angka berubah. public/data/riwayat_angka.json adalah turunannya (lama, baru, tanggal, sumber) untuk /rekonsiliasi.
// Jalankan sesudah angka_kunci.mjs.   node scripts/pipa/riwayat_angka.mjs
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

/** Tambahkan potret angka_kunci ke riwayat (tidak menghapus atau menyunting baris lama). */
export function tambah(riwayat, potret) {
  const akhir = new Map(riwayat.map((r) => [r.id, r]));
  const baru = potret.angka.filter((a) => { const l = akhir.get(a.id); return !l || l.nilai !== a.nilai || l.tahun !== a.tahun || l.satuan !== a.satuan; })
    .map((a) => ({ id: a.id, nama: a.nama, tanggal: potret.dibangun_pada, nilai: a.nilai, tahun: a.tahun, satuan: a.satuan, sumber: a.sumber?.nama ?? '', url: a.sumber?.url ?? '' }));
  return [...riwayat, ...baru];
}
export function turunkan(riwayat) {
  const akhir = new Map(), ubah = [];
  for (const r of riwayat) {
    const l = akhir.get(r.id);
    if (l) ubah.push({ id: r.id, nama: r.nama, tanggal: r.tanggal, satuan: r.satuan, lama: l.nilai, tahun_lama: l.tahun, satuan_lama: l.satuan, baru: r.nilai, tahun_baru: r.tahun, sumber: r.sumber, url: r.url });
    akhir.set(r.id, r);
  }
  return { lapis: 'publik', dibangun_pada: riwayat.at(-1)?.tanggal ?? null, sejak: riwayat[0]?.tanggal ?? null, jumlah_besaran: akhir.size, baris: ubah.reverse() };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const AKAR = fileURLToPath(new URL('../../', import.meta.url)), F = AKAR + 'data/riwayat_angka_kunci.json';
  let lama = [];
  if (fs.existsSync(F)) lama = JSON.parse(fs.readFileSync(F, 'utf8')).baris;
  else try { lama = tambah([], JSON.parse(execFileSync('git', ['show', 'HEAD:public/data/angka_kunci.json'], { cwd: AKAR, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }))); } catch { /* belum pernah terbit: mulai dari sekarang */ }
  const baris = tambah(lama, JSON.parse(fs.readFileSync(AKAR + 'public/data/angka_kunci.json', 'utf8')));
  fs.writeFileSync(F, JSON.stringify({ catatan: 'Hanya bertambah (scripts/pipa/riwayat_angka.mjs). Jangan menyunting atau menghapus baris lama.', baris }, null, 1) + '\n');
  fs.writeFileSync(AKAR + 'public/data/riwayat_angka.json', JSON.stringify(turunkan(baris)) + '\n');
  console.log('riwayat_angka:', baris.length, 'catatan,', turunkan(baris).baris.length, 'perubahan');
}
