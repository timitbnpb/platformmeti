#!/usr/bin/env node
// G45-502: peringatan proyek macet (fitur 71), ALGORITMA §2. Membaca public/data/{proyek_terpadu,proyek,proyek_peristiwa,risiko_proyek}.json (status dan daftar dari proyek_terpadu, E-37; rincian dari proyek.json; dan
// proyek_ajuan_status.json bila ada), menulis public/data/proyek_macet.json. Rumus hanya di public/inti/macet_rumus.js.
// TIDAK membaca D1: ajuan status proyek yang disetujui masuk lewat potret `proyek_ajuan_status.json` ({ baris: [{ proyek_id, tanggal }] }) bila
// kelak dibangun dari kurasi_baca.mjs; tanpa berkas itu komponen bukti memakai sumber dan peristiwa saja (tercatat di meta.celah).
// Deterministik: tanggal bangun = proyek_terpadu.json.dibangun_pada; `naik` terhadap potret sebelumnya (berkas keluaran lama), dan tidak berubah
// bila dijalankan ulang pada tanggal bangun yang sama. Hasil adalah Hipotesis: "diduga macet", bukan tuduhan.
//   node scripts/pipa/proyek_macet.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { hitungMacet, naikKelas, BOBOT_MACET, BATAS_KELAS } from '../../public/inti/macet_rumus.js';
import { barisRinci } from '../../public/inti/agregat_proyek.js';

const AKAR = fileURLToPath(new URL('../../', import.meta.url));
const bacaOpsional = (rel) => { try { return JSON.parse(fs.readFileSync(AKAR + 'public/data/' + rel, 'utf8')); } catch { return null; } };
const bacaWajib = (rel) => { const d = bacaOpsional(rel); if (!d) throw new Error('berkas masukan tidak terbaca: ' + rel); return d; };
const TANGGAL = /^\d{4}-\d{2}-\d{2}/;

/** Larik tanggal bukti per proyek dari sumber, peristiwa, dan ajuan disetujui. */
function indeksBukti(proyek, peristiwa, ajuan) {
  const m = new Map();
  const tambah = (id, t) => { if (id && typeof t === 'string' && TANGGAL.test(t)) (m.get(id) ?? m.set(id, []).get(id)).push(t.slice(0, 10)); };
  for (const p of proyek) for (const s of p.sumber ?? []) tambah(p.id, s.tanggal);
  for (const e of peristiwa) tambah(e.proyek_id, e.tanggal);
  for (const a of ajuan) tambah(a.proyek_id, a.tanggal);
  return m;
}

export function bangun({ proyek: rinci, terpadu = null, peristiwa, risiko, ajuan = [], sebelumnya: potretLama = null }) {
  const proyek = terpadu ? { dibangun_pada: terpadu.dibangun_pada, baris: barisRinci(terpadu, rinci) } : rinci;
  // potret dari daftar lain bukan pembanding: `naik` akan palsu karena sumbernya berganti, bukan proyeknya
  const sebelumnya = terpadu && !potretLama?.meta?.sumber?.includes('proyek_terpadu.json') ? null : potretLama;
  const T = proyek.dibangun_pada;
  const bukti = indeksBukti(proyek.baris, peristiwa.baris, ajuan);
  const skorRisiko = new Map(risiko.baris.filter((r) => Number.isFinite(r.skor)).map((r) => [r.id, r.skor]));
  const lama = new Map((sebelumnya?.baris ?? []).map((r) => [r.id, r]));
  const samaTanggal = sebelumnya?.dibangun_pada === T;
  const baris = [];
  let diluar = 0, tak = 0;
  for (const p of proyek.baris) {
    const status = p.status?.[0]?.nilai;
    if (status !== 'rencana' && status !== 'konstruksi') { diluar++; continue; }
    const tgl = (bukti.get(p.id) ?? []).toSorted();
    const h = hitungMacet({ status, cod_target: p.cod_target ?? [], tanggal_bukti: tgl, risiko: skorRisiko.get(p.id) ?? null }, T);
    if (!h.dinilai) { tak++; continue; }
    const l = lama.get(p.id);
    const sebelum = samaTanggal ? l?.kelas_sebelumnya ?? null : l?.kelas ?? null;
    baris.push({
      id: p.id, nama: p.nama, teknologi: p.teknologi, provinsi: p.lokasi?.provinsi ?? null, status, skor: h.skor, kelas: h.kelas, komponen: h.komponen,
      bukti_terakhir: tgl.at(-1) ?? null, cod_target: [...new Set((p.cod_target ?? []).map((c) => c.nilai))].sort(),
      kelas_sebelumnya: sebelum, naik: naikKelas(h.kelas, sebelum), status_skor: 'Hipotesis', ...(p.profil === false && { profil: false }),
    });
  }
  baris.sort((a, b) => b.skor - a.skor || a.id.localeCompare(b.id));
  const per = (k) => baris.filter((r) => r.kelas === k).length;
  return {
    lapis: 'publik', dibangun_pada: T, tingkat_bukti: 'turunan',
    meta: {
      jumlah: baris.length, tak_dinilai: tak, di_luar_cakupan: diluar, naik: baris.filter((r) => r.naik).length,
      kelas: { normal: per('normal'), waspada: per('waspada'), tinggi: per('tinggi'), kritis: per('kritis') },
      bobot: BOBOT_MACET, ambang: BATAS_KELAS, status_bobot: 'Hipotesis',
      metode: 'Skor 0 sampai 1 = rata-rata berbobot komponen yang punya data (terlambat dari target COD, lama tanpa kabar, target bergeser antar sumber, tahap tertinggal, risiko tapak); komponen tanpa data dikeluarkan; dinilai bila minimal dua komponen dan salah satunya COD atau kabar. Bobot dan ambang kelas Hipotesis: skor menandai proyek yang diduga macet agar ditinjau, bukan menyatakan proyek gagal.',
      sumber: (terpadu ? ['proyek_terpadu.json'] : []).concat('proyek.json', 'proyek_peristiwa.json', 'risiko_proyek.json').concat(ajuan.length ? ['proyek_ajuan_status.json'] : []),
      celah: ['Tanggal bukti terakhir memakai tanggal periksa sumber, tanggal peristiwa berita (semua perlu tinjau), dan ajuan status disetujui bila ada; tanggal periksa sumber bukan bukti kemajuan proyek, jadi komponen "kabar" cenderung rendah sampai kurator menambah bukti.', ajuan.length ? null : 'Ajuan status proyek yang disetujui belum masuk potret (proyek_ajuan_status.json belum ada).'].filter(Boolean),
    },
    baris,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const d = bangun({ proyek: bacaWajib('proyek.json'), terpadu: bacaWajib('proyek_terpadu.json'), peristiwa: bacaWajib('proyek_peristiwa.json'), risiko: bacaWajib('risiko_proyek.json'), ajuan: bacaOpsional('proyek_ajuan_status.json')?.baris ?? [], sebelumnya: bacaOpsional('proyek_macet.json') });
  fs.writeFileSync(AKAR + 'public/data/proyek_macet.json', JSON.stringify(d) + '\n');
  console.log(JSON.stringify(d.meta.kelas), 'dinilai', d.meta.jumlah, 'tak_dinilai', d.meta.tak_dinilai, 'naik', d.meta.naik);
}
