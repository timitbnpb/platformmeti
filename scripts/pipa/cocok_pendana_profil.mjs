#!/usr/bin/env node
// G45-1001: profil pendana untuk pencocok (fitur 74), ALGORITMA §3. Membaca public/data/pendanaan.json (sumber publik), menulis
// public/data/pendana_profil.json. Tanpa jaringan, tanpa D1, tanpa jam: tanggal bangun = pendanaan.dibangun_pada.
// Pemetaan skema -> instrumen: hibah -> hibah; pinjaman lunak, obligasi hijau -> utang; blended, JETP -> campuran.
// Kredit karbon, insentif fiskal, dana riset TIDAK dipasangkan (bukan pendanaan proyek). Bidang tanpa data dibiarkan kosong.
// Tiket dan tahap bukan pernyataan pendana: keduanya hanya dari portofolio proyek yang teramati di sumber (asal_bidang = "teramati").
// Nama pendana memakai nama pada pendanaan.json (sudah baku per pemberi); namaPendanaBaku (public/rapor_nama.js) memuat /i18n.js peramban
// sehingga tidak bisa diimpor Node; kunci gabung = huruf-angka kecil.
//   node scripts/pipa/cocok_pendana_profil.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { pasang, bacaPelengkap } from './pelengkap.mjs';

const AKAR = fileURLToPath(new URL('../../', import.meta.url));
const TEK = ['surya', 'bayu', 'hidro', 'panas-bumi', 'bioenergi', 'biomassa-sampah', 'penyimpanan', 'hidrogen', 'nuklir']; // = cocok_rumus.js
const INSTRUMEN = { hibah: 'hibah', 'pinjaman lunak': 'utang', 'obligasi hijau': 'utang', blended: 'campuran', JETP: 'campuran' };
const TAHAP = { persiapan: 'rencana', 'pipa pengembangan': 'rencana', 'pengajuan registrasi': 'rencana', konstruksi: 'konstruksi', beroperasi: 'beroperasi' };
const URUT_BUKTI = ['via-pihak-ketiga', 'media', 'kata-pihak', 'cuplikan', 'kajian', 'resmi']; // rendah ke tinggi; baris turunan memakai yang terendah
const MIN_TIKET_N = 2; // satu titik bukan rentang
const kunci = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
const unik = (l) => [...new Set(l)].sort();
const bukti = (b) => URUT_BUKTI.indexOf(b);

function baris({ id, nama, jenisPendana, skema, proyek, teknologiPendana }) {
  const rows = proyek.filter((p) => p.jenis !== 'kredit karbon');
  const asal = [...skema, ...rows];
  const instrumen = unik([...skema, ...rows].map((x) => INSTRUMEN[x.jenis]).filter(Boolean));
  const teknologi = unik([...teknologiPendana, ...skema.flatMap((s) => s.sektor ?? [])].filter((t) => TEK.includes(t)));
  const nilai = rows.map((p) => p.nilai_usd).filter((v) => Number.isFinite(v) && v > 0);
  const tahap = unik(rows.map((p) => TAHAP[p.status]).filter(Boolean));
  const wilayah = skema.some((s) => s.iso2 === 'ID') ? ['nasional'] : [];
  const sumberUrl = asal.map((x) => x.sumber_url).filter(Boolean).sort()[0] ?? null;
  const tgl = asal.map((x) => x.tanggal_periksa).filter(Boolean).sort().at(-1) ?? null;
  const tingkat = asal.map((x) => x.tingkat_bukti).filter((b) => bukti(b) >= 0).sort((a, b) => bukti(a) - bukti(b))[0] ?? null;
  const tiket = nilai.length >= MIN_TIKET_N;
  return {
    id, nama, jenis_pendana: jenisPendana, instrumen, teknologi, wilayah,
    tiket_min_usd: tiket ? Math.min(...nilai) : null, tiket_maks_usd: tiket ? Math.max(...nilai) : null, tahap,
    asal_bidang: { instrumen: 'skema-atau-proyek', teknologi: 'skema-atau-proyek', wilayah: wilayah.length ? 'skema' : null, tiket: tiket ? 'teramati' : null, tahap: tahap.length ? 'teramati' : null },
    jumlah_skema: skema.length, jumlah_proyek: rows.length,
    sumber_url: sumberUrl, tanggal_periksa: tgl, tingkat_bukti: tingkat,
  };
}

export function bangun(pendanaan) {
  const entri = pendanaan.pendanaan ?? [];
  const proyekById = new Map(entri.filter((e) => e.jenis_entri === 'proyek').map((e) => [e.id, e]));
  const skemaOk = entri.filter((e) => e.jenis_entri === 'skema' && INSTRUMEN[e.jenis]);
  const dikeluarkan = entri.filter((e) => e.jenis_entri === 'skema' && !INSTRUMEN[e.jenis]).length;
  const pakai = new Set();
  const semua = [];
  for (const p of pendanaan.pendana ?? []) {
    const sk = skemaOk.filter((s) => kunci(s.pemberi) === kunci(p.nama) || (s.jenis === 'JETP' && p.jenis_pendana === 'JETP'));
    sk.forEach((s) => pakai.add(s.id));
    semua.push(baris({ id: p.id, nama: p.nama, jenisPendana: p.jenis_pendana, skema: sk, proyek: (p.proyek_ids ?? []).map((i) => proyekById.get(i)).filter(Boolean), teknologiPendana: p.teknologi ?? [] }));
  }
  const sisa = new Map();
  for (const s of skemaOk.filter((x) => !pakai.has(x.id))) (sisa.get(kunci(s.pemberi)) ?? sisa.set(kunci(s.pemberi), []).get(kunci(s.pemberi))).push(s);
  for (const [k, sk] of [...sisa].sort(([a], [b]) => a.localeCompare(b))) semua.push(baris({ id: 'ps_' + k.slice(0, 40), nama: sk[0].pemberi, jenisPendana: 'skema publik', skema: sk, proyek: [], teknologiPendana: [] }));
  let tanpaTek = 0, tanpaSumber = 0;
  const hasil = [];
  for (const b of semua) {
    if (!b.sumber_url || !b.tanggal_periksa || !b.tingkat_bukti) { tanpaSumber++; continue; } // KP D5
    if (!b.teknologi.length) { tanpaTek++; continue; } // tanpa teknologi tidak akan pernah lolos gerbang keras
    hasil.push(b);
  }
  hasil.sort((a, b) => a.nama.localeCompare(b.nama) || a.id.localeCompare(b.id));
  for (const p of bacaPelengkap('pendana_profil.json')) pasang({ baris: hasil }, p);
  return {
    lapis: 'publik', dibangun_pada: pendanaan.dibangun_pada, tingkat_bukti: 'turunan',
    label: 'Kecocokan data, bukan rekomendasi atau jaminan pendanaan',
    kurs: pendanaan.kurs ? { usd_idr: pendanaan.kurs.usd_idr, tanggal: pendanaan.kurs.tanggal } : null,
    meta: {
      jumlah: hasil.length, tanpa_teknologi: tanpaTek, tanpa_sumber: tanpaSumber, skema_dikeluarkan: dikeluarkan, sumber: ['pendanaan.json'],
      pemetaan_instrumen: INSTRUMEN, dikeluarkan_jenis: ['kredit karbon', 'insentif fiskal', 'dana riset'],
      celah: [
        'Pendana publik tidak menyatakan tiket atau tahap pilihan; tiket (rentang nilai proyek terdanai, minimal 2 proyek) dan tahap hanya dari portofolio yang teramati, bukan kebijakan pendana.',
        'Wilayah hanya "nasional" untuk skema lembaga Indonesia; tanpa skema ia kosong, bukan semua provinsi.',
        'Tenggat tidak ada di sumber, jadi tidak diisi.',
        'Pendana tanpa teknologi terpetakan tidak ditampilkan.',
      ],
    },
    baris: hasil,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const d = bangun(JSON.parse(fs.readFileSync(AKAR + 'public/data/pendanaan.json', 'utf8')));
  fs.writeFileSync(AKAR + 'public/data/pendana_profil.json', JSON.stringify(d) + '\n');
  console.log('profil', d.meta.jumlah, 'tanpa_teknologi', d.meta.tanpa_teknologi, 'tanpa_sumber', d.meta.tanpa_sumber);
}
