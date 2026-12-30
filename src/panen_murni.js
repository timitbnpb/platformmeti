// panen_murni.js: pengurai umpan dan penyaring judul, murni (tanpa berkas, jaringan, atau node:). Dipakai pemanen di scripts/panen dan Worker (src/kabar_langsung.js),
// jadi berita yang diambil keduanya disaring dengan aturan yang sama.

// Aturan kata kunci K16 sumbu 1 (judul dinormalisasi: huruf kecil, tanpa tanda baca). Satu artikel boleh banyak kode.
export const ATURAN = {
  surya: /\b(plts|surya|solar|photovoltaic|fotovoltaik|pv)\b/,
  bayu: /\b(pltb|bayu|angin|wind|offshore wind)\b/,
  hidro: /\b(plta|pltm|pltmh|hidro(?!graf)|hydro|hydropower|tenaga air|mikrohidro)\b/,
  'panas-bumi': /\b(panas bumi|geothermal|geotermal|pltp|wkp)\b/,
  bioenergi: /\b(biodiesel|bioetanol|bioethanol|bioavtur|saf|biogas|biometana|biofuel|b40|b50|bahan bakar nabati|minyak jelantah|sustainable aviation fuel)\b/,
  'biomassa-sampah': /\b(biomassa|biomass|co firing|cofiring|pltsa|waste to energy|sampah jadi listrik|psel)\b/,
  nuklir: /\b(nuklir|nuclear|pltn|smr|thorium|bapeten)\b/,
  hidrogen: /\b(hidrogen|hydrogen|amonia hijau|green ammonia)\b/,
  laut: /\b(arus laut|gelombang laut|otec|energi laut|ocean energy|tidal|wave energy)\b/,
  penyimpanan: /\b(bess|baterai|battery|pumped storage|penyimpanan energi|energy storage)\b/,
  jaringan: /\b(transmisi|smart grid|mikrogrid|microgrid|jaringan listrik|listrik desa|supergrid|grid)\b/,
  efisiensi: /\b(efisiensi energi|konservasi energi|energy efficiency|data center|hemat energi|green building)\b/,
  elektrifikasi: /\b(kendaraan listrik|mobil listrik|motor listrik|electric vehicle|ev|spklu|kompor induksi|kompor listrik)\b/,
  karbon: /\b(pasar karbon|bursa karbon|carbon|karbon|ccs|ccus|ndc|mrv|net zero|emisi)\b/,
  pembiayaan: /\b(pembiayaan|green finance|blended finance|obligasi hijau|green bond|investasi hijau|pendanaan)\b/,
  kebijakan: /\b(regulasi|peraturan|permen|perpres|ruu|undang undang|perizinan|ruptl|ruen|rukn|kebijakan energi|uu ebt)\b/,
  industri: /\b(tkdn|manufaktur|rantai pasok|supply chain|hilirisasi|smelter|industri hijau)\b/,
  'transisi-adil': /\b(jetp|transisi energi|transisi berkeadilan|just energy transition|pensiun dini|phase out|energy transition)\b/,
  'riset-data': /\b(pemodelan|model energi|statistik energi|outlook energi|energy outlook|data energi|riset energi)\b/,
};


// K21/JM-S04: Antara dilarang dipanen (feed, hasil GDELT/Google, arsip lama). Penyaring dipasang di main() sebelum dedup().
export const ANTARA = /(^|[./@])antaranews\.com|^antara( news)?$/i;
export const bukanAntara = (a) => !ANTARA.test(String(a.media || '')) && !ANTARA.test(String(a.url || '').replace(/^https?:\/\//, ''));

export const norm = (s) => String(s ?? '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^0-9a-z]+/g, ' ').trim();
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
export const lepas = (s) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : (ENT[e.toLowerCase()] ?? m))
  .replace(/\s+/g, ' ').trim();
const etiket = (blok, nama) => { const m = blok.match(new RegExp(`<${nama}(?:\\s[^>]*)?>([\\s\\S]*?)</${nama}>`, 'i')); return m ? lepas(m[1]) : ''; };

// Parser RSS tulisan tangan: item -> {judul, url, media, terbit}. Isi <description> dibuang sengaja.
// Feed Google News menaruh " - Media" di judul; feed langsung memakai { media } tetap dan judulnya tidak disentuh.
export function urai(xml, { media: tetap } = {}) {
  const out = [];
  for (const m of String(xml).matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)) {
    const b = m[1];
    let judul = etiket(b, 'title'); const url = etiket(b, 'link'); let media = tetap || etiket(b, 'source');
    if (!judul || !url) continue;
    if (tetap) { /* judul apa adanya */ }
    else if (media && judul.endsWith(' - ' + media)) judul = judul.slice(0, -media.length - 3).trim();
    else if (!media && judul.includes(' - ')) { const i = judul.lastIndexOf(' - '); if (judul.length - i - 3 <= 40) { media = judul.slice(i + 3).trim(); judul = judul.slice(0, i).trim(); } }
    const t = new Date(etiket(b, 'pubDate') || etiket(b, 'dc:date'));
    if (!judul || Number.isNaN(t.getTime())) continue;
    out.push({ judul, url, media, terbit: t.toISOString() });
  }
  return out;
}

export function kepakaranDari(judul) {
  const n = norm(judul);
  return Object.keys(ATURAN).filter((k) => ATURAN[k].test(n));
}
// URL kanonik: tanpa skema, www, query, fragmen, garis miring akhir.
export const urlKanon = (u) => String(u).toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/[?#].*$/, '').replace(/\/+$/, '');

// Longest-match, grup "*" saja (cukup untuk Google News). Pola mendukung $ di akhir.
export function robotsBolehkan(txt, jalur) {
  const aturan = []; let bintang = false, barisUA = false;
  for (const g of String(txt).split(/\r?\n/)) {
    const l = g.replace(/#.*/, '').trim(); const i = l.indexOf(':'); if (i < 0) continue;
    const k = l.slice(0, i).trim().toLowerCase(), v = l.slice(i + 1).trim();
    if (k === 'user-agent') { bintang = (barisUA ? bintang : false) || v === '*'; barisUA = true; }
    else { barisUA = false; if (bintang && (k === 'allow' || k === 'disallow') && v) aturan.push([k, v]); }
  }
  let terbaik = ['allow', ''];
  for (const [k, p] of aturan) {
    const re = new RegExp('^' + p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$'));
    if (re.test(jalur) && p.length >= terbaik[1].length) terbaik = [k, p];
  }
  return terbaik[0] === 'allow';
}

/* Judul harus menyebut energi (topik lintas bidang seperti pembiayaan atau kebijakan saja tidak cukup). GDELT mencocokkan isi artikel,
   jadi berita luar negeri dari sana baru diterima bila judulnya menyebut Indonesia. */
const UMUM = new Set(['pembiayaan', 'industri', 'kebijakan', 'transisi-adil']);
const ENERGI = /\b(energi|energy|listrik|kelistrikan|electricity|power|pln|ruptl|spklu|pltu|ebt|ebtke|emisi|emission|karbon|carbon)\b/;
// Harga dan antrean BBM bukan berita energi terbarukan kecuali menyebut bahan bakar nabati; berita perang yang kebetulan menyebut energi juga bukan.
const BBM = /\b(bbm|pertalite|pertamax|spbu|harga minyak)\b/, BERSIH = /\b(plts|pltb|pltp|plta|pltsa|pltu|surya|panas bumi|sampah|energi (terbarukan|bersih)|(mobil|motor|kendaraan) listrik)\b/;
// "Solar" di judul berbahasa Indonesia yang bicara harga atau kuota berarti minyak solar, bukan energi surya.
const SOLAR = (j) => /\bsolar\b/.test(j) && /\b(harga|kuota|konsumsi|subsidi|liter|antrean)\b/.test(j);
const NABATI = /\b(biodiesel|bioetanol|bioethanol|bioavtur|b[1-9]0|b100|e5|e10|e20)\b/;
const PERANG = /\b(rudal|missile|serangan|perang(?! dagang| harga| tarif)|militer|military|jet tempur|fighter jets?|defense|defence)\b/;
export function relevan(a) {
  const j = norm(a.judul);
  if (((BBM.test(j) || (a.bahasa !== 'en' && SOLAR(j))) && !NABATI.test(j) && !BERSIH.test(j)) || PERANG.test(j)) return false;
  if (/^gdelt/.test(a.sumber_panen || '') && a.bahasa === 'en' && !/\bindonesian?\b/.test(j)) return false;
  return kepakaranDari(a.judul).some((k) => !UMUM.has(k)) || ENERGI.test(j);
}

// ---------------------------------------------------------------- terbitan resmi
export const RELEVAN = /energi (baru|terbarukan)|panas ?bumi|surya|bayu|tenaga angin|tenaga air|hidro(?!graf)|bio ?(energi|diesel|etanol|massa|gas|fuel)|nabati|hidrogen|ketenagalistrikan|tenaga listrik|ketenaganukliran|nuklir|pembangkit|kelistrikan|\blistrik\b|konservasi energi|efisiensi energi|kebijakan energi|rencana umum energi|\benergi\b.*(nasional|daerah)|karbon|gas rumah kaca|emisi|perubahan iklim|komponen dalam negeri|tkdn|baterai|penyimpanan energi|taksonomi|keuangan berkelanjutan|cipta kerja|berbasis risiko|transisi energi|energi laut|sampah.*(energi|listrik)|\bplt[a-z]{0,2}\b|konversi|bidang energi dan sumber daya mineral|perlindungan dan pengelolaan lingkungan hidup/i;
export const bersih = (s) => String(s ?? '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, ' ').trim();
export const larik = (teks) => { const d = JSON.parse(teks).data; if (!Array.isArray(d)) throw new Error('format berubah: data bukan larik'); return d; };
export const tglAwal = (s) => (/^\d{4}-\d{2}-\d{2}/.test(s || '') ? s.slice(0, 10) : null);
const jenisAturan = (j) => ({ 'undang-undang': 'uu', 'peraturan pemerintah': 'pp', 'peraturan presiden': 'perpres', 'instruksi presiden': 'inpres', 'keputusan presiden': 'keppres', 'peraturan menteri': 'permen', 'keputusan menteri': 'kepmen' })[String(j).toLowerCase()] || null;
export const aturanDariJudul = (judul) => {
  const m = judul.match(/^(Undang-Undang|Peraturan Pemerintah|Peraturan Presiden|Instruksi Presiden|Keputusan Presiden|Peraturan Menteri|Keputusan Menteri)\b.*?\bNomor:? +(\S+) Tahun (\d{4})/i);
  return m ? { jenis: jenisAturan(m[1]), nomor: m[2], tahun: +m[3] } : {};
};
/** Harga indeks pasar biodiesel ditulis di isi pengumumannya: "bulan Desember 2026 sebesar Rp14.043 /liter". */
const hipDari = (x) => { const m = bersih(x.konten).replace(/&nbsp;/g, ' ').match(/HIP BBN\)?\s+Jenis Biodiesel bulan \p{L}+ \d{4} sebesar Rp\s?(\d{1,2}[.]\d{3})\s*\/\s*liter/iu); return m ? { nilai: `Rp${m[1]}/liter` } : {}; };
/** Teks jawaban satu sumber resmi menjadi [{id, judul, tanggal, url, ...}]. */
export const uraiResmi = {
  ebtke(t) {
    return larik(t).map((x) => ({ id: 'ebtke-' + x.id, judul: bersih(x.judul), tanggal: tglAwal(x.tgl_upload), url: `https://ebtke.esdm.go.id/artikel/${x.kategori_artikel?.slug || 'berita'}/${x.slug}`, ...hipDari(x) })).filter((x) => !x.url.endsWith('/undefined'));
  },
  gatrik_siaran(t) {
    return larik(t).map((x) => ({ id: 'gatrik-siaran-' + x.id, jenis: 'siaran_pers', judul: bersih(x.judul), tanggal: tglAwal(x.tgl_upload), url: x.slug && 'https://gatrik.esdm.go.id/siaran-pers/' + x.slug }));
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
};

// ---------------------------------------------------------------- berita di situs METI sendiri (api.metiires.or.id)
const BULAN = { januari: 1, februari: 2, maret: 3, april: 4, mei: 5, juni: 6, juli: 7, agustus: 8, september: 9, oktober: 10, november: 11, desember: 12 };
export const slugId = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60).replace(/-$/, "");
const ENT_TEKS = { "&amp;": "&", "&quot;": '"', "&#39;": "'", "&#x27;": "'", "&lt;": "<", "&gt;": ">", "&nbsp;": " ", "&#8217;": "’", "&#8220;": "“", "&#8221;": "”", "&#8211;": "-", "&#8212;": "-" };
export const lepasTeks = (s) => String(s ?? "").replace(/&(?:amp|quot|lt|gt|nbsp|#39|#x27|#8217|#8220|#8221|#8211|#8212);/g, (m) => ENT_TEKS[m]).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/\s+/g, " ").trim();
// Tanpa em dash dan en dash di keluaran (aturan pemilik L1).
export const bersihTeks = (s) => lepasTeks(s).replace(/[–—]/g, "-");
/** "Jakarta, 21 Oktober 2026 - isi ..." -> { kota, tanggal, sisa } */
export function barisTanggal(teks) {
  const m = teks.match(/^\s*([A-Z][A-Za-z .]{2,30}),\s*(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})\s*[-–—]\s*/);
  if (!m || !BULAN[m[3].toLowerCase()]) return { kota: "", tanggal: "", sisa: teks };
  return { kota: m[1].trim(), tanggal: `${m[4]}-${String(BULAN[m[3].toLowerCase()]).padStart(2, "0")}-${m[2].padStart(2, "0")}`, sisa: teks.slice(m[0].length) };
}
/** Paragraf bertanda: kutipan (diawali tanda petik kiri) dan subjudul (pendek, tanpa titik akhir). */
export function paragraf(teks) {
  return teks.split(/\n\s*\n|\n/).map((p) => bersihTeks(p)).filter(Boolean).map((p) => {
    if (/^“|^"/.test(p) && /[”"]/.test(p) && p.length > 60) return { k: p };
    if (p.length <= 100 && !/[.:;,!?”"]$/.test(p)) return { h: p };
    return { p };
  });
}
const TOPIK_SAH = new Set(["bayu", "bioenergi", "biomassa-sampah", "efisiensi", "elektrifikasi", "hidro", "industri", "jaringan", "karbon", "kebijakan", "nuklir", "panas-bumi", "pembiayaan", "penyimpanan", "surya", "transisi-adil"]); // sama dengan kamus brt.tek.*
export const topikDari = (teks) => Object.entries(ATURAN).filter(([k, re]) => TOPIK_SAH.has(k) && re.test(teks.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " "))).map(([k]) => k).slice(0, 5);
/** Daftar berita METI menjadi baris siaran_pers.json. Isinya milik METI, jadi disalin penuh; fotonya tetap menunggu bangun ulang. */
export function uraiMeti(teks) {
  const d = JSON.parse(teks), semua = [d.featured, ...(d.list ?? [])].filter((a) => a?.title && a.slug), lihat = new Set();
  return semua.filter((a) => !lihat.has(a.slug) && lihat.add(a.slug)).map((a) => {
    const { kota, tanggal, sisa } = barisTanggal(String(a.contentText || "")), tgl = tanggal || String(a.date || "").slice(0, 10);
    return { id: slugId(a.title), jenis: /siaran pers/i.test(a.category) ? "siaran_pers" : "liputan_kegiatan", judul: bersihTeks(a.title), tanggal: tgl, kota: kota || bersihTeks(a.location || ""), foto: "", galeri: [],
      media: "METI", url_sumber: "https://metiires.or.id/news/" + encodeURIComponent(a.slug), penulis: bersihTeks(a.author || ""), kategori: bersihTeks(a.category || ""), ringkasan: bersihTeks(a.excerpt || "").slice(0, 300), kutipan: "",
      isi: paragraf(sisa), topik: topikDari(a.title + " " + sisa), tag: (a.tags || []).map((t) => bersihTeks(t?.name ?? t)), org_ids: [], proyek_ids: [], regulasi_ids: [] };
  }).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x.tanggal));
}
