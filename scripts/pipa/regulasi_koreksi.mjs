#!/usr/bin/env node
// Koreksi basis regulasi: keluarkan peraturan yang bukan soal energi, betulkan status dan tautan, dan tandai bentuk aturan daerah
// (Perda, Pergub, Perbup, Perwali, Qanun). Masukan data/regulasi_koreksi.json; aman dijalankan berulang.
// Pakai: node scripts/pipa/regulasi_koreksi.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { dokRegulasi } from './pustaka.mjs';

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const POLA = [
  ['pergub', /pergub|peraturan[-_ ]*gubernur/i], ['perbup', /perbup|perbub|peraturan[-_ ]*bupati|\d{4}pb\d{7}/i],
  ['perwali', /perwal|perwako|peraturan[-_ ]*wali[-_ ]*kota/i], ['qanun', /qanun/i],
  ['perda', /perda(?![a-z])|peraturan[-_ ]*daerah|\d{4}pd\d{7}/i],
];

/** Bentuk aturan daerah dari nama berkas resminya, lalu dari ringkasan; null bila tidak terbaca atau lebih dari satu bentuk. */
export function bentukDaerah(r) {
  let berkas = '';
  try { berkas = decodeURIComponent(r.url_pdf || '').split('/').at(-1); } catch { berkas = r.url_pdf || ''; }
  for (const teks of [berkas, String(r.ringkasan || '').slice(0, 200)]) {
    const kena = POLA.filter(([, re]) => re.test(teks));
    if (kena.length === 1) return kena[0][0];
  }
  return null;
}

const TETAP = new Set('PLN PLTU PLTA PLTS PLTB PLTP PLTM PLTMH PLTD PLTG PLTN EBT APBD APBN APBDES ESDM BUMD BUMN SKPD UPTD DKI DIY NTB NTT RUED RUEN PT CV II III IV VI VII VIII IX XI SPKLU KBLBB TKDN KW KV VA SNI RI'.split(' '));
const KECIL = new Set('dan atau di ke dari yang untuk pada dengan atas tentang dalam bagi oleh kepada melalui serta antara'.split(' '));
/** Judul kapital semua ditulis dengan huruf judul; singkatan dan tulisan yang sudah wajar dibiarkan. */
export function judulWajar(j) {
  const huruf = String(j || '').replace(/[^A-Za-z]/g, '');
  if (huruf.length < 12 || huruf.replace(/[^A-Z]/g, '').length / huruf.length < 0.6) return j;
  let awal = true;
  return j.replace(/[A-Za-z]+/g, (k) => {
    const kecil = k.toLowerCase(), hasil = TETAP.has(k.toUpperCase()) ? k.toUpperCase() : KECIL.has(kecil) && !awal ? kecil : kecil[0].toUpperCase() + kecil.slice(1);
    awal = false; return hasil;
  });
}

/** Kolom datar mencabut, mengubah, dicabut_oleh, diubah_oleh dari ikatan (maju) dan diikat_oleh (balik), untuk JSON dan CSV. Dipakai juga potret.mjs. */
export function turunanIkatan(r) {
  const dari = (a, jenis, k) => [...new Set((a || []).filter((x) => x.jenis === jenis).map((x) => x[k]))];
  const kolom = { mencabut: dari(r.ikatan, 'mencabut', 'ke'), mengubah: dari(r.ikatan, 'mengubah', 'ke'), dicabut_oleh: dari(r.diikat_oleh, 'mencabut', 'dari'), diubah_oleh: dari(r.diikat_oleh, 'mengubah', 'dari') };
  for (const [k, v] of Object.entries(kolom)) if (v.length) r[k] = [...new Set([...[r[k] || []].flat(), ...v])];
  return r;
}

/** Pasang koreksi ke isi regulasi.json (diubah di tempat). */
export function koreksi(data, k) {
  data.baris = data.baris.filter((r) => !k.keluar[r.id]);
  // peraturan energi yang tidak ikut terpanen ditambahkan dari daftar tangan
  const ada = new Set(data.baris.map((r) => r.id));
  data.baris.push(...(k.tambah || []).filter((r) => !ada.has(r.id)).map((r) => ({ ...r })));
  for (const r of data.baris) {
    const { sumber, ...isi } = k.isi[r.id] || {};
    if (r.jenis === 'perda') { const b = bentukDaerah(r); if (b) r.bentuk = b; }
    Object.assign(r, isi);
    turunanIkatan(r);
    r.judul = judulWajar(r.judul);
    for (const m of ['diubah_oleh', 'mencabut', 'mengubah', 'dicabut_oleh']) if (Array.isArray(r[m])) r[m] = r[m].filter((x) => !k.keluar[typeof x === 'string' ? x : x?.id]);
    if (sumber) r.sumber_isian = { ...r.sumber_isian, status: sumber };
  }
  if (typeof data.jumlah === 'number') data.jumlah = data.baris.length;
  return data;
}

const DAERAH = { perda: 'Perda', pergub: 'Pergub', perbup: 'Perbup', perwali: 'Perwali', qanun: 'Qanun' };
const PUSAT = { uu: 'UU', perppu: 'Perppu', pp: 'PP', perpres: 'Perpres', keppres: 'Keppres', inpres: 'Inpres', permen: 'Permen', kepmen: 'Kepmen', ojk: 'Peraturan OJK', perda: 'Perda' };
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const tgl = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${d} ${BULAN[m - 1]} ${y}`; };
export const namaAturan = (r) => (r.tahun ? `${DAERAH[r.bentuk] || PUSAT[r.jenis] || 'Peraturan'} ${r.nomor}${String(r.nomor).endsWith('/' + r.tahun) ? '' : '/' + r.tahun}` : String(r.nomor));

const ASING = /\b(?:uu|pp|perppu|perpres|keppres|inpres|permen|kepmen|perda|lainnya|ojk)-[a-z0-9-]*\d/;
/** Entri regulasi di Pustaka memakai nama, ringkasan, dan hubungan dari regulasi.json, bukan kode id. */
export function selaraskanPustaka(pustaka, regulasi) {
  const peta = new Map(regulasi.baris.map((r) => [r.id, r])), rapi = (teks) => teks.replace(/\b[a-z]+(?:-[a-z0-9]+)*-\d{4}\b/g, (id) => (peta.has(id) ? namaAturan(peta.get(id)) : id));
  // tiap aturan di basis punya entri Pustaka; yang belum ada dibuat dengan bentuk yang sama seperti scripts/pipa/pustaka.mjs (tanpa perlu data panen)
  const sudah = new Set(pustaka.baris.map((b) => b.regulasi_id)), mentah = {};
  for (const r of regulasi.baris) for (const i of r.ikatan || []) {
    ((mentah[r.id] ||= {})[i.jenis === 'mencabut' ? 'mencabut' : 'mengubah'] ||= []).push(i.ke);
    if (i.jenis === 'mencabut') (mentah[i.ke] ||= {}).dicabut_oleh ||= r.id;
  }
  for (const r of regulasi.baris) {
    if (sudah.has(r.id)) continue;
    const { terkait_regulasi: rt, ...d } = dokRegulasi(r, mentah), ids = rt.filter((x) => peta.has(x));
    pustaka.baris.push({ ...d, terkait: ids.length ? { regulasi_ids: ids } : {} });
  }
  if (typeof pustaka.jumlah === 'number') pustaka.jumlah = pustaka.baris.length;
  for (const b of pustaka.baris) {
    const r = peta.get(b.regulasi_id);
    if (!r) continue;
    const judul = r.judul.replace(/^\S+(?: ESDM)? No(?:\.|mor)? ?\S+ Tahun \d{4} tentang /i, '');
    b.judul = `${namaAturan(r)}: ${judul}`;
    if (r.ringkasan) b.ringkasan = r.ringkasan;
    b.url = r.url_pdf || r.url_sumber || b.url;
    if (b.poin_kunci) b.poin_kunci = b.poin_kunci.filter((p) => !ASING.test(rapi(p.teks)));   // hubungan ke peraturan di luar basis tidak menampilkan kode id
    for (const p of b.poin_kunci || []) p.teks = rapi(p.teks).replace(/^Ditetapkan (\d{4}-\d{2}-\d{2})\.$/, (_, d) => `Ditetapkan ${tgl(d)}.`).replace(/^Status: .*/, { berlaku: 'Status: masih berlaku.', diubah: 'Status: berlaku dengan perubahan.', dicabut: 'Status: sudah tidak berlaku.' }[r.status] || '$&');
  }
  return pustaka;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const f = path.join(AKAR, 'public/data/regulasi.json'), asli = fs.readFileSync(f, 'utf8');
  const k = JSON.parse(fs.readFileSync(path.join(AKAR, 'data/regulasi_koreksi.json'), 'utf8')), d = koreksi(JSON.parse(asli), k);
  const spasi = /^[[{]\n(\s+)/.exec(asli)?.[1].length || 0;
  fs.writeFileSync(f, JSON.stringify(d, null, spasi) + (asli.endsWith('\n') ? '\n' : ''));
  const fp = path.join(AKAR, 'public/data/pustaka.json'), lama = fs.readFileSync(fp, 'utf8'), sp = /^[[{]\n(\s+)/.exec(lama)?.[1].length || 0;
  fs.writeFileSync(fp, JSON.stringify(selaraskanPustaka(JSON.parse(lama), d), null, sp) + (lama.endsWith('\n') ? '\n' : ''));
  const per = {}; for (const r of d.baris) if (r.jenis === 'perda') per[r.bentuk || 'tidak terbaca'] = (per[r.bentuk || 'tidak terbaca'] || 0) + 1;
  console.log(d.baris.length, 'regulasi', JSON.stringify(per));
}
