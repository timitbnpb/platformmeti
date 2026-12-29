// Katalog portal data terbuka: membaca meta tiap public/data/**/*.json dan menulis public/data/katalog_data.json.
// Judul, deskripsi, jumlah baris, sumber, tanggal bangun, lisensi, halaman pemakai, jalur CSV (array datar). Tanpa data pribadi:
// berkas berisi kontak (surel/telepon) atau akun dikecualikan, dan bila daftar tolak lokal ada (data-panen/orang/daftar-tolak-calon.jsonl)
// berkas yang memuat nama di daftar itu ikut dikecualikan. Pakai: node scripts/pipa/katalog_data.mjs [--tanggal=YYYY-MM-DD]
import fs from 'node:fs';
import path from 'node:path';
import { BERKAS_RATA } from '../../public/data_unduh.js';
import { lisensiBerkas } from './lisensi.mjs';

const AKAR = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const DATA = path.join(AKAR, 'public/data'), PUB = path.join(AKAR, 'public');
const TANGGAL = (process.argv.find((a) => a.startsWith('--tanggal=')) || '--tanggal=' + (process.env.TANGGAL_BANGUN || '2026-11-08')).slice(10);
const DIRI = 'katalog_data.json';

// Delapan tema = kode grup public/inti/peta_situs.js yang punya data (pintu dan akun tidak). Tiap berkas tepat satu tema,
// tanpa "lainnya": berkas baru wajib didaftarkan di sini (atau lewat foldernya), kalau tidak periksa() gagal.
const daftar = (s) => s.trim().split(/\s+/);
export const TEMA = [
  { id: 'teknologi', ikon: 'petir', berkas: daftar(`angin baterai_ev bioenergi energi_baru gas hidro hidrogen nuklir nuklir_ringkas panas_bumi pltu transisi_pltu sampah_energi
    surya_modul plts_atap plts_atap_hitung harga_komponen biaya_listrik inovasi paten alat alat_denah arah teks_arah tren_dunia
    teks_tren sota_teknologi inovasi_depan energi_laut inovasi_terapan hibrida jenis_pembangkit lembar_energi potensi_belum reaktor_mikro panduan_energi`) },
  { id: 'wilayah', ikon: 'peta', berkas: daftar(`wilayah asean asean_energi banding_provinsi emisi_provinsi kawasan kawasan_industri lokasi_hijau paket_pemda radar_kabupaten radar_titik peta_lapisan potensi_atlas
    atlas dunia10 mitra_negara emisi_peringkat pasar_listrik sistem_pln statistik_pln kelistrikan keandalan jaringan_modul kinerja_pembangkit akses_energi
    air_energi desa_akses desa_energi desa_energi_mandiri desa_listrik dedieselisasi risiko_proyek klaim_lahan strategi_wilayah`) },
  { id: 'proyek', ikon: 'proyek', berkas: daftar(`proyek proyek_besar proyek_macet proyek_peristiwa proyek_rekon proyek_terpadu gem_pembangkit gppd pembangkit_osm psel psn lelang
    tender investasi biaya_bangun uang_proyek pendanaan pendanaan_internasional pendana_profil keuangan keuangan_hijau obligasi_hijau transaksi peluang jalur_masuk
    karbon karbon_pasar karbon_proyek karbon_registri integritas_karbon pasar_hijau hilirisasi rantai_pasok rantai_plts dagang_komponen jalur_dagang tkdn
    tkdn_produk captive_power wkp risiko_sektor nilai_dampak karbon_bursa karbon_pajak pusat_data wtp papan_tender`) },
  { id: 'kebijakan', ikon: 'palu', berkas: daftar(`regulasi kebijakan_info kebijakan_proses izin_kontrak perizinan_provinsi amdal insentif insentif_fiskal taksonomi_ojk tarif_harga target target_realisasi
    rued rued_capaian ruptl ruptl_pengembang program program_analisis jetp_cipp komitmen_iklim isu dpr_energi kewenangan konsultasi
    keberlanjutan teks_izin teks_kebijakan teks_pemda sertifikasi teks_sertifikasi kewajiban_regulasi ruu_ebet tarif_kepmen264`) },
  { id: 'pelaku', ikon: 'direktori', berkas: daftar(`peta_pemain peta_startup inovasi_perusahaan jejaring_riset orang organisasi pakar_riset anggota_asosiasi keanggotaan korporat rantai_org penyedia_teknologi pemangku logo_pemilik logo_kampus
    orang_alias foto_orang foto_pakar forum_dunia kuadran kerja kerja_karier kerja_vokasi prodi_pelatihan pusat_studi riset_kampus kerja_hijau`) },
  { id: 'data', ikon: 'analisis', berkas: daftar(`basis_angka cerita angka angka_kunci apa_baru_data blok_kosong dokumen_data ember_bulanan indeks istilah istilah_hover nama_zh kapasitas_tren
    kesegaran kesegaran_publik istilah_isi organisasi_nama organisasi_ringkas hukum_indeks konsistensi lembar_fakta rekonsiliasi ringkas ringkasan_eksekutif riwayat_publik sumber_katalog sistem_data
    terpadu aset_riset dataset_riset hibah_riset riset riset_ebt topik_riset pustaka pustaka_ulasan buku_ebt poin300 panduan
    sejarah transisi analisis_kartu ruang_analisis analisis_dampak analisis_finansial analisis_macet analisis_proyeksi analisis_siap ruang_analisis_daerah ruang_analisis_buku_warga_usaha ruang_analisis_buku_investor_kebijakan
    ruang_analisis_buku_kerja_teknik ruang_analisis_buku_desa_pemasok ruang_analisis_ekosistem ruang_analisis_investor alat_asumsi perubahan_data riwayat_angka rilis_platform pasar kebutuhan beranda beranda_peta
    beranda_rinci hitung_asumsi teks_asean_banding teks_atlas teks_cerita teks_dunia teks_investasi teks_kematangan teks_rapor teks_rg3_negara teks_ringkasan teks_risiko_kebijakan
    teks_tahukah teks_treemap teks_akses_energi teks_desa teks_katalog teks_panduan teks_dunia10 teks_jalur teks_sejarah teks_tur pustaka_laporan indeks_grafik
    angka_bicara`) },
  { id: 'kabar', ikon: 'berita', berkas: daftar(`berita berita_foto siaran_pers kalender kalender_rilis libur media_tier podcast video video_kanal galeri sosmed_pilihan
    kredit_foto kredit-foto tentang-kredit event_mitra peristiwa_ebt`) },
  { id: 'meti', ikon: 'perisai', berkas: daftar(`akademi meti-wilayah mitra-meti pengurus-meti produk_meti roadmap`) },
];
const FOLDER = { jenis_energi: 'teknologi', kenapa: 'data', berkas_proyek: 'proyek', penerapan: 'teknologi', kajian_program: 'proyek', panduan_proyek: 'proyek', potensi: 'wilayah', uruguay: 'kebijakan', pengetahuan: 'data', kabkota: 'wilayah', wilayah: 'wilayah', geo: 'wilayah', kembaran: 'wilayah', global: 'proyek', pemangku: 'pelaku', topik: 'teknologi', riset: 'teknologi', alat: 'teknologi', hukum: 'kebijakan',
  dokumen: 'kebijakan', hitung: 'data', laporan: 'data', cari: 'data', istilah: 'data', rapor: 'data', resmi: 'data', riwayat: 'data', pemerintah: 'data' };
export function temaDari(rel) {
  const [kepala, ...ekor] = rel.split('/');
  if (ekor.length) return FOLDER[kepala] ?? null;
  const nama = rel.replace(/\.json$/, '');
  return /^(analisis_|ruang_analisis_|figur_laporan_)/.test(nama) ? 'data' : (TEMA.find((t) => t.berkas.includes(nama))?.id ?? null);
}
export const IKON_TEMA = Object.fromEntries(TEMA.map((t) => [t.id, t.ikon]));

const KUNCI_KONTAK = /^(surel|email|e_mail|telepon|telp|hp|whatsapp|wa|kontak|nik|nip|sandi|password|token|akun)$/i;
const POLA_KONTAK = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[a-z]{2,}|(?<![\d.])(?:\+62|08)\d{8,11}(?!\d)/;

function jalanBerkas(d, hasil = []) {
  for (const n of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, n.name);
    if (n.isDirectory()) jalanBerkas(p, hasil); else if (n.name.endsWith('.json')) hasil.push(p);
  }
  return hasil.sort();
}
const adaKunciKontak = (x, dalam = 0) => {
  if (!x || typeof x !== 'object' || dalam > 6) return false;
  if (Array.isArray(x)) return x.slice(0, 400).some((e) => adaKunciKontak(e, dalam + 1));
  return Object.entries(x).some(([k, v]) => (KUNCI_KONTAK.test(k) && v != null && v !== '' && !(Array.isArray(v) && !v.length)) || adaKunciKontak(v, dalam + 1));
};
const kunciNama = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
export function daftarTolak() {
  const f = path.join(AKAR, 'data-panen/orang/daftar-tolak-calon.jsonl');
  if (!fs.existsSync(f)) return null;
  return new Set(fs.readFileSync(f, 'utf-8').split('\n').filter(Boolean).map((g) => { try { return kunciNama(JSON.parse(g).nama); } catch { return ''; } }).filter((k) => k.split(' ').length >= 2));
}
export function memuatNamaTolak(teks, tolak) {
  if (!tolak?.size) return false;
  const bersih = ' ' + kunciNama(teks.replace(/\\u[0-9a-f]{4}/gi, ' ')) + ' ';
  for (const k of tolak) if (bersih.includes(' ' + k + ' ')) return true;
  return false;
}

const bi = (v) => (v && typeof v === 'object' && !Array.isArray(v) && (v.id || v.en) ? { id: v.id ?? v.en, en: v.en ?? v.id } : typeof v === 'string' && v.trim() ? { id: v.trim(), en: v.trim() } : null);
const potong = (s, n = 190) => {
  const t = s.replace(/\s+/g, ' ').trim();
  if (t.length <= n) return t;
  const k = t.slice(0, n), i = Math.max(k.lastIndexOf('. '), k.lastIndexOf('; '));
  return (i > 80 ? k.slice(0, i + 1) : k.slice(0, k.lastIndexOf(' '))).replace(/[,;:\s]+$/, '') + (i > 80 ? '' : '...');
};
const manusia = (rel) => {
  const s = path.basename(rel, '.json').replace(/[_-]+/g, ' ').trim();
  const dir = path.dirname(rel) === '.' ? '' : path.dirname(rel).replace(/[_/-]+/g, ' ') + ': ';
  const j = dir + s;
  return j.charAt(0).toUpperCase() + j.slice(1);
};
/* berkas per provinsi, per periode, dan per pemangku: judul dari nama foldernya */
const JUDUL_FOLDER = { kabkota: ['Kabupaten dan kota', 'Regencies and cities'], wilayah: ['Profil energi', 'Energy profile'], rapor: ['Rapor energi', 'Energy report card'], pemangku: ['Pemangku kepentingan', 'Stakeholders'] };
const NAMA_PROV = new Map(JSON.parse(fs.readFileSync(path.join(DATA, 'wilayah.json'), 'utf-8')).baris.map((b) => [String(b.kode), b.nama]));
function judulFolder(rel, nama) {
  const [d, f] = rel.split('/'), j = f && JUDUL_FOLDER[d];
  if (!j) return null;
  const k = f.replace('.json', ''), n = NAMA_PROV.get(k) || nama || k.replace('-', ' bulan ');
  return d === 'rapor' ? { id: `${j[0]} ${k}`, en: `${j[1]} ${k}` } : { id: `${j[0]} ${n}`, en: `${j[1]}: ${n}` };
}
const TGL = /^\d{4}-\d\d-\d\d/;
// berkas tanpa judul sendiri yang nama berkasnya tidak terbaca sebagai judul
/* judul yang dibaca orang per berkas; tambahkan di data/katalog_judul.json saat ada kumpulan data baru */
const JUDUL = {
  ...JSON.parse(fs.readFileSync(new URL('../../data/katalog_judul.json', import.meta.url), 'utf-8')),
  'wkp.json': { id: 'Wilayah kerja panas bumi', en: 'Geothermal working areas' },
  'tkdn_produk.json': { id: 'Produk bersertifikat TKDN', en: 'Products with domestic content certificates' },
  'peristiwa_ebt.json': { id: 'Peristiwa energi terbarukan', en: 'Renewable energy events' },
};

function barisDari(d) {
  if (Array.isArray(d)) return { jalur: '', baris: d };
  if (!d || typeof d !== 'object') return { jalur: null, baris: [] };
  if (Array.isArray(d.baris)) return { jalur: 'baris', baris: d.baris };
  let terbaik = null;
  for (const [k, v] of Object.entries(d)) if (Array.isArray(v) && (!terbaik || v.length > terbaik.baris.length)) terbaik = { jalur: k, baris: v };
  if (terbaik && terbaik.baris.length) return terbaik;
  const nilai = Object.values(d);
  if (nilai.length > 3 && nilai.every((v) => v && typeof v === 'object' && !Array.isArray(v))) return { jalur: null, baris: nilai, kamus: true };
  return { jalur: null, baris: [] };
}
const skalar = (v) => v == null || ['string', 'number', 'boolean'].includes(typeof v) || (Array.isArray(v) && v.every((e) => e == null || typeof e !== 'object'));
function datar(baris) {
  const s = baris.slice(0, 60);
  if (!s.length || !s.every((r) => r && typeof r === 'object' && !Array.isArray(r))) return null;
  const kolom = new Set(); let tot = 0, ok = 0;
  for (const r of s) for (const [k, v] of Object.entries(r)) { tot++; if (skalar(v)) { ok++; kolom.add(k); } }
  return tot && ok / tot >= 0.6 && kolom.size ? true : null;
}
function sumberDari(d) {
  const m = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
  const calon = m.sumber ?? m.meta?.sumber ?? m.sumber_data;
  let nama = null, url = null;
  const ambil = (o) => {
    if (typeof o === 'string') nama ||= o;
    else if (o && typeof o === 'object' && !Array.isArray(o)) {
      if (['penerbit', 'judul', 'nama', 'sumber', 'url'].some((k) => k in o)) { nama ||= o.penerbit || o.judul || o.nama || o.sumber || null; url ||= o.url || o.sumber_url || null; }
      else { const v = Object.values(o).find((x) => x && typeof x === 'object' && (x.penerbit || x.judul)); if (v) { nama ||= v.penerbit || v.judul; url ||= v.url || null; } } // kamus sumber: ambil yang pertama
    }
  };
  if (Array.isArray(calon)) calon.slice(0, 3).forEach(ambil); else ambil(calon);
  url ||= m.url || m.sumber_url || m.meta?.url || null;
  if (typeof nama !== 'string') nama = typeof m.penerbit === 'string' ? m.penerbit : 'Disusun Direktori METI; sumber per baris bila ada';
  return { nama: nama ? potong(nama, 140) : null, url: typeof url === 'string' && /^https:\/\//.test(url) ? url : null };
}

/* ---- halaman pemakai: skrip tiap .html + impor statis transitif, lalu cari rujukan berkas data ---- */
function petaPemakai(semua) {
  const jsIsi = new Map();
  const baca = (rel) => jsIsi.get(rel) ?? (jsIsi.set(rel, fs.existsSync(path.join(PUB, rel)) ? fs.readFileSync(path.join(PUB, rel), 'utf-8') : ''), jsIsi.get(rel));
  const impor = (rel, lihat = new Set()) => {
    if (lihat.has(rel)) return lihat;
    lihat.add(rel);
    for (const m of baca(rel).matchAll(/(?:from|import)\s*\(?\s*["'](\/[^"']+\.js)["']/g)) impor(m[1].slice(1), lihat);
    return lihat;
  };
  const set = new Map(semua.map((r) => [r, new Set()]));
  const prefix = (dir) => semua.filter((r) => r.startsWith(dir + '/'));
  for (const h of fs.readdirSync(PUB).filter((n) => n.endsWith('.html') && !/^(404|admin)\.html$/.test(n))) {
    const stem = h.slice(0, -5), html = fs.readFileSync(path.join(PUB, h), 'utf-8');
    const js = new Set();
    for (const m of html.matchAll(/<script[^>]+src="\/([^"?#]+\.js)"/g)) impor(m[1], js);
    for (const f of js) {
      const s = baca(f);
      for (const m of s.matchAll(/\/data\/([\w\-/]+\.json)/g)) set.get(m[1])?.add(stem);
      for (const m of s.matchAll(/muatData\(\s*["'`]([\w\-/]+)["'`]/g)) set.get(m[1] + '.json')?.add(stem);
      for (const m of s.matchAll(/muatTeks\(\s*["'`]([\w\-]+)["'`]/g)) set.get('teks_' + m[1] + '.json')?.add(stem);
      for (const m of s.matchAll(/\/data\/([\w\-/]+)\/\$\{/g)) for (const r of prefix(m[1])) set.get(r).add(stem);
    }
  }
  return set;
}

const LAPIS_LAYAR = /^(cari\/|riwayat\/|ruang_analisis|analisis_indeks|analisis_teks|informasi\/|beranda(_peta|_rinci)?\.json|blok_kosong|berita_foto|indeks_grafik|istilah_hover|nama_zh|istilah_isi|organisasi_nama|organisasi_ringkas|hukum_indeks|ringkas\.json|kesegaran|konsistensi|media_tier|perubahan_data|peta_lapisan|plts_atap_hitung|proyek_rekon|rilis_platform|riwayat_publik|sosmed_pilihan|sumber_katalog|terpadu\.json|video_kanal|galeri\.json|pengetahuan\/(figur|periksa)\/|kembaran\/(objek|lapis|ringkas)|topik\/ui|hukum\/katalog|(rapor|topik|resmi|kabkota)\/indeks)/;

export function bangun() {
  const semuaAbs = jalanBerkas(DATA).filter((p) => path.relative(DATA, p) !== DIRI);
  const rels = semuaAbs.map((p) => path.relative(DATA, p));
  const pemakai = petaPemakai(rels);
  const tolak = daftarTolak();
  let ditahan = new Set();
  try { ditahan = new Set(JSON.parse(fs.readFileSync(path.join(DATA, DIRI), 'utf-8')).dikecualikan.filter((x) => x.alasan === 'daftar-tolak').map((x) => x.berkas)); } catch { /* katalog pertama */ }
  const berkas = [], dikecualikan = [];
  let laporan = new Map();
  try { laporan = new Map(JSON.parse(fs.readFileSync(path.join(DATA, 'pustaka_laporan.json'), 'utf-8')).dokumen.map((x) => [`laporan/${x.id}.json`, x])); } catch { /* pustaka belum dibangun */ }
  for (const [i, abs] of semuaAbs.entries()) {
    if (/^(istilah|kembaran\/inti|kembaran\/fakta)\//.test(rels[i])) { dikecualikan.push({ berkas: rels[i], alasan: 'potongan' }); continue; } // turunan potong_data.mjs dari berkas utuh yang sudah tercatat
    if (/^(pemangku|cari)\//.test(rels[i])) { dikecualikan.push({ berkas: rels[i], alasan: 'internal' }); continue; } // potongan internal halaman, bukan dataset
    const rel = rels[i], teks = fs.readFileSync(abs, 'utf-8');
    if (/^teks_[^/]+\.json$/.test(rel)) { dikecualikan.push({ berkas: rel, alasan: 'teks-layar' }); continue; } // teks antarmuka, bukan set data
    if (LAPIS_LAYAR.test(rel)) { dikecualikan.push({ berkas: rel, alasan: 'lapis-layar' }); continue; } // turunan untuk menggambar layar; datanya sudah tercatat di berkas asalnya
    let d;
    try { d = JSON.parse(teks); } catch { dikecualikan.push({ berkas: rel, alasan: 'bukan-json' }); continue; }
    if (adaKunciKontak(d) || POLA_KONTAK.test(teks)) { dikecualikan.push({ berkas: rel, alasan: 'kontak-atau-akun' }); continue; }
    if (rel.startsWith('pribadi/')) { dikecualikan.push({ berkas: rel, alasan: 'pribadi' }); continue; }
    // tanpa daftar tolak (CI, klon bersih) keputusan lama dipertahankan, supaya berkas yang pernah ditahan tidak terbit lagi
    if (memuatNamaTolak(teks, tolak) || (!tolak && ditahan.has(rel))) { dikecualikan.push({ berkas: rel, alasan: 'daftar-tolak' }); continue; }
    const m = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
    const { jalur, baris, kamus } = barisDari(d);
    const csv = jalur != null && (datar(baris) || BERKAS_RATA.includes(rel)) ? jalur : null; // berkas bersarang diratakan saat diunduh
    const tgl = [m.dibangun_pada, m.diperbarui, m.tanggal_ambil, m.diambil, m.meta?.dibangun_pada, m.meta?.diperbarui, m.meta?.tanggal_ambil, m.sumber?.diambil, m.sumber?.tanggal_ambil].find((x) => typeof x === 'string' && TGL.test(x));
    const lis = lisensiBerkas(d, teks);
    const layak = (v) => { const b = bi(v); return b && b.id.length >= 40 && !/[a-z]_[a-z]|\s=\s/.test(b.id) ? b : null; };
    const asli = layak(m.deskripsi) || layak(m.lead) || layak(m.meta?.deskripsi) || layak(m.catatan) || layak(m.metode) || layak(m.meta?.catatan);
    const kolom = baris.length && baris[0] && typeof baris[0] === 'object' && !Array.isArray(baris[0]) ? Object.keys(baris[0]).slice(0, 6) : [];
    const tema = temaDari(rel), n = baris.length;
    const lp = laporan.get(rel);
    const jdl = lp ? { id: `Angka dari laporan: ${lp.judul}`, en: `Figures from the report: ${lp.judul}` } : JUDUL[rel] || judulFolder(rel, typeof m.nama === 'string' ? m.nama : '') || bi(m.judul) || bi(m.meta?.judul) || (typeof m.nama === 'string' && m.nama ? { id: manusia(path.dirname(rel) === '.' ? rel : path.dirname(rel) + '/x').replace(/x$/, '') + m.nama, en: manusia(path.dirname(rel) === '.' ? rel : path.dirname(rel) + '/x').replace(/x$/, '') + m.nama } : null);
    berkas.push({
      berkas: rel, tema,
      judul: jdl ? { id: potong(jdl.id, 90), en: potong(jdl.en, 90) } : { id: manusia(rel), en: manusia(rel) },
      deskripsi: lp ? { id: `Angka yang dikutip dari laporan terbitan ${lp.penerbit}, lengkap dengan nomor halaman.`, en: `Figures quoted from a report published by ${lp.penerbit}, with page numbers.` } : asli ? { id: potong(asli.id), en: potong(asli.en) } : { id: n ? `Berkas data ${n} baris${kolom.length ? ', kolom ' + kolom.join(', ') : ''}.` : 'Berkas data terstruktur (objek).', en: n ? `Data file with ${n} rows${kolom.length ? ', columns ' + kolom.join(', ') : ''}.` : 'Structured data file (object).' },
      deskripsi_asli: !!asli,
      baris: kamus ? n : n || null, csv,
      ukuran: Buffer.byteLength(teks),
      sumber: lp ? { nama: lp.penerbit, url: /^https:/.test(lp.url || '') ? lp.url : null } : sumberDari(d),
      dibangun: tgl ? tgl.slice(0, 10) : null,
      lisensi: lis.lisensi ?? 'Syarat belum dicek',
      izin: lis.izin,
      halaman: [...pemakai.get(rel)].sort(),
    });
  }
  return {
    lapis: 'katalog_data', dibangun_pada: TANGGAL,
    jumlah: berkas.length, jumlah_dikecualikan: dikecualikan.length,
    daftar_tolak_diperiksa: !!tolak,
    tema: TEMA.map((t) => ({ id: t.id, ikon: t.ikon })),
    kebijakan: {
      id: 'Katalog hanya memuat data tentang energi, proyek, kebijakan, dan lembaga. Data kontak perorangan dan akun tidak diterbitkan. Tanda perlu izin atau syarat belum dicek berarti jangan menganggap data itu bebas pakai; ikuti ketentuan sumber asli.',
      en: 'The catalogue covers energy, project, policy and organisation data only. Personal contact and account data are not published. A permission required or terms not checked mark means the data must not be treated as free to use; follow the original source terms.',
    },
    dikecualikan,
    berkas,
  };
}

export function periksa(o) {
  const g = [];
  const u = new Set(o.berkas.map((b) => b.berkas));
  if (u.size !== o.berkas.length) g.push('berkas ganda');
  if (u.has(DIRI)) g.push('katalog memuat dirinya');
  for (const b of o.berkas) if (!o.tema.some((t) => t.id === b.tema)) g.push('tanpa tema ' + b.berkas);
  for (const b of o.berkas) { if (!b.judul.id || !b.deskripsi.id) g.push('kosong ' + b.berkas); if (b.sumber.url && !/^https:\/\//.test(b.sumber.url)) g.push('url ' + b.berkas); }
  if (JSON.stringify(o).includes('—')) g.push('em dash');
  const s = JSON.stringify(o.berkas);
  if (POLA_KONTAK.test(s)) g.push('kontak di katalog');
  return g;
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const o = bangun(), g = periksa(o);
  if (g.length) { console.error(g.slice(0, 20).join('\n')); process.exit(1); }
  fs.writeFileSync(path.join(DATA, DIRI), JSON.stringify(o) + '\n');
  console.log(`katalog_data: ${o.jumlah} berkas, ${o.jumlah_dikecualikan} dikecualikan, daftar tolak ${o.daftar_tolak_diperiksa ? 'diperiksa' : 'tidak ada'}`);
}
