// Potret kecil konteks tapak per proyek (B46) untuk /p/<id>: public/data/terpadu.json. Halaman profil tidak perlu menarik
// gardu, kawasan, risiko, dan potensi utuh. Pakai: node scripts/pipa/terpadu.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { barisRinci } from '../../public/inti/agregat_proyek.js';

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const baca = (f) => JSON.parse(fs.readFileSync(path.join(AKAR, 'public', f), 'utf8'));
const POTENSI = { surya: 'surya', bayu: 'bayu', hidro: 'hidro', bioenergi: 'bioenergi', 'panas-bumi': 'panas_bumi' };
const titik = (x) => Number.isFinite(x?.lat) && Number.isFinite(x?.lng);

export function km(a, b) {
  const R = Math.PI / 180, s = Math.sin(((b.lat - a.lat) * R) / 2) ** 2 + Math.cos(a.lat * R) * Math.cos(b.lat * R) * Math.sin(((b.lng - a.lng) * R) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(s));
}
export function terdekat(asal, daftar) {
  let hasil = null;
  for (const x of daftar) if (titik(x)) { const d = km(asal, x); if (!hasil || d < hasil.d) hasil = { x, d }; }
  return hasil;
}
const bulat = (v) => Math.round(v * 10) / 10;

/** Satu proyek: jarak hanya bila titiknya lebih rinci daripada pusat provinsi; gardu hanya di ubin OSM yang sudah dipanen. */
export function tapak(p, t, { gardu, cakupan, kawasan, risiko, potensi }) {
  const L = p.lokasi || {}, o = {};
  const lat = t?.lat ?? L.lat, lng = t?.lng ?? L.lng, presisi = t?.presisi || L.presisi || '';
  if (presisi) o.presisi = presisi;
  const asal = { lat, lng };
  if (titik(asal) && presisi && presisi !== 'provinsi') {
    if (cakupan.some(([s, w, n, e]) => lat >= s && lat <= n && lng >= w && lng <= e)) { const g = terdekat(asal, gardu); if (g) o.g = [g.x.nama, bulat(g.d), g.x.teg_kv ?? null]; }
    const k = terdekat(asal, kawasan); if (k) o.k = [k.x.nama, bulat(k.d), k.x.id];
  }
  const r = risiko.get(p.id); if (Number.isFinite(r?.skor)) o.r = [r.skor, r.kelas];
  const pt = potensi.get(t?.prov_kode)?.[POTENSI[p.teknologi]];
  if (Number.isFinite(pt?.mw)) o.p = [pt.mw, pt.tahun];
  return o;
}

export function bangun() {
  const proyek = baca('data/proyek.json'), terpadu = baca('data/proyek_terpadu.json'), gardu = baca('geo/gardu.json'), kws = baca('data/kawasan_industri.json'),
    rsk = baca('data/risiko_proyek.json'), plg = baca('data/peluang.json');
  const per = new Map(terpadu.baris.map((x) => [x.id, x]));
  const bahan = { gardu: gardu.gardu, cakupan: gardu.meta.cakupan_bbox, kawasan: kws.baris, risiko: new Map(rsk.baris.map((x) => [x.id, x])), potensi: new Map(plg.baris.map((x) => [x.kode, x.potensi])) };
  const rinci = new Map(barisRinci(terpadu, proyek).filter((x) => x.profil).map((x) => [x.id, x]));
  const baris = {};
  for (const p of proyek.baris) baris[p.id] = tapak(rinci.get(p.id) || p, per.get(p.id), bahan);
  const tanggal = [terpadu.dibangun_pada, proyek.dibangun_pada, rsk.dibangun_pada].map((x) => String(x || '').slice(0, 10)).sort().at(-1);
  return { lapis: 'publik', dibangun_pada: tanggal, sumber: [{ judul: 'OpenStreetMap (gardu), HKI dan kek.go.id (kawasan), RUEN (potensi), skor risiko METI (hipotesis)', url: 'https://www.openstreetmap.org/copyright' }], jumlah: proyek.baris.length, baris };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const o = bangun();
  fs.writeFileSync(path.join(AKAR, 'public/data/terpadu.json'), JSON.stringify(o));
  console.log(`terpadu.json: ${o.jumlah} proyek`);
}
