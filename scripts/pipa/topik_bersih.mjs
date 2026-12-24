// Membersihkan catatan kerja dari teks tampil sebelum berkas ditulis (keputusan E-38): nama berkas, cerita akses sumber,
// rujukan "bab N" (diganti judul bab), dan titik desimal pada teks Indonesia. Dipakai pembangun topik dan modul teknologi.
import fs from 'node:fs';

const BAB = JSON.parse(fs.readFileSync(new URL('../../public/data/topik/ui.json', import.meta.url), 'utf8')).bab;
const judul = (n, l) => (BAB[n] ? `“${BAB[n].j[l]}”` : n);

const GANTI = {
  semua: [
    [/\((?:berkas )?public\/data\/[\w\/.*-]+[:;] /g, '('],
    [/\s*\((?:rujukan: )?public\/data\/[\w\/.-]+(?:, public\/data\/[\w\/.-]+)*(?:;[^()]*(?:perayap|crawl)[^()]*)?\)/g, ''],
    [/public\/data\/[\w\/.-]+[,;] /g, ''],
    [/\s*\((?:biaya_listrik|psel)\.json\)/g, ''],
    [/\s*\(s(?:kala|cale) -\)/g, ''],
  ],
  id: [
    [/dari (?:public\/data\/)?biaya_bangun\.json/g, 'dari data biaya bangun METI'],
    [/umur proyek - tahun adalah Hipotesis METI karena berkas tidak memuat umur/g, 'umur proyek adalah Hipotesis METI'],
    [/Beberapa (?:halaman|butir)[^]*?(?:memblokir pengambilan otomatis|hasil pencarian)[^]*?(?= Sintesis)/g, 'Sebagian butir dari berita belum diverifikasi dari halaman sumbernya.'],
    [/; rincian penyebab tidak dapat dibaca karena halaman memblokir pengambilan otomatis/g, '; rincian penyebab belum diverifikasi'],
    [/Halaman sumber memblokir pengambilan otomatis; rincian alasan pembatalan belum kami baca dan sengaja tidak ditulis/g, 'Alasan pembatalan belum diverifikasi, jadi tidak ditulis'],
    [/Beberapa butir hanya terbaca dari[^]*$/g, 'Sebagian butir belum diverifikasi dari dokumen penuhnya.'],
    [/sumber hasil pencarian menyebut/g, 'ada sumber yang menyebut'],
    [/angka belum dibaca dari dokumen penuh/g, 'angka belum diverifikasi'],
    [/teks peraturan belum dibaca/g, 'belum diverifikasi dari naskah peraturan'],
    [/tabel USGS asli belum terbaca \(403\)/g, 'belum diverifikasi dari tabel USGS'],
    [/ Situs Bisnis\.com menolak akses[^]*$/g, ' Sebagian sumbernya belum diverifikasi.'],
    [/dalam sumber yang boleh dibaca/g, 'dalam sumber terbuka'],
    [/ \(psel\.json\)/g, ''],
    [/mengikuti psel\.json/g, 'mengikuti daftar proyek METI'],
    [/tidak ada di biaya_bangun\.json/g, 'belum tersedia'],
    [/pemasok_wte\.json/g, 'daftar pemasok teknologi METI'],
    [/captive_power\.json/g, 'data pembangkit industri METI'],
    [/belum ada di global\/pemasok_lain\.json/g, 'belum terpetakan'],
    [/public\/data\/kelistrikan\.json/g, 'data kelistrikan METI'],
    [/Biaya per tahap diambil dari public\/data\/biaya_bangun\.json[^]*?angka karangan\./g, 'Biaya per tahap hanya diisi bila ada angka bersumber; selain itu kolomnya kosong.'],
    [/karena public\/data\/biaya_bangun\.json belum memuat/g, 'karena belum ada'],
    [/(?:dari )?berkas biaya bangun/g, 'data biaya bangun'],
    [/; tarif B-2 -, B-3 -, R-1 - Rp per kWh/g, ''],
    [/\bB-[23] -, /g, ''],
    [/jangkar tarif repo/g, 'tarif acuan'],
    [/\bbab (\d+) dan (\d+)\b/g, (m, a, b) => `bab ${judul(a, 'id')} dan ${judul(b, 'id')}`],
    [/\bbab (\d+)\b/g, (m, a) => `bab ${judul(a, 'id')}`],
    [/\b(?:hanya )?(?:judul dan )?(?:cuplikan|ringkasan) hasil pencarian(?: yang)?(?: dibaca)?/g, 'belum diverifikasi'],
    [/hanya (?:judul|cuplikan)(?: (?:dan ringkasan(?: hasil pencarian| pencarian| dibaca)?|yang))?(?: (?:di)?(?:baca|terbaca))?(?:, (?:situs menolak akses otomatis|isi berlangganan))?/g, 'belum diverifikasi'],
    [/; isi berlangganan/g, ''],
    [/\((cuplikan)\)/g, '(belum diverifikasi)'],
    [/cuplikan; (?:dokumen )?asli belum dibaca/g, 'belum diverifikasi'],
    [/(belum diverifikasi)[;,] (?:analisis |dokumen )?asli belum dibaca/g, '$1'],
    [/(?<![\w.])(\d+)\.(\d{1,2}|\d{4})(?![\d]|\.\d)/g, '$1,$2'],
  ],
  en: [
    [/ scale -(?=;)/g, ''],
    [/\bB-[23](?: tariff)? -, /g, ''],
    [/from (?:public\/data\/)?biaya_bangun\.json/g, 'from METI construction cost data'],
    [/project (?:life|lifetime) (?:of )?- years[^.]*/g, 'project lifetime is a METI Hypothesis'],
    [/Some pages[^]*?block automated fetching[^]*?(?= Synthesis)/g, 'Some press items are not yet verified against the source page.'],
    [/; cause details could not be read because the page blocks automated fetching/g, '; cause details are not yet verified'],
    [/The source page blocks automated fetching; cancellation reasons were not read and are deliberately not written/g, 'The cancellation reasons are not yet verified, so they are not stated'],
    [/search results cite/g, 'one source cites'],
    [/figure not read from the full document/g, 'figure not yet verified'],
    [/regulation text not read/g, 'not yet verified against the regulation text'],
    [/original USGS table not readable \(403\)/g, 'not yet verified against the USGS table'],
    [/public\/data\/kelistrikan\.json/g, 'METI electricity data'],
    [/captive_power\.json/g, 'METI industrial power data'],
    [/Costs per stage come from public\/data\/biaya_bangun\.json[^]*?invented numbers\./g, 'A cost per stage is filled only when a sourced figure exists; otherwise the column is empty.'],
    [/because public\/data\/biaya_bangun\.json does not yet hold/g, 'because there is no'],
    [/; B-2 tariff -, B-3 -, R-1 - Rp per kWh/g, ''],
    [/repository tariff anchors/g, 'reference tariffs'],
    [/\bchapters (\d+) and (\d+)\b/g, (m, a, b) => `the chapters ${judul(a, 'en')} and ${judul(b, 'en')}`],
    [/\bchapter (\d+)\b/g, (m, a) => `the chapter ${judul(a, 'en')}`],
    [/\b(?:only )?(?:a )?(?:search (?:result )?(?:snippet|summary)|search results summary)\b/g, 'not yet verified'],
    [/\((?:snippet|headline only|title only)\)/g, '(not yet verified)'],
    [/snippet; original not read/g, 'not yet verified'],
    [/not yet verified[;,] original (?:analysis )?not read/g, 'not yet verified'],
  ],
};
const pakai = (s, aturan) => aturan.reduce((a, [p, g]) => a.replace(p, g), s);

/** Murni: salinan obj dengan teks dibersihkan. Alamat (url) dan id tidak disentuh. */
export function bersih(obj, kunci = '') {
  if (Array.isArray(obj)) return obj.map((x) => bersih(x, kunci));
  if (obj && typeof obj === 'object') return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, bersih(v, k === 'celah' ? 'id' : k === 'celah_en' ? 'en' : k)]));
  if (typeof obj !== 'string' || /^https?:\/\//.test(obj) || kunci === 'url' || /(_berkas|berkas)$/.test(kunci)) return obj;
  let s = pakai(obj, GANTI.semua);
  if (kunci === 'id' && /\s/.test(s)) return pakai(s, GANTI.id);
  if (kunci === 'en') return pakai(s, GANTI.en);
  if (kunci === 'judul') return pakai(s, GANTI.id.filter(([, g]) => g === 'belum diverifikasi' || g === ''));
  return s;
}
