#!/usr/bin/env node
// Orang ganda di potret publik (baris o_ dari panen orang dan pm_ dari panen pengurus): digabung bila nama DAN organisasi_id sama persis.
// Nama sama tanpa organisasi sama = antrean tinjau, tidak digabung. Id lama dialihkan lewat public/data/orang_alias.json
// dan orang.baris[].id_lama. Rujukan id lama di berkas lain ikut diganti. Dijalankan sesudah salin_potret; aman diulang.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const kunci = (s) => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const kosong = (v) => v == null || v === '' || (Array.isArray(v) && !v.length);
const satukan = (a = [], b = [], id) => { const m = new Map(); for (const x of [...a, ...b]) { const k = id(x), l = m.get(k); if (!l) m.set(k, x); else m.set(k, { ...x, ...l, ...(l.kini != null || x.kini != null ? { kini: !!(l.kini || x.kini) } : {}) }); } return [...m.values()]; };

function lebur(a, b) {
  const r = { ...a };
  for (const [k, v] of Object.entries(b)) if (k !== 'id' && kosong(r[k])) r[k] = v;
  if (a.jabatan || b.jabatan) r.jabatan = satukan(a.jabatan, b.jabatan, (j) => kunci(j.organisasi_id || j.organisasi) + '|' + kunci(j.jabatan));
  if (a.tautan || b.tautan) r.tautan = satukan(a.tautan, b.tautan, (t) => t.url);
  r.id_lama = [...new Set([...(a.id_lama || []), b.id, ...(b.id_lama || [])])];
  return r;
}

// Orang yang sama dengan lembaga berbeda (diperiksa manual): id lama -> id yang dipertahankan, plus isian yang ikut pindah.
export const ALIAS_TANGAN = {
  ot_9e37031178: { ke: 'o_9e37031178', ringkasan: 'Tri Mumpuni adalah pelopor listrik mikrohidro untuk desa terpencil melalui IBEKA (Institut Bisnis dan Ekonomi Kerakyatan) dan Anggota Dewan Pengawas Masyarakat Energi Terbarukan Indonesia (METI).',
    jabatan: { organisasi_id: 'l_1192cb8a15', organisasi: 'IBEKA (Institut Bisnis dan Ekonomi Kerakyatan)', jabatan: 'Pelopor listrik mikrohidro desa', mulai: null, selesai: null, kini: true, sumber_url: 'https://id.wikipedia.org/wiki/Tri_Mumpuni' } },
  o_1337a59b6a: { ke: 'o_09aeb8c2b0' },   // Eddy Soeparno, anggota Komisi XII
  o_23cacd97b6: { ke: 'o_efc857baa5' },   // Milton Pakpahan, METI dan AESI
  o_3995467299: { ke: 'o_3e7bac3640' },   // Kusetiadi Raharjo
  pm_23c2115b: { ke: 'o_ed365de05f' },    // Daniel K. F. Tampubolon, PLN dan METI
};

/** {baris, alias: {id_lama: id}, antrean}. Yang dipertahankan: id berawalan o_, lalu urutan asal. */
export function gabungGanda(baris) {
  const per = new Map();
  for (const o of baris) (per.get(kunci(o.nama)) || per.set(kunci(o.nama), []).get(kunci(o.nama))).push(o);
  const alias = {}, antrean = [], hasil = new Map(), buang = new Set();
  const perId = new Map(baris.map((o) => [o.id, o]));
  for (const [lama, t] of Object.entries(ALIAS_TANGAN)) {
    const a = perId.get(t.ke), b = perId.get(lama);
    if (!a || !b) continue;
    const r = lebur(a, b);
    if (t.ringkasan) { r.ringkasan = t.ringkasan; delete r.ringkasan_otomatis; }
    if (t.jabatan) r.jabatan = [...(r.jabatan || []), t.jabatan];
    alias[lama] = a.id; buang.add(lama); hasil.set(a.id, r);
    const grup = per.get(kunci(b.nama)); grup.splice(grup.indexOf(b), 1); const g2 = per.get(kunci(a.nama)); g2.splice(g2.indexOf(a), 1, r);
  }
  for (const grup of per.values()) {
    if (grup.length < 2) continue;
    const utama = [];
    for (const o of grup.toSorted((a, b) => b.id.startsWith('o_') - a.id.startsWith('o_'))) {
      const i = utama.findIndex((u) => u.organisasi_id && u.organisasi_id === o.organisasi_id);
      if (i < 0) { utama.push(o); continue; }
      alias[o.id] = utama[i].id; for (const x of o.id_lama || []) alias[x] = utama[i].id;
      utama[i] = lebur(utama[i], o); buang.add(o.id); hasil.set(utama[i].id, utama[i]);
    }
    if (utama.length > 1) antrean.push({ nama: utama[0].nama, id: utama.map((u) => u.id), alasan: 'nama sama, organisasi berbeda atau kosong' });
  }
  return { baris: baris.filter((o) => !buang.has(o.id)).map((o) => hasil.get(o.id) || o), alias, antrean };
}

/** Ganti id lama di seluruh pohon (nilai dan kunci); larik yang jadi berisi id sama dirapikan. */
export function alihkan(x, alias) {
  if (typeof x === 'string') return Object.hasOwn(alias, x) ? alias[x] : x;
  if (Array.isArray(x)) {
    const lihat = new Set();
    return x.map((v) => [v, alihkan(v, alias)]).filter(([asal, v]) => {
      const id = typeof v === 'string' ? v : v?.orang_id ?? v?.id, dulu = typeof asal === 'string' ? asal : asal?.orang_id ?? asal?.id;
      if (!Object.hasOwn(alias, dulu) && !Object.values(alias).includes(id)) return true;
      if (lihat.has(id)) return false;
      lihat.add(id); return true;
    }).map(([, v]) => v);
  }
  if (!x || typeof x !== 'object') return x;
  const o = {};
  for (const [k, v] of Object.entries(x)) { const b = Object.hasOwn(alias, k) ? alias[k] : k; if (b === k || !(b in x)) o[b] = k === 'id_lama' ? v : alihkan(v, alias); }
  return o;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const D = new URL('../../public/data/', import.meta.url);
  const baca = (f) => JSON.parse(fs.readFileSync(new URL(f, D), 'utf8'));
  const tulis = (f, o, rapi) => fs.writeFileSync(new URL(f, D), JSON.stringify(o, null, rapi) + (rapi ? '\n' : ''));
  const d = baca('orang.json'), g = gabungGanda(d.baris);
  let lama = {}; try { lama = baca('orang_alias.json').alias; } catch { /* pertama kali */ }
  const alias = { ...lama, ...g.alias };
  for (const id in alias) while (Object.hasOwn(alias, alias[id])) alias[id] = alias[alias[id]];   // yang dulu menunjuk id yang kini ikut digabung
  tulis('orang.json', { ...d, jumlah: g.baris.length, baris: g.baris });
  tulis('orang_alias.json', { lapis: 'publik', dibangun_pada: d.dibangun_pada, alias, antrean: g.antrean });
  for (const f of ['organisasi.json', 'wilayah.json', 'foto_orang.json', 'pengurus-meti.json']) {
    const teks = fs.readFileSync(new URL(f, D), 'utf8');
    if (Object.keys(alias).some((id) => teks.includes(`"${id}"`))) tulis(f, alihkan(JSON.parse(teks), alias), /^\{\s*\n/.test(teks) ? 1 : 0);
  }
  console.log(`orang_gabung: ${g.baris.length} orang, ${Object.keys(g.alias).length} digabung, ${g.antrean.length} antrean`);
}
