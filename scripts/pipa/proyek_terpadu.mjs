// Pelacak proyek terpadu (B1): satu baris per proyek unik dari proyek.json + RUPTL + GEM + peristiwa berita.
// Turunan murni: tidak menyunting proyek.json. Keluaran public/data/proyek_terpadu.json.
// Aturan status (sumber paling baru menang, urutan tetap): berita terbit >= rilis GEM > GEM > RUPTL/proyek.json.
// COD: rencana = RUPTL (skenario RE Base) bila ada, kalau tidak target di proyek.json; terbaru = tahun operasi GEM/proyek.json.
// Keterlambatan (tahun): aktual - rencana bila sudah beroperasi; perkiraan GEM - rencana bila belum; tanpa keduanya, tahun data - rencana bila rencana sudah lewat.
// Dedup baris tambahan (RUPTL tanpa tautan, GEM dicatat/ragu) terhadap baris dasar: skor nama+teknologi+kapasitas+provinsi.
//   skor >= AMBANG_GABUNG digabung; AMBANG_RAGU <= skor < AMBANG_GABUNG TIDAK digabung dan masuk antrean tinjau.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { kodeProvinsi } from './_panen_umum.mjs';
import { LISENSI_GEM } from '../../public/data_unduh.js';
import { barisRinci } from '../../public/inti/agregat_proyek.js';
import { mwProyek, proyekProvinsi } from './potret_wilayah.mjs';
import { pasang, bacaPelengkap } from './pelengkap.mjs';
import { bacaKoreksi, terapkanProyek, terapkanTerpadu } from './proyek_koreksi.mjs';

export const AMBANG_GABUNG = 0.85;
export const AMBANG_RAGU = 0.6;
const MW_SATUAN = new Set(['MW', 'MWp']);
export const STATUS = ['rencana', 'izin', 'konstruksi', 'beroperasi', 'ditunda', 'dibatalkan', 'tidak-diketahui'];
const GEM_TEK = { solar: 'surya', wind: 'bayu', hydropower: 'hidro', geothermal: 'panas-bumi', bioenergy: 'bioenergi' };
const GEM_STATUS = { operating: 'beroperasi', construction: 'konstruksi', 'pre-construction': 'izin', announced: 'rencana', shelved: 'ditunda', cancelled: 'dibatalkan', retired: 'dibatalkan', mothballed: 'ditunda' };
const PERISTIWA_STATUS = { groundbreaking: 'konstruksi', konstruksi: 'konstruksi', cod: 'beroperasi', beroperasi: 'beroperasi', peresmian: 'beroperasi', pembatalan: 'dibatalkan', dibatalkan: 'dibatalkan' };
const GENERIK = /^(sh-pln|pln|ipp|-|tidak diketahui)$/i;
const LAZIM = new Set(['plta', 'pltp', 'plts', 'pltb', 'pltbm', 'pltmh', 'pltsa', 'pltbg', 'pltu', 'bess', 'pltn', 'power', 'plant', 'station', 'project', 'geothermal', 'hydropower', 'solar', 'wind', 'farm', 'pembangkit', 'listrik', 'tenaga', 'panas', 'bumi', 'air', 'surya', 'bayu', 'ftp2', 'ftp1', 'unit', 'tahap', 'phase', 'pt', 'ii', 'iii', 'i', 'terapung', 'floating', 'ebt', 'mw']);

export const tokenNama = (n) => String(n || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter((x) => x && !LAZIM.has(x));
/* Nama mentah berbahasa Inggris (GEM, Wikipedia) dibakukan sekali di sini: "Kayan 5 hydroelectric plant" -> "PLTA Kayan 5".
   Nama sumber disimpan di nama_sumber supaya tetap bisa dicari dan pencocokan pada bangun ulang membaca masukan yang sama. */
const AWALAN = { surya: 'PLTS', bayu: 'PLTB', hidro: 'PLTA', 'panas-bumi': 'PLTP', bioenergi: 'PLTBm', penyimpanan: 'PLTA Pompa' };
const INGGRIS = /\b(hydro|hydroelectric|hydropower|geothermal|solar|wind|power (plant|station)|dam)\b/i;
const JENIS = /\b(pumped storage hydro|hydroelectric power (plant|station)|hydroelectric plant|hydropower project|geothermal power (plant|station)|wind farm|floating solar( pv)?( farm| power plant)?|solar (power project|project|farm|plant|base)|power plant|hydro|geothermal|dam)\b/gi;
const PADANAN = [[/\bWest Java\b/g, 'Jawa Barat'], [/\bCentral Java\b/g, 'Jawa Tengah'], [/\bEast Java\b/g, 'Jawa Timur'], [/\bJava Island\b/g, 'Pulau Jawa'], [/\bJava MEMR\b/g, 'Jawa (ESDM)'],
  [/\bEast Kalimantan\b/g, 'Kalimantan Timur'], [/\bWest Kalimantan\b/g, 'Kalimantan Barat'], [/\bSouth Sulawesi\b/g, 'Sulawesi Selatan'], [/\bEast Nusa Tenggara\b/g, 'Nusa Tenggara Timur'], [/\bWest Nusa Tenggara\b/g, 'Nusa Tenggara Barat'],
  [/\bEast Bali\b/g, 'Bali Timur'], [/\bEast Lombok\b/g, 'Lombok Timur'], [/\bEast Belitung\b/g, 'Belitung Timur'], [/\bSula Islands\b/g, 'Kepulauan Sula'], [/\bCitlim Island\b/g, 'Pulau Citlim'], [/\bTembesi Reservoir\b/g, 'Waduk Tembesi'],
  [/\bMorowali Industrial Park\b/g, 'Kawasan Industri Morowali'], [/\bMount Sibayak\b/g, 'Gunung Sibayak'], [/\bCommander in Chief Sudirman\b/g, 'Panglima Besar Sudirman'], [/\b(Poso) Extension Stage (\d)/g, '$1 perluasan tahap $2'],
  [/\bSmall Scale\b/g, 'skala kecil'], [/\bKab(upaten)? (?=Lebak|Serang|Semarang)/g, ''], [/ Regency\b/g, ''], [/ \(Indonesia\)/g, ''], [/\bSumba Solar Gigafarm\b/g, 'Sumba (gigafarm)'], [/^Test (?=I+ hydro)/, 'Tes ']];
export function namaIndonesia(nama, tek) {
  const awalan = AWALAN[tek];
  if (!awalan || !(INGGRIS.test(nama) || /\bGigafarm\b/.test(nama))) return nama;
  if (/^Riau Solar and Storage Power Plant$/.test(nama)) return 'PLTS dan baterai Riau';
  // GEM mencatat dua ladang 60 MW bernama sama dalam dua bahasa; keduanya dipertahankan dan dibedakan
  if (nama === 'Jawa Barat wind farm') return 'PLTB Jawa Barat 2';
  let n = PADANAN.reduce((s, [a, b]) => s.replace(a, b), nama);
  const terapung = /\bfloating\b/i.test(n);
  n = n.replace(JENIS, ' ').replace(/\s+/g, ' ').trim();
  if (/^PLT/.test(n)) return n;
  return `${awalan}${terapung ? ' Terapung' : ''} ${n}`;
}

const jaccard = (a, b) => { const A = new Set(a), B = new Set(b); if (!A.size || !B.size) return 0; let i = 0; for (const x of A) if (B.has(x)) i++; return i / (A.size + B.size - i); };
const jarakKm = (a, b) => Math.hypot((a.lng - b.lng) * 111.3 * Math.cos((a.lat * Math.PI) / 180), (a.lat - b.lat) * 111.3);

/** Skor 0..1 kemiripan dua baris: teknologi wajib sama (tanpa itu 0); nama 0.5, kapasitas 0.2, provinsi 0.2, jarak titik 0.1. */
export function skor(a, b) {
  if (!a.tek || a.tek !== b.tek) return 0;
  const nama = jaccard(tokenNama(a.nama), tokenNama(b.nama));
  const kap = a.mw && b.mw ? Math.max(0, 1 - Math.abs(a.mw - b.mw) / Math.max(a.mw, b.mw) / 0.25) : 0.3;
  const prov = a.prov && b.prov ? (a.prov === b.prov ? 1 : 0) : 0.4;
  const dekat = a.lat != null && b.lat != null && a.presisi !== 'provinsi' && b.presisi !== 'provinsi' ? (jarakKm({ lat: a.lat, lng: a.lng }, { lat: b.lat, lng: b.lng }) < 25 ? 1 : 0) : 0.3;
  return Math.round((0.5 * nama + 0.2 * kap + 0.2 * prov + 0.1 * dekat) * 100) / 100;
}

const mwDari = (kap) => { const k = (kap || []).find((x) => Number.isFinite(x.nilai) && MW_SATUAN.has(x.satuan)); return k ? k.nilai : null; };
const minTahun = (a) => { const v = (a || []).map((c) => (typeof c === 'number' ? c : c && c.nilai)).filter(Number.isFinite); return v.length ? Math.min(...v) : null; };
const normNama = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

/** Selisih tahun COD: {tahun, jenis} atau null. jenis: aktual | perkiraan | lewat. */
export function keterlambatan(r, tahunData) {
  if (!r.cod_rencana || r.status === 'dibatalkan') return null;
  if (r.status === 'beroperasi') return r.cod_terbaru ? { tahun: r.cod_terbaru - r.cod_rencana, jenis: 'aktual' } : null;
  if (r.cod_terbaru) return { tahun: r.cod_terbaru - r.cod_rencana, jenis: 'perkiraan' };
  return r.cod_rencana < tahunData ? { tahun: tahunData - r.cod_rencana, jenis: 'lewat' } : { tahun: 0, jenis: 'lewat' };
}

/** Jenis pemilik dari organisasi tertaut: grup PLN -> pln; swasta, asing, atau BUMN lain -> ipp; captive dan lembaga lain dibiarkan kosong. */
export function jenisDariPemilik(o, alias = {}) {
  if (!o) return null;
  if ((alias.grup_pln || []).includes(o.id)) return 'pln';
  return !alias.bukan_ipp?.[o.id] && ['swasta', 'internasional', 'bumn'].includes(o.kategori?.kode) ? 'ipp' : null;
}

function indeksOrganisasi(org, alias = {}) {
  const m = new Map();
  for (const o of org.baris || []) for (const n of [o.nama, o.singkatan, ...(o.nama_lain || [])]) { const k = normNama(n); if (k.length > 3 && !m.has(k)) m.set(k, o); }
  const per = new Map((org.baris || []).map((o) => [o.id, o]));
  for (const [n, id] of Object.entries(alias.alias || {})) if (per.has(id)) m.set(normNama(n), per.get(id));   // data/pemilik_alias.json menang
  return { cari: (nama) => m.get(normNama(nama)) || m.get(normNama(String(nama).replace(/^PT\.?\s+/i, '').replace(/\s+(Tbk|\(Persero\))\.?$/i, ''))) || null, ada: new Set((org.baris || []).map((o) => o.id)), per };
}

function pemilikDari(daftar, io) {
  for (const p of daftar || []) {
    const nama = typeof p === 'string' ? p : p.nilai;
    if (!nama || GENERIK.test(nama.trim())) continue;
    const id = (typeof p === 'object' && p.organisasi_id && io.ada.has(p.organisasi_id)) ? p.organisasi_id : (io.cari(nama) || {}).id || null;
    const o = id ? io.per.get(id) : null;
    return { nama: o ? o.nama : nama, org_id: id, logo: o && typeof o.logo === 'string' ? o.logo : null, lainnya: daftar.length - 1 };
  }
  return null;
}

const provDari = (nama) => { const p = nama ? kodeProvinsi(nama) : null; return p ? { prov: p.nama, prov_kode: String(p.kode) } : { prov: nama || null, prov_kode: null }; };

// Kurasi 25 Des 2026. Ganda: baris kiri dilebur ke baris kanan (id pj_ dipertahankan karena punya profil).
const BERITA_DIBUANG = { pjb_012: { status: 'rencana' }, pjb_016: { status: 'rencana', cod_rencana: 2027 } };
export const GANDA = {
  gem_hydropower_L100000602142: 'pj_0095', // Saguling 701 MW
  gem_hydropower_L100000602134: 'pj_0067', // Musi 210 MW
  gem_hydropower_L100000602124: 'pj_0159', // Larona
  gem_hydropower_L100000602102: 'pj_0156', // Bakaru
  gem_hydropower_L100000602103: 'pj_0157', // Balambano 140 MW
  pj_0111: 'pj_0106', // Sutami = Karangkates
  pj_0082: 'pj_0081', // Jatiluhur
  pj_0229: 'pj_0228', // Darajat
};
// Kapasitas seluruh pembangkit menurut GEM untuk baris yang menampung gabungan (baris asal hanya memuat satu unit).
const MW_GEM = { pj_0228: { mw: 274 } };
const PLTS100 = { jenis: 'berita', tanggal: '2026-11-07', media: 'Kontan', url: 'https://industri.kontan.co.id/news/pemerintah-resmi-mulai-program-plts-100-gwp-14-proyek-pertama-bidik-53-gwp' };
// status 14 proyek pertama PLTS 100 GWp: "siap tender" = rencana; groundbreaking dan konstruksi = konstruksi
export const STATUS_BERITA = { pj_0333: 'rencana', pj_0335: 'rencana', pj_0336: 'rencana', pj_0337: 'rencana', pj_0344: 'rencana', pj_0340: 'konstruksi', pj_0341: 'konstruksi', pj_0339: 'konstruksi' };
const PSEL_BEKASI = { jenis: 'berita', tanggal: '2026-08-26', media: 'Investortrust', url: 'https://investortrust.id/business/114145/danantara-mulai-groundbreaking-proyek-psel-bekasi-senilai-rp-3-triliun-target-beroperasi-2028' };
/* Kembar tegas di baris dasar (satu pembangkit ditulis dua sumber): nama tanpa kata generik sama persis (angka dan romawi ikut),
   teknologi sama, provinsi sama (atau salah satu kosong dan titik tepatnya berjarak di bawah 1 km), MW beda <= 2%, sumbernya tidak beririsan, pemilik tidak bertentangan. Lainnya hanya masuk antrean. */
const KATA_UMUM = new Set(['plta', 'pltp', 'plts', 'pltb', 'pltm', 'pltbm', 'pltmh', 'pltsa', 'power', 'plant', 'station', 'project', 'geothermal', 'hydro', 'hydroelectric', 'hydropower', 'solar', 'wind', 'farm', 'dam', 'bendungan']);
const kunciKembar = (n) => String(n || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(' ').filter((x) => x && !KATA_UMUM.has(x)).sort().join(' ');
const kataPemilik = (r) => (r.pemilik ? r.pemilik.nama.toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(' ').filter((x) => x && !['pt', 'tbk', 'persero', 'ltd', 'inc'].includes(x)) : []);
export function kembarTegas(a, b) {
  const k = kunciKembar(a.nama), pa = kataPemilik(a), pb = kataPemilik(b);
  const dekat = a.lat != null && b.lat != null && a.presisi !== 'provinsi' && b.presisi !== 'provinsi' && jarakKm(a, b) < 1;
  return !!k && k === kunciKembar(b.nama) && a.tek === b.tek && (a.prov && b.prov ? a.prov === b.prov : dekat) && !!a.mw && !!b.mw && Math.abs(a.mw - b.mw) / Math.max(a.mw, b.mw) <= 0.02
    && !a.asal.some((x) => b.asal.includes(x)) && (!pa.length || !pb.length || pa.some((x) => pb.includes(x)));
}
/* Kembar yang titik sumber keduanya (GEM) dikuatkan OpenStreetMap, titik ensiklopedianya meleset (diperiksa 24 Des 2026).
   Pasangan lain mempertahankan titik baris utama: jangan memakai GEM secara buta. */
export const TITIK_KEMBAR = new Set(['pj_0195', 'pj_0157']);
/* Tahap satu pembangkit yang sumber lain catat utuh: MW-nya sudah termasuk di induk (Upper Cisokan 1.040 = 780 + 260 MW, RUPTL dan GEM). */
export const TAHAP_DARI = { pj_0287: 'pj_0289', pj_0288: 'pj_0289' };
/* Salah tulis di GEM yang jelas dari datanya sendiri (diperiksa 24 Des 2026): provinsi yang tidak memuat titik tepatnya, dan lintang yang kehilangan tanda minus. */
export const KOREKSI_LOKASI = {
  'gem-geothermal-L100000700216': { prov: 'Jawa Tengah', prov_kode: '33' },
  gem_hydropower_L100000602128: { prov: 'Sulawesi Selatan', prov_kode: '73' },
  pj_0158: { lat: -2.6667 },
};
/** Profil dan peta /proyek memakai titik yang sama dengan daftar terpadu: titik yang ditolak atau dikoreksi disalin ke proyek.json,
    titik sumbernya disimpan di lokasi.titik_asli supaya bangun ulang tetap membaca masukan yang sama. Mengembalikan jumlah baris berubah. */
export function samakanTitik(baris, d, koreksi = []) {
  const per = new Map(d.baris.map((r) => [r.id, r])), ubah = new Set([...d.titik_ditolak.map((x) => x.id), ...TITIK_KEMBAR, ...Object.keys(KOREKSI_LOKASI), ...koreksi.filter((k) => k.medan === 'lokasi').map((k) => k.id), ...d.baris.filter((r) => r.titik_cocok).map((r) => r.id)]);
  let n = 0;
  for (const p of baris) {
    const r = ubah.has(p.id) && per.get(p.id), L = p.lokasi;
    if (!r || !L || r.lat == null || (L.lat === r.lat && L.lng === r.lng && L.presisi === r.presisi)) continue;
    L.titik_asli ??= { lat: L.lat, lng: L.lng, presisi: L.presisi };
    Object.assign(L, { lat: r.lat, lng: r.lng, presisi: r.presisi }); n++;
    if (r.titik_cocok) L.sumber_lokasi = { jenis: r.titik_cocok.sumber, url: r.titik_cocok.url, catatan: `dicocokkan dari ${r.titik_cocok.cara}; keyakinan ${r.titik_cocok.keyakinan}` };
  }
  return n;
}
/** Lebur b ke a: isian kosong diisi, status GEM atau berita menang atas status ensiklopedia. */
function leburKembar(a, b) {
  if (['gem', 'berita'].includes(b.status_sumber.jenis) && !['gem', 'berita'].includes(a.status_sumber.jenis)) { a.status = b.status; a.status_sumber = b.status_sumber; }
  if (TITIK_KEMBAR.has(a.id) && b.lat != null) for (const k of ['lat', 'lng', 'presisi']) a[k] = b[k];
  if (b.asal.includes('ruptl') && b.cod_rencana) a.cod_rencana = b.cod_rencana;
  for (const k of ['prov', 'prov_kode', 'pemilik', 'cod_rencana', 'cod_terbaru', 'cod_jenis', 'gem_id']) if (a[k] == null && b[k] != null) a[k] = b[k];
  a.asal = [...new Set([...a.asal, ...b.asal])];
  a.id_kembar = [...(a.id_kembar || []), b.id, ...(b.id_kembar || [])];
}

/* Titik perkiraan dinaikkan ke titik tepat hanya bila OSM atau GEM mencatat pembangkit yang sama: nama sama (tanpa kata jenis pembangkit
   dan isi kurung), jenis sama, titik di provinsinya, kapasitas beda <= 20% (keduanya terisi), dan semua calon setitik (< 1 km).
   Titik yang sudah tepat tidak disentuh. */
const TEK_TITIK = { hydro: 'hidro', solar: 'surya', wind: 'bayu', geothermal: 'panas-bumi', biomass: 'bioenergi' };
const kunciTitik = (n) => [...new Set(kunciKembar(String(n || '').replace(/\([^)]*\)/g, ' ')).split(' ').filter((x) => !['terapung', 'floating', 'pv', 'pltmg', 'pembangkit', 'listrik', 'tenaga', 'air', 'surya', 'bayu', 'panas', 'bumi', 'desa', 'pt'].includes(x)))].join(' ');
export function cocokkanTitik(baris, { osm = [], gem = [] }, batas) {
  const calon = new Map();
  const catat = (sumber, id, nama, tek, mw, lat, lng, url) => { const k = kunciTitik(nama); if (k && tek && mw && lat != null && lng != null) (calon.get(`${tek}|${k}`) || calon.set(`${tek}|${k}`, []).get(`${tek}|${k}`)).push({ sumber, id, nama, mw, lat, lng, url }); };
  for (const o of osm) catat('osm', o.osm_id, o.nama, TEK_TITIK[o.sumber], o.kapasitas_mw, o.lat, o.lng, `https://www.openstreetmap.org/${o.osm_id}`);
  for (const g of gem) if (g.akurasi === 'exact') catat('gem', g.id, g.nama, GEM_TEK[g.tracker], g.kapasitas_mw, g.lat, g.lon, g.url_wiki);
  let n = 0;
  for (const r of baris) {
    if (r.presisi === 'titik_persis' || r.ragu || !r.mw || !batas?.has(r.prov_kode)) continue;
    const beda = (c) => Math.abs(c.mw - r.mw) / Math.max(c.mw, r.mw);
    const kena = [...new Set([r.nama, r.nama_sumber].map(kunciTitik))].flatMap((k) => calon.get(`${r.tek}|${k}`) || [])
      .filter((c) => beda(c) <= 0.2 && jarakKeWilayah([c.lng, c.lat], batas.get(r.prov_kode)) <= BATAS_LUAR_KM)
      .sort((a, b) => beda(a) - beda(b));
    const c = kena[0];
    if (!c || kena.some((x) => jarakKm(c, x) >= 1)) continue;
    Object.assign(r, { lat: c.lat, lng: c.lng, presisi: 'titik_persis', titik_cocok: { sumber: c.sumber, id: c.id, nama: c.nama, url: c.url, cara: 'nama, jenis, kapasitas, provinsi', keyakinan: beda(c) <= 0.05 ? 'tinggi' : 'sedang' } });
    for (const k of ['lat', 'lng', 'presisi']) delete r.sumber_isian?.[k];
    n++;
  }
  return n;
}

/** masukan: {proyek, ruptl, gem, peristiwa, organisasi}; kembalikan objek keluaran. */
export function bangun({ proyek, ruptl, gem, peristiwa, organisasi, pusat, batas, sebelum, koreksi = [], pelengkap = [], alias = {}, osm = { baris: [] } }, tanggal) {
  const tahunData = Number(String(tanggal).slice(0, 4));
  const io = indeksOrganisasi(organisasi, alias);
  const rilis = Object.fromEntries((gem.sumber || []).map((s) => [s.tracker, s.rilis]));
  const gemPer = new Map((gem.baris || []).map((g) => [g.id, g]));
  const ruptlPer = new Map();
  for (const x of ruptl.baris || []) if (x.proyek_id) (ruptlPer.get(x.proyek_id) || ruptlPer.set(x.proyek_id, []).get(x.proyek_id)).push(x);
  const gemUntuk = new Map();
  for (const g of gem.baris || []) { const p = g.pencocokan || {}; if ((p.status === 'cocok' || p.status === 'baru') && p.proyek_id) (gemUntuk.get(p.proyek_id) || gemUntuk.set(p.proyek_id, []).get(p.proyek_id)).push(g); }
  const berita = new Map();
  for (const e of peristiwa.baris || []) { const st = PERISTIWA_STATUS[e.peristiwa]; if (st && e.proyek_id) (berita.get(e.proyek_id) || berita.set(e.proyek_id, []).get(e.proyek_id)).push({ ...e, st }); }

  const lama = new Map((sebelum?.baris || []).map((r) => [r.id, r]));
  const baris = []; const antrean = []; let tolak = 0;
  const diputusBeda = (a, b) => koreksi.some((k) => k.medan === 'beda' && ((k.id === a && k.nilai === b) || (k.id === b && k.nilai === a)));
  // ---- 1. baris dasar: proyek.json bertipe pembangkit/penyimpanan (pembiayaan multilateral tanpa teknologi dikeluarkan)
  for (const p of proyek.baris) {
    if (!p.teknologi || p.asal === 'worldbank') { tolak++; continue; }   // program pinjaman multilateral bukan proyek berkapasitas
    const s0 = (p.status || [])[0] || {}, sumber = (p.sumber || []).find((s) => s.id === s0.sumber_id) || (p.sumber || [])[0] || {};
    const loc = { ...p.lokasi, ...p.lokasi?.titik_asli }, pv = provDari(loc.provinsi);
    const r = {
      id: p.id, profil: true, nama: p.nama_sumber || p.nama, tek: p.teknologi, status: STATUS.includes(s0.nilai) ? s0.nilai : 'tidak-diketahui',
      status_sumber: { jenis: sumber.jenis || 'proyek', tanggal: sumber.tanggal || '', url: sumber.url || '' },
      mw: mwDari(p.kapasitas), ...pv, lat: loc.lat ?? null, lng: loc.lng ?? null, presisi: loc.presisi || 'provinsi',
      cod_rencana: minTahun(p.cod_target), cod_terbaru: minTahun(p.cod_aktual), cod_jenis: p.cod_aktual && p.cod_aktual.length ? 'aktual' : null,
      pemilik: pemilikDari((p.pihak || {}).pemilik, io), asal: [...new Set((p.sumber || []).map((s) => s.jenis.replace(/^gem-.*/, 'gem')))], url: sumber.url || '',
    };
    // rujukan proyek dibuang (K21): status menunggu sumber primer, jadi nilai terbitan sebelumnya dipertahankan
    const dulu = !(p.sumber || []).length && !(p.status || []).length && lama.get(p.id);
    if (dulu?.asal?.length) for (const k of ['status', 'status_sumber', 'asal', 'cod_rencana', 'url']) r[k] = dulu[k];
    // pjb_012 dan pjb_016: status terakhirnya ditulis tegas dan diberi tanda, tidak bergantung pada terbitan sebelumnya
    const k21 = !(p.sumber || []).length && BERITA_DIBUANG[p.id];
    if (k21) Object.assign(r, k21, { url: null, asal: ['berita'], status_sumber: { jenis: 'berita', tanggal: '2026-11-07', catatan: 'rujukan berita dibuang (K21); status menunggu sumber primer' } });
    const rp = ruptlPer.get(p.id) || [];
    const codR = minTahun(rp.map((x) => minTahun(x.cod_tahun)));
    if (codR) { r.cod_rencana = codR; if (!r.asal.includes('ruptl')) r.asal.push('ruptl'); }
    // GEM yang sudah dicocokkan pipeline GEM (cocok/baru): status dan tahun operasi terbaru
    const gs = gemUntuk.get(p.id) || [];
    if (gs.length) {
      const g = gs.reduce((a, b) => ((b.kapasitas_mw || 0) > (a.kapasitas_mw || 0) ? b : a));
      // "beroperasi" dengan tahun mulai sebelum COD RUPTL = pembangkit lama di lokasi yang sama; baris ini tahap ekspansinya
      if (GEM_STATUS[g.status] === 'beroperasi' && g.tahun_mulai && r.cod_rencana > g.tahun_mulai) { r.cod_terbaru = null; r.cod_jenis = null; }
      else {
        r.status = GEM_STATUS[g.status] || r.status; r.status_sumber = { jenis: 'gem', tanggal: rilis[g.tracker] || '', url: g.url_wiki || '' };
        if (g.tahun_mulai) { r.cod_terbaru = g.tahun_mulai; r.cod_jenis = r.status === 'beroperasi' ? 'aktual' : 'perkiraan'; }
      }
      if (!r.mw && g.kapasitas_mw) r.mw = g.kapasitas_mw;
      if (!r.pemilik) r.pemilik = pemilikDari(g.pemilik, io);
      r.gem_id = g.id; if (!r.asal.includes('gem')) r.asal.push('gem');
    }
    // berita terbit setelah rilis GEM menggeser status
    const be = (berita.get(p.id) || []).filter((e) => e.tanggal >= (r.status_sumber.jenis === 'gem' ? r.status_sumber.tanggal + '-01' : '0')).sort((a, b) => (a.tanggal < b.tanggal ? 1 : -1))[0];
    if (be) { r.status = be.st; r.status_sumber = { jenis: 'berita', tanggal: be.tanggal, url: be.sumber_url, media: be.media }; r.perlu_tinjau = !!be.perlu_tinjau; if (!r.asal.includes('berita')) r.asal.push('berita'); }
    baris.push(r);
  }

  // kembar tegas digabung sebelum dedup tambahan; baris yang dipertahankan: id pj_ (punya profil lama), lalu urutan data
  let digabung = 0;
  for (let i = 0; i < baris.length; i++) for (let j = i + 1; j < baris.length; j++) {
    if (!kembarTegas(baris[i], baris[j])) continue;
    if (baris[j].id.startsWith('pj_') && !baris[i].id.startsWith('pj_')) [baris[i], baris[j]] = [baris[j], baris[i]];
    if (koreksi.some((k) => k.medan === 'gabung_ke' && k.id === baris[i].id && k.nilai === baris[j].id)) [baris[i], baris[j]] = [baris[j], baris[i]];   // arah koreksi menang
    leburKembar(baris[i], baris[j]); baris.splice(j--, 1); digabung++;
  }

  for (const [tahap, induk] of Object.entries(TAHAP_DARI)) {
    const j = baris.findIndex((r) => r.id === tahap), a = baris.find((r) => r.id === induk);
    if (j < 0 || !a) continue;
    leburKembar(a, baris[j]); baris.splice(j, 1); digabung++;
  }
  // ganda yang tidak tertangkap aturan kembar tegas: daftar kurasi GANDA (dibuang -> dipertahankan)
  for (const [buang, ke] of Object.entries(GANDA)) {
    const j = baris.findIndex((r) => r.id === buang), a = baris.find((r) => r.id === ke);
    if (j < 0 || !a) continue;
    if (buang.startsWith('gem_')) a.mw = baris[j].mw ?? a.mw; // kapasitas GEM menang atas ensiklopedia
    leburKembar(a, baris[j]); baris.splice(j, 1); digabung++;
  }
  for (const r of baris) {
    Object.assign(r, MW_GEM[r.id]);
    if (r.id === 'pj_0044') { r.status = 'konstruksi'; r.status_sumber = PSEL_BEKASI; if (!r.asal.includes('berita')) r.asal.push('berita'); }
    if (STATUS_BERITA[r.id]) { r.status = STATUS_BERITA[r.id]; r.status_sumber = PLTS100; if (!r.asal.includes('berita')) r.asal.push('berita'); }
  }

  // ---- 2. baris tambahan: RUPTL tanpa tautan proyek, GEM dicatat dan ragu; dedup terhadap baris dasar
  const tambahan = [];
  for (const x of ruptl.baris || []) if (!x.proyek_id) {
    const pv = provDari(x.provinsi);
    tambahan.push({ id: x.id, nama: x.nama, tek: x.teknologi, status: x.status === 'konstruksi' ? 'konstruksi' : x.status === 'rencana' ? 'rencana' : 'tidak-diketahui', status_sumber: { jenis: 'ruptl', tanggal: String(x.tahun || ''), url: '' }, mw: x.kapasitas_mw ?? null, ...pv, lat: null, lng: null, presisi: 'provinsi', cod_rencana: minTahun(x.cod_tahun), cod_terbaru: null, cod_jenis: null, pemilik: pemilikDari(x.pengembang_status ? [x.pengembang_status] : [], io), asal: ['ruptl'], url: '' });
  }
  for (const g of gem.baris || []) {
    const st = (g.pencocokan || {}).status;
    if (st !== 'dicatat' && st !== 'ragu') continue;
    const pv = provDari(g.provinsi);
    tambahan.push({ id: g.id, nama: g.nama, tek: GEM_TEK[g.tracker] || null, status: GEM_STATUS[g.status] || 'tidak-diketahui', status_sumber: { jenis: 'gem', tanggal: rilis[g.tracker] || '', url: g.url_wiki || '' }, mw: g.kapasitas_mw ?? null, ...pv, lat: g.lat ?? null, lng: g.lon ?? null, presisi: g.akurasi === 'exact' ? 'titik_persis' : 'kabupaten', cod_rencana: null, cod_terbaru: g.tahun_mulai || null, cod_jenis: g.tahun_mulai ? (g.status === 'operating' ? 'aktual' : 'perkiraan') : null, pemilik: pemilikDari(g.pemilik, io), asal: ['gem'], url: g.url_wiki || '', gem_id: g.id, transitionzero: g.transitionzero, ragu_dengan: st === 'ragu' ? g.pencocokan.proyek_id : undefined });
  }
  for (const t of tambahan) {
    if (!t.tek) continue;
    let terbaik = null, nilai = 0;
    for (const b of baris) { const s = skor(t, b); if (s > nilai) { nilai = s; terbaik = b; } }
    if (terbaik && !t.ragu_dengan && nilai >= AMBANG_GABUNG) {   // gabung: tambahan memperkaya baris dasar
      if (t.asal[0] === 'ruptl' && t.cod_rencana && !terbaik.cod_rencana) { terbaik.cod_rencana = t.cod_rencana; }
      if (t.asal[0] === 'ruptl' && !terbaik.asal.includes('ruptl')) terbaik.asal.push('ruptl');
      if (t.asal[0] === 'gem') {
        terbaik.status = t.status; terbaik.status_sumber = t.status_sumber; terbaik.gem_id = t.gem_id; if (!terbaik.asal.includes('gem')) terbaik.asal.push('gem');
        if (t.cod_terbaru) { terbaik.cod_terbaru = t.cod_terbaru; terbaik.cod_jenis = t.cod_jenis; }
        if (!terbaik.mw) terbaik.mw = t.mw;
      }
      continue;
    }
    if (terbaik && (t.ragu_dengan || nilai >= AMBANG_RAGU) && !diputusBeda(t.id, terbaik.id)) {   // tidak digabung: tinjau manusia
      antrean.push({ a: t.id, a_nama: t.nama, b: terbaik.id, b_nama: terbaik.nama, skor: nilai, alasan: t.ragu_dengan ? 'ragu-pipeline-gem' : 'skor-menengah' });
      t.ragu = true;
    }
    baris.push(t);
  }

  // koreksi tulisan tangan menang atas semua sumber; PLTM (minihidro) di atas 10 MW = salah urai, ditahan sampai ditinjau
  terapkanTerpadu(baris, koreksi);
  // isian dari sumber publik (data/pelengkap/proyek-*.json) sebelum titik dan jenis pemilik diturunkan
  for (const p of pelengkap) pasang({ baris }, p);
  for (const r of baris) {
    if (r.sumber_isian?.prov) Object.assign(r, provDari(r.prov));
    if (r.sumber_isian?.pemilik) r.pemilik = pemilikDari([{ nilai: r.pemilik.nama, organisasi_id: r.pemilik.org_id }], io) || r.pemilik;
  }
  // pemilik tertulis yang belum tertaut (mis. isian "PLN") ditautkan lewat alias
  for (const r of baris) { const o = r.pemilik && !r.pemilik.org_id && io.cari(r.pemilik.nama); if (o) r.pemilik = { ...r.pemilik, nama: o.nama, org_id: o.id, logo: typeof o.logo === 'string' ? o.logo : null }; }
  for (const r of baris) if (/^PLTM\b/.test(r.nama) && r.mw > 10) r.ragu = true;
  for (const r of baris) { const n = namaIndonesia(r.nama, r.tek); if (n !== r.nama) { r.nama_sumber = r.nama; r.nama = n; } }

  // ---- 3. pasangan mirip di dalam baris dasar dilaporkan saja (tidak digabung)
  const dasar = baris.filter((r) => !r.ragu);
  for (let i = 0; i < dasar.length; i++) for (let j = i + 1; j < dasar.length; j++) {
    const s = skor(dasar[i], dasar[j]);
    if (s >= AMBANG_RAGU && !diputusBeda(dasar[i].id, dasar[j].id) && !antrean.some((q) => (q.a === dasar[i].id && q.b === dasar[j].id) || (q.a === dasar[j].id && q.b === dasar[i].id))) antrean.push({ a: dasar[i].id, a_nama: dasar[i].nama, b: dasar[j].id, b_nama: dasar[j].nama, skor: s, alasan: 'kemiripan-dalam-data' });
  }

  // perusahaannya belum tercatat, tetapi RUPTL menyebut siapa yang membangun: PLN atau pengembang swasta (IPP)
  const jenisPihak = new Map(); const catatJenis = (id, v) => { const s = String(v || '').trim(); if (/^(sh-pln|pln|ipp)$/i.test(s) && !jenisPihak.has(id)) jenisPihak.set(id, /ipp/i.test(s) ? 'ipp' : 'pln'); };
  for (const p of proyek.baris || []) for (const x of (p.pihak || {}).pemilik || []) catatJenis(p.id, x.nilai);
  for (const x of ruptl.baris || []) { catatJenis(x.id, x.pengembang_status); if (x.proyek_id) catatJenis(x.proyek_id, x.pengembang_status); }
  for (const r of baris) {
    const j = (r.pemilik?.org_id && jenisDariPemilik(io.per.get(r.pemilik.org_id), alias)) || (!r.pemilik?.org_id && jenisPihak.get(r.id));
    if (j) r.pemilik_jenis = j;
  }

  // titik tepat dari OSM/GEM untuk baris yang baru punya titik perkiraan
  cocokkanTitik(baris, { osm: osm.baris, gem: gem.baris }, batas);
  // titik yang jatuh jauh di luar provinsinya dikosongkan supaya jatuh ke pusat provinsi, dan dicatat untuk ditinjau
  const titikDitolak = [];
  for (const r of baris) Object.assign(r, KOREKSI_LOKASI[r.id]);
  if (batas) for (const r of baris) {
    if (r.lat == null || r.presisi === 'provinsi' || !batas.has(r.prov_kode)) continue;
    const km = jarakKeWilayah([r.lng, r.lat], batas.get(r.prov_kode));
    if (km <= BATAS_LUAR_KM) continue;
    titikDitolak.push({ id: r.id, nama: r.nama, prov: r.prov, lat: r.lat, lng: r.lng, km: Math.round(km) });
    r.lat = r.lng = null;
  }
  // titik tanpa koordinat memakai pusat provinsinya (presisi 'provinsi'); tanpa provinsi: tidak tampil di peta
  for (const r of baris) if (r.lat == null && r.prov_kode && pusat && pusat.has(r.prov_kode)) { [r.lng, r.lat] = pusat.get(r.prov_kode); r.presisi = 'provinsi'; }
  for (const r of baris) { const k = keterlambatan(r, tahunData); if (k) { r.telat = k.tahun; r.telat_jenis = k.jenis; } }
  baris.sort((a, b) => (b.mw || 0) - (a.mw || 0) || (a.nama < b.nama ? -1 : 1));
  const hitung = baris.filter((r) => !r.ragu);
  const perTek = {};
  for (const r of hitung) {
    const k = (perTek[r.tek] ||= { n: 0, mw: 0, berjadwal: 0, terlambat: 0, jumlah_tahun: 0, maks: 0 });
    k.n++; k.mw += r.mw || 0;
    if (r.telat != null) { k.berjadwal++; if (r.telat > 0) { k.terlambat++; k.jumlah_tahun += r.telat; k.maks = Math.max(k.maks, r.telat); } }
  }
  const perStatus = {}; for (const r of hitung) perStatus[r.status] = (perStatus[r.status] || 0) + 1;
  const baruGem = hitung.filter((r) => r.asal.length === 1 && r.asal[0] === 'gem').length;
  return {
    lapis: 'publik', dibangun_pada: tanggal,
    meta: {
      jumlah: hitung.length, ragu_dikecualikan: baris.length - hitung.length, digabung_kembar: digabung, mw: Math.round(hitung.reduce((s, r) => s + (r.mw || 0), 0)),
      terlambat: hitung.filter((r) => r.telat > 0).length, baru_gem: baruGem, tahun_data: tahunData, dikeluarkan_tanpa_teknologi: tolak,
      ambang_gabung: AMBANG_GABUNG, ambang_ragu: AMBANG_RAGU,
      aturan_status: 'berita terbit setelah rilis GEM > GEM > RUPTL atau proyek.json',
      aturan_telat: 'aktual - rencana bila beroperasi; perkiraan GEM - rencana bila belum; tahun data - rencana bila jadwal lewat tanpa kabar',
      sumber: ['RUPTL PLN 2025-2034 (COD skenario RE Base)', `Global Energy Monitor trackers (${LISENSI_GEM})`, 'proyek.json METI (Wikipedia, Wikidata, berita)', 'proyek_peristiwa.json (judul berita)', 'OpenStreetMap, (c) kontributor OSM, ODbL 1.0 (titik lokasi yang dicocokkan)'],
    },
    ringkasan: { per_tek: perTek, per_status: perStatus },
    antrean_tinjau: antrean.filter((q) => !koreksi.some((k) => k.medan === 'gabung_ke' && (k.id === q.a || k.id === q.b))),
    titik_ditolak: titikDitolak,
    baris,
  };
}

/** Batas provinsi: kode -> daftar poligon (cincin luar saja). */
export const batasProvinsi = (geo) => new Map(geo.features.map((f) => [String(f.properties.kode), (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).map((p) => p[0])]));
/** Jarak km dari titik [lng, lat] ke wilayah; 0 bila di dalam. Lepas pantai dan garis pantai yang disederhanakan ditoleransi BATAS_LUAR_KM. */
export const BATAS_LUAR_KM = 25;
export function jarakKeWilayah([x, y], poligon) {
  const kx = 111.3 * Math.cos((y * Math.PI) / 180), ky = 111.3;
  let min = Infinity;
  for (const c of poligon) {
    let dalam = false;
    for (let i = 0, j = c.length - 1; i < c.length; j = i++) {
      const [ax, ay] = c[j], [bx, by] = c[i];
      if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) dalam = !dalam;
      const px = (ax - x) * kx, py = (ay - y) * ky, dx = (bx - ax) * kx, dy = (by - ay) * ky, l = dx * dx + dy * dy;
      const s = l ? Math.max(0, Math.min(1, -(px * dx + py * dy) / l)) : 0;
      min = Math.min(min, Math.hypot(px + s * dx, py + s * dy));
    }
    if (dalam) return 0;
  }
  return min;
}

/** Pusat provinsi (centroid poligon terluas, rumus tali sepatu) dari geo/provinsi.json -> Map(kode -> [lng, lat]). */
export function pusatProvinsi(geo) {
  const m = new Map();
  for (const f of geo.features) {
    let terbaik = null, luasMaks = 0;
    for (const poli of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) {
      const c = poli[0]; let a = 0, cx = 0, cy = 0;
      for (let i = 0; i < c.length - 1; i++) { const k = c[i][0] * c[i + 1][1] - c[i + 1][0] * c[i][1]; a += k; cx += (c[i][0] + c[i + 1][0]) * k; cy += (c[i][1] + c[i + 1][1]) * k; }
      if (Math.abs(a) > luasMaks && a) { luasMaks = Math.abs(a); terbaik = [cx / (3 * a), cy / (3 * a)]; }
    }
    if (terbaik) m.set(String(f.properties.kode), terbaik.map((x) => Math.round(x * 1e4) / 1e4));
  }
  return m;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const J = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
  const tanggal = (process.argv.find((a) => a.startsWith('--tanggal=')) || '--tanggal=' + new Date().toISOString().slice(0, 10)).slice(10);
  const P = J('public/data/proyek.json'), koreksi = bacaKoreksi();
  terapkanProyek(P.baris, koreksi);
  const d = bangun({ proyek: P, koreksi, alias: J('data/pemilik_alias.json'), pelengkap: bacaPelengkap('proyek_terpadu.json'), ruptl: J('public/data/ruptl.json'), gem: J('public/data/gem_pembangkit.json'), osm: J('public/data/pembangkit_osm.json'), peristiwa: J('public/data/proyek_peristiwa.json'), organisasi: J('public/data/organisasi.json'), pusat: pusatProvinsi(J('public/geo/provinsi.json')), batas: batasProvinsi(J('public/geo/provinsi.json')), sebelum: fs.existsSync('public/data/proyek_terpadu.json') ? J('public/data/proyek_terpadu.json') : null }, tanggal);
  for (const p of bacaPelengkap('proyek_terpadu.json')) pasang(d, p); // nama pemilik bersumber menang atas nama baku; pembangun hilir membaca hasil yang sudah terisi
  fs.writeFileSync('public/data/proyek_terpadu.json', JSON.stringify(d));
  samakanTitik(P.baris, d, koreksi);
  for (const p of P.baris) { const n = namaIndonesia(p.nama, p.teknologi); if (n !== p.nama) { p.nama_sumber = p.nama; p.nama_asal ??= p.nama; p.nama = n; } }
  fs.writeFileSync('public/data/proyek.json', JSON.stringify(P));
  // wilayah.json dibangun potret.mjs sebelum berkas ini: daftar dan jumlah proyek disamakan dengan agregat kanonik
  if (fs.existsSync('public/data/wilayah.json')) {
    const w = J('public/data/wilayah.json'), teks = fs.readFileSync('public/data/wilayah.json', 'utf8');
    const per = proyekProvinsi(barisRinci(d, J('public/data/proyek.json')), J('public/data/organisasi.json').baris);
    for (const x of w.baris) { x.proyek = per.per.get(x.nama) || []; x.jumlah_proyek = x.proyek.length; Object.assign(x, mwProyek(x.proyek)); }
    w.proyek_tanpa_provinsi = per.tanpa;
    fs.writeFileSync('public/data/wilayah.json', JSON.stringify(w, null, /^\{\s*\n/.test(teks) ? 1 : 0) + (teks.endsWith('\n') ? '\n' : ''));
  }
  console.log(JSON.stringify(d.meta), 'antrean', d.antrean_tinjau.length);
}
