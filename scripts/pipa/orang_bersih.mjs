#!/usr/bin/env node
// Bersihkan public/data/orang.json di tempat (idempoten, tanpa jaringan): dedup jabatan, pendidikan, tautan; label bahasa Indonesia baku;
// buang teks rusak; tahun tak diketahui = null; tiap fakta bawa tanggal_akses; ringkasan 2-3 kalimat dari fakta (ditulis sendiri).
//   node scripts/pipa/orang_bersih.mjs terapkan     tulis orang.json
//   node scripts/pipa/orang_bersih.mjs --selftest   uji tanpa berkas
// Jalankan SESUDAH potret.mjs / foto_orang_gabung / meti_wilayah_orang / pakar_orang (mereka menulis ulang orang.json) dan sesudah orang_wikidata.mjs terapkan.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const BERKAS = path.join(ROOT, 'public/data/orang.json');

// ---------- teks ----------
export const rapi = (s) => (s == null ? s : String(s).replace(/\s+/g, ' ').replace(/\s+,/g, ',').replace(/,(\s*,)+/g, ',').replace(/\band\s*,/gi, 'and').replace(/\bdan\s*,/gi, 'dan').replace(/^[\s,;:-]+|[\s,;:]+$/g, '').replace(/\s+([)\]])/g, '$1').replace(/([(\[])\s+/g, '$1').replace(/\s+/g, ' ').trim());
const lat = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const kata = (s) => lat(s).replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(Boolean);
const nul = (v) => (v == null || /^\s*(\?+|-|n\/?a|null|undefined)?\s*$/i.test(String(v)) ? null : v);

// ---------- jabatan ----------
const TERJEMAH = [ // pola Inggris -> Indonesia baku (urut: spesifik dulu)
  [/^(?:\d+(?:st|nd|rd|th)\s+)?Minister of Energy and,?\s*Mineral Resources$/i, 'Menteri ESDM'],
  [/^(?:\d+(?:st|nd|rd|th)\s+)?Minister of Finance$/i, 'Menteri Keuangan'],
  [/^(?:\d+(?:st|nd|rd|th)\s+)?Deputy Minister of Finance$/i, 'Wakil Menteri Keuangan'],
  [/^(?:\d+(?:st|nd|rd|th)\s+)?Minister of Investment and Downstream Policy$/i, 'Menteri Investasi dan Hilirisasi'],
  [/^(?:\d+(?:st|nd|rd|th)\s+)?Deputy Minister of State-Owned Enterprises$/i, 'Wakil Menteri BUMN'],
  [/^(?:\d+(?:st|nd|rd|th)\s+)?Deputy Minister of Higher Education, Science,? and Technology$/i, 'Wakil Menteri Pendidikan Tinggi, Sains, dan Teknologi'],
  [/^(?:\d+(?:st|nd|rd|th)\s+)?Ambassador of Indonesia to (?:the )?(.+)$/i, (m) => 'Duta Besar Indonesia untuk ' + ({ 'United States': 'Amerika Serikat', Japan: 'Jepang' }[m[1]] || m[1])],
  [/^(?:\d+(?:st|nd|rd|th)\s+)?Chairperson of Kadin Indonesia$/i, 'Ketua Umum Kadin Indonesia'],
  [/^(?:\d+(?:st|nd|rd|th)\s+)?Head of Danantara Indonesia$/i, 'Kepala Danantara Indonesia'],
  [/^Chief Executive Officer Danantara$/i, 'CEO Danantara'],
  [/^Deputy Speaker of the People's Consultative Assembly(?: of the Republic of Indonesia)?$/i, 'Wakil Ketua MPR RI'],
  [/^Member of the House of Representatives(?: of the Republic of Indonesia)?$/i, 'Anggota DPR RI'],
  [/^Secretary-General of Democratic Party$/i, 'Sekretaris Jenderal Partai Demokrat'],
  [/^President Commissioner of (.+)$/i, (m) => 'Komisaris Utama ' + m[1]],
  [/^Vice President Commissioner$/i, 'Wakil Komisaris Utama'],
  [/^President Commissioner$/i, 'Komisaris Utama'],
  [/^President Director$/i, 'Direktur Utama'],
  [/^Director$/i, 'Direktur'],
  [/^Member of Supervisory Board$/i, 'Anggota Dewan Pengawas'],
  [/^Chairman, Supervisory Board$/i, 'Ketua Dewan Pengawas'],
  [/^Vice Chairman, Supervisory Board$/i, 'Wakil Ketua Dewan Pengawas'],
  [/^Secretary General$/i, 'Sekretaris Jenderal'],
  [/^Deputy Secretary General$/i, 'Wakil Sekretaris Jenderal'],
  [/^Executive Director$/i, 'Direktur Eksekutif'],
  [/^Chairman$/i, 'Ketua'],
  [/^Director of (.+)$/i, (m) => 'Direktur ' + m[1]],
];
const PERSIS = { // jabatan korporat Inggris, dicocokkan utuh
  "Vice Chair on Sustainability": "Wakil Ketua Bidang Keberlanjutan",
  "Vice Chair on Supply Chain": "Wakil Ketua Bidang Rantai Pasok",
  "Vice Chief SDU 1": "Wakil Kepala Unit Pelaksana Strategis 1",
  "Vice Chief SDU 2": "Wakil Kepala Unit Pelaksana Strategis 2",
  "Vice Chief SDU 3": "Wakil Kepala Unit Pelaksana Strategis 3",
  "Consultant Program": "Konsultan Program",
  "Consultant Finance Admin 1": "Konsultan Administrasi Keuangan 1",
  "Consultant General Admin 2": "Konsultan Administrasi Umum 2",
  "Bank MandiriDirektur Utama Bank Mandiri": "Direktur Utama",
  "Chief Strategic Delivery Unit": "Kepala Unit Pelaksana Strategis",
  "Senior Advisor Sekretaris Jenderal": "Penasihat Senior Sekretaris Jenderal",
  "Senior Advisor Sekretaris Jenderal, kepengurusan 2025": "Penasihat Senior Sekretaris Jenderal, kepengurusan 2025",
  "Commissioner": "Komisaris",
  "Independent Commissioner": "Komisaris Independen",
  "Chief Operating Officer": "Direktur Operasi",
  "Chief Operation Officer": "Direktur Operasi",
  "Chief Financial Officer": "Direktur Keuangan",
  "Chief Technology Officer": "Direktur Teknologi",
  "Chief Technical Officer": "Direktur Teknik",
  "Chief Information Officer": "Direktur Informasi",
  "Chairman and Chief Executive Officer": "Ketua dan CEO",
  "Chairman of the Board and Senior Strategic Advisor": "Ketua Dewan dan Penasihat Strategi Senior",
  "President and CEO": "Direktur Utama dan CEO",
  "Chief People and Culture Officer": "Direktur Sumber Daya Manusia dan Budaya",
  "Chief Sustainability Officer": "Direktur Keberlanjutan",
  "Chief Health, Safety, Security & Environment Officer": "Direktur Kesehatan, Keselamatan, Keamanan, dan Lingkungan",
  "Chief Risk Officer": "Direktur Risiko",
  "Chief Investment Officer": "Direktur Investasi",
  "Chief Audit Officer": "Direktur Audit",
  "Chief Legal & Governance Officer": "Direktur Hukum dan Tata Kelola",
  "Director & Chief Operating Officer": "Direktur Operasi",
  "Director & Chief Growth Officer": "Direktur Pertumbuhan",
  "Director & Chief Executive Officer": "Direktur dan CEO",
  "Director & Chief Financial Officer": "Direktur Keuangan",
  "Executive Director and Chief Operating Officer": "Direktur Eksekutif Operasi",
  "Executive Director, Group Legal Counsel and Company Secretary": "Direktur Eksekutif Hukum Grup dan Sekretaris Perusahaan",
  "Head of Engineering & Product": "Kepala Rekayasa dan Produk",
  "Head of Government Relations": "Kepala Hubungan Pemerintah",
  "Head of Policy Evaluation": "Kepala Evaluasi Kebijakan",
  "Head of Project Management": "Kepala Manajemen Proyek",
  "Head of Legal and Institution Relation": "Kepala Hukum dan Hubungan Kelembagaan",
  "Head of Promotion and Communications": "Kepala Promosi dan Komunikasi",
  "Head of Procurement": "Kepala Pengadaan",
  "Head of Financial Innovation Structuring & Advisory": "Kepala Penstrukturan dan Konsultasi Inovasi Keuangan",
  "Head of Sustainability": "Kepala Keberlanjutan",
  "Head of Supply Chain": "Kepala Rantai Pasok",
  "Head of Research and Technology": "Kepala Riset dan Teknologi",
  "Vice Chair on Promotion and Communication": "Wakil Ketua Bidang Promosi dan Komunikasi",
  "Vice Chair on Legal and Institution Relation": "Wakil Ketua Bidang Hukum dan Hubungan Kelembagaan",
  "Vice Chair on Research and Technology": "Wakil Ketua Bidang Riset dan Teknologi",
  "Senior Program Officer": "Pejabat Program Senior",
  "Direktur Finance, Risk Management, and IT": "Direktur Keuangan, Manajemen Risiko, dan Teknologi Informasi",
  "Direktur Finance and Risk Management": "Direktur Keuangan dan Manajemen Risiko",
  "Direktur Institutional Affairs and Resources": "Direktur Kelembagaan dan Sumber Daya",
  "Direktur Human Capital Management and Administration": "Direktur Sumber Daya Manusia dan Administrasi",
  "Minister of Investment and Downstreaming / Head of BKPM; Chairman of Danantara Indonesia": "Menteri Investasi dan Hilirisasi, Kepala BKPM, dan Ketua Danantara Indonesia",
  "Managing Director, Risk & Sustainability": "Direktur Pelaksana, Risiko dan Keberlanjutan",
  "Managing Director, Global Relations & Communications": "Direktur Pelaksana, Hubungan Global dan Komunikasi",
  "Managing Director, Digital Solutions": "Direktur Pelaksana, Solusi Digital",
  "Managing Director, Human Resources & General Affairs": "Direktur Pelaksana, Sumber Daya Manusia dan Urusan Umum",
  "Managing Director, Internal Audit": "Direktur Pelaksana, Audit Internal",
  "Managing Director, Industrialization": "Direktur Pelaksana, Industrialisasi",
  "Managing Director, Strategic Technology Initiatives": "Direktur Pelaksana, Inisiatif Teknologi Strategis",
  "Managing Director, Chief Economist": "Direktur Pelaksana, Kepala Ekonom",
  "Managing Director, Finance": "Direktur Pelaksana, Keuangan",
  "Managing Director, Stakeholders Management": "Direktur Pelaksana, Pengelolaan Pemangku Kepentingan",
  "Managing Director, Regulatory Legal": "Direktur Pelaksana, Hukum dan Regulasi",
  "Managing Director, Office of The Board": "Direktur Pelaksana, Kantor Dewan",
  "Managing Director, Legal & Compliance": "Direktur Pelaksana, Hukum dan Kepatuhan",
  "Managing Director, Technology Advancement": "Direktur Pelaksana, Pengembangan Teknologi",
  "Direktur Operation Gas Power Plant": "Direktur Operasi Pembangkit Gas",
  "Direktur Operation Coal Power Plant": "Direktur Operasi Pembangkit Batubara",
  "Direktur Business Development & Commerce": "Direktur Pengembangan Bisnis dan Niaga",
  "Direktur Utama Perusahaan Listrik Negara": "Direktur Utama",
};
export function labelJabatan(s) {
  let t = rapi(s); if (!t) return t;
  if (/^Mantan /.test(t)) return 'Mantan ' + labelJabatan(t.slice(7));
  if (Object.hasOwn(PERSIS, t)) return PERSIS[t];
  const db = t.match(/^Daftar .*?((?:Duta Besar|Wakil Menteri|Menteri)\b(?:(?!Daftar ).)*)$/i); if (db) t = rapi(db[1].replace(/\bUntuk\b/g, 'untuk'));
  t = t.replace(/([a-z])(?=(?:Duta Besar|Wakil Menteri|Menteri) .*$)/, '$1\u0001').split('\u0001')[0];
  t = t.replace(/\s+ke-\d+$/i, '').replace(/Kamar Dagang dan Industri/g, 'Kadin').replace(/Badan Usaha Milik Negara/g, 'BUMN').replace(/^Chief Executive Officer$/i, 'CEO');
  for (const [re, to] of TERJEMAH) { const m = t.match(re); if (m) { t = typeof to === 'function' ? to(m) : to; break; } }
  t = t.replace(/\bEnergi dan Sumber Daya Mineral\b/g, 'ESDM').replace(/^(Menteri|Wakil Menteri) (.+?) Indonesia$/, '$1 $2');
  return t;
}
const kunciJab = (t) => {
  let s = lat(labelJabatan(t)).replace(/\(.*?\)/g, ' ').replace(/\bke ?-? ?\d+\b/g, ' ').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const db = s.match(/^duta besar (?:indonesia )?untuk ([a-z ]+?)(?: dan .*)?$/); if (db) return 'duta besar ' + db[1].trim();
  return s.replace(/\bmanajemen human capital\b|\bhuman capital( management)?\b/g, 'sumber daya manusia').replace(/\bindonesia\b/g, '').replace(/\bri\b/g, '').replace(/\s+/g, ' ').trim();
};
const tanpaWww = (u) => String(u).replace(/^(https?:\/\/)www\./, '$1').replace(/\/$/, '');
const ALIAS_ORG = [[/kementerian (energi dan sumber daya mineral|esdm)/, 'kementerian esdm'], [/dewan perwakilan rakyat( ri| republik indonesia)?( komisi xii)?/, (m) => 'dpr ri' + (m[2] ? ' komisi xii' : '')]];
const kunciOrg = (o) => { if (!o) return ''; let s = lat(o).replace(/\(persero\)|\btbk\b|\bpt\b/g, ' ').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); for (const [re, to] of ALIAS_ORG) { const m = s.match(re); if (m) return typeof to === 'function' ? to(m) : to; } return s; };

const bobotSumber = (u) => { // kecil = lebih tepercaya (resmi menang atas Wikipedia/Wikidata)
  const x = String(u || ''); if (/^lokal:/.test(x)) return 1; if (/en\.wikipedia/.test(x)) return 5; if (/wikidata/.test(x)) return 4; if (/id\.wikipedia/.test(x)) return 3; return 0;
};
const presisi = (d) => (d ? String(d).length : 0);
const thn = (d) => (d ? String(d).slice(0, 4) : null);
const tumpang = (a, b) => { // rentang waktu bersinggungan (tahun); tanpa tanggal = cocok
  const a1 = thn(a.mulai), a2 = thn(a.selesai) || (a.kini ? '9999' : a1), b1 = thn(b.mulai), b2 = thn(b.selesai) || (b.kini ? '9999' : b1);
  if (!a1 || !b1) return true; return a1 <= (b2 || '9999') && b1 <= (a2 || '9999') ? true : false;
};

export function gabungJabatan(daftar, tgl, labelOrg = (x) => x) {
  // "Direktur Utama; Plt. Direktur X" = dua jabatan, supaya yang pertama menyatu dengan entri lamanya
  const baris = (daftar || []).flatMap((j) => String(j.jabatan || '').split(/;\s*(?=Plt\.)/).map((jabatan) => ({ ...j, jabatan }))).map((j) => ({ ...j, jabatan: labelJabatan(j.jabatan), organisasi: j.organisasi ? rapi(labelOrg(j.organisasi)) : j.organisasi, mulai: nul(j.mulai), selesai: nul(j.selesai) })).filter((j) => j.jabatan);
  const hasil = [];
  for (const j of baris) {
    const k = kunciJab(j.jabatan), ko = kunciOrg(j.organisasi);
    const sama = hasil.find((h) => h._k === k && (!ko || !h._ko || ko === h._ko || (j.organisasi_id && j.organisasi_id === h.organisasi_id)) && tumpang(h, j));
    if (!sama) { hasil.push({ ...j, _k: k, _ko: ko, _src: [j.sumber_url].filter(Boolean), _mu: [j] }); continue; }
    sama._mu.push(j); if (j.sumber_url && !sama._src.some((u) => tanpaWww(u) === tanpaWww(j.sumber_url))) sama._src.push(j.sumber_url);
  }
  return hasil.map((h) => {
    const mu = h._mu.sort((a, b) => bobotSumber(a.sumber_url) - bobotSumber(b.sumber_url) || (b.organisasi ? 1 : 0) - (a.organisasi ? 1 : 0));
    const utama = mu[0], lengkap = (f) => mu.map((x) => x[f]).filter(Boolean).sort((a, b) => presisi(b) - presisi(a));
    const out = { ...utama };
    out.organisasi_id = mu.find((x) => x.organisasi_id)?.organisasi_id ?? utama.organisasi_id;
    out.organisasi = mu.find((x) => x.organisasi)?.organisasi ?? utama.organisasi;
    // label: bentuk Indonesia yang paling lengkap ("(ke-N)" dan "dan Federasi ..." dipertahankan), asal sumber bukan Inggris
    const kand = mu.filter((x) => bobotSumber(x.sumber_url) < 5).map((x) => x.jabatan); out.jabatan = (kand.length ? kand : mu.map((x) => x.jabatan)).sort((a, b) => b.length - a.length)[0];
    for (const f of ['mulai', 'selesai']) { const s = lengkap(f); const pu = utama[f]; out[f] = pu && s.every((v) => thn(v) === thn(pu)) ? (presisi(pu) >= presisi(s[0]) ? pu : s[0]) : pu || s[0] || null; }
    out.kini = out.selesai ? false : mu.some((x) => x.kini);
    const urut = mu.find((x) => x.urutan)?.urutan; if (urut) out.urutan = urut; else delete out.urutan;
    out.sumber_url = utama.sumber_url ?? null; const lain = [...new Set([...h._src, ...mu.flatMap((x) => x.sumber_lain || [])])].filter((u) => tanpaWww(u) !== tanpaWww(out.sumber_url || '')); if (lain.length) out.sumber_lain = lain; else delete out.sumber_lain;
    out.tanggal_akses = utama.tanggal_akses || tgl;
    for (const x of ['_k', '_ko', '_src', '_mu']) delete out[x];
    if (!out.organisasi) delete out.organisasi; if (!out.organisasi_id) delete out.organisasi_id;
    return out;
  }).sort((a, b) => (+b.kini - +a.kini) || String(b.mulai || '').localeCompare(String(a.mulai || '')) || (a.jabatan < b.jabatan ? -1 : 1));
}

// ---------- pendidikan ----------
const SINGKAT_KAMPUS = { itb: 'bandung', ui: 'indonesia', ugm: 'gadjah mada', its: 'sepuluh nopember', ipb: 'bogor', unair: 'airlangga', undip: 'diponegoro', unpad: 'padjadjaran', unhas: 'hasanuddin', ub: 'brawijaya', mit: 'massachusetts', anu: 'australian national' };
const UMUM = new Set(['universitas', 'university', 'universiteit', 'universitat', 'institut', 'institute', 'institut', 'of', 'the', 'technology', 'teknologi', 'de', 'dan', 'and', 'college', 'school', 'sekolah', 'tinggi', 'negeri', 'state', 'di', 'in', 'at']);
const tokKampus = (s) => { const t = kata(s).map((w) => SINGKAT_KAMPUS[w] || w).join(' ').split(' ').filter((w) => !UMUM.has(w)); return t; };
const sama = (a, b) => { if (!a.length || !b.length) return false; const A = new Set(a), B = new Set(b); return [...A].every((x) => B.has(x)) || [...B].every((x) => A.has(x)); };
const NAMA_KAMPUS = [[/^bandung institute of technology$|^itb$/i, 'Institut Teknologi Bandung'], [/^harvard university$/i, 'Universitas Harvard'], [/^university of indonesia$|^ui$/i, 'Universitas Indonesia'], [/^gadjah mada university$|^ugm$/i, 'Universitas Gadjah Mada'], [/^bogor agricultural university$|^ipb$/i, 'Institut Pertanian Bogor'], [/^sepuluh nopember institute of technology$|^its$/i, 'Institut Teknologi Sepuluh Nopember'], [/^waseda university$/i, 'Universitas Waseda'], [/^university of kansas$/i, 'Universitas Kansas'], [/^university of (.+)$/i, (m) => 'Universitas ' + m[1]], [/^(.+) university$/i, (m) => 'Universitas ' + m[1]]];
export const labelKampus = (s) => { const t = rapi(s); if (!t) return t; for (const [re, to] of NAMA_KAMPUS) { const m = t.match(re); if (m) return typeof to === 'function' ? to(m) : to; } return t; };
export function gabungPendidikan(daftar, tgl) {
  const out = [];
  for (const p of daftar || []) {
    const q = { jenjang: nul(p.jenjang), bidang: nul(rapi(p.bidang)), institusi: labelKampus(p.institusi), mulai: nul(p.mulai), lulus: nul(p.lulus), sumber_url: p.sumber_url ?? null, tanggal_akses: p.tanggal_akses || tgl };
    if (!q.institusi) continue; if (/^of\b/i.test(q.bidang || '')) q.bidang = null;
    const a = out.find((x) => sama(tokKampus(x.institusi), tokKampus(q.institusi)) && (!x.jenjang || !q.jenjang || x.jenjang === q.jenjang));
    if (!a) { out.push(q); continue; }
    if (bobotSumber(q.sumber_url) < bobotSumber(a.sumber_url)) { const asli = a.jenjang; Object.assign(a, { institusi: q.institusi, sumber_url: q.sumber_url, tanggal_akses: q.tanggal_akses }); a.jenjang = asli; }
    else if (q.sumber_url && q.sumber_url !== a.sumber_url) (a.sumber_lain ||= []).includes(q.sumber_url) || a.sumber_lain.push(q.sumber_url);
    for (const f of ['jenjang', 'bidang', 'mulai', 'lulus']) a[f] ??= q[f];
  }
  const URUT = { S3: 0, S2: 1, S1: 2, D4: 3, D3: 4 };
  return out.sort((a, b) => (URUT[a.jenjang] ?? 9) - (URUT[b.jenjang] ?? 9) || (a.institusi < b.institusi ? -1 : 1));
}

// ---------- tautan ----------
const BASIS = (u) => { try { const x = new URL(u); return x.host.replace(/^www\./, '').toLowerCase() + x.pathname.replace(/\/+$/, '') + x.search; } catch { return String(u).toLowerCase(); } };
export function gabungTautan(daftar, tgl) {
  const peta = new Map();
  for (const t of daftar || []) {
    if (!t?.url) continue; const k = BASIS(t.url); const lama = peta.get(k);
    if (lama) { if (t.sumber_url && t.sumber_url !== lama.sumber_url) (lama.sumber_lain ||= []).includes(t.sumber_url) || lama.sumber_lain.push(t.sumber_url); continue; }
    const o = { jenis: t.jenis, url: t.url, sumber_url: t.sumber_url ?? null, tanggal_akses: t.tanggal_akses || tgl };
    const w = String(t.url).match(/^https?:\/\/([a-z]{2,3})\.wikipedia\.org\//); if (w) { o.bahasa = w[1]; o.label = 'Wikipedia (' + w[1] + ')'; }
    peta.set(k, o);
  }
  const URUT = ['profil-resmi', 'situs', 'wikipedia', 'wikidata', 'orcid', 'openalex', 'scholar', 'profil-meti', 'linkedin'];
  return [...peta.values()].sort((a, b) => { const i = (x) => { const n = URUT.indexOf(x.jenis); return n < 0 ? 99 : n; }; return i(a) - i(b) || (a.bahasa === 'id' ? -1 : 0) - (b.bahasa === 'id' ? -1 : 0); });
}

// ---------- ringkasan (ditulis dari fakta terstruktur, bukan salinan) ----------
const JENJANG = { S1: 'S1', S2: 'S2', S3: 'S3' };
const rentang = (j) => { const a = thn(j.mulai), b = thn(j.selesai); return a && b ? (a === b ? ` (${a})` : ` (${a}-${b})`) : a ? (j.kini ? ` (sejak ${a})` : ` (${a})`) : b ? ` (hingga ${b})` : ''; };
const GENERIK_ORG = new Set(['kementerian', 'pt', 'dewan', 'badan', 'dinas', 'persero', 'tbk', 'republik', 'indonesia', 'ri', 'masyarakat']);
const dengan = (j) => { const tk = kata(j.organisasi).filter((w) => !GENERIK_ORG.has(w)), jt = kata(j.jabatan); return j.jabatan + (j.organisasi && !tk.some((w) => jt.includes(w)) ? ' di ' + j.organisasi : ''); };
export function ringkas(o) {
  const jb = o.jabatan || []; if (!jb.length && !(o.pendidikan || []).length) return o.ringkasan || null;
  const nama = rapi(o.nama); const s = [];
  const kini = jb.filter((j) => j.kini); const utama = kini[0] || jb[0];
  if (utama) {
    const ang = thn(utama.mulai);
    s.push(utama.kini ? `${nama} menjabat sebagai ${dengan(utama)}${ang ? ' sejak ' + ang : ''}.` : `${nama} pernah menjabat sebagai ${dengan(utama)}${rentang(utama)}.`);
  }
  const lain = jb.filter((j) => j !== utama).slice(0, 2), daftar = (a) => a.map((j) => dengan(j) + rentang(j)).join(' dan ');
  const juga = utama?.kini ? lain.filter((j) => j.kini) : [], dulu = utama?.kini ? lain.filter((j) => !j.kini) : [];
  if (juga.length) s.push(`Ia juga menjabat ${daftar(juga)}.`);
  if (dulu.length) s.push(`Sebelumnya ia pernah menjabat ${daftar(dulu)}.`);
  if (!utama?.kini && lain.length) s.push(`Jabatan lainnya meliputi ${daftar(lain)}.`);
  const pd = (o.pendidikan || []).slice(0, 2);
  if (pd.length) s.push(`Pendidikan: ${pd.map((p) => [p.jenjang && JENJANG[p.jenjang], p.bidang, p.institusi].filter(Boolean).join(' ') + (p.lulus ? ` (${thn(p.lulus)})` : '')).join('; ')}.`);
  return s.slice(0, 3).join(' ');
}

// ---------- satu baris ----------
export function bersihkanOrang(o, tgl, labelOrg) {
  const t = o.tanggal || tgl; const x = { ...o };
  x.nama = rapi(x.nama);
  x.jabatan = gabungJabatan(x.jabatan, t, labelOrg);
  if (x.jabatan_terkini) x.jabatan_terkini = labelJabatan(x.jabatan_terkini);
  if (x.organisasi_terkini) x.organisasi_terkini = rapi(labelOrg ? labelOrg(x.organisasi_terkini) : x.organisasi_terkini);
  if (x.pendidikan) { x.pendidikan = gabungPendidikan(x.pendidikan, t); if (!x.pendidikan.length) delete x.pendidikan; }
  if (x.tautan) x.tautan = gabungTautan(x.tautan, t);
  if (x.ringkasan) x.ringkasan = rapi(x.ringkasan);
  return x;
}

export function bersihkan(d) {
  const label = new Map(); // kunci organisasi -> label terbanyak (bentuk baku seragam sedunia)
  const hit = new Map();
  for (const o of d.baris) for (const j of [...(o.jabatan || []), { organisasi: o.organisasi_terkini }]) { if (!j.organisasi) continue; const k = kunciOrg(j.organisasi), l = rapi(j.organisasi); const m = hit.get(k) || new Map(); m.set(l, (m.get(l) || 0) + 1); hit.set(k, m); }
  for (const [k, m] of hit) label.set(k, [...m].sort((a, b) => b[1] - a[1] || a[0].length - b[0].length)[0][0]);
  const labelOrg = (x) => label.get(kunciOrg(x)) || x;
  const stat = { jabatan_sebelum: 0, jabatan_sesudah: 0, pendidikan_sebelum: 0, pendidikan_sesudah: 0, tautan_sebelum: 0, tautan_sesudah: 0 };
  d.baris = d.baris.map((o) => {
    stat.jabatan_sebelum += (o.jabatan || []).length; stat.pendidikan_sebelum += (o.pendidikan || []).length; stat.tautan_sebelum += (o.tautan || []).length;
    const x = bersihkanOrang(o, d.dibangun_pada, labelOrg);
    // ringkasan: yang ditulis tangan/panjang dipertahankan; selainnya dibangun dari fakta
    if (!o.sumber_isian?.ringkasan && (!o.ringkasan || o.ringkasan.length < 160 || o.ringkasan_otomatis)) { const r = ringkas(x); if (r) { x.ringkasan = r; x.ringkasan_otomatis = true; } }
    stat.jabatan_sesudah += x.jabatan.length; stat.pendidikan_sesudah += (x.pendidikan || []).length; stat.tautan_sesudah += (x.tautan || []).length;
    return x;
  });
  return stat;
}

// ---------- kepengurusan METI ----------
const ORG_METI = 'l_41bf1f0b41', NAMA_METI = 'Masyarakat Energi Terbarukan Indonesia (METI)', SUMBER_SK = 'https://direktori.metiires.or.id/tentang';
const kunciNama = (n) => lat(n).replace(/,.*/, '').replace(/^((prof|dr|drs|dra|ir|h|hj)\.?\s+)+/, '').replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
const metiKah = (j) => j.organisasi_id === ORG_METI || /^(masyarakat energi terbarukan indonesia|meti\b)/i.test(j.organisasi || '');
/** SK pengurus terbaru (pengurus-meti.json) menang: nama di SK memakai jabatan SK; jabatan lama ditutup dan diberi tahun kepengurusannya. Idempoten. */
export function selaraskanMeti(d, org, sk) {
  const [mulai, selesai] = sk.periode.split('-');
  const daftar = [...Object.values(sk.unit).flat().filter((x) => x.nama).map((x) => ({ nama: x.nama, jabatan: x.jabatan, orang_id: x.orang_id })),
    ...sk.bidang.flatMap((b) => b.anggota.map((x) => ({ nama: x.nama, jabatan: `${x.jabatan} (${b.nama})` })))];
  const idAda = new Set(d.baris.map((o) => o.id)), perNama = new Map(d.baris.map((o) => [kunciNama(o.nama), o.id]));
  for (const x of daftar) { x.orang_id = idAda.has(x.orang_id) ? x.orang_id : perNama.get(kunciNama(x.nama)); }
  const perId = new Map(); for (const x of daftar) if (x.orang_id) perId.set(x.orang_id, [...(perId.get(x.orang_id) || []), x]);
  for (const o of d.baris) {
    const baru = perId.get(o.id) || [], lama = (o.jabatan || []).filter((j) => metiKah(j) && j.mulai !== mulai);
    if (!baru.length && !lama.length) continue;
    for (const j of lama) { j.kini = false; j.selesai = mulai; }
    o.jabatan = [...baru.map((x) => ({ organisasi_id: ORG_METI, organisasi: NAMA_METI, jabatan: x.jabatan, mulai, kini: true, sumber_url: SUMBER_SK })), ...(o.jabatan || []).filter((j) => !(metiKah(j) && j.mulai === mulai))];
    if (o.organisasi_id === ORG_METI) o.jabatan_terkini = baru[0]?.jabatan ?? `${(o.jabatan_terkini || 'Pengurus').replace(/, kepengurusan \d{4}$/, '')}, kepengurusan ${lama[0].mulai || '2025'}`;
    if (/periode 2025-2028|pernah menjabat/.test(o.ringkasan || '') && o.ringkasan.length < 400) delete o.ringkasan; // dibangun ulang dari jabatan
  }
  if (org) org.pengurus = daftar.map((x) => ({ ...(x.orang_id && { orang_id: x.orang_id }), nama: x.nama, jabatan: x.jabatan, mulai, selesai, sumber_url: SUMBER_SK }));
  return daftar.length;
}
// Pergantian yang sudah diperiksa ke sumber terbuka. selesai = jabatan berjalan ditutup dan orangnya berstatus mantan.
const WIKA_2026 = { selesai: '2026-05-11', sumber: 'https://www.kompas.com/properti/read/2026/05/12/081843421/wika-restrukturisasi-ini-susunan-komisaris-dan-direksi-yang-baru' };
export const KOREKSI = {
  o_00c8421ae3: WIKA_2026, o_10f33ce858: WIKA_2026, o_623c8b65f3: WIKA_2026, // tidak ada di susunan komisaris RUPST 11 Mei 2026
  o_72c694e012: { mulai: WIKA_2026.selesai, sumber: WIKA_2026.sumber },
  o_3bafdaed86: { selesai: '2025-06', sumber: 'https://market.bisnis.com/read/20250612/192/1884355/rups-inalum-tunjuk-melati-sarnita-jadi-dirut-baru-ini-profilnya' },
  o_ea913a8630: { selesai: '2025-08-04', sumber: 'https://id.wikipedia.org/wiki/Darmawan_Junaidi' },
  o_2618a6903f: { selesai: '2026-10-27', sumber: 'https://akurat.co/nasional/901964/kabar-duka-anggota-dpr-dari-golkar-gandung-pardiman-tutup-usia' }, // wafat
  o_01edfd91a7: { kini: 'Direktur Teknologi, Engineering, dan Keberlanjutan' },
  // struktur Kadin: di laman resminya nama mendahului jabatan; panen awal memasangkan nama dengan jabatan di atasnya (dicek 25 Desember 2026)
  o_02b0410b12: { jabatan: 'Wakil Ketua Umum Koordinator Bidang Investasi, Hilirisasi, Energi, dan Lingkungan Hidup', organisasi_id: 'l_2f86ba4616' },
  o_1cabf6c3b2: { jabatan: 'Wakil Ketua Umum Koordinator Bidang Hukum dan HAM, Sarana dan Prasarana', organisasi_id: 'l_2f86ba4616' },
  o_267ac590b3: { jabatan: 'Wakil Ketua Umum Koordinator Bidang Pembangunan Manusia, Kebudayaan, dan Pembangunan Berkelanjutan', organisasi_id: 'l_2f86ba4616' },
  o_33d3d555f9: { jabatan: 'Wakil Ketua Umum Koordinator Bidang Pengembangan Ekspor', organisasi_id: 'l_2f86ba4616' },
  o_695debe5f6: { jabatan: 'Wakil Ketua Umum Koordinator Bidang Organisasi, Komunikasi, dan Pemberdayaan Daerah', organisasi_id: 'l_2f86ba4616' },
  o_71be393193: { jabatan: 'Wakil Ketua Umum Koordinator Bidang Infrastruktur dan Pembangunan Kewilayahan', organisasi_id: 'l_2f86ba4616' },
  o_7bcf5383e7: { jabatan: 'Wakil Ketua Umum Koordinator Bidang Pangan', organisasi_id: 'l_2f86ba4616' },
  o_b479e14c9c: { jabatan: 'Wakil Ketua Umum Koordinator Bidang Koperasi dan UMKM', organisasi_id: 'l_2f86ba4616' },
  o_c423673886: { jabatan: 'Wakil Ketua Umum Koordinator Bidang Luar Negeri', organisasi_id: 'l_2f86ba4616' },
  o_e05f2b2afb: { jabatan: 'Wakil Ketua Umum Bidang Pengembangan Asosiasi, Himpunan, dan Anggota Luar Biasa', organisasi_id: 'l_2f86ba4616' },
};
function koreksi(o, k) {
  if (!k) return;
  if (k.selesai) o.status = 'mantan';
  if (k.kini || k.jabatan) o.jabatan_terkini = k.kini || k.jabatan;
  for (const j of o.jabatan || []) {
    if (metiKah(j)) continue;
    if (k.jabatan && j.organisasi_id === k.organisasi_id) j.jabatan = k.jabatan;
    if (k.kini && j.jabatan !== k.kini) j.kini = false;
    if (k.selesai) Object.assign(j, { kini: false, selesai: k.selesai, sumber_url: k.sumber });
    if (k.mulai) Object.assign(j, { mulai: k.mulai, sumber_url: k.sumber });
  }
}
/** Satu orang tercatat dua kali: id lama -> id yang dipakai. Isian kosong diambil dari baris lama, jabatan disatukan bersihkan(). */
export const GABUNG_ORANG = { o_abdf056c28: 'o_a203f6bf28' }; // Rosan Perkasa Roeslani = Rosan Roeslani
export function gabungOrang(d, peta = GABUNG_ORANG) {
  const per = new Map(d.baris.map((o) => [o.id, o]));
  for (const [dari, ke] of Object.entries(peta)) {
    const a = per.get(dari), b = per.get(ke);
    if (!a || !b) continue;
    for (const [k, v] of Object.entries(a)) if (b[k] === undefined || b[k] === null || b[k] === '') b[k] = v;
    b.jabatan = [...(b.jabatan || []), ...(a.jabatan || [])];
    if (a.nama.length > b.nama.length) b.nama = a.nama; // nama lengkap
  }
  d.baris = d.baris.filter((o) => !(peta[o.id] && per.has(peta[o.id])));
  return d;
}
/** Undangan yang belum dijawab bukan jabatan; pejabat yang sudah selesai tidak tampil seolah masih menjabat. */
export function selaraskanStatus(d) {
  for (const o of d.baris) {
    koreksi(o, KOREKSI[o.id]);
    if (o.jabatan_terkini) o.jabatan_terkini = o.jabatan_terkini.replace(/\s*\((?:diundang|TBC)[^)]*\)/gi, '');
    if (o.status !== 'mantan') continue;
    for (const j of o.jabatan || []) if (!metiKah(j)) j.kini = false;
    if (o.jabatan_terkini && !/^mantan\b/i.test(o.jabatan_terkini)) o.jabatan_terkini = `Mantan ${o.jabatan_terkini}`;
  }
}

/** Daftar pengurus di profil lembaga hanya memuat yang masih menjabat, dengan jabatan berbahasa Indonesia. */
export function selaraskanPengurus(orgs) {
  for (const o of orgs) if (o.pengurus) o.pengurus = o.pengurus.filter((p) => !KOREKSI[p.orang_id]?.selesai)
    .map((p) => ({ ...p, jabatan: KOREKSI[p.orang_id]?.kini ?? labelJabatan(p.jabatan) }));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--selftest')) {
    assert.equal(labelJabatan('18th Minister of Energy and , Mineral Resources'), 'Menteri ESDM');
    assert.equal(labelJabatan('Menteri Energi dan Sumber Daya Mineral Indonesia'), 'Menteri ESDM');
    const j = gabungJabatan([
      { jabatan: '18th Minister of Energy and , Mineral Resources', mulai: '2019-10-23', selesai: '2024-08-19', kini: false, sumber_url: 'https://en.wikipedia.org/wiki/A' },
      { organisasi: 'Kementerian ESDM', jabatan: 'Menteri ESDM (ke-21)', mulai: '2019-10-23', selesai: '2024-08-19', kini: false, sumber_url: 'https://esdm.go.id/x' },
      { jabatan: 'Menteri Energi dan Sumber Daya Mineral Indonesia', mulai: '2019-10-23', selesai: '2024-08-19', sumber_url: 'https://www.wikidata.org/wiki/Q1' },
      { jabatan: 'Duta Besar Indonesia untuk Jepang dan Federasi Mikronesia', mulai: '2017-06-22', selesai: '2019-10-23', sumber_url: 'https://id.wikipedia.org/wiki/A' },
      { jabatan: '18th Ambassador of Indonesia to Japan', mulai: '2017-03-13', selesai: '2019-10-23', sumber_url: 'https://en.wikipedia.org/wiki/A' },
      { jabatan: 'Duta Besar Indonesia untuk Jepang', mulai: '2017', selesai: '2019', sumber_url: 'https://www.wikidata.org/wiki/Q1' }], '2026-11-07');
    assert.equal(j.length, 2); assert.equal(j[0].jabatan, 'Menteri ESDM (ke-21)'); assert.equal(j[0].sumber_lain.length, 2); assert.equal(j[1].jabatan, 'Duta Besar Indonesia untuk Jepang dan Federasi Mikronesia'); assert.equal(j[1].mulai, '2017-06-22');
    // jabatan sama di lembaga berbeda TIDAK digabung
    assert.equal(gabungJabatan([{ organisasi: 'A', jabatan: 'Direktur' }, { organisasi: 'B', jabatan: 'Direktur' }], 't').length, 2);
    const p = gabungPendidikan([{ institusi: 'Institut Teknologi Bandung', sumber_url: 'https://www.wikidata.org/wiki/Q1' }, { institusi: 'Bandung Institute of Technology', jenjang: 'S1', lulus: '1985', sumber_url: 'https://en.wikipedia.org/wiki/A' }], 't');
    assert.equal(p.length, 1); assert.equal(p[0].jenjang, 'S1'); assert.equal(p[0].lulus, '1985'); assert.equal(p[0].mutu, undefined);
    assert.equal(gabungPendidikan([{ institusi: 'Universitas Indonesia' }, { institusi: 'Universitas Gadjah Mada' }], 't').length, 2);
    const tl = gabungTautan([{ jenis: 'wikipedia', url: 'https://id.wikipedia.org/wiki/A', sumber_url: 'x' }, { jenis: 'wikipedia', url: 'https://en.wikipedia.org/wiki/A', sumber_url: 'x' }, { jenis: 'profil-resmi', url: 'https://www.esdm.go.id/a/', sumber_url: 'y' }, { jenis: 'profil-resmi', url: 'https://esdm.go.id/a', sumber_url: 'z' }], 't');
    assert.equal(tl.length, 3); assert.ok(tl.some((t) => t.label === 'Wikipedia (id)'));
    assert.equal(nul('?'), null); assert.equal(rapi('a ,  , b'), 'a, b');
    const M = { periode: '2026-2028', unit: { a: [{ nama: 'Budi Raharjo', jabatan: 'Ketua Umum' }, { nama: null, jabatan: 'x' }] }, bidang: [{ nama: 'Riset', anggota: [{ nama: "Sari, S.T.", jabatan: "Ketua Bidang Kerja 1" }] }] };
    const lama = (n, i) => ({ id: i, nama: n, organisasi_id: ORG_METI, jabatan_terkini: 'Anggota Bidang 6', jabatan: [{ organisasi_id: ORG_METI, organisasi: NAMA_METI, jabatan: 'Anggota Bidang 6', mulai: '2025', selesai: '2028', kini: true }] });
    const D = { baris: [lama('Budi Raharjo', 'a'), lama('Wati', 'b'), { id: 'c', nama: 'Eko', status: 'mantan', jabatan_terkini: 'Direktur (diundang, TBC)', jabatan: [{ organisasi: 'X', jabatan: 'Direktur', kini: true }] }] }, G = {};
    for (let i = 0; i < 2; i++) { selaraskanMeti(D, G, M); selaraskanStatus(D); }
    assert.deepEqual(D.baris[0].jabatan.map((x) => [x.jabatan, x.kini, x.selesai]), [['Ketua Umum', true, undefined], ['Anggota Bidang 6', false, '2026']]);
    assert.equal(D.baris[1].jabatan_terkini, 'Anggota Bidang 6, kepengurusan 2025'); assert.equal(D.baris[2].jabatan_terkini, 'Mantan Direktur'); assert.equal(D.baris[2].jabatan[0].kini, false); assert.equal(G.pengurus.length, 2);
    assert.equal(labelJabatan('Independent Commissioner'), 'Komisaris Independen'); assert.equal(labelJabatan('Managing Director, Finance'), 'Direktur Pelaksana, Keuangan');
    const g = gabungOrang({ baris: [{ id: 'x', nama: 'Ani', foto: null }, { id: 'y', nama: 'Ani Wijaya', foto: '/f.webp', jabatan: [{ jabatan: 'A' }] }] }, { y: 'x' });
    assert.equal(g.baris.length, 1); assert.equal(g.baris[0].id, 'x'); assert.equal(g.baris[0].nama, 'Ani Wijaya'); assert.equal(g.baris[0].foto, '/f.webp');
    const pln = gabungJabatan([{ organisasi: 'PT PLN Nusantara Power', jabatan: 'Direktur Operasi Pembangkit Gas', kini: true, sumber_url: 'https://www.a.id/d' }, { organisasi: 'PT PLN Nusantara Power', jabatan: 'Direktur Operation Gas Power Plant', kini: true, sumber_url: 'https://a.id/d' }], 't');
    assert.equal(pln.length, 1); assert.equal(pln[0].sumber_lain, undefined);
    assert.equal(gabungJabatan([{ organisasi: 'PLN', jabatan: 'Direktur Utama' }, { organisasi: 'PLN', jabatan: 'Direktur Utama; Plt. Direktur X' }], 't').length, 2);
    console.log('orang_bersih selftest ok'); process.exit(0);
  }
  if (process.argv[2] !== 'terapkan') { console.error('pakai: terapkan | --selftest'); process.exit(1); }
  const baca = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data', f), 'utf8'));
  const d = baca('orang.json'), O = baca('organisasi.json');
  gabungOrang(d);
  for (const f of ['wilayah.json']) { const p = path.join(ROOT, 'public/data', f); let s = fs.readFileSync(p, 'utf8'); for (const [a, b] of Object.entries(GABUNG_ORANG)) s = s.replaceAll(a, b); fs.writeFileSync(p, s); }
  for (const o of O.baris) for (const x of o.pengurus || []) if (GABUNG_ORANG[x.orang_id]) x.orang_id = GABUNG_ORANG[x.orang_id];
  selaraskanMeti(d, O.baris.find((x) => x.id === ORG_METI), baca('pengurus-meti.json')); selaraskanStatus(d); selaraskanPengurus(O.baris);
  const s = bersihkan(d);
  fs.writeFileSync(BERKAS, JSON.stringify(d), 'utf8'); fs.writeFileSync(path.join(ROOT, 'public/data/organisasi.json'), JSON.stringify(O), 'utf8'); console.log('orang.json:', d.baris.length, 'orang', JSON.stringify(s));
}
