#!/usr/bin/env node
// public/data/beranda.json: potret ringan beranda (di bawah 40 KB), supaya beranda tidak memuat organisasi, orang, pustaka, proyek, dan berita penuh.
// Turunan murni dari public/data: tanpa jaringan dan tanpa jam (tanggal = dibangun_pada terbaru masukan). `asal` mencatat sumber tiap bagian.
// Jalankan sesudah angka_kunci.mjs:  node scripts/pipa/beranda.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { agregat, aktif, terbarukan, kanonik, lewatCod } from '../../public/inti/agregat_proyek.js';

const AKAR = fileURLToPath(new URL('../../', import.meta.url));
export const BATAS = 40 * 1024;
const BERKAS = ['angka_kunci', 'berita', 'berita_foto', 'regulasi', 'proyek_peristiwa', 'peristiwa_ebt', 'lelang', 'wkp', 'proyek_terpadu', 'wilayah', 'kalender', 'organisasi', 'orang', 'pustaka', 'katalog_data', 'proyek', 'rantai_plts', 'ruang_analisis', 'topik/indeks'];
export const muat = () => Object.fromEntries(BERKAS.map((f) => [f, JSON.parse(fs.readFileSync(`${AKAR}public/data/${f}.json`, 'utf8'))]));
const ANGKA = ['bauran_energi_primer', 'pangsa_listrik_terbarukan', 'kapasitas_terbarukan', 'target_ken_2030', 'target_ruptl_2034', 'emisi_listrik', 'proyek_terlacak', 'kapasitas_proyek',
  'kapasitas_surya', 'kapasitas_hidro', 'kapasitas_panas_bumi', 'kapasitas_bayu', 'kapasitas_bioenergi', 'rasio_elektrifikasi', 'regulasi_berlaku'];
const KATEGORI_LOGO = ['asosiasi', 'kementerian-lembaga', 'bumn', 'swasta', 'internasional', 'keuangan', 'perguruan-tinggi', 'think-tank', 'donor', 'lsm-yayasan', 'pemda', 'global'];

const rapi = (s) => String(s ?? '').replace(/\s*[\u2014\u00b7]\s*/g, ', ').replace(/\s+([,.:;?!])/g, '$1').replace(/\s+/g, ' ').trim().slice(0, 160);
const tanpaKosong = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v != null && v !== '' && v !== false));
const bulat = (v) => Math.round(v * 10) / 10;
/** Jumlah MW baris berkapasitas; null bila tidak ada satu pun (kosong bukan 0). */
const mw = (rows) => { const a = rows.filter((r) => r.mw != null); return a.length ? bulat(a.reduce((s, r) => s + r.mw, 0)) : null; };
const RENCANA = ['rencana', 'izin', 'pendanaan'];
// berita beranda wajib berkepakaran teknologi energi terbarukan; pembiayaan atau topik umum saja tidak cukup
const TEK_BERITA = new Set(['surya', 'bayu', 'hidro', 'panas-bumi', 'bioenergi', 'biomassa-sampah', 'laut', 'hidrogen', 'penyimpanan']);

function minggu(d, hari) {
  const lewat = (x) => x.tanggal && x.tanggal <= hari;
  const baru = (l, n) => l.filter(lewat).sort((a, b) => b.tanggal.localeCompare(a.tanggal) || a.judul.localeCompare(b.judul)).slice(0, n);
  // satu peristiwa, satu butir: judul yang diawali empat kata sama pada hari yang sama adalah liputan media lain
  const lihat = new Set(), sekali = (x) => { const k = x.tanggal + x.judul.toLowerCase().split(/[^\p{L}\d]+/u).filter(Boolean).slice(0, 4).join(' '); return lihat.has(k) ? false : lihat.add(k); };
  const berita = d.berita.baris.filter((b) => b.kepakaran?.some((k) => TEK_BERITA.has(k)) && b.bahasa === 'id' && (b.wilayah?.length || b.organisasi_ids?.length || b.proyek_ids?.length) && /^https:\/\//.test(b.url || '')).map((b) => tanpaKosong({
    jenis: 'berita', judul: rapi(b.judul), sumber: b.media, tanggal: String(b.terbit || '').slice(0, 10), tautan: b.url, teknologi: b.kepakaran.find((k) => TEK_BERITA.has(k)), provinsi: b.wilayah?.[0]?.prov, foto: d.berita_foto[b.id] ? b.gambar : null, luar: true,
  })).filter(sekali);
  const regulasi = d.regulasi.baris.map((r) => tanpaKosong({ jenis: 'regulasi', judul: rapi(r.judul), tanggal: r.tanggal_ditetapkan, tautan: '/regulasi?id=' + encodeURIComponent(r.id) }));
  const perProyek = [...new Map(d.proyek_peristiwa.baris.toSorted((a, b) => a.tanggal.localeCompare(b.tanggal)).map((r) => [r.proyek_id, r])).values()]; // satu butir per proyek
  const proyek = perProyek.map((r) => tanpaKosong({ jenis: 'proyek', judul: rapi(r.judul), tanggal: r.tanggal, tautan: '/p/' + r.proyek_id }));
  const peristiwa = d.peristiwa_ebt.baris.filter((r) => /^https:\/\//.test(r.sumber_url || '')).map((r) => tanpaKosong({
    jenis: 'peristiwa', judul: rapi(r.judul), tanggal: r.tanggal, tautan: r.sumber_url, provinsi: r.provinsi, luar: true,
  }));
  return [...baru(berita, 4), ...baru(regulasi, 3), ...baru(proyek, 3), ...baru(peristiwa, 3)].sort((a, b) => b.tanggal.localeCompare(a.tanggal)).slice(0, 12);
}

function peluang(d, tahun) {
  const sumberDari = (daftar, ids) => { const s = daftar.find((x) => ids.includes(x.id)); return s ? { nama: s.penerbit || s.judul, url: s.url } : null; };
  const urut = { penawaran: 0, pengumuman: 1, lelang: 1, rencana: 2 };
  const lelang = d.lelang.putaran.filter((r) => r.tahap in urut && r.tahun >= tahun - 1).map((r) => ({
    nama: rapi(r.nama), teknologi: r.teknologi, provinsi: r.lokasi?.kode_bps?.length === 1 ? d.wilayah.baris.find((w) => w.kode === r.lokasi.kode_bps[0])?.nama ?? null : null, mw: r.kapasitas_mw ?? null, tahap: r.tahap, tahun: r.tahun,
    tautan: '/lelang', sumber: sumberDari(d.lelang.sumber, [r.sumber_id, ...(r.sumber_ids || []), ...(r.riwayat || []).map((x) => x.sumber_id)]),
  }));
  const wkp = d.wkp.baris.filter((r) => r.status === 'lelang').map((r) => ({
    nama: 'WKP ' + r.nama, teknologi: 'panas-bumi', provinsi: r.provinsi ?? null, mw: r.rencana_mw ?? null, tahap: 'lelang', tahun: r.tahun, tautan: '/panas-bumi', sumber: sumberDari(d.wkp.sumber, r.sumber_ids || []),
  }));
  // entri lelang PSPE atau WKP yang sama dengan daftar WKP tidak ditulis dua kali
  const inti = (n) => n.toLowerCase().replace(/\b(lelang|pspe|wkp|panas bumi)\b/g, '').replace(/[^a-z]/g, '');
  const dipakai = new Set(wkp.map((r) => inti(r.nama)));
  return [...lelang.filter((r) => !dipakai.has(inti(r.nama))), ...wkp].filter((r) => r.sumber?.url)
    .sort((a, b) => urut[a.tahap] - urut[b.tahap] || b.tahun - a.tahun || (b.mw || 0) - (a.mw || 0) || a.nama.localeCompare(b.nama)).slice(0, 12);
}

function logo(organisasi) {
  const bobot = (o) => (o.proyek_ids?.length || 0) + (o.berita_ids?.length || 0);
  const antre = KATEGORI_LOGO.map((k) => organisasi.filter((o) => o.logo && o.kategori?.kode === k).sort((a, b) => bobot(b) - bobot(a) || a.nama.localeCompare(b.nama)));
  const hasil = [];
  for (let i = 0; hasil.length < 24 && antre.some((a) => a.length > i); i++) for (const a of antre) if (a[i] && hasil.length < 24) hasil.push({ id: a[i].id, nama: a[i].nama, kategori: a[i].kategori.kode, logo: a[i].logo });
  return hasil;
}

/* Isi katalog untuk beranda pengguna masuk: pelaku per jenis, delapan pintu, proyek terbaru, titik peta, dan cakupan data.
   Semua dihitung dari berkas yang sama dengan halaman tujuannya; titik memakai proyeksi beranda_peta.mjs. */
const PETA = { w: 960, h: 364, x0: 94.6, y0: -11.3, x1: 141.4, y1: 6.3 };
/** Titik [x, y, x, y, ...] pada kanvas peta; titik yang jatuh di piksel yang sama ditulis sekali. */
const titik = (rows) => [...new Set(rows.filter((r) => r.lng > PETA.x0 && r.lng < PETA.x1 && r.lat > PETA.y0 && r.lat < PETA.y1)
  .map((r) => Math.round(((r.lng - PETA.x0) / (PETA.x1 - PETA.x0)) * PETA.w) + ',' + Math.round(((PETA.y1 - r.lat) / (PETA.y1 - PETA.y0)) * PETA.h)))].flatMap((x) => x.split(',').map(Number));
const hitungPer = (arr, f) => { const m = {}; for (const x of arr) { const k = f(x); if (k) m[k] = (m[k] || 0) + 1; } return m; };
const turun = (m, n = 12) => Object.entries(m).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n);
const perTahun = (m) => Object.entries(m).filter(([k]) => /^\d{4}$/.test(k)).sort((a, b) => a[0].localeCompare(b[0])).slice(-12).map((x) => x[1]);
const besar = (a, n = 12) => a.filter(Number.isFinite).sort((x, y) => y - x).slice(0, n);
function katalog(d, rows) {
  const org = d.organisasi.baris, hidup = rows.filter(aktif), tahun = Number(String(d.proyek_terpadu.dibangun_pada).slice(0, 4));
  const bobot = (o) => (o.proyek_ids?.length || 0) + (o.berita_ids?.length || 0), adaLogo = (o) => o.logo && fs.existsSync(AKAR + 'public' + o.logo);
  const jenis = turun(hitungPer(org, (o) => o.kategori?.kode), 99).map(([k, n]) => ({ k, n,
    logo: org.filter((o) => o.kategori?.kode === k).sort((a, b) => !!adaLogo(b) - !!adaLogo(a) || bobot(b) - bobot(a) || a.nama.localeCompare(b.nama)).slice(0, 4).map((o) => tanpaKosong({ id: o.id, nama: rapi(o.nama).slice(0, 60), logo: adaLogo(o) ? o.logo : null })) }));
  const profil = new Set(d.proyek.baris.map((p) => p.id)), tgl = (r) => String(r.status_sumber?.tanggal || '');
  const orgTitik = org.filter((o) => Number.isFinite(o.lokasi?.lat)).map((o) => o.lokasi), proTitik = hidup.filter((r) => Number.isFinite(r.lat) && r.presisi !== 'provinsi');
  const lewat = rows.filter((r) => lewatCod(r, tahun)), rt = d.rantai_plts, topik = d['topik/indeks'].topik;
  return {
    pelaku: { total: org.length, tanpa_jenis: org.filter((o) => !o.kategori?.kode).length, jenis },
    pintu: {
      proyek: { n: hidup.length, seri: turun(hitungPer(hidup, (r) => r.tek)).map((x) => x[1]) },
      wilayah: { n: d.wilayah.baris.length, seri: besar(d.wilayah.baris.map((w) => w.terpasang_mw?.nilai)) },
      rantai: { n: rt.pabrikan.length, seri: besar(rt.pabrikan.map((p) => p.mwp)) },
      regulasi: { n: d.regulasi.baris.length, seri: perTahun(hitungPer(d.regulasi.baris, (r) => String(r.tahun))) },
      direktori: { n: org.length, seri: jenis.map((x) => x.n).slice(0, 12) },
      pustaka: { n: d.pustaka.baris.length, seri: perTahun(hitungPer(d.pustaka.baris, (x) => String(x.tanggal || '').slice(0, 4))) },
      topik: { n: topik.length, seri: besar(topik.map((x) => x.hitung?.organisasi || 0)) },
      analisis: { n: d.ruang_analisis.baris.length, seri: turun(hitungPer(d.ruang_analisis.baris, (x) => x.grup)).map((x) => x[1]) },
    },
    proyek_baru: hidup.filter((r) => profil.has(r.id)).sort((a, b) => tgl(b).localeCompare(tgl(a)) || (b.mw || 0) - (a.mw || 0) || a.nama.localeCompare(b.nama)).slice(0, 6)
      .map((r) => tanpaKosong({ id: r.id, nama: rapi(r.nama), tek: r.tek, status: r.status, mw: r.mw, prov: r.prov, prov_kode: r.prov_kode, tanggal: tgl(r) })),
    titik: { org: titik(orgTitik), proyek: titik(proTitik), n_org: orgTitik.length, n_proyek: proTitik.length },
    rantai: { mwp: rt.ringkas.total_mwp, lokal: rt.ringkas.lokal_mwp, ekspor: rt.ringkas.ekspor_mwp },
    lewat: { n: lewat.length, tek: turun(hitungPer(lewat, (r) => r.tek), 2) },
    dokumen: { n: d.pustaka.baris.length, jenis: turun(hitungPer(d.pustaka.baris, (x) => x.jenis), 2) },
    // tanggal tiap kumpulan data, untuk kisi "Data yang tersedia" dan rentang di strip angka; proyek memakai berkas dasarnya, sebab proyek_terpadu ikut hari bangun ulang
    tanggal: { proyek: d.proyek.dibangun_pada, organisasi: d.organisasi.dibangun_pada, orang: d.orang.dibangun_pada, regulasi: d.regulasi.dibangun_pada, dokumen: d.pustaka.dibangun_pada, berita: d.berita.dibangun_pada,
      agenda: d.kalender.dibangun_pada, lelang: d.lelang.dibangun_pada, wilayah: d.wilayah.dibangun_pada, rantai: rt.dibangun_pada, topik: d['topik/indeks'].dibangun_pada, analisis: d.ruang_analisis.dibangun_pada, dataset: d.katalog_data.dibangun_pada },
    jumlah: { berita: d.berita.baris.length, agenda: d.kalender.baris.length, lelang: d.lelang.putaran.length },
  };
}

/** hariIni: batas agenda mendatang (baris perintah memakai tanggal jalan); bawaan tanggal data. */
export function bangun(d, hariIni) {
  const hari = ['angka_kunci', 'berita', 'regulasi', 'proyek_terpadu', 'wilayah', 'kalender'].map((f) => d[f].dibangun_pada).filter(Boolean).sort().at(-1);
  const rows = kanonik(d.proyek_terpadu), ag = agregat(rows);
  const tek = {};
  for (const k of Object.keys(ag.tek).sort()) {
    const r = rows.filter((x) => x.tek === k && aktif(x));
    tek[k] = { n: r.length, mw_operasi: mw(r.filter((x) => x.status === 'beroperasi')), mw_bangun: mw(r.filter((x) => x.status === 'konstruksi')), mw_rencana: mw(r.filter((x) => RENCANA.includes(x.status))) };
  }
  const perKategori = {};
  for (const o of d.organisasi.baris) perKategori[o.kategori?.kode || 'lain'] = (perKategori[o.kategori?.kode || 'lain'] || 0) + 1;
  return {
    lapis: 'publik', dibangun_pada: hari,
    asal: {
      angka: 'angka_kunci.json', minggu: 'berita.json, regulasi.json, proyek_peristiwa.json, peristiwa_ebt.json: yang terbaru menurut tanggal terbit, bukan dipastikan dalam tujuh hari terakhir',
      peluang: 'lelang.json (putaran belum berpemenang, dua tahun terakhir) dan wkp.json (status lelang); status menurut sumbernya',
      tahap: 'proyek_terpadu.json, semua status', teknologi: 'proyek_terpadu.json; rencana mencakup izin dan pendanaan; ditunda, dibatalkan, dan belum jelas tidak masuk tiga kolom MW',
      provinsi: 'mw_terpasang dari wilayah.json (tahun di tahun_terpasang); mw_rencana dan n_proyek dari proyek_terpadu.json, proyek tanpa provinsi tidak ikut',
      katalog: 'organisasi.json, proyek_terpadu.json (proyek aktif; titik hanya yang lokasinya setingkat kabupaten atau lebih rinci), proyek.json, rantai_plts.json, regulasi.json, pustaka.json, topik/indeks.json, ruang_analisis.json',
      agenda: 'kalender.json, yang belum lewat pada tanggal potret dibangun', hitung: 'berkas data masing-masing; dataset dari katalog_data.json', logo: 'organisasi.json, bergilir per kategori',
    },
    angka: ANGKA.map((id) => d.angka_kunci.angka.find((a) => a.id === id)).filter(Boolean),
    minggu: minggu(d, hari),
    peluang: peluang(d, Number(hari.slice(0, 4))),
    tahap: ag.status,
    teknologi: tek,
    provinsi: d.wilayah.baris.map((w) => {
      const r = rows.filter((x) => aktif(x) && String(x.prov_kode) === String(w.kode));
      return { kode: w.kode, nama: w.nama, mw_terpasang: w.terpasang_mw?.nilai ?? null, tahun_terpasang: w.terpasang_mw?.tahun ?? null, mw_rencana: mw(r.filter((x) => terbarukan(x) && RENCANA.includes(x.status))), n_proyek: r.length };
    }),
    proyek_tanpa_provinsi: rows.filter((x) => aktif(x) && !x.prov_kode).length,
    agenda: d.kalender.baris.filter((k) => k.jenis !== 'regulasi' && (k.tanggal_selesai || k.tanggal) >= (hariIni || hari)).sort((a, b) => a.tanggal.localeCompare(b.tanggal)).slice(0, 4)
      .map((k) => tanpaKosong({ judul: rapi(k.judul), tanggal: k.tanggal, tanggal_selesai: k.tanggal_selesai, tautan: k.slug ? '/event/' + k.slug : '/kalender', tempat: k.lokasi?.kota, poster: k.poster?.file })),
    hitung: {
      organisasi: d.organisasi.baris.length, orang: d.orang.baris.length, proyek: rows.filter(aktif).length, regulasi: d.regulasi.baris.length, dokumen: d.pustaka.baris.length, dataset: d.katalog_data.jumlah,
      organisasi_per_kategori: perKategori,
    },
    logo: logo(d.organisasi.baris),
    katalog: katalog(d, rows),
  };
}

/** E-02: potret publik hanya angka agregat. Baris rinci (berita, peluang, agenda, logo) ada di beranda_rinci.json, di balik login. */
export const RINCI = ['minggu', 'peluang', 'agenda', 'logo', 'katalog'];
export function pisah(b) {
  const pilih = (ks) => ({ lapis: b.lapis, dibangun_pada: b.dibangun_pada, asal: Object.fromEntries(Object.entries(b.asal).filter(([k]) => ks(k))), ...Object.fromEntries(Object.entries(b).filter(([k]) => !['lapis', 'dibangun_pada', 'asal'].includes(k) && ks(k))) });
  return { publik: pilih((k) => !RINCI.includes(k)), rinci: pilih((k) => RINCI.includes(k)) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { publik, rinci } = pisah(bangun(muat(), process.env.TANGGAL_BANGUN || new Date().toISOString().slice(0, 10)));
  for (const [nama, isi] of [['beranda.json', publik], ['beranda_rinci.json', rinci]]) {
    const teks = JSON.stringify(isi) + '\n';
    if (Buffer.byteLength(teks) >= BATAS) throw new Error(`${nama} ${Buffer.byteLength(teks)} byte, batas ${BATAS}`);
    fs.writeFileSync(AKAR + 'public/data/' + nama, teks);
    console.log(nama, Buffer.byteLength(teks), 'byte');
  }
}
