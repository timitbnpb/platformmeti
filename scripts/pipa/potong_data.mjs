#!/usr/bin/env node
// Potongan data untuk layar: berkas besar tidak lagi diunduh utuh. Murni dan deterministik (masukan sama = keluaran sama byte demi byte).
//   public/data/hukum/katalog.json      -> hukum_indeks.json (kolom yang dibaca tab Pustaka hukum; relasi hanya "mengubah" antar naskah katalog, untuk tab Banding)
//   public/data/istilah.json            -> istilah/indeks.json (nama, alias, kategori) + istilah/p-<n>.json (arti, sumber, terkait; PER butir per potongan)
//   public/data/organisasi.json         -> organisasi_nama.json ([id, nama, ...nama lain dan singkatan]) untuk layar yang hanya butuh nama dan tautan
//   public/data/organisasi.json         -> organisasi_ringkas.json (id, nama, nama lain, singkatan, logo, kategori, kepakaran, peran rantai, negara) untuk sel organisasi di halaman topik dan tab ringkasan modul energi
//   public/data/kembaran/objek-inti.json  -> kembaran/inti/dasar.json (op, sis, prov, pb, gi) + kembaran/inti/jl.json
//   public/data/kembaran/objek-fakta.json -> kembaran/fakta/<ember>.json (lihat emberFakta)
// Berkas utuh tetap sumber kebenaran pipa dan uji; potongan adalah turunannya. tests/potong-data.test.mjs menagih keduanya sama.
// Pakai: node scripts/pipa/potong_data.mjs   (dipanggil juga di akhir istilah.mjs dan graf_jaringan.mjs)
import fs from 'node:fs';
import path from 'node:path';

const DATA = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../public/data');
export const PER = 48; // dua halaman kamus (24 kartu) per potongan
export const DIR = ['istilah', 'kembaran/inti', 'kembaran/fakta'];
const PECAH = new Set(['gi', 'jl', 'rs']); // jenis besar dipecah per karakter terakhir id (id OSM numerik: sepuluh ember rata)

/** Nama ember fakta sebuah objek. HARUS sama dengan emberFakta di public/jr_kj.js. */
export const emberFakta = (id) => { const j = id.split('_')[0]; return PECAH.has(j) ? j + '-' + id.at(-1).toLowerCase() : j; };

export function potongIstilah(d) {
  const { istilah, ...kepala } = d, o = {};
  o['istilah/indeks.json'] = {
    ...kepala, per: PER, n_topik: new Set(istilah.flatMap((x) => x.sumber.filter((s) => s.jenis === 'topik').map((s) => s.ref))).size,
    istilah: istilah.map(({ id, nama, panjang, alias, kat, resmi, tahap }) => ({ id, nama, ...(panjang ? { panjang } : {}), alias, kat, ...(resmi ? { resmi } : {}), ...(tahap ? { tahap } : {}) })),
  };
  for (let i = 0; i < istilah.length; i += PER) o[`istilah/p-${i / PER}.json`] = istilah.slice(i, i + PER).map(({ arti, sumber, terkait }) => ({ arti, sumber, terkait }));
  return o;
}

const KOLOM_HUKUM = ['id', 'singkatan', 'nomor', 'tahun', 'judul', 'status', 'tgl_tetap', 'halaman', 'halaman_ocr'];
export function potongHukum(k) {
  const ada = new Set(k.dok.map((d) => d.id));
  return { 'hukum_indeks.json': {
    dok: k.dok.map((d) => Object.fromEntries(KOLOM_HUKUM.map((x) => [x, d[x]]))),
    ubah: k.relasi.filter((r) => r.jenis === 'mengubah' && ada.has(r.dari) && ada.has(r.ke)).map((r) => [r.dari, r.ke]),
  } };
}

export const potongNama = (d) => ({ 'organisasi_nama.json': { baris: d.baris.map((o) => [o.id, o.nama, ...(o.nama_lain || []), ...(o.singkatan ? [o.singkatan] : [])]) } });

// Hanya bidang yang dibaca layar: logo (logoHtml), label kategori dan nama lain (topik_wujud). Bidang kosong tidak ditulis.
export const potongRingkas = (d) => ({ 'organisasi_ringkas.json': { ...(d.dibangun_pada ? { dibangun_pada: d.dibangun_pada } : {}), baris: d.baris.map(({ id, nama, nama_lain, singkatan, logo, kategori, kepakaran, peran_rantai, internasional }) => ({ id, nama, ...(nama_lain?.length ? { nama_lain } : {}), ...(singkatan ? { singkatan } : {}), ...(logo ? { logo } : {}), ...(kategori?.label ? { kategori: { ...(kategori.kode ? { kode: kategori.kode } : {}), label: kategori.label } } : {}),
  ...(kepakaran?.length ? { kepakaran } : {}), ...(peran_rantai?.length ? { peran_rantai } : {}), ...(internasional?.negara ? { internasional: { negara: internasional.negara } } : {}) })) } });

export function potongKembaran(inti, f) {
  const { jl, ...dasar } = inti, o = { 'kembaran/inti/dasar.json': dasar, 'kembaran/inti/jl.json': { jl } };
  for (const [kunci, peta] of [['fakta', f.fakta], ['pb_rinci', f.pb_rinci || {}]]) for (const id of Object.keys(peta).sort()) {
    const b = (o[`kembaran/fakta/${emberFakta(id)}.json`] ??= { fakta: {} });
    (b[kunci] ??= {})[id] = peta[id];
  }
  return o;
}

/** Semua potongan: { jalur relatif public/data: teks JSON }. Sumber yang belum dibangun dilewati. */
export function bangun() {
  const baca = (f) => (fs.existsSync(path.join(DATA, f)) ? JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf-8')) : null);
  const hk = baca('hukum/katalog.json'), ist = baca('istilah.json'), org = baca('organisasi.json'), inti = baca('kembaran/objek-inti.json'), fakta = baca('kembaran/objek-fakta.json');
  const o = { ...(hk ? potongHukum(hk) : {}), ...(ist ? potongIstilah(ist) : {}), ...(org ? { ...potongNama(org), ...potongRingkas(org) } : {}), ...(inti && fakta ? potongKembaran(inti, fakta) : {}) };
  return Object.fromEntries(Object.keys(o).sort().map((k) => [k, JSON.stringify(o[k]) + '\n']));
}

export function tulis() {
  const o = bangun();
  for (const d of DIR) if (Object.keys(o).some((k) => k.startsWith(d + '/'))) fs.rmSync(path.join(DATA, d), { recursive: true, force: true }); // potongan basi tidak tertinggal
  for (const [k, v] of Object.entries(o)) { fs.mkdirSync(path.dirname(path.join(DATA, k)), { recursive: true }); fs.writeFileSync(path.join(DATA, k), v); }
  return o;
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const o = tulis(), n = Object.values(o).map((v) => Buffer.byteLength(v));
  console.log(`potong_data: ${n.length} berkas, terbesar ${Math.max(0, ...n)} B, jumlah ${n.reduce((a, b) => a + b, 0)} B`);
}
