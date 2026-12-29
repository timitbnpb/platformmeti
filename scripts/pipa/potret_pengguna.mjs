#!/usr/bin/env node
// Potret untuk pengguna, turunan dari potret publik yang sudah ada (tanpa jaringan, tanpa jam: tanggal dari masukan).
//   public/data/kesegaran_publik.json      kesegaran per dataset tanpa detail internal (butir 51)
//   public/data/riwayat_publik.json        500 perubahan angka terbaru (butir 53)
//   public/data/banding_provinsi.json      pelengkap /banding provinsi: realisasi EBT, tarif/BPP, jaringan (butir 76)
//   public/data/kabkota/<prov>.json + indeks.json   profil 514 kabupaten/kota, satu berkas per provinsi (butir 89)
// Pakai: node scripts/pipa/potret_pengguna.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AKAR = fileURLToPath(new URL('../../', import.meta.url));
const D = path.join(AKAR, 'public/data');
const J = (f) => JSON.parse(fs.readFileSync(path.join(D, f), 'utf8'));
const tulis = (f, o) => { const p = path.join(D, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, JSON.stringify(o) + '\n'); };
const bulat = (v, n = 1) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v * 10 ** n) / 10 ** n : null);
const POLA_PRIBADI = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[a-z]{2,}|(?<![\d.])(?:\+62|08)\d{8,11}(?!\d)/;

/* ---------- butir 51: kesegaran ---------- */
const NAMA = {
  organisasi: ['Direktori organisasi', 'Organization directory'], orang: ['Direktori pakar dan tokoh', 'Experts and figures directory'],
  proyek: ['Proyek energi', 'Energy projects'], regulasi: ['Regulasi', 'Regulations'], pendanaan: ['Pendanaan', 'Funding'], berita: ['Berita', 'News'],
  inovasi: ['Inovasi', 'Innovation'], program: ['Program nasional', 'National programmes'], pendanaan_internasional: ['Pendanaan internasional', 'International funding'],
  kalender: ['Kalender acara', 'Events calendar'], tarif_harga: ['Tarif listrik', 'Electricity tariffs'], karbon: ['Karbon', 'Carbon'], keuangan: ['Tarif, BPP, dan pembiayaan hijau', 'Tariffs, BPP and green finance'],
  kebijakan_info: ['Informasi kebijakan', 'Policy information'], insentif: ['Insentif', 'Incentives'], kapasitas_tren: ['Tren kapasitas pembangkit', 'Generation capacity trend'],
};
const STATUS = { segar: 'segar', perlu: 'lambat', basi: 'gagal' };

export function kesegaranPublik(k = J('kesegaran.json')) {
  const baris = k.dataset.filter((x) => NAMA[x.kunci]).map((x) => ({
    id: x.kunci,
    nama: { id: NAMA[x.kunci][0], en: NAMA[x.kunci][1] },
    sumber: x.sumber.map((s) => s.domain),
    tanggal_panen_terakhir: x.dibangun,
    umur_hari: x.umur,
    jadwal: { target_hari: x.segar, basi_hari: x.basi, id: `Diperbarui paling lambat tiap ${x.segar} hari`, en: `Refreshed at least every ${x.segar} days` },
    status: STATUS[x.status],
  }));
  const ringkas = { segar: 0, lambat: 0, gagal: 0 };
  for (const b of baris) ringkas[b.status]++;
  return {
    lapis: 'publik', dibangun_pada: k.dibangun_pada, jumlah: baris.length, ringkas,
    metode: { id: 'Status dari umur potret terhadap target pembaruan: segar (dalam target), lambat (lewat target, belum lewat batas basi), gagal (lewat batas basi: potret tidak diperbarui). Tanpa detail teknis internal.', en: 'Status from snapshot age against the refresh target: segar (on target), lambat (past target, not yet stale), gagal (past the stale limit: snapshot not refreshed). No internal technical detail.' },
    sumber: { jenis: 'turunan-pipeline', dari: '/data/kesegaran.json', tanggal: k.dibangun_pada, tingkat_bukti: 'resmi' },
    baris,
  };
}

/* ---------- butir 53: riwayat perubahan ---------- */
const DS_PRIBADI = new Set(['orang']);
export function riwayatPublik(r = J('riwayat/perubahan_terbaru.json'), batas = 500) {
  const ok = (c) => !DS_PRIBADI.has(c.d) && c.m !== 'lain' && !POLA_PRIBADI.test(`${c.n} ${c.a} ${c.b}`) && (!c.u || /^https:\/\//.test(c.u));
  const baris = r.perubahan.filter(ok).slice(0, batas).map((c) => ({
    dataset: c.d, id: c.id, nama: c.n, jenis: c.j, kolom: c.m || null, lama: c.a || null, baru: c.b || null, tanggal: c.t, sumber: c.u || null,
  }));
  return {
    lapis: 'publik', dibangun_pada: r.dibangun_pada, jumlah: baris.length, jumlah_total_30_hari: r.jumlah_total, batas, awal: r.awal,
    jenis: { tambah: 'baris baru', hapus: 'baris dicabut', ubah: 'nilai kolom berganti (lama -> baru)' },
    catatan: { id: 'Dataset orang tidak dimuat. Urutan: tanggal terbaru, lalu bobot kepentingan. Baris "tambah" dan "hapus" tidak punya nilai lama/baru.', en: 'The people dataset is not included. Order: newest date, then importance weight. "tambah" and "hapus" rows have no old/new value.' },
    sumber: { jenis: 'turunan-pipeline', dari: '/data/riwayat/perubahan_terbaru.json', tanggal: r.dibangun_pada, tingkat_bukti: 'resmi' },
    baris,
  };
}

/* ---------- butir 76: pelengkap banding provinsi ---------- */
export function bandingProvinsi(W = J('wilayah.json'), P = J('peluang.json'), A = J('desa_akses.json')) {
  const pl = new Map(P.baris.map((b) => [b.kode, b])), ak = new Map(A.provinsi.map((b) => [b.kode, b]));
  const baris = W.baris.map((w) => {
    const p = pl.get(w.kode), a = ak.get(w.kode), kap = w.listrik?.kapasitas_jenis_mw, ebt = w.terpasang_mw?.nilai ?? null;
    const bpp = p?.bpp, nas = bpp?.nasional_rp_kwh ?? null;
    // Pangsa: pembilang dan penyebut setahun dan sesumber (Tabel 16 edisi 2025, sama dengan rued_capaian).
    const ebtSistem = kap ? ['plta', 'pltb', 'plt_bio', 'pltp', 'plts'].reduce((s, j) => s + (kap[j] || 0), 0) : null;
    return {
      kode: w.kode, nama: w.nama,
      ebt: { terpasang_mw: ebt, per_teknologi_mw: w.per_teknologi_mw ?? null, tahun: w.terpasang_mw?.tahun ?? null, sumber_id: 'heesi2025' },
      sistem: { kapasitas_total_mw: kap?.total ?? null, ebt_mw: ebtSistem, tahun: kap?.tahun ?? null, pangsa_ebt_persen: kap?.total ? bulat((ebtSistem / kap.total) * 100) : null, sumber_id: 'statlistrik2025', tingkat_bukti: 'EST', catatan: 'Kapasitas energi terbarukan dibagi kapasitas semua jenis, keduanya Statistik Ketenagalistrikan 2025' },
      tarif: {
        bpp_rp_kwh: bpp?.nilai_rp_kwh ?? null, tahun_bpp: bpp?.tahun_bpp ?? null, kepmen: bpp?.kepmen ?? null, nasional_rp_kwh: nas,
        selisih_persen_vs_nasional: bpp?.nilai_rp_kwh != null && nas ? bulat(((bpp.nilai_rp_kwh - nas) / nas) * 100) : null,
        faktor_lokasi: p?.faktor_lokasi?.F ?? null, sumber_id: 'kepmen-bpp', sumber_faktor_id: 'perpres112',
      },
      jaringan: {
        rasio_elektrifikasi_persen: w.rasio_elektrifikasi?.nilai ?? null, tahun_rasio: w.rasio_elektrifikasi?.tahun ?? null,
        desa_berlistrik_persen: a?.persen_berlistrik ?? null, desa_non_pln_persen: a?.persen_non_pln ?? null, jumlah_desa: a?.jumlah_desa ?? null, tahun_desa: A.tahun_data ?? null,
        // Basis kedua: rumah tangga menurut sumber penerangan (BPS Susenas), beda definisi dari rasio elektrifikasi ESDM.
        rt_pln_persen: w.penerangan?.pln ?? null, rt_non_pln_persen: w.penerangan?.non_pln ?? null, rt_tanpa_listrik_persen: w.penerangan?.tanpa ?? null, tahun_rt: w.penerangan?.tahun ?? null,
        sumber_id: 'statlistrik2024',
      },
    };
  });
  const sumber = [
    { id: 'heesi2025', judul: 'Handbook of Energy and Economic Statistics of Indonesia 2025, Tabel 6.4.9', url: 'https://www.esdm.go.id/assets/media/content/content-handbook-of-energy-and-economic-statistics-of-indonesia-2025.pdf', tanggal: W.dibangun_pada, tingkat_bukti: 'resmi' },
    { id: 'statlistrik2024', judul: 'Statistik Ketenagalistrikan 2024, Ditjen Ketenagalistrikan ESDM (Tabel 7, 9, 22)', url: 'https://gatrik.esdm.go.id/gatrik/gatrik-api//storage/migrasi/download_index/files/91fa8-buku-statistik-ketenagalistrikan-2024.pdf', tanggal: W.dibangun_pada, tingkat_bukti: 'resmi' },
    { id: 'statlistrik2025', judul: 'Statistik Ketenagalistrikan 2025, Ditjen Ketenagalistrikan ESDM (Tabel 16)', url: 'https://gatrik.esdm.go.id/gatrik/gatrik-api//storage/2026/download/dokumen/7VS0EaZOxl_02122026022802.pdf', tanggal: W.dibangun_pada, tingkat_bukti: 'resmi' },
    { id: 'bps-penerangan', judul: 'BPS Susenas, Persentase Rumah Tangga Menurut Provinsi dan Sumber Penerangan 2025', url: 'https://www.bps.go.id/id/statistics-table/2/NzgxIzI=/persentase-rumah-tangga-menurut-provinsi-dan-sumber--penerangan--persen-.html', tanggal: '2026-12-25', tingkat_bukti: 'resmi' },
    { id: 'kepmen-bpp', judul: 'Kepmen ESDM 169.K/HK.02/MEM.M/2021 (BPP pembangkitan 2020), transkripsi di data peluang METI', url: 'https://jdih.esdm.go.id/', tanggal: W.dibangun_pada, tingkat_bukti: 'resmi' },
    { id: 'perpres112', judul: 'Perpres 112/2022 Lampiran II (faktor lokasi F)', url: 'https://peraturan.bpk.go.id/Details/225308', tanggal: W.dibangun_pada, tingkat_bukti: 'resmi' },
  ];
  return { lapis: 'publik', dibangun_pada: W.dibangun_pada, jumlah: baris.length, sumber, baris };
}

/* ---------- butir 89: profil kabupaten/kota ---------- */
const kunciKab = (s) => String(s).toLowerCase().replace(/^(kabupaten|kota|kab\.?)\s+/, '').replace(/[^a-z]/g, '');
const ambil = (m, k) => m.get(k) || m.set(k, []).get(k);
export function kabkota(R = J('radar_kabupaten.json'), W = J('wilayah.json'), M = J('desa_energi_mandiri.json'), I = J('desa_energi.json')) {
  const namaProv = new Map(W.baris.map((w) => [w.kode, w.nama]));
  const idm = new Map(I.baris.map((b) => [b.kode, b]));
  const sumber = Object.fromEntries(R.sumber.map((s) => [s.id, s]));
  /* kasus desa energi: cocok bila kunci nama kabupaten + provinsi sama dan tak ambigu */
  const per = new Map();
  for (const b of R.baris) ambil(per, b.prov + '|' + kunciKab(b.nama)).push(b.kode);
  const kasus = new Map();
  for (const d of M.baris) {
    if (!d.kabupaten) continue;
    const kode = per.get(d.kode_prov + '|' + kunciKab(d.kabupaten)) || [];
    if (kode.length !== 1) continue;
    ambil(kasus, kode[0]).push({ id: d.id, nama: d.nama, jenis: d.jenis, status: d.status, tahun_bangun: d.tahun_bangun ?? null, tahun_henti: d.tahun_henti ?? null, sumber_judul: d.sumber?.judul ?? null, sumber_penerbit: d.sumber?.penerbit ?? null, sumber_url: d.sumber?.url ?? null, sumber_tanggal: d.sumber?.tanggal ?? null });
  }
  const dasarSumber = ['daftar', 'peluang', 'atlas', 'akses', 'paket'].map((id) => ({ id, judul: sumber[id].judul, url: sumber[id].url, tanggal: sumber[id].tanggal, ...(sumber[id].lisensi ? { lisensi: sumber[id].lisensi } : {}) }));
  const profil = R.baris.map((b) => {
    const pv = R.provinsi[b.prov];
    const bukti = b.dasar === 'provinsi'
      ? { id: 'Skor memakai data tingkat provinsi yang diwarisi: tidak ada proyek, AMDAL, atau Perda yang cocok dengan nama kabupaten/kota ini.', en: 'Score uses inherited province-level data: no project, EIA or regional regulation matched this regency/city name.' }
      : { id: 'Proyek, AMDAL, dan Perda dihitung dari teks yang menyebut nama kabupaten/kota ini (pencocokan nama, bukan koordinat).', en: 'Projects, EIA and regional regulations counted from text naming this regency/city (name matching, not coordinates).' };
    return {
      kode: b.kode, nama: b.nama, jenis: b.jenis,
      provinsi: { kode: b.prov, nama: namaProv.get(b.prov) ?? pv?.nama ?? null },
      radar: { skor: b.skor, skor_tek: b.skor_tek, dasar: b.dasar, tingkat_bukti: R.tingkat_bukti },
      proyek: b.kab ? { jumlah: b.kab.proyek_n, mw: bulat(b.kab.proyek_mw), amdal: b.kab.amdal_n, perda: b.kab.perda_n, sumber_id: 'paket' } : null,
      warisan_provinsi: { pvout_kwh_per_kwp_tahun: pv?.mentah.pvout ?? null, bpp_rp_kwh: pv?.mentah.bpp ?? null, faktor_lokasi: pv?.mentah.harga ?? null, desa_belum_terlayani_pln_persen: pv?.mentah.akses ?? null, catatan: 'nilai provinsi, sama untuk semua kabupaten/kota di provinsi ini' },
      desa_energi: { idm_maju_mandiri_provinsi_persen: idm.get(b.prov)?.persen_maju_mandiri_2024 ?? null, tahun_idm: idm.get(b.prov)?.tahun ?? null, kasus: kasus.get(b.kode) || [] },
      catatan_bukti: bukti,
    };
  });
  const perProv = new Map();
  for (const p of profil) ambil(perProv, p.provinsi.kode).push(p);
  const berkas = {};
  for (const [k, v] of [...perProv].sort((a, z) => a[0].localeCompare(z[0]))) {
    berkas[`kabkota/${k}.json`] = { lapis: 'publik', dibangun_pada: R.dibangun_pada, provinsi: k, jumlah: v.length, tingkat_bukti: R.tingkat_bukti, metode: R.metode.rumus, sumber: dasarSumber, celah: R.celah, baris: v };
  }
  berkas['kabkota/indeks.json'] = {
    lapis: 'publik', dibangun_pada: R.dibangun_pada, jumlah: profil.length, tingkat_bukti: R.tingkat_bukti,
    kolom: ['kode', 'nama', 'jenis', 'prov', 'skor'], baris: profil.map((p) => [p.kode, p.nama, p.jenis, p.provinsi.kode, p.radar.skor]),
  };
  return berkas;
}

export function semua() {
  return { 'kesegaran_publik.json': kesegaranPublik(), 'riwayat_publik.json': riwayatPublik(), 'banding_provinsi.json': bandingProvinsi(), ...kabkota() };
}
export function periksa(b) {
  const g = [];
  for (const [f, o] of Object.entries(b)) {
    const s = JSON.stringify(o);
    if (s.includes('—')) g.push('em dash ' + f);
    if (POLA_PRIBADI.test(s)) g.push('data pribadi ' + f);
    if (Buffer.byteLength(s) > 2e6) g.push('> 2 MB ' + f);
  }
  return g;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const b = semua(), g = periksa(b);
  if (g.length) { console.error(g.join('\n')); process.exit(1); }
  for (const [f, o] of Object.entries(b)) tulis(f, o);
  console.log(`${Object.keys(b).length} berkas ditulis`);
}
