#!/usr/bin/env node
// Jenis tiap energi dan reaktor mikro: data/energi/*.json (hasil riset yang sudah diperiksa) -> public/data.
//   jenis_energi.json  -> jenis_energi/<energi>.json, satu berkas per energi (dimuat saat pembandingnya dibuka)
//   reaktor_mikro.json -> reaktor_mikro.json (dimuat saat tab Teknologi di /nuklir dibuka)
// Data yang salah (angka tanpa sumber, rentang terbalik, sumber tanpa alamat) menghentikan pipa.
// Pakai: node scripts/pipa/jenis_energi.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const baca = (f) => JSON.parse(fs.readFileSync(path.join(AKAR, f), 'utf8'));
// jenis riset -> jenis bermodel 3D di /jenis-pembangkit
export const TIGA_D = {
  'sel-mono': 'surya-mono', 'sel-poli': 'surya-poli', 'sel-film-tipis': 'surya-film-tipis', 'sel-dua-sisi': 'surya-dua-sisi', 'sel-tandem': 'surya-tandem',
  'sel-genteng': 'genteng-surya', 'sel-lentur': 'surya-lentur', 'sel-konsentrator': 'surya-konsentrator', 'bayu-darat': 'angin-darat',
  'bayu-lepas-tetap': 'angin-lepas-pantai', 'bayu-terapung': 'angin-terapung', 'rotor-darrieus': 'darrieus', 'rotor-h': 'rotor-h',
  'rotor-savonius': 'savonius', 'rotor-banyak-bilah': 'banyak-bilah',
};
const dua = (x) => Boolean(x?.id && x?.en);
const wajib = (ok, pesan) => { if (!ok) throw new Error('data ditolak: ' + pesan); };
const bersih = (teks) => wajib(!/\u2014|antaranews/i.test(teks), 'em dash atau rujukan Antara');

export function periksaJenis(d) {
  bersih(JSON.stringify(d));
  // kunci sumber adalah nama internal (E-38); 'biner' juga kata biasa
  const kunci = new RegExp(`(?<![\\w-])(${Object.keys(d.sumber).filter((k) => k !== 'biner').join('|')})(?![\\w-])`);
  (function jalan(x) {
    if (!x || typeof x !== 'object') return;
    if (typeof x.id === 'string' && typeof x.en === 'string') wajib(!kunci.test(x.id + ' ' + x.en), `kunci sumber di dalam teks: ${x.id}`);
    Object.values(x).forEach(jalan);
  })([d.cara_baca, d.golongan, d.keluarga]);
  for (const [k, s] of Object.entries(d.sumber)) wajib(/^https:\/\//.test(s.url) && s.judul && s.diperiksa, `sumber ${k}`);
  for (const f of d.keluarga) for (const j of f.jenis) {
    wajib(dua(j.nama) && dua(j.arti) && d.golongan[j.golongan], `${j.id}: nama, arti, atau golongan`);
    for (const a of [...(j.biaya || []), j.faktor_kapasitas, j.efisiensi_bolak_balik].filter(Boolean)) {
      // kosong boleh, asal beralasan atau berupa rentang tanpa nilai tengah
      if (a.nilai === null && a.rendah == null) { wajib(dua(a.alasan), `${j.id}: kosong tanpa alasan`); continue; }
      wajib((a.nilai === null ? Number.isFinite(a.tinggi) : Number.isFinite(a.nilai)) && a.satuan && a.tahun, `${j.id}: angka tanpa nilai, satuan, atau tahun`);
      wajib(a.sumber?.length && a.sumber.every((s) => d.sumber[s]), `${j.id}: angka tanpa sumber`);
      wajib(a.rendah == null || a.tinggi == null || a.rendah <= a.tinggi, `${j.id}: rentang terbalik`);
    }
  }
}

export function periksaMikro(d) {
  bersih(JSON.stringify(d));
  (function jalan(x, di) {
    if (!x || typeof x !== 'object') return;
    if ('url' in x) wajib(/^https:\/\//.test(x.url) && x.diperiksa, `${di}: sumber tanpa alamat atau tanggal`);
    if ('nilai' in x && x.nilai === null) wajib(dua(x.alasan), `${di}: kosong tanpa alasan`);
    if ('satuan' in x && x.nilai !== null) wajib(x.sumber && x.tahun, `${di}: angka tanpa sumber atau tahun`);
    for (const [k, v] of Object.entries(x)) jalan(v, `${di}.${k}`);
  })(d, 'mikro');
  wajib(d.biaya.status === 'EST', 'perkiraan biaya harus berlabel EST');
}

// di luar pembanding (tetap di tabel): rata-rata dunia, asumsi kalkulator (EST), tambahan biaya PLTU, dan penyimpanan di antara pembangkit
const setara = ({ j, b }) => !b.sumber.some((s) => s === 's-irena-2024' || s === 's-atap-hitung') && j.id !== 'cofiring' && j.id !== 'plta-pompa';

/** Modal yang bisa dibandingkan: satuan yang paling banyak jenisnya, satu baris per jenis per ukuran. */
export function barisBiaya(jenis) {
  const semua = jenis.flatMap((j) => (j.biaya || []).map((b) => ({ j, b })));
  const n = (s) => new Set(semua.filter((x) => x.b.satuan === s).map((x) => x.j.id)).size;
  const satuan = [...new Set(semua.map((x) => x.b.satuan))].sort((a, b) => n(b) - n(a))[0];
  // hanya angka berentang yang setara; angka yang sama persis dari satu lembar digabung jadi satu baris
  const gabung = new Map();
  for (const x of semua.filter((y) => y.b.satuan === satuan && y.b.rendah != null && y.b.tinggi != null && setara(y))) {
    const k = JSON.stringify([x.b.rendah, x.b.nilai, x.b.tinggi, x.b.tahun, x.b.sumber]);
    gabung.set(k, [...(gabung.get(k) ?? []), x]);
  }
  const baris = [...gabung.values()].map((g) => {
    const b = g[0].b, atas = b.nilai > b.tinggi;
    const sambung = (l, kata) => [...new Set(g.map((x) => x.j.nama[l]))].join(kata);
    const nama = { id: sambung('id', ' dan '), en: sambung('en', ' and ') };
    const ket = (l) => {
      // nilai tengah di atas batas atas lembar: batang diperpanjang, keanehannya ditulis di labelnya
      if (atas) return l === 'id' ? ` (batas atas lembar ${b.tinggi.toLocaleString('id-ID')})` : ` (sheet upper bound ${b.tinggi.toLocaleString('en-US')})`;
      const u = new Set(g.map((x) => x.b.ukuran?.[l] ?? ''));
      return u.size === 1 && b.ukuran ? ` (${b.ukuran[l]})` : '';
    };
    return { label: { id: nama.id + ket('id'), en: nama.en + ket('en') }, a: Math.min(b.rendah, b.nilai ?? b.rendah), b: Math.max(b.tinggi, b.nilai ?? b.tinggi), ...(b.nilai == null ? {} : { t: b.nilai }), nama, tahun: b.tahun, sumber: b.sumber };
  });
  // satu batang tidak membandingkan apa pun
  return { satuan, baris: /\/kW|\/kWp|\/kWh/.test(satuan ?? '') && baris.length > 1 ? baris : [] };
}

export function jawab(f, { satuan, baris }) {
  const n = f.jenis.length, isi = baris.filter((b) => b.t != null), nilai = isi.map((b) => b.t), min = Math.min(...nilai), maks = Math.max(...nilai);
  if (isi.length < 2) return { id: `${n} jenis; belum ada angka modal yang setara untuk membandingkannya.`, en: `${n} types; no like-for-like capital cost figures to compare them.` };
  const a = (v, l) => new Intl.NumberFormat(l).format(v);
  const nama = (v, l, kata) => [...new Set(isi.filter((b) => b.t === v).map((b) => b.nama[l]))].join(kata);
  if (min === maks) return { id: `${n} jenis; modal tengah yang berangka sama, ${a(min, 'id-ID')} ${satuan}.`, en: `${n} types; the central capital cost figures are the same, ${a(min, 'en-US')} ${satuan}.` };
  return {
    id: `${n} jenis; di antara angka Indonesia yang setara, modal tengah terendah ${nama(min, 'id', ' dan ')} (${a(min, 'id-ID')} ${satuan}) dan tertinggi ${nama(maks, 'id', ' dan ')} (${a(maks, 'id-ID')} ${satuan}).`,
    en: `${n} types; among like-for-like Indonesian figures, the lowest central capital cost is ${nama(min, 'en', ' and ')} (${a(min, 'en-US')} ${satuan}) and the highest ${nama(maks, 'en', ' and ')} (${a(maks, 'en-US')} ${satuan}).`,
  };
}

export function bangunJenis(d, tigaD) {
  periksaJenis(d);
  const semua = d.keluarga.flatMap((f) => f.jenis), lama = new Map(tigaD.keluarga.flatMap((f) => f.jenis).map((j) => [j.id, j]));
  return Object.fromEntries(d.keluarga.map((f) => {
    const sumber = {};
    const pakai = (ids) => { for (const s of ids || []) { const { cara_periksa, ...x } = d.sumber[s]; sumber[s] = x; } };
    const jenis = f.jenis.map(({ rujuk, lihat, sumber_teks, sumber_kelebihan, aturan, istilah, ...j }) => {
      // entri yang hanya menunjuk entri lain (lihat) mewarisi isinya
      const asal = semua.find((x) => x.id === lihat);
      for (const k of ['cara_kerja', 'bagian_utama', 'kelebihan', 'batas', 'cocok_untuk', 'biaya']) if (!j[k]?.length && !j[k]?.id && asal?.[k]) j[k] = asal[k];
      pakai([...(sumber_teks || []), ...(sumber_kelebihan || []), ...(j.biaya || []).flatMap((b) => b.sumber), ...(j.faktor_kapasitas?.sumber || []), ...(j.efisiensi_bolak_balik?.sumber || [])]);
      const t = lama.get(TIGA_D[j.id]);
      if (!t) return j;
      // jenis yang sudah punya model 3D: isian yang kosong diambil dari sana, bukan ditulis ulang
      j.tiga_d = t.id; j.matang = t.matang;
      j.cara_kerja ||= t.ringkas; j.cocok_untuk ||= t.cocok;
      if (!j.bagian_utama?.length) j.bagian_utama = t.bagian.map((b) => b.nama);
      if (!j.kelebihan?.length) j.kelebihan = t.unggul;
      if (!j.batas?.length) j.batas = t.kurang;
      j.angka_lain = t.angka.map((a) => ({ ...a, sumber: a.sumber.map((s) => {
        const x = tigaD.sumber[s];
        sumber[s] = { judul: x.judul.id ?? x.judul, url: x.url, diperiksa: x.diakses };
        return s;
      }) }));
      return j;
    });
    const biaya = barisBiaya(jenis);
    pakai(biaya.baris.flatMap((b) => b.sumber));
    const golongan = Object.fromEntries(jenis.map((j) => [j.golongan, d.golongan[j.golongan]]));
    return [f.id, { diperiksa: d.diperiksa, id: f.id, nama: f.nama, topik: f.topik, ...(f.catatan ? { catatan: f.catatan } : {}), jawab: jawab(f, biaya), cara: d.cara_baca, golongan, biaya: { satuan: biaya.satuan, baris: biaya.baris.map(({ nama, ...b }) => b) }, jenis, sumber }];
  }));
}

export function bangunMikro(d) {
  periksaMikro(d);
  const { sambungan, celah, ...o } = d;
  return JSON.parse(JSON.stringify(o, (k, v) => (k === 'sambungan' ? undefined : v)));
}

export function keluaran() {
  const o = {};
  for (const [id, isi] of Object.entries(bangunJenis(baca('data/energi/jenis_energi.json'), baca('public/data/jenis_pembangkit.json')))) o[`jenis_energi/${id}.json`] = isi;
  o['reaktor_mikro.json'] = bangunMikro(baca('data/energi/reaktor_mikro.json'));
  return o;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fs.mkdirSync(path.join(AKAR, 'public/data/jenis_energi'), { recursive: true });
  const o = keluaran();
  for (const [f, isi] of Object.entries(o)) fs.writeFileSync(path.join(AKAR, 'public/data', f), JSON.stringify(isi) + '\n');
  console.log(`jenis_energi: ${Object.keys(o).length} berkas`);
}
