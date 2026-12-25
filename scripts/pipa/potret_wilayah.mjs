#!/usr/bin/env node
// Wilayah, ASEAN, dan rantai PLTS -> public/data/{wilayah,asean,rantai_plts}.json (lapis publik saja, statis, tanpa rute Worker).
// Masukan: data-panen/wilayah/{provinsi,asean}.jsonl, data-panen/perusahaan/perusahaan.jsonl, public/data/{proyek,regulasi,organisasi,orang,program}.json.
//   node scripts/pipa/potret_wilayah.mjs            bangun
//   node scripts/pipa/potret_wilayah.mjs --selftest
//   node scripts/pipa/potret_wilayah.mjs emisi      hanya emisi pembangkit per provinsi (tanpa data-panen)
//   node scripts/pipa/potret_wilayah.mjs kapasitas  hanya kapasitas terpasang per jenis (data/strategis/kelistrikan_2025.json) di wilayah.json
//   node scripts/pipa/potret_wilayah.mjs bps        hanya penduduk, PDRB, penerangan BPS dari data/wilayah_bps.json
import { petaKapasitas } from './statistik_pln.mjs';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { aktif, barisRinci, terbarukan } from '../../public/inti/agregat_proyek.js';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const jsonl = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
const pub = (n) => JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data', n), 'utf8'));
const TANGGAL = process.env.TANGGAL_BANGUN || '2026-11-07';

// titik pusat kota (perkiraan, pengetahuan umum; bukan lokasi pabrik) untuk peta pabrikan
export const KOTA = {
  Bandung: [-6.917, 107.619], 'Kabupaten Bandung': [-7.02, 107.55], Bekasi: [-6.235, 106.992], Kendal: [-6.92, 110.2], Demak: [-6.89, 110.64],
  Batang: [-6.91, 109.73], Batam: [1.13, 104.05], Tangerang: [-6.178, 106.63], 'Tangerang Selatan': [-6.29, 106.71], Bogor: [-6.595, 106.8],
  Jakarta: [-6.2, 106.82], Pasuruan: [-7.645, 112.9], Mojokerto: [-7.47, 112.43], Kudus: [-6.8, 110.84],
};
const ALIAS = { 'daerah khusus ibukota jakarta': 'DKI Jakarta', 'daerah istimewa yogyakarta': 'DI Yogyakarta', 'bangka belitung': 'Kepulauan Bangka Belitung' };
export const namaProv = (s) => ALIAS[String(s || '').toLowerCase()] || s;
const nilai = (x) => (x && x.nilai != null ? x.nilai : null);
const sm = (x) => (x && x.nilai != null ? { nilai: x.nilai, satuan: x.satuan, tahun: x.tahun, sumber: x.sumber, halaman: x.halaman, url: x.sumber_url, tanggal: x.tanggal_periksa } : null);
const kosong = (x) => ({ nilai: null, alasan: x?.alasan_kosong || null, tanggal: x?.tanggal_periksa || TANGGAL });

/* pengembang seperti proyek.js: "IPP", "SH-PLN" dan sejenisnya bukan nama perusahaan */
const GENERIK = /^(ipp|sh-pln|pln|swasta|pemerintah|-)$/i;
export function pengembang(p) {
  const ph = p.pihak || {}, daftar = ph.pemilik || ph.pengembang || Object.values(ph)[0] || [], x = daftar[0];
  if (!x || !x.nilai) return null;
  const n = x.nilai.trim();
  return { nama: /^(sh-)?pln$/i.test(n) ? 'PLN' : x.nilai, id: x.organisasi_id || null, generik: GENERIK.test(n) || /bukan nama perusahaan/i.test(x.catatan || '') };
}
const normOrg = (s) => String(s || '').toLowerCase().replace(/\(persero\)|\btbk\b|\bpt\b|[^a-z]/g, '');
export function cariOrg(org, nama) {
  const k = normOrg(nama); if (k.length < 6) return null;
  const o = org.find((x) => { const n = normOrg(x.nama); return n === k || n.startsWith(k) || (n.length >= 12 && k.startsWith(n)); });
  return o ? { id: o.id, nama: o.nama, logo: o.logo || null } : null;
}
// Koreksi RUED: teks perda (public/data/rued.json, bukti resmi) menang atas heuristik panen untuk angka target
// pada perda dan tahun yang SAMA, hanya baris tanpa perlu_tinjau. Riau 2050: panen 44,63 -> teks perda 46,64.
export function koreksiKandidat(kandidat, ruedBaris) {
  const k = (kandidat || []).map((x) => ({ ...x }));
  if (!ruedBaris || ruedBaris.perlu_tinjau || !ruedBaris.target) return k;
  const t = ruedBaris.target, akhir = t.ebt_akhir;
  for (const [tahun, persen] of [[2025, t.ebt_2025_persen], [akhir?.tahun, akhir?.persen]]) {
    if (tahun == null || persen == null) continue;
    const a = k.find((x) => x.tahun === tahun);
    if (a) a.persen = persen; else k.push({ tahun, persen });
  }
  return k;
}
/** Proyek per provinsi dari baris kanonik (barisRinci): {per: Map(nama -> baris), tanpa: jumlah tanpa provinsi}. profil false = tanpa halaman /p. */
export function proyekProvinsi(proyek, org) {
  const per = new Map(); let tanpa = 0;
  for (const x of proyek) {
    if (!aktif({ status: x.status?.[0]?.nilai })) continue;   // E-37: ditunda dan dibatalkan tidak masuk jumlah
    const k = namaProv(x.lokasi?.provinsi);
    if (!k) { tanpa++; continue; }
    (per.get(k) || per.set(k, []).get(k)).push({ id: x.id, nama: x.nama, teknologi: x.teknologi, mw: x.kapasitas?.[0]?.nilai ?? null, satuan: x.kapasitas?.[0]?.satuan ?? null, status: x.status?.[0]?.nilai ?? null, program: x.program_ids || [], nama_lain: (x.nama_lain || []).filter((n) => /^PLT[A-Za-z]*\s/.test(n)).slice(0, 3), peng: pengembang(x), lat: x.lokasi?.lat != null ? +x.lokasi.lat.toFixed(4) : null, lng: x.lokasi?.lng != null ? +x.lokasi.lng.toFixed(4) : null, presisi: x.lokasi?.presisi || null, ...(x.profil ? {} : { profil: false }) });
  }
  return { per, tanpa };
}

/** E-37: MW utama hanya energi terbarukan; penyimpanan dan nuklir ditulis terpisah. ps = hasil proyekProvinsi (sudah aktif). */
export function mwProyek(ps) {
  const jml = (f) => Math.round(ps.filter(f).reduce((s, x) => s + (x.mw || 0), 0) * 10) / 10;
  return { mw_proyek: jml((x) => terbarukan({ tek: x.teknologi })), mw_penyimpanan: jml((x) => x.teknologi === 'penyimpanan'), mw_nuklir: jml((x) => x.teknologi === 'nuklir') };
}

/* Penduduk, PDRB, dan sumber penerangan resmi BPS (data/wilayah_bps.json) menggantikan angka kutipan Wikipedia; ibu kota dan luas tetap. */
export function terapkanBps(baris, bps) {
  const urut = [...baris].sort((a, b) => (bps.baris[b.kode]?.pdrb_miliar ?? 0) - (bps.baris[a.kode]?.pdrb_miliar ?? 0)).map((b) => b.kode);
  return baris.map((b) => {
    const x = bps.baris[b.kode];
    if (!x) throw new Error('tanpa baris BPS: ' + b.kode);
    const src = (k) => ({ ...bps.sumber[k], tahun: bps.tahun, tanggal: bps.tanggal_ambil, tingkat_bukti: 'resmi' });
    return {
      ...b,
      identitas: { ...b.identitas, penduduk: x.penduduk, penduduk_tahun: bps.tahun, penduduk_sumber: src('penduduk'),
        pdrb: { triliun: Math.round(x.pdrb_miliar / 100) / 10, tahun: bps.tahun, peringkat: urut.indexOf(b.kode) + 1, ...src('pdrb') },
        pdrb_per_kapita_juta: Math.round(x.pdrb_per_kapita_ribu / 100) / 10, pdrb_per_kapita_sumber: src('pdrb_per_kapita') },
      penerangan: { pln: x.rt_pln, non_pln: x.rt_non_pln, tanpa: x.rt_tanpa_listrik, ...src('penerangan') },
    };
  });
}
const BPS = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'data/wilayah_bps.json'), 'utf8'));

/** Kapasitas terpasang per jenis edisi terbaru menggantikan hasil panen (Statistik 2024); idempoten. */
export function terapkanKapasitas(baris, benih = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/strategis/kelistrikan_2025.json'), 'utf8'))) {
  const per = new Map(benih.baris.map((r) => [r.kode, r.kapasitas_mw]));
  return baris.map((b) => {
    const k = per.get(b.kode);
    if (!k) return b;
    const p = petaKapasitas(k);
    const jenis = { pltu: p['PLTU/MT'], pltg: p['PLTG/GU/MG/MGU'], pltd: p.PLTD, plta: p['PLTA/M'], pltb: p.PLTB, plt_bio: p['PLT Bio'], pltp: p.PLTP, plts: p.PLTS, pltgb: p.PLTGB, plt_lain: p['PLT Lain'], total: p.total };
    return { ...b, listrik: { ...b.listrik, kapasitas_jenis_mw: { ...jenis, tahun: benih.tahun, sumber: `Statistik Ketenagalistrikan ${benih.tahun}, Ditjen Ketenagalistrikan ESDM`, halaman: benih.halaman.kapasitas_mw, url: benih.url, tanggal: benih.tanggal_ambil, tingkat_bukti: 'resmi' } } };
  });
}

export function bangunWilayah() {
  const ruedPub = fs.existsSync(path.join(ROOT, 'public/data/rued.json')) ? pub('rued.json').baris : [];
  const prov = jsonl('data-panen/wilayah/provinsi.jsonl');
  const atlas = new Map(jsonl('data-panen/wilayah/atlas.jsonl').map((a) => [String(a.kode), a]));
  const reg = pub('regulasi.json').baris, org = pub('organisasi.json').baris, orang = pub('orang.json').baris;
  const per = (a, f) => { const m = new Map(); for (const x of a) { const k = f(x); if (k) (m.get(k) || m.set(k, []).get(k)).push(x); } return m; };
  const terlacak = proyekProvinsi(barisRinci(pub('proyek_terpadu.json'), pub('proyek.json')), org);
  const pPerda = per(reg.filter((x) => x.jenis === 'perda' && /^Pemerintah Provinsi /.test(x.instansi_penerbit)), (x) => namaProv(x.instansi_penerbit.replace('Pemerintah Provinsi ', '')));
  const pOrg = per(org, (x) => namaProv(x.lokasi?.provinsi));
  const orgNama = new Map(org.map((o) => [o.nama, o]));
  const profil = new Map(fs.existsSync(path.join(ROOT, 'data-panen/wilayah/profil_provinsi.jsonl')) ? jsonl('data-panen/wilayah/profil_provinsi.jsonl').map((x) => [String(x.kode), x]) : []);
  const baris = prov.map((p) => {
    const pr = profil.get(String(p.kode)) || {};
    const ps = terlacak.per.get(p.nama) || [];
    const os = pOrg.get(p.nama) || [];
    const ids = new Set(os.map((o) => o.nama));
    const pk = orang.filter((o) => ids.has(o.organisasi_terkini)).map((o) => ({ id: o.id, nama: o.nama, jabatan: o.jabatan_terkini, organisasi: o.organisasi_terkini }));
    const r = p.rued || {};
    return {
      kode: String(p.kode), nama: p.nama, diperbarui: p.diperbarui,
      identitas: pr.identitas || null, listrik: pr.listrik ? { ...pr.listrik, pltp: pr.listrik.pltp ? { ...pr.listrik.pltp, daftar: pr.listrik.pltp.daftar.map((x) => ({ ...x, org: cariOrg(org, x.pemilik) })) } : null } : null,
      terpasang_mw: sm(p.terpasang), per_teknologi_mw: p.terpasang?.per_teknologi_mw || {},
      rasio_elektrifikasi: sm(p.rasio_elektrifikasi),
      potensi_panas_bumi: sm(p.potensi?.['panas-bumi']),
      potensi_lain: Object.fromEntries(Object.entries(p.potensi || {}).filter(([k, v]) => k !== 'panas-bumi' && nilai(v) == null).map(([k, v]) => [k, kosong(v)])),
      rued: r.perda ? { perda: r.perda, url: r.url_sumber, target_ebt_persen: r.target_ebt_persen ?? null, kandidat: koreksiKandidat(r.kandidat, ruedPub.find((x) => x.kode === String(p.kode) && x.perda === r.perda)).map((k) => ({ tahun: k.tahun, persen: k.persen })), tanggal: r.tanggal_periksa, catatan_kosong: r.target_ebt_persen == null ? r.ekstraksi || null : null } : { ...kosong(r), perda: null },
      jumlah_proyek: ps.length, ...mwProyek(ps), proyek: ps,
      perda: (pPerda.get(p.nama) || []).map((x) => ({ id: x.id, nomor: x.nomor, tahun: x.tahun, judul: x.judul, status: x.status, url: x.url_sumber })),
      organisasi: os.map((o) => ({ id: o.id, nama: o.nama, kategori: o.kategori?.label || null, kode: o.kategori?.kode || null, kota: o.lokasi?.kota || null, logo: o.logo || null })),
      pakar: pk,
      surya_atlas: atlas.get(String(p.kode)) ? (({ titik, surya_pvout_kwh_per_kwp_tahun: pvout, ghi_kwh_per_m2_tahun: ghi, dni_kwh_per_m2_tahun: dni, gti_optimal_kwh_per_m2_tahun: gti, sudut_optimal_derajat: sudut, suhu_udara_c: suhu, lat, lon, sumber, sumber_url, tanggal_periksa, lisensi, tingkat_bukti, catatan }) => ({ label: 'indikasi satu titik (' + titik + '), BUKAN rata-rata provinsi', titik: { lat, lng: lon, keterangan: titik }, pvout_kwh_per_kwp_tahun: pvout, ghi_kwh_per_m2_tahun: ghi, dni_kwh_per_m2_tahun: dni, gti_optimal_kwh_per_m2_tahun: gti, sudut_optimal_derajat: sudut, suhu_udara_c: suhu != null ? Math.round(suhu * 10) / 10 : null, sumber, url: sumber_url, tanggal: tanggal_periksa, lisensi, tingkat_bukti, catatan }))(atlas.get(String(p.kode))) : null,
    };
  });
  return { lapis: 'publik', dibangun_pada: TANGGAL, jumlah: baris.length, proyek_tanpa_provinsi: terlacak.tanpa, baris: terapkanBps(baris, BPS()) };
}

/* ---------- detail per provinsi: public/data/wilayah/<kode>.json (berita, kalender, emisi, pakar; dimuat hanya di halaman profil) ---------- */
export const POLA = {
  'Aceh': /\bAceh\b/, 'DKI Jakarta': /\b(DKI\s+)?Jakarta\b/, 'DI Yogyakarta': /\bYogyakarta\b|\bDIY\b/, 'Kepulauan Riau': /\bKepulauan Riau\b|\bKepri\b/, 'Riau': /(?<!Kepulauan )\bRiau\b/,
  'Papua': /\bPapua\b(?!\s+(Barat|Selatan|Tengah|Pegunungan|Nugini|New))/, 'Papua Barat': /\bPapua Barat\b(?!\s+Daya)/, 'Maluku': /\bMaluku\b(?!\s+Utara)/, 'Kepulauan Bangka Belitung': /\bBangka Belitung\b|\bBabel\b/,
  'Sumatera Selatan': /\b(Sumatera|Sumatra)\s+Selatan\b|\bSumsel\b/, 'Sumatera Utara': /\b(Sumatera|Sumatra)\s+Utara\b|\bSumut\b/, 'Sumatera Barat': /\b(Sumatera|Sumatra)\s+Barat\b|\bSumbar\b/,
};
export const polaProv = (nama) => POLA[nama] || new RegExp('\\b' + nama.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b');
export function dalam(lng, lat, g) {
  const ring = (r) => { let d = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) d = !d; } return d; };
  const poli = (g.type === 'Polygon' ? [g.coordinates] : g.coordinates);
  return poli.some((p) => ring(p[0]) && !p.slice(1).some(ring));
}
/* Garis pantai provinsi.json disederhanakan: titik pesisir bisa jatuh tepat di luar poligon. Jarak (km) titik ke tepi poligon. */
export const BATAS_PESISIR_KM = 10;
export function jarakKm(lng, lat, g) {
  const kx = 111.32 * Math.cos((lat * Math.PI) / 180), ky = 110.57;
  let min = Infinity;
  for (const poli of g.type === 'Polygon' ? [g.coordinates] : g.coordinates) for (const r of poli) for (let i = 1; i < r.length; i++) {
    const ax = (r[i - 1][0] - lng) * kx, ay = (r[i - 1][1] - lat) * ky, dx = (r[i][0] - lng) * kx - ax, dy = (r[i][1] - lat) * ky - ay, L = dx * dx + dy * dy;
    const t = L ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / L)) : 0;
    min = Math.min(min, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return min;
}
/** Kode provinsi satu titik: poligon yang memuatnya, jika tidak ada yang tepinya terdekat (maks BATAS_PESISIR_KM); selebihnya null. */
export function provinsiTitik(lng, lat, geo) {
  const f = geo.find((x) => dalam(lng, lat, x.geometry));
  if (f) return String(f.properties.kode);
  let kode = null, min = BATAS_PESISIR_KM;
  for (const x of geo) { const d = jarakKm(lng, lat, x.geometry); if (d <= min) { min = d; kode = String(x.properties.kode); } }
  return kode;
}
/** Emisi pembangkit per provinsi: tiap pembangkit masuk paling banyak satu provinsi. */
export function emisiProvinsi(karbon, geo) {
  const per = new Map();
  for (const x of karbon) { const k = provinsiTitik(x.lng, x.lat, geo); if (k) (per.get(k) || per.set(k, []).get(k)).push(x); }
  return new Map([...per].map(([k, em]) => [k, {
    jumlah: em.length, total_tco2e: Math.round(em.reduce((s, x) => s + (x.emisi_tco2e || 0), 0)), tahun: em[0].tahun, sumber: em[0].sumber, url: 'https://climatetrace.org/', lisensi: em[0].lisensi, tanggal: em[0].tanggal, tingkat_bukti: em[0].tingkat_bukti,
    pembangkit: em.sort((a, b) => (b.emisi_tco2e || 0) - (a.emisi_tco2e || 0)).map((x) => ({ nama: x.nama, jenis: x.jenis_aset, mw: x.kapasitas_mw, emisi: x.emisi_tco2e, tahun: x.tahun, lat: x.lat, lng: x.lng })),
  }]));
}
const muatEmisi = () => emisiProvinsi(pub('karbon.json').baris.filter((x) => x.kelompok === 'pembangkit' && x.lat != null), JSON.parse(fs.readFileSync(path.join(ROOT, 'public/geo/provinsi.json'), 'utf8')).features);

export function bangunDetail() {
  const prov = jsonl('data-panen/wilayah/provinsi.jsonl');
  const berita = pub('berita.json').baris, kal = pub('kalender.json').baris, emisi = muatEmisi();
  const pakar = jsonl('data-panen/orang/pakar.jsonl');
  const out = {};
  for (const p of prov) {
    const kode = String(p.kode), re = polaProv(p.nama);
    const pk = pakar.filter((x) => x.afiliasi?.provinsi === kode).sort((a, b) => (b.h_index || 0) - (a.h_index || 0));
    out[kode] = {
      kode, nama: p.nama, dibangun_pada: TANGGAL,
      berita: berita.filter((b) => re.test(b.judul)).sort((a, b) => String(b.terbit).localeCompare(String(a.terbit))).slice(0, 8).map((b) => ({ judul: b.judul, url: b.url, media: b.media, terbit: String(b.terbit).slice(0, 10), kepakaran: b.kepakaran || [] })),
      kalender: kal.filter((k) => re.test(k.judul + ' ' + (k.mitra || ''))).map((k) => ({ tanggal: k.tanggal, judul: k.judul, jenis: k.jenis, url: k.sumber?.url || null })),
      emisi: emisi.get(kode) || null,
      pakar: { jumlah: pk.length, sumber: 'OpenAlex (afiliasi institusi terkini)', url: 'https://openalex.org/', tanggal: TANGGAL, daftar: pk.slice(0, 12).map((x) => ({ nama: x.nama, institusi: x.afiliasi?.institusi || null, topik: (x.kepakaran || []).map((k) => k.kode), h: x.h_index ?? null, url: x.sumber_url || null })) },
    };
  }
  return out;
}

const ekor = (a, n = 10) => (Array.isArray(a) ? a.slice(-n).map(({ tahun, nilai: v }) => ({ tahun, nilai: v })) : []);
const akhir = (a) => (Array.isArray(a) && a.length ? a[a.length - 1] : null);

export function bangunAsean() {
  const n = jsonl('data-panen/wilayah/asean.jsonl');
  const baris = n.map((c) => {
    const e = c.ember_via_owid || {}, ir = c.irena?.kapasitas_terpasang_mw?.['Total Renewable'], wb = c.world_bank || {};
    const tr = (e.tren || []).map((t) => ({ tahun: t.tahun, nilai: t.renewables_share_elec }));
    return {
      iso3: c.iso3, nama: c.nama,
      bauran_persen: akhir(tr), kapasitas_ebt_mw: akhir(ir), akses_persen: akhir(wb.akses_listrik_persen),
      tren_bauran: ekor(tr), tren_kapasitas: ekor(ir), tren_akses: ekor(wb.akses_listrik_persen),
    };
  });
  const s = n[0];
  return {
    lapis: 'publik', dibangun_pada: TANGGAL, jumlah: baris.length,
    sumber: {
      bauran: { sumber: s.ember_via_owid.sumber, url: s.ember_via_owid.sumber_url, lisensi: s.ember_via_owid.lisensi, tanggal: s.ember_via_owid.tanggal_periksa, keterangan: 'Porsi energi terbarukan, persen dari pembangkitan listrik' },
      kapasitas: { sumber: s.irena.sumber, url: s.irena.sumber_url, lisensi: s.irena.lisensi, tanggal: s.irena.tanggal_periksa, keterangan: 'Total Renewable, MW' },
      akses: { sumber: s.world_bank.sumber, url: s.world_bank.sumber_url, lisensi: s.world_bank.lisensi, tanggal: s.world_bank.tanggal_periksa, keterangan: 'EG.ELC.ACCS.ZS, persen penduduk' },
    },
    baris,
  };
}

export function bangunRantai() {
  const p = jsonl('data-panen/perusahaan/perusahaan.jsonl').filter((x) => x.sumber?.some((s) => s.id === 'tabel-modul'));
  const sumber = p[0].sumber.find((s) => s.id === 'tabel-modul');
  const slug = (n) => String(n).toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/\b(pt|tbk|persero)\b/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const adaLogo = (n) => fs.existsSync(path.join(ROOT, 'public/img/logo', slug(n) + '.png')) ? slug(n) : null;
  const pabrikan = p.map((x) => ({
    logo: adaLogo(x.nama), id: x.perusahaan_id, nama: x.nama, kota: x.kantor_pusat?.kota || null, provinsi: x.kantor_pusat?.provinsi || null,
    mwp: x.kapasitas_mwp_tahun, pasar: x.pasar, apamsi: x.apamsi, tkdn: x.tkdn, bmp: x.bmp,
  })).sort((a, b) => (b.mwp ?? -1) - (a.mwp ?? -1) || a.nama.localeCompare(b.nama));
  const jml = (f) => pabrikan.filter(f).reduce((s, x) => s + (x.mwp || 0), 0);
  const total = jml(() => true), lokal = jml((x) => x.pasar === 'lokal'), ekspor = jml((x) => x.pasar !== 'lokal');
  const lain = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/rantai_pasok_plts.json'), 'utf-8'));
  const prog = pub('program.json').baris.find((x) => x.id === 'plts-100gw');
  const kota = {};
  for (const x of pabrikan) if (x.kota && KOTA[x.kota]) { const k = (kota[x.kota] ||= { kota: x.kota, lat: KOTA[x.kota][0], lng: KOTA[x.kota][1], pabrik: 0, mwp: 0 }); k.pabrik++; k.mwp += x.mwp || 0; }
  return {
    lapis: 'publik', dibangun_pada: TANGGAL,
    sumber: { judul: sumber.judul, jenis: sumber.jenis, diterima: sumber.diterima, tingkat_bukti: sumber.tingkat_bukti, tanggal: sumber.tanggal_periksa },
    ringkas: { pabrikan: pabrikan.length, tanpa_kapasitas: pabrikan.filter((x) => x.mwp == null).length, total_mwp: total, lokal_mwp: lokal, ekspor_mwp: ekspor, ekspor_hanya_mwp: jml((x) => x.pasar === 'ekspor'), keduanya_mwp: jml((x) => x.pasar === 'keduanya') },
    program: {
      id: 'plts-100gw', nama: prog?.nama || 'PLTS 100 GWp', target_gwp: 100, tahap_awal_gwp: 5.3, tahap_awal_proyek: 14, jadwal_selesai: null,
      sumber: 'Laporan Menteri ESDM kepada Presiden, peluncuran dan groundbreaking Program PLTS 100 GWp (materi IndoEBTKE ConEx ke-12)', tanggal_sumber: '2026-08-25', tanggal: TANGGAL,
      terlacak: { proyek: prog?.jumlah_proyek ?? 0, mw: prog?.kapasitas_mw ?? 0, sumber: 'public/data/program.json (METI, bersumber RUPTL dan materi publik)' },
    },
    kota: Object.values(kota), pabrikan,
    // Fasilitas non-modul + proyek (data/rantai_pasok_plts.json); kunci tambahan, tidak dibaca layar lama.
    fasilitas_lain: lain.fasilitas, pembanding: lain.pembanding, tarif_as: lain.tarif_as, celah: lain.celah,
  };
}

function tulis(nama, o) { fs.writeFileSync(path.join(ROOT, 'public/data', nama), JSON.stringify(o) + '\n'); console.log(nama, (JSON.stringify(o).length / 1024).toFixed(0) + ' KB'); }

// hanya saat dijalankan langsung: mengimpor berkas ini (uji, proyek_terpadu) tidak boleh menulis ulang data
const langsung = process.argv[1] === fileURLToPath(import.meta.url);
if (langsung && process.argv.includes('--selftest')) {
  assert.deepEqual(koreksiKandidat([{ tahun: 2025, persen: 31.22 }, { tahun: 2050, persen: 44.63 }], { target: { ebt_2025_persen: 31.22, ebt_akhir: { tahun: 2050, persen: 46.64 } } }), [{ tahun: 2025, persen: 31.22 }, { tahun: 2050, persen: 46.64 }]);
  assert.deepEqual(koreksiKandidat([{ tahun: 2030, persen: 1 }], { perlu_tinjau: true, target: { ebt_akhir: { tahun: 2030, persen: 9 } } }), [{ tahun: 2030, persen: 1 }]);
  const w = bangunWilayah(), a = bangunAsean(), r = bangunRantai();
  assert.equal(w.jumlah, 38); assert.equal(a.jumlah, 10); assert.equal(r.ringkas.pabrikan, 40);
  assert.ok(r.fasilitas_lain.every((x) => x.sumber.length && x.sumber.every((u) => u.url && u.tanggal && u.tingkat_bukti)), 'fasilitas tanpa sumber');
  assert.equal(Math.round(r.ringkas.total_mwp / 100) / 10, 24.9); assert.equal(Math.round(r.ringkas.ekspor_mwp / 100) / 10, 18.3);
  assert.ok(w.baris.every((b) => b.rued.perda || b.rued.nilai === null));
  assert.ok(!JSON.stringify([w, a, r]).match(/[\w.]+@[\w.]+/), 'tanpa surel');
  console.log('selftest ok');
} else if (langsung && process.argv.includes('emisi')) {
  // Hanya blok emisi di wilayah/<kode>.json, dari karbon.json: tidak butuh data-panen.
  const emisi = muatEmisi(), dir = path.join(ROOT, 'public/data/wilayah');
  for (const f of fs.readdirSync(dir).filter((x) => /^\d+\.json$/.test(x))) {
    const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    d.emisi = emisi.get(d.kode) || null;
    fs.writeFileSync(path.join(dir, f), JSON.stringify(d) + '\n');
  }
} else if (langsung && process.argv.includes('kapasitas')) {
  const teks = fs.readFileSync(path.join(ROOT, 'public/data/wilayah.json'), 'utf8'), w = JSON.parse(teks);
  w.baris = terapkanKapasitas(w.baris);
  fs.writeFileSync(path.join(ROOT, 'public/data/wilayah.json'), JSON.stringify(w, null, /^\{\s*\n/.test(teks) ? 1 : 0) + (teks.endsWith('\n') ? '\n' : ''));
} else if (langsung && process.argv.includes('bps')) {
  // Hanya identitas dan penerangan di wilayah.json, format berkas dipertahankan.
  const teks = fs.readFileSync(path.join(ROOT, 'public/data/wilayah.json'), 'utf8'), w = JSON.parse(teks);
  w.baris = terapkanBps(w.baris, BPS());
  fs.writeFileSync(path.join(ROOT, 'public/data/wilayah.json'), JSON.stringify(w, null, /^\{\s*\n/.test(teks) ? 1 : 0) + (teks.endsWith('\n') ? '\n' : ''));
} else if (langsung) {
  tulis('wilayah.json', bangunWilayah());
  fs.mkdirSync(path.join(ROOT, 'public/data/wilayah'), { recursive: true });
  for (const [k, d] of Object.entries(bangunDetail())) fs.writeFileSync(path.join(ROOT, 'public/data/wilayah', k + '.json'), JSON.stringify(d) + '\n');
  console.log('wilayah/<kode>.json x38');
  tulis('asean.json', bangunAsean()); tulis('rantai_plts.json', bangunRantai());
}
