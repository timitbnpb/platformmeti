// data/potensi_neraca/neraca_potensi.json (riset tersanggah, 25 Des 2026) menjadi dua berkas layar /potensi tab Neraca:
// public/data/potensi/neraca.json (nasional, sisa, prioritas) dan neraca_provinsi.json (peta). Sumber dikumpulkan ke satu peta id.
// Jalankan: node scripts/pipa/neraca.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { keteranganPembaca, CATATAN_RISET } from './teks_pembaca.mjs';

const AKAR = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const bersih = (s) => keteranganPembaca(String(s)).replace(/ lewat inti\/agregat_proyek\.js/g, '').replace(/ \(transkripsi data\/[\w/.]+\)/g, '')
  .replace(/Daftar proyek (terpadu )?platform/g, 'Daftar proyek Jaringan METI').replace(/^Platform, dari/, 'Jaringan METI, dari').replace(/data platform/g, 'data Jaringan METI');

/** Objek sumber ({judul,url}) di mana pun diganti id; `masukan` (hitungan mentah) dibuang, catatannya diangkat. */
export function rapikan(x, sumber, kunci = new Map()) {
  if (typeof x === 'string') return bersih(x);
  if (Array.isArray(x)) return x.map((y) => rapikan(y, sumber, kunci));
  if (!x || typeof x !== 'object') return x;
  if (x.judul && typeof x.judul === 'string' && x.url) {
    const s = { judul: bersih(x.judul), penerbit: bersih(x.penerbit || ''), tahun: x.tahun ?? null, url: x.url, diperiksa: x.diperiksa ?? null };
    const k = JSON.stringify(s);
    if (!kunci.has(k)) { const id = 's' + (kunci.size + 1); kunci.set(k, id); sumber[id] = s; }
    return kunci.get(k);
  }
  const o = {};
  for (const [k, v] of Object.entries(x)) {
    if (k === 'masukan') { if (v?.catatan) o.catatan_hitung = rapikan(v.catatan, sumber, kunci); continue; }
    o[k] = rapikan(v, sumber, kunci);
  }
  return o;
}

/* rumus, kriteria, dan nama skenario riset berbentuk notasi hitung; layar memakai kalimat biasa dua bahasa (E-38) */
const d2 = (id, en) => ({ id, en });
const KALIMAT = {
  'target - terpasang': d2('Target dikurangi terpasang', 'Target minus installed'),
  'potensi resmi - terpasang': d2('Potensi resmi dikurangi terpasang', 'Official potential minus installed'),
  'max(0, target - terpasang)': d2('Target dikurangi terpasang; paling kecil nol', 'Target minus installed, never below zero'),
  'max(0, selisih ke target - konstruksi - izin - rencana)': d2('Selisih ke target dikurangi proyek konstruksi, izin, dan rencana; paling kecil nol', 'Gap to target minus projects under construction, permitted and planned, never below zero'),
  'max(0, selisih ke target - konstruksi - izin - rencana), tanpa PLTA Kayan dan Mentarang': d2('Selisih ke target dikurangi proyek konstruksi, izin, dan rencana tanpa PLTA Kayan dan Mentarang; paling kecil nol', 'Gap to target minus projects under construction, permitted and planned, excluding the Kayan and Mentarang dams, never below zero'),
  'sama, tetapi hanya proyek yang tercatat di RUPTL yang dikurangkan': d2('Sama, tetapi hanya proyek yang tercatat di RUPTL yang dikurangkan', 'Same, but only projects listed in the RUPTL are subtracted'),
  'MW x biaya modal (USD/kW) / 1.000.000; tanpa transmisi, penyimpanan, lahan, bunga selama bangun': d2('MW dikali biaya modal per kW; tanpa transmisi, penyimpanan, lahan, dan bunga selama pembangunan', 'MW times capital cost per kW; excludes transmission, storage, land and interest during construction'),
  'MW x faktor OECD (rendah); x pengali Asia 2,4 (tinggi)': d2('Batas rendah: MW dikali faktor tenaga kerja OECD. Batas tinggi: dikali lagi 2,4 untuk Asia', 'Low: MW times the OECD employment factor. High: a further 2.4 multiplier for Asia'),
  'MW x faktor operasi (rendah); x 2,4 (tinggi)': d2('Batas rendah: MW dikali faktor tenaga operasi. Batas tinggi: dikali lagi 2,4', 'Low: MW times the operations employment factor. High: a further 2.4 multiplier'),
  'per GW (turunan IRENA PLTS 50 MW x 20, 260 hari kerja) x GW': d2('Kebutuhan per GW (diturunkan dari kajian IRENA untuk PLTS 50 MW) dikali jumlah GW', 'Need per GW (derived from the IRENA study of a 50 MW solar plant) times the number of GW'),
  'ceil(MW / MW acuan)': d2('MW dibagi MW acuan, dibulatkan ke atas', 'MW divided by the reference plant MW, rounded up'),
  'ceil(MW / MW acuan); acuan dalam MWp sedangkan target dalam MW, jadi dalam satuan yang sama jumlah unitnya bisa lebih banyak': d2('MW dibagi MW acuan, dibulatkan ke atas. Acuan dalam MWp sedangkan target dalam MW, jadi dalam satuan yang sama jumlah unitnya bisa lebih banyak', 'MW divided by the reference plant MW, rounded up. The reference is in MWp and the target in MW, so in like units the count could be higher'),
  'timbulan (ton/hari) x 0.0177 MW per ton/hari': d2('Timbulan sampah (ton per hari) dikali 0,0177 MW', 'Waste generated (tonnes a day) times 0.0177 MW'),
  'jumlah PLTSa berstatus beroperasi di daftar proyek': d2('Jumlah PLTSa yang beroperasi di daftar proyek', 'Sum of operating waste-to-energy plants in the project list'),
  'ln(potensi tersisa) / ln(terbesar)': d2('Potensi tersisa dibanding yang terbesar, dalam skala logaritma', 'Remaining potential against the largest, on a log scale'),
  '(listrik sistem TWh x laju tumbuh) / terbesar': d2('Tambahan listrik sistem setempat (pemakaian dikali laju tumbuh) dibanding yang terbesar', 'Added demand of the local grid (use times growth rate) against the largest'),
  '1,5 - LCOE/BPP, dibatasi 0..1; LCOE = capex x (CRF + opex) / (8760 x faktor kapasitas), diskonto 10%; biaya modal USD terbaru dibandingkan BPP pembangkitan 2020 (tanpa transmisi), jadi rasio hanya untuk mengurutkan': d2('Makin murah biaya listrik pembangkit baru dibanding biaya pokok pembangkitan setempat, makin tinggi nilainya (diskonto 10%). Biaya modal terbaru dibandingkan dengan biaya pokok 2020 tanpa transmisi, jadi hanya dipakai untuk mengurutkan', 'The cheaper new generation is against the local cost of generation, the higher the value (10% discount rate). Recent capital costs are set against 2020 generation costs without transmission, so this only ranks'),
  'nilai tetap per sistem (asumsi)': d2('Nilai tetap untuk tiap sistem jaringan (asumsi)', 'A fixed value for each grid system (assumption)'),
  '(izin + 0,5 x rencana) / 300 MW, maks 1': d2('Proyek berizin ditambah separuh proyek rencana, dibagi 300 MW, paling tinggi 1', 'Permitted projects plus half of planned ones, divided by 300 MW, at most 1'),
  '1 - (0,7 x risiko dasar energi + 0,3 x porsi MW ditunda atau batal)': d2('Makin kecil risiko jenis energinya (bobot 70%) dan porsi proyek ditunda atau batal (30%), makin tinggi nilainya', 'The lower the risk of the source (70% weight) and the share of delayed or cancelled projects (30%), the higher the value'),
};
const TAHUNAN = /^([\d,]+) GW per tahun; rata-rata 2015-2024 (?:sekitar )?([\d,]+) GW \(EST\)\. Sasaran = (.+)$/;
const SASARAN_EN = [[/^13,86 GW \(2024\) ditambah 42,1 GW terbarukan RUPTL; nuklir 0,5 GW tidak dihitung\.$/, () => '13.86 GW (2024) plus 42.1 GW of RUPTL renewables; 0.5 GW of nuclear is not counted.'],
  [/^terpasang 2024 ditambah ([\d,]+) GW tambahan RUPTL\.$/, (m) => `2024 capacity plus ${m[1].replace(',', '.')} GW of RUPTL additions.`]];
export function kalimat(s) {
  if (KALIMAT[s]) return KALIMAT[s];
  const m = TAHUNAN.exec(s), cocok = m && SASARAN_EN.find(([re]) => re.test(m[3]));
  if (!cocok) return s; // bentuk baru tetap string dan ditolak periksa()
  const [re, en] = cocok, titik = (x) => x.replace(',', '.');
  return d2(`${m[1]} GW per tahun, sedangkan rata-rata 2015-2024 ${m[2]} GW (EST). Sasaran: ${m[3]}`, `${titik(m[1])} GW a year, against a 2015-2024 average of ${titik(m[2])} GW (EST). Goal: ${en(re.exec(m[3]))}`);
}
const KRITERIA = { potensi: d2('potensi', 'potential'), kebutuhan: d2('kebutuhan listrik', 'demand'), biaya: d2('biaya', 'cost'), jaringan: d2('jaringan', 'grid'), kesiapan: d2('kesiapan', 'readiness'), risiko: d2('risiko', 'risk') };
export function namaSkenario(s) {
  if (s === 'dasar') return d2('Bobot dasar', 'Base weights');
  if (s === 'rata') return d2('Semua kriteria berbobot sama', 'All criteria weighted equally');
  const m = /^(?:tanpa (\w+)|(\w+) x(0,5|1,5))$/.exec(s), k = KRITERIA[m?.[1] ?? m?.[2]];
  if (!k) return s;
  if (m[1]) return d2(`Tanpa kriteria ${k.id}`, `Without the ${k.en} criterion`);
  return m[3] === '0,5' ? d2(`Bobot ${k.id} separuh`, `Half weight on ${k.en}`) : d2(`Bobot ${k.id} satu setengah kali`, `One and a half times the weight on ${k.en}`);
}
function berkalimat(x) {
  if (Array.isArray(x)) x.forEach(berkalimat);
  else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) if (k === 'rumus' && typeof v === 'string') x[k] = kalimat(v); else berkalimat(v);
}

const jumlah = (a) => a.reduce((s, v) => s + v, 0);
export function bangun(d) {
  const sumber = {}, kunci = new Map(), r = (x) => rapikan(x, sumber, kunci);
  const nasional = r(d.nasional);
  const bertarget = nasional.filter((e) => e.target_ruptl_2034?.nilai != null);
  const rentang = (f) => ({ rendah: +jumlah(bertarget.map((e) => f(e).rendah)).toFixed(1), tinggi: +jumlah(bertarget.map((e) => f(e).tinggi)).toFixed(1) });
  const { per_provinsi: pp, prioritas: pr } = d;
  const utama = {
    diperiksa: d.diperiksa, judul: d.judul, baca_dulu: r(d.baca_dulu), total_target: r(d.total_target),
    total: {
      sisa_mw: { rendah: jumlah(bertarget.map((e) => e.sisa_belum_ada_proyek.nilai)), tinggi: jumlah(bertarget.map((e) => e.sisa_belum_ada_proyek.batas_atas.nilai)) },
      investasi_miliar_usd: rentang((e) => e.investasi.ke_target.nilai),
      bangun_orang_tahun: rentang((e) => e.tenaga_kerja.bangun.nilai),
      operasi_orang: rentang((e) => e.tenaga_kerja.operasi.nilai),
      energi: bertarget.map((e) => e.id),
    },
    nasional,
    prioritas: r({ metode: pr.metode, bobot: pr.bobot, kriteria: pr.kriteria, aturan_pilih: pr.aturan_pilih, garap_dulu: pr.garap_dulu, uji_kepekaan: pr.uji_kepekaan, sumber: pr.sumber }),
    sumber,
  };
  const sp = {}, kp = new Map();
  const provinsi = {
    diperiksa: d.diperiksa,
    kolom: rapikan(pp.kolom, sp, kp),
    energi: nasional.map((e) => ({ id: e.id, nama: e.nama })),
    baris: pp.baris.map((b) => ({ kode: b.kode, nama: b.nama, energi: Object.fromEntries(Object.entries(b.energi).map(([k, v]) => [k, [v.potensi_mw, v.terpasang_mw, v.konstruksi_mw, v.izin_mw, v.rencana_mw, v.selisih_potensi_mw]])) })),
    sumber: sp,
  };
  berkalimat(utama);
  const p = utama.prioritas;
  p.kriteria = Object.fromEntries(Object.entries(p.kriteria).map(([k, v]) => [k, kalimat(v)]));
  p.uji_kepekaan = { ...p.uji_kepekaan, skenario: p.uji_kepekaan.skenario.map((s) => ({ ...s, nama: namaSkenario(s.nama), masuk_baru: s.masuk_baru.map((m) => ({ energi: m.slice(0, m.indexOf(' ')), provinsi: m.slice(m.indexOf(' ') + 1) })) })) };
  return { utama, provinsi };
}

/** Daftar pelanggaran; kosong berarti sah. Uji memakainya juga untuk data rusak. */
export function periksa({ utama: u, provinsi: p }) {
  const g = [], punya = (s, peta) => [].concat(s ?? []).length && [].concat(s).every((i) => peta[i]);
  for (const e of u.nasional) {
    for (const k of ['terpasang', 'target_ruptl_2034', 'selisih_ke_target', 'berjalan_konstruksi']) {
      const x = e[k];
      if (x?.nilai == null) { if (!x?.alasan?.id) g.push(`${e.id}.${k}: kosong tanpa alasan`); } else if (!punya(x.sumber, u.sumber) || !x.tahun) g.push(`${e.id}.${k}: tanpa sumber atau tahun`);
    }
    const s = e.sisa_belum_ada_proyek;
    if (s.nilai != null) {
      if (!(s.batas_atas?.nilai >= s.nilai)) g.push(`${e.id}: sisa harus rentang rendah..tinggi`);
      if (s.est !== 'EST' || s.batas_atas?.est !== 'EST') g.push(`${e.id}: sisa harus bertanda EST`);
    }
  }
  if (u.prioritas.garap_dulu.length !== 12) g.push('garap_dulu harus 12');
  const dua = (x) => Boolean(x?.id && x?.en);
  (function cari(x) { if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) if (k === 'rumus' && !dua(v)) g.push(`rumus belum berbahasa pembaca: ${v}`); else cari(v); })(u);
  for (const [k, v] of Object.entries(u.prioritas.kriteria)) if (!dua(v)) g.push(`kriteria ${k}: belum berbahasa pembaca`);
  for (const s of u.prioritas.uji_kepekaan.skenario) if (!dua(s.nama) || s.masuk_baru.some((m) => !u.nasional.some((e) => e.id === m.energi) || !m.provinsi)) g.push(`skenario ${JSON.stringify(s.nama)}: nama internal`);
  for (const x of u.prioritas.garap_dulu) if (!x.alasan?.id || !/^\d+\/\d+$/.test(x.muncul_di_skenario || '')) g.push(`${x.energi} ${x.provinsi}: tanpa alasan atau uji kepekaan`);
  if (p.baris.length !== 38) g.push('provinsi harus 38');
  for (const k of ['potensi_mw', 'terpasang_mw', 'proyek_mw']) if (!punya(p.kolom[k]?.sumber, p.sumber)) g.push(`provinsi.${k}: tanpa sumber`);
  const teks = JSON.stringify([u, p]);
  if (/[\u2013\u2014\u00b7]/.test(teks)) g.push('garis panjang');
  if (/inti\/|data\/[\w/]+\.json|public\/|\.mjs/.test(teks)) g.push('catatan internal');
  if (CATATAN_RISET.test(teks)) g.push('catatan riset');
  return g;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const hasil = bangun(JSON.parse(fs.readFileSync(path.join(AKAR, 'data/potensi_neraca/neraca_potensi.json'), 'utf8')));
  const g = periksa(hasil);
  if (g.length) { console.error(g.join('\n')); process.exit(1); }
  fs.writeFileSync(path.join(AKAR, 'public/data/potensi/neraca.json'), JSON.stringify(hasil.utama) + '\n');
  fs.writeFileSync(path.join(AKAR, 'public/data/potensi/neraca_provinsi.json'), JSON.stringify(hasil.provinsi) + '\n');
}
