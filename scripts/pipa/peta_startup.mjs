#!/usr/bin/env node
// Peta startup dan perusahaan energi terbarukan (LEMBAR-LENGKAP §7): data/peta_startup.json + organisasi.json + proyek_terpadu.json
// -> public/data/peta_startup.json (dimuat hanya saat tab /sektor dibuka). Tanpa jaringan, deterministik.
//   node scripts/pipa/peta_startup.mjs
// Sektor dan tahap = penilaian redaksi. Untuk organisasi (bukan startup) diturunkan dari tabel KE_SEKTOR dan KE_TAHAP di bawah;
// yang tak punya pasangan dihitung di "tak" dan disebut di layar. organisasi.json tidak disunting: kembar digabung di sini saja.
// Logo startup: public/img/logo/startup/<id>.png, diambil dengan scripts/panen/panen_logo.mjs --daftar (logo_url dari situs resmi).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { kanonik, aktif } from '../../public/inti/agregat_proyek.js';
import { PROV } from '../../public/inti/prov_singkat.js';
import { logoOrg } from '../../public/inti/logo_org.js';
import { SEKTOR, TAHAP } from '../../public/inti/peta_startup_saring.js';

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const baca = (p) => JSON.parse(fs.readFileSync(path.join(AKAR, p), 'utf8'));
const ada = (u) => fs.existsSync(path.join(AKAR, 'public', u));

export const KATEGORI = ['swasta', 'bumn', 'internasional'];
/* kepakaran organisasi -> sektor. Tidak dipetakan: jaringan, industri, kawasan industri, batubara, gas, mineral, penyedia teknologi, dan sejenisnya. */
export const KE_SEKTOR = {
  surya: 'surya', bayu: 'angin', hidro: 'hidro', 'panas-bumi': 'panas_bumi', bioenergi: 'bioenergi', biomassa: 'bioenergi', biogas: 'bioenergi',
  'biomassa-sampah': 'sampah', sampah: 'sampah', penyimpanan: 'penyimpanan', elektrifikasi: 'kendaraan_listrik', efisiensi: 'efisiensi', hidrogen: 'hidrogen', karbon: 'karbon',
};
/* peran_rantai organisasi -> tahap. Tidak dipetakan: lembaga, pengelola kawasan, dan peran yang hanya menyebut teknologi. */
export const KE_TAHAP = {
  'produsen BBN': 'bahan', 'produsen dan eksportir wood pellet': 'bahan', 'pemasok cangkang sawit': 'bahan', 'pemasok cangkang sawit dan woodchip': 'bahan', 'pengadaan biomassa co-firing': 'bahan',
  manufaktur: 'alat', 'menara turbin angin': 'alat', pengembang: 'pengembang', IPP: 'pengembang', EPC: 'epc', konsultan: 'om', operator: 'om', pendana: 'pembiayaan', pembiaya: 'pembiayaan',
};
/* 'pemasok' saja tidak menunjukkan tahap (turbin, panel, perangkat lunak juga pemasok): dipetakan per id, hanya bila deskripsinya menyebut yang dibuat. */
export const TAHAP_ID = {
  in_6a4065f8d3: 'bahan', // Xinyi Glass: kaca panel surya
  in_da1b59b2ea: 'alat', in_4096448e08: 'alat', in_ef6efe7139: 'alat', in_36e9277a82: 'alat', in_e4268c317b: 'alat', // Seraphim, SEG, Tianneng, Shanghai Electric, IMPSA
};
/* logo putih di atas bening: ditampilkan di kotak gelap. Uji memindai piksel semua logo; Comestoarra (separuh putih) dicatat manual. */
export const LOGO_TERANG = new Set([
  '/img/logo/startup/su_79dc2857.png', '/img/logo/startup/p_ab4c81173f.png', '/img/logo/startup/st-comestoarra.png',
  '/img/logo/org/p_45c7d8a27f.png', '/img/logo/org/tk_7ffb6866.png', '/img/logo/org/p_476a6bf2fb.png', '/img/logo/org/pm_1c66exc8e3f.png',
  '/img/logo/org/p_d99d5987f7.png', '/img/logo/org/in_c699a709bf.png',
]);
const petakan = (a, tabel, urut) => urut.filter((x) => (a || []).some((v) => tabel[v] === x));

const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export const slug = (s) => norm(s).replaceAll(' ', '-');
const KODE_PROV = new Map(Object.entries(PROV).map(([k, v]) => [norm(v[0]), k]));
const urlSah = (u) => /^https?:\/\/[^\s"'<>]+$/.test(u || '');

/** Titik kota dari pusat wilayah; "Jakarta Selatan" dan sejenisnya disatukan jadi satu titik Jakarta. */
export function titikKota(kota, pv, pusat) {
  if (!kota || !pv) return { kota: null, ll: null };
  if (pv === '31') { const j = pusat.adm1['DKI Jakarta']; return { kota: 'Jakarta', ll: [j.lng, j.lat] }; }
  const n = norm(kota).replace(/^(kota|kabupaten|kab) /, '');
  const c = pusat.adm2.filter((x) => KODE_PROV.get(norm(x.provinsi)) === pv && norm(x.nama).replace(/^(kota|kabupaten|kab) /, '') === n);
  const x = c.find((y) => y.tipe === 'kota') || c[0];
  return { kota: kota.replace(/^(Kota|Kabupaten) /, ''), ll: x ? [x.lng, x.lat] : null };
}

export function bangun({ masukan, org, proyek, pusat, adaBerkas = () => false }) {
  const wkProyek = new Map();
  for (const p of kanonik(proyek).filter(aktif)) if (p.prov_kode) for (const id of [p.id, ...(p.id_kembar || [])]) wkProyek.set(id, p.prov_kode);
  const alih = {};
  for (const k of masukan.kembar) for (const id of k.digabung) alih[id] = k.dipertahankan;
  const peta = new Map(org.baris.map((o) => [o.id, o]));
  const gabungan = (id) => [peta.get(id), ...Object.entries(alih).filter((x) => x[1] === id).map((x) => peta.get(x[0]))].filter(Boolean);
  const wkDari = (os) => [...new Set(os.flatMap((o) => (o.proyek_ids || []).map((i) => wkProyek.get(i)).filter(Boolean)))].sort();
  const logoRepo = (id, o) => logoOrg(id, o?.nama, o?.logo).find(adaBerkas) || null;

  const baris = [], dipakai = new Set();
  for (const s of masukan.startup) {
    const oid = s.org_id ? alih[s.org_id] || s.org_id : null, os = oid ? gabungan(oid) : [];
    const id = oid || 'st-' + slug(s.nama);
    if (oid) dipakai.add(oid);
    const pv = s.prov_kode || null, { kota, ll } = titikKota(s.kota, pv, pusat);
    const sendiri = `/img/logo/startup/${id}.png`;
    baris.push({
      id, n: s.nama, st: 1, o: oid && peta.has(oid) ? oid : null,
      sk: SEKTOR.filter((x) => s.sektor.includes(x)), th: TAHAP.filter((x) => s.tahap_rantai.includes(x)),
      pv, ko: kota, ll, wk: [...new Set([...(s.wilayah_kerja || []), ...wkDari(os)])].sort(), t: s.tahun_berdiri ?? null,
      lg: adaBerkas(sendiri) ? sendiri : os.map((o) => logoRepo(o.id, o)).find(Boolean) || null,
      ...(s.induk_luar ? { luar: 1 } : {}), ...(s.induk ? { induk: s.induk } : {}), ...(s.status !== 'aktif' ? { status: s.status === 'diambil_alih' ? 'alih' : 'ragu' } : {}),
      k: s.kerja, w: urlSah(s.situs) ? s.situs : null, sb: s.sumber.filter((x) => urlSah(x.url)).map((x) => [x.nama, x.url]),
      ...(s.pendanaan?.length ? { pd: s.pendanaan.map((p) => [p.tahun, p.tahap, p.nilai_usd, p.url]) } : {}),
    });
  }

  const tak = { sektor: 0, tahap: 0, keduanya: 0, sumber: 0 };
  for (const o of org.baris) {
    if (!KATEGORI.includes(o.kategori?.kode) || alih[o.id] || dipakai.has(o.id)) continue;
    const os = gabungan(o.id);
    const sk = petakan(os.flatMap((x) => x.kepakaran || []), KE_SEKTOR, SEKTOR), th = petakan(os.flatMap((x) => [...(x.peran_rantai || []), x.id]), { ...KE_TAHAP, ...TAHAP_ID }, TAHAP);
    if (!sk.length || !th.length) { tak[!sk.length && !th.length ? 'keduanya' : !sk.length ? 'sektor' : 'tahap']++; continue; }
    const sumber = [...new Map(os.flatMap((x) => x.sumber || []).filter((x) => urlSah(x.url)).map((x) => [x.url, x])).values()].slice(0, 2);
    if (!sumber.length) { tak.sumber++; continue; }
    const pv = KODE_PROV.get(norm(o.lokasi?.provinsi)) || null, { kota, ll } = titikKota(o.lokasi?.kota, pv, pusat);
    const teks = o.deskripsi || null;
    baris.push({
      id: o.id, n: o.nama, st: 0, o: o.id, sk, th, pv, ko: kota, ll, wk: wkDari(os), t: o.tahun_berdiri ?? null,
      lg: os.map((x) => logoRepo(x.id, x)).find(Boolean) || null,
      k: teks ? { id: teks } : null, w: urlSah(o.situs) ? o.situs : null, sb: sumber.map((x) => [x.jenis === 'situs-resmi' || x.id === 'situs' ? 'Situs resmi' : new URL(x.url).hostname.replace(/^www\./, ''), x.url]),
    });
  }
  for (const r of baris) if (LOGO_TERANG.has(r.lg)) r.lgg = 1;
  baris.sort((a, b) => b.st - a.st || !!b.lg - !!a.lg || a.n.localeCompare(b.n, 'id'));
  return { dibangun_pada: [masukan.diperiksa, org.dibangun_pada].filter(Boolean).sort().at(-1), diperiksa: masukan.diperiksa, tak, alih, baris };
}

export const bacaSumber = () => ({
  masukan: baca('data/peta_startup.json'), org: baca('public/data/organisasi.json'), proyek: baca('public/data/proyek_terpadu.json'), pusat: baca('data/geo/pusat-wilayah.json'),
  adaBerkas: ada,
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const d = bangun(bacaSumber());
  fs.writeFileSync(path.join(AKAR, 'public/data/peta_startup.json'), JSON.stringify(d) + '\n');
  console.log(`peta_startup: ${d.baris.filter((b) => b.st).length} startup, ${d.baris.filter((b) => !b.st).length} organisasi lain, tak terpetakan ${JSON.stringify(d.tak)}`);
}
