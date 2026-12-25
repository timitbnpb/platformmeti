#!/usr/bin/env node
// Pemanen daftar terbitan resmi -> antrean tinjau data/bot/panen/<kode>.json. Tidak menulis public/data dan tidak menyatakan
// aturan berlaku: aturan baru berstatus "perlu_tinjau", orang yang memindahkannya ke data situs.
//   node scripts/panen/daftar_resmi.mjs <kode sumber> | --pulihkan
// Keluar 0 ok; 1 hasil rusak atau jaringan gagal (berkas lama tidak disentuh); 2 robots/403/429/daftar hitam.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buatBot, GalatBot } from './_bot.mjs';
import { RELEVAN } from './panen_regulasi.mjs';
import { tanggalIso } from '../pipa/tkdn_produk.mjs';
import { parseGaruda, GARUDA_TOPIK } from '../pipa/riset_ebt.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const bersih = (s) => String(s ?? '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, ' ').trim();
const larik = (teks) => { const d = JSON.parse(teks).data; if (!Array.isArray(d)) throw new Error('format berubah: data bukan larik'); return d; };
const tglAwal = (s) => (/^\d{4}-\d{2}-\d{2}/.test(s || '') ? s.slice(0, 10) : null);
const jenisAturan = (j) => ({ 'undang-undang': 'uu', 'peraturan pemerintah': 'pp', 'peraturan presiden': 'perpres', 'instruksi presiden': 'inpres', 'keputusan presiden': 'keppres', 'peraturan menteri': 'permen', 'keputusan menteri': 'kepmen' })[String(j).toLowerCase()] || null;
export const aturanDariJudul = (judul) => {
  const m = judul.match(/^(Undang-Undang|Peraturan Pemerintah|Peraturan Presiden|Instruksi Presiden|Keputusan Presiden|Peraturan Menteri|Keputusan Menteri)\b.*?\bNomor:? +(\S+) Tahun (\d{4})/i);
  return m ? { jenis: jenisAturan(m[1]), nomor: m[2], tahun: +m[3] } : {};
};

export const urai = {
  ebtke(t) {
    return larik(t).map((x) => ({ id: 'ebtke-' + x.id, judul: bersih(x.judul), tanggal: tglAwal(x.tgl_upload), url: `https://ebtke.esdm.go.id/artikel/${x.kategori_artikel?.slug || 'berita'}/${x.slug}` })).filter((x) => !x.url.endsWith('/undefined'));
  },
  gatrik_siaran(t) {
    return larik(t).map((x) => ({ id: 'gatrik-siaran-' + x.id, jenis: 'siaran_pers', judul: bersih(x.judul), tanggal: tglAwal(x.tgl_upload), url: x.slug && 'https://gatrik.esdm.go.id/siaran-pers/' + x.slug }));
  },
  gatrik_statistik(t) {
    return larik(t).filter((x) => /statistik ketenagalistrikan/i.test(x.judul)).map((x) => ({ id: 'gatrik-statistik-' + x.id, jenis: 'statistik', judul: bersih(x.judul), tanggal: tglAwal(x.tgl_upload), url: x.slug && 'https://gatrik.esdm.go.id/download-index/' + x.slug }));
  },
  jdih_esdm(t) {
    return [...t.matchAll(/href="(\/dokumen\/view\?id=(\d+))" title="lihat detail">([\s\S]*?)<\/a>/g)].map((m) => ({ id: 'jdih-esdm-' + m[2], judul: bersih(m[3]), tanggal: null, instansi: 'Kementerian ESDM', url: 'https://jdih.esdm.go.id' + m[1], ...aturanDariJudul(bersih(m[3])) }));
  },
  peraturan_go_id(t) {
    return [...t.matchAll(/<p[^>]*>([^<]*Nomor[^<]*Tahun \d{4})<\/p>\s*<p><a href="(\/id\/[^"]+)" title="lihat detail"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => ({ id: 'ppid-' + m[2].slice(4), judul: `${bersih(m[1])} tentang ${bersih(m[3])}`, tanggal: null, url: 'https://peraturan.go.id' + m[2], ...aturanDariJudul(bersih(m[1])) }));
  },
  jdih_setneg(t) {
    return larik(t).map((x) => ({ id: 'setneg-' + x.idperaturan, jenis: jenisAturan(x.nama_jenis), nomor: x.no_peraturan, tahun: +x.tahun, judul: `${x.nama_jenis} Nomor ${x.no_peraturan} Tahun ${x.tahun} tentang ${bersih(x.tentang)}`, tanggal: tglAwal(x.diundangkan), status_di_sumber: x.status_hukum || null,
      url: `https://jdih.setneg.go.id/detailperaturan?jns=${encodeURIComponent(x.jns)}&no=${encodeURIComponent(x.no_peraturan)}&thn=${x.tahun}` }));
  },
  migas_icp(t) {
    const BLN = 'Januari Februari Maret April Mei Juni Juli Agustus September Oktober November Desember'.split(' ');
    return [...new Set([...t.matchAll(/href="(https:\/\/migas\.esdm\.go\.id\/cms\/uploads\/[^"]*ICP[^"]*\.pdf)"/g)].map((m) => m[1]))].flatMap((url) => {
      const m = decodeURIComponent(url.split('/').pop()).match(new RegExp(`(${BLN.join('|')})[ _]+(\\d{4})`, 'i'));
      if (!m) return [];
      const periode = `${m[2]}-${String(BLN.findIndex((b) => b.toLowerCase() === m[1].toLowerCase()) + 1).padStart(2, '0')}`;
      return [{ id: 'icp-' + periode, periode, judul: `Kepmen ICP ${m[1]} ${m[2]}`, tanggal: null, url }];
    });
  },
  jetp(t) {
    return [...t.matchAll(/<a href="(news\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => ({ id: 'jetp-' + m[1].slice(5), judul: bersih((m[2].match(/<h\d[^>]*>([\s\S]*?)<\/h\d>/) || [])[1]), tanggal: tanggalIso((m[2].match(/>\s*(\d{1,2} [A-Z][a-z]{2} \d{4})\s*</) || [])[1]), url: 'https://jetp-id.org/' + m[1] }));
  },
  // internasional (antrean tinjau; angka situs tetap dipindahkan orang)
  wb_proyek(t) {
    const d = JSON.parse(t).projects; if (!d || typeof d !== 'object') throw new Error('format berubah: projects hilang');
    return Object.values(d).filter((x) => /energy|power|electric|geotherm|hydro|solar|wind|renewable|transmission/i.test(`${x.project_name} ${x.sector1?.Name ?? ''}`)).map((x) => ({ id: 'wb-' + x.id, judul: bersih(x.project_name), tanggal: tglAwal(x.boardapprovaldate), nilai_usd: Number(String(x.totalcommamt || '').replace(/,/g, '')) || null, status_di_sumber: x.status || null, url: 'https://projects.worldbank.org/en/projects-operations/project-detail/' + x.id }));
  },
  aiib(t) {
    return [...t.matchAll(/\{[^{}]*"economy":"Indonesia"[^{}]*\}/g)].map((m) => { const x = JSON.parse(m[0]); return { id: 'aiib-' + x.path.split('/').pop().replace(/\.html$/, ''), judul: bersih(x.name), tanggal: null, tahun: +x.date || null, sektor: x.sector || null, nilai_teks: x.approved_funding || x.proposed_funding || null, status_di_sumber: x.status || null, url: 'https://www.aiib.org' + x.path }; });
  },
  gcf(t) {
    return [...t.matchAll(/<a href="(\/portfolio\/projects\/((?:fp|sap)\d+))"[\s\S]*?<p class="f-body-bold[^>]*>([\s\S]*?)<\/p>/g)].map((m) => ({ id: 'gcf-' + m[2], judul: `${m[2].toUpperCase()}: ${bersih(m[3])}`, tanggal: null, url: 'https://www.greenclimate.fund' + m[1] }));
  },
  jica(t) {
    return [...t.matchAll(/<a href="(\/english\/overseas\/indonesia\/information\/press\/\d{4}\/(\w+)\.html)"[\s\S]*?<time>([\d.]+)<\/time>[\s\S]*?<span class="text ">([\s\S]*?)<\/span>/g)].map((m) => ({ id: 'jica-' + m[2], judul: bersih(m[4]), tanggal: tglAwal(m[3].replace(/\./g, '-')), url: 'https://www.jica.go.jp' + m[1] }));
  },
  irena(t) {
    const d = JSON.parse(t); if (!Array.isArray(d)) throw new Error('format berubah: daftar tabel bukan larik');
    // id memuat tanggal pembaruan: tabel yang diperbarui masuk antrean lagi
    return d.map((x) => ({ id: `irena-${x.id}-${tglAwal(x.updated)}`, judul: bersih(x.text), tanggal: tglAwal(x.updated), tabel: x.id, url: 'https://pxweb.irena.org/pxweb/en/IRENASTAT/', lisensi: 'IRENA: nonkomersial dengan atribusi; komersial perlu izin tertulis' }));
  },
  ppi(t) {
    return [...t.matchAll(/href="(https:\/\/www\.worldbank\.org\/content\/dam\/PPI\/documents\/(\d{4})-PPI-Full-DTA\.dta)"/g)].map((m) => ({ id: 'ppi-' + m[2], judul: `PPI Database edisi ${m[2]} (berkas lengkap .dta)`, tanggal: null, url: m[1] }));
  },
  aiddata(t) {
    return [...t.matchAll(/href="\/data\/([a-z0-9-]*(?:chin|gcdf)[a-z0-9-]*)"/g)].map((m) => ({ id: 'aiddata-' + m[1], judul: m[1].replace(/-/g, ' '), tanggal: null, url: 'https://www.aiddata.org/data/' + m[1] }));
  },
  garuda(t) {
    return parseGaruda(t).artikel.map((a) => ({ id: 'garuda-' + a.garuda_id, judul: a.judul, tanggal: null, tahun: a.tahun, penulis: a.penulis.slice(0, 8), doi: a.doi, url: a.sumber_url }));
  },
  kemendes(t) {
    return [...t.matchAll(/<a href="\/dataset\/([a-z0-9-]+)">([^<]+)/g)].map((m) => ({ id: 'kemendes-' + m[1], judul: bersih(m[2]), tanggal: null, url: 'https://satudata.kemendesa.go.id/dataset/' + m[1] }));
  },
  satudata(t) {
    return [...t.matchAll(/href="(\/dataset\/dataset\/[^"]+)"([\s\S]*?)<\/a>/g)].map((m) => ({ id: 'sdi-' + m[1].split('/').pop(), judul: bersih((m[2].match(/<h3[^>]*>([\s\S]*?)<\/h3>/) || [])[1]), instansi: bersih((m[2].match(/<span class="text-sm text-blue-400">([\s\S]*?)<\/span>/) || [])[1]) || null, tanggal: null, url: 'https://data.go.id' + m[1] }));
  },
};

// min = baris mentah paling sedikit dalam satu panen; di bawahnya (atau di bawah separuh panen sebelumnya) dianggap rusak.
const GATRIK = 'https://gatrik.esdm.go.id/gatrik/gatrik-api/api/';
const setneg = (tentang) => ({ urai: 'jdih_setneg', url: 'https://jdih.setneg.go.id/api/hukumproduk/produkhukum', opsi: { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ tentang, p_lihan: 'semua', jns: [], thn: [], status: '', terx: 'Terbaru', sortOrder: 'desc', length: 50, start: 0 }) } });
export const SUMBER = {
  ebtke_siaran_pers: { nama: 'ESDM Ditjen EBTKE', min: 20, minta: [{ urai: 'ebtke', url: 'https://ebtke.esdm.go.id/api/api/artikel?draw=1&start=0&length=40' }] },
  gatrik_statistik: { nama: 'ESDM Ditjen Gatrik', min: 15, minta: [{ urai: 'gatrik_siaran', url: GATRIK + 'siaran-pers?draw=1&start=0&length=20' }, { urai: 'gatrik_statistik', url: GATRIK + 'download-index' }] },
  jdih_esdm: { nama: 'JDIH Kementerian ESDM', min: 5, aturan: true, minta: [{ urai: 'jdih_esdm', url: 'https://jdih.esdm.go.id/dokumen/peraturan' }] },
  peraturan_go_id: { nama: 'peraturan.go.id (Ditjen PP)', min: 20, aturan: true, saring: true, minta: ['uu', 'pp', 'perpres', 'permen'].map((j) => ({ urai: 'peraturan_go_id', url: 'https://peraturan.go.id/' + j })) },
  jdih_setneg: { nama: 'JDIH Kementerian Sekretariat Negara', min: 10, aturan: true, saring: true, minta: [setneg('energi'), setneg('listrik'), setneg('karbon')] },
  migas_icp: { nama: 'ESDM Ditjen Migas (penetapan ICP)', min: 12, minta: [{ urai: 'migas_icp', url: 'https://migas.esdm.go.id/post/harga-minyak-mentah' }] },
  jetp_sekretariat: { nama: 'Sekretariat JETP Indonesia', min: 3, minta: [{ urai: 'jetp', url: 'https://jetp-id.org/news' }] },
  worldbank_proyek: { nama: 'World Bank Projects & Operations', min: 3, minta: [{ urai: 'wb_proyek', url: 'https://search.worldbank.org/api/v2/projects?format=json&countrycode_exact=ID&rows=200&srt=boardapprovaldate&order=desc' }] },
  aiib: { nama: 'Asian Infrastructure Investment Bank', min: 15, minta: [{ urai: 'aiib', url: 'https://www.aiib.org/en/projects/list/.content/all-projects-data.js' }] },
  gcf: { nama: 'Green Climate Fund', min: 3, minta: [{ urai: 'gcf', url: 'https://www.greenclimate.fund/countries/indonesia' }] },
  jica: { nama: 'JICA Indonesia (siaran pers)', min: 3, minta: [{ urai: 'jica', url: 'https://www.jica.go.jp/english/overseas/indonesia/information/press/index.html' }] },
  irena_pxweb: { nama: 'IRENASTAT PxWeb (pembaruan tabel)', min: 3, minta: ['Power%20Capacity%20and%20Generation/', 'Finance/'].map((p) => ({ urai: 'irena', url: 'https://pxweb.irena.org/api/v1/en/IRENASTAT/' + p })) },
  ppi_worldbank: { nama: 'World Bank PPI Database', min: 1, minta: [{ urai: 'ppi', url: 'https://ppi.worldbank.org/en/ppidata' }] },
  aiddata: { nama: 'AidData (pembiayaan Tiongkok)', min: 3, minta: [{ urai: 'aiddata', url: 'https://www.aiddata.org/datasets' }] },
  garuda: { nama: 'Garuda (jurnal nasional)', min: 20, minta: Object.values(GARUDA_TOPIK).map((q) => ({ urai: 'garuda', url: 'https://garuda.kemdiktisaintek.go.id/documents?q=' + encodeURIComponent(q) })) },
  satudata_kemendes: { nama: 'Satu Data Kemendes', min: 5, minta: [{ urai: 'kemendes', url: 'https://satudata.kemendesa.go.id/dataset' }] },
  satudata_go_id: { nama: 'Satu Data Indonesia (data.go.id)', min: 3, minta: [{ urai: 'satudata', url: 'https://data.go.id/dataset?q=energi+terbarukan' }] },
};

export function tulisAtom(berkas, isi) {
  fs.mkdirSync(path.dirname(berkas), { recursive: true });
  fs.writeFileSync(berkas + '.tmp', JSON.stringify(isi, null, 1) + '\n', 'utf-8');
  fs.renameSync(berkas + '.tmp', berkas);
}

// Gabung ke antrean: entri lama (termasuk hasil tinjauan orang) tidak pernah diubah atau dihapus. Melempar bila hasil rusak.
export function gabung(lama, mentah, { kode, kini, regulasi = [] }) {
  const s = SUMBER[kode], ambang = Math.max(s.min, Math.ceil((lama?.mentah_terakhir || 0) / 2));
  if (mentah.length < ambang) throw new Error(`hasil rusak: ${mentah.length} baris, ambang ${ambang}`);
  const cacat = mentah.filter((x) => !x.judul || !/^https:\/\//.test(x.url || '') || /undefined|null$/.test(x.id));
  if (cacat.length) throw new Error(`hasil rusak: ${cacat.length} baris tanpa judul, url, atau id (contoh ${JSON.stringify(cacat[0])})`);
  const ada = new Set((lama?.baris || []).map((x) => x.id));
  // nomor permen/kepmen berulang antarkementerian, jadi hanya dicocokkan untuk ESDM
  const terbit = (x) => x.nomor && regulasi.some((r) => r.jenis === x.jenis && String(r.nomor) === String(x.nomor) && r.tahun === x.tahun && (/^(uu|pp|perpres|inpres|keppres)$/.test(x.jenis) || (x.instansi && r.instansi_penerbit === 'Kementerian Energi dan Sumber Daya Mineral')));
  const baru = mentah.filter((x) => !ada.has(x.id) && ada.add(x.id) && (!s.saring || RELEVAN.test(x.judul)) && !(s.aturan && terbit(x)))
    .map((x) => ({ ...x, status: s.aturan ? 'perlu_tinjau' : 'baru', diambil: kini }));
  return { sumber: s.nama, url: [...new Set(s.minta.map((m) => m.url))], mentah_terakhir: mentah.length, baris: [...baru, ...(lama?.baris || [])] };
}

// Antrean di main (tempat orang menandai tinjauan) menang; dari data-bot hanya diambil entri yang belum ada di main.
export function satukanAntrean(main, bot) {
  if (!main) return bot;
  if (!Array.isArray(main.baris) || !Array.isArray(bot?.baris)) return main;
  const ada = new Set(main.baris.map((x) => x.id)), tambah = bot.baris.filter((x) => !ada.has(x.id));
  return tambah.length ? { ...main, mentah_terakhir: bot.mentah_terakhir ?? main.mentah_terakhir, baris: [...tambah, ...main.baris] } : main;
}

export async function panen(kode, { bot = buatBot(), kini, akar = ROOT }) {
  const s = SUMBER[kode]; if (!s) throw new Error('sumber tidak dikenal: ' + kode);
  const mentah = [];
  for (const m of s.minta) {
    const r = await bot.ambilSopan(m.url, m.opsi);
    if (!r.ok) throw new Error(`${r.status} ${m.url}`);
    const b = urai[m.urai](r.teks());
    if (!b.length) throw new Error('hasil rusak: 0 baris dari ' + m.url);
    mentah.push(...b);
  }
  const berkas = path.join(akar, `data/bot/panen/${kode}.json`), baca = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf-8')) : null);
  const lama = baca(berkas), isi = gabung(lama, mentah, { kode, kini, regulasi: s.aturan ? baca(path.join(akar, 'public/data/regulasi.json'))?.baris : [] });
  tulisAtom(berkas, isi);
  return { mentah: mentah.length, baru: isi.baris.length - (lama?.baris.length || 0) };
}

// --pulihkan: awal putaran di runner. Antrean data-bot yang belum digabung ditambahkan ke antrean main, bukan menimpanya.
function pulihkanAntrean() {
  const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf-8', maxBuffer: 5e7, stdio: ['ignore', 'pipe', 'ignore'] });
  let daftar = []; try { daftar = git('ls-tree', '-r', '--name-only', 'origin/data-bot', 'data/bot/panen/').split('\n').filter((p) => /^data\/bot\/panen\/[a-z0-9_]+\.json$/.test(p)); } catch { return 0; } // cabang belum ada
  for (const p of daftar) {
    const f = path.join(ROOT, p), bot = JSON.parse(git('show', 'origin/data-bot:' + p));
    tulisAtom(f, satukanAntrean(fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf-8')) : null, bot));
  }
  return daftar.length;
}

if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv[2] === '--pulihkan') console.log('antrean dipulihkan:', pulihkanAntrean());
else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const kode = process.argv[2], kini = process.env.TANGGAL_BANGUN || new Date().toISOString().slice(0, 10);
  try { const r = await panen(kode, { kini }); console.log(`${kode}: ${r.mentah} baris dibaca, ${r.baru} baru masuk antrean`); }
  catch (e) { console.error(`${kode}: ${e.message}`); process.exit(e instanceof GalatBot && e.kode !== 'gagal' ? 2 : 1); }
}
