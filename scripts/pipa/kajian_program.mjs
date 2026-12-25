// Kajian program roadmap METI 2027-2028 (E-46): data/kajian/<kode>-{a,b,c}.json + sroi-metode.json menjadi public/data/kajian_program/.
// a = posisi, kesenjangan, peran, model; b = pembanding dan teknologi; c = alasan, jejaring, keuangan, SROI, riset, kerja sama.
// Pakai: node scripts/pipa/kajian_program.mjs [--tanggal=2026-12-25]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { model, nilaiParam } from '../../public/inti/kajian_rumus.js';
import { kelayakan, sroi } from '../../public/inti/laba_sosial.js';

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), ASAL = path.join(AKAR, 'data/kajian'), TUJUAN = path.join(AKAR, 'public/data/kajian_program');
const baca = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
/** Tujuh program di roadmap; nomor 2 punya dua kajian. program = kode halaman /program/<kode> yang terkait. */
export const ROADMAP = [
  { no: 1, ikon: 'panel-surya', kajian: ['plts-100gw'], program: ['plts-100gw'] },
  { no: 2, ikon: 'bioenergi', kajian: ['b50', 'e10'], program: ['b50', 'e20'] },
  { no: 3, ikon: 'gas', kajian: ['green-refinery-saf'], program: [] },
  { no: 4, ikon: 'sampah-energi', kajian: ['psel'], program: ['wte'] },
  { no: 5, ikon: 'menara', kajian: ['jaringan-penyimpanan'], program: ['ruptl', 'super-grid'] },
  { no: 6, ikon: 'nuklir', kajian: ['energi-baru'], program: ['nuklir', 'hidrogen-hijau'] },
  { no: 7, ikon: 'transaksi', kajian: ['pembiayaan-transisi'], program: ['jetp'] },
];
export const KODE = ROADMAP.flatMap((r) => r.kajian);
const KEU = 'capex_usd opex_usd_tahun bahan_baku_usd_tahun produksi_tahun harga_jual_usd pendapatan_lain_usd_tahun penurunan_produksi kenaikan_harga kenaikan_opex umur_tahun bangun_tahun porsi_utang bunga_utang tenor_tahun tenggang_tahun pajak penyusutan_tahun imbal_ekuitas'.split(' ');
const BAGIAN = { a: ['posisi', 'rantai', 'ideal', 'kesenjangan', 'peran', 'peta_jalan', 'risiko', 'model'], b: ['pembanding', 'praktik', 'teknologi'], c: ['mengapa', 'integrasi', 'jejaring', 'keuangan', 'sroi', 'riset', 'kerja_sama', 'pengembangan', 'keputusan', 'indikator'] };

/** Kunjungi tiap objek; dipakai pemeriksaan sumber dan teks. */
export function* semuaObjek(x, jejak = '') {
  if (!x || typeof x !== 'object') return;
  if (!Array.isArray(x)) yield [jejak, x];
  for (const [k, v] of Object.entries(x)) yield* semuaObjek(v, `${jejak}.${k}`);
}
/** Kosong berarti sah. */
export function periksa(kode, d) {
  const g = [], gal = (s) => g.push(`${kode}: ${s}`);
  for (const k of Object.values(BAGIAN).flat()) if (!d[k]) gal(`bagian ${k} tidak ada`);
  if (g.length) return g;
  for (const [id, s] of Object.entries(d.sumber)) if (!/^https?:\/\/[^\s]+$/.test(s.url || '') || /antaranews/.test(s.url) || !s.judul) gal(`sumber ${id} tidak sah`);
  for (const [j, o] of semuaObjek({ ...d, sumber: null })) {
    for (const s of [].concat(o.sumber ?? [])) if (typeof s === 'string' && !d.sumber[s]) gal(`${j} menunjuk sumber ${s}`);
    if (typeof o.id === 'string' && typeof o.en === 'string' && /[—·→]/.test(o.id + o.en)) gal(`${j} memuat tanda baca terlarang: ${o.id.slice(0, 60)}`);
  }
  for (const [nama, param] of [['model', d.model.param], ['keuangan', d.keuangan.param]]) for (const [k, p] of Object.entries(param)) {
    if (!Number.isFinite(p.nilai)) gal(`${nama}.${k} bukan angka`);
    if (p.min > p.nilai || p.maks < p.nilai) gal(`${nama}.${k} di luar rentang ${p.min}..${p.maks}`);
    if (p.bukti !== 'asumsi' && ![].concat(p.sumber ?? []).length) gal(`${nama}.${k} tanpa sumber`);
  }
  for (const k of KEU) if (!d.keuangan.param[k]) gal(`keuangan.${k} hilang`);
  for (const s of d.model.skenario) for (const [k, v] of Object.entries(s.ubah)) { const p = d.model.param[k]; if (!p || v < p.min || v > p.maks) gal(`skenario ${s.id}.${k}=${v} di luar rentang`); }
  const id = new Set(d.jejaring.simpul.map((s) => s.id)); if (id.size !== d.jejaring.simpul.length) gal('simpul ganda');
  const kena = new Set(d.jejaring.tautan.flatMap((t) => [t.dari, t.ke]));
  for (const x of kena) if (!id.has(x)) gal(`tautan ke simpul ${x}`);
  for (const x of id) if (!kena.has(x)) gal(`simpul ${x} tanpa tautan`);
  for (const p of ['pos_capex', 'pos_opex']) { const n = d.keuangan[p].reduce((s, x) => s + x.porsi, 0); if (Math.abs(n - 1) > 0.011) gal(`${p} berjumlah ${n}`); }
  if (!g.length) for (const s of d.model.skenario) for (const [k, v] of Object.entries(model(kode, nilaiParam(d.model.param, s.ubah)).hasil)) if (v !== null && !Number.isFinite(v)) gal(`hasil ${s.id}.${k} bukan angka`);
  return g;
}
/** Sumber yang tidak dirujuk dibuang supaya berkasnya ramping. */
function pangkas(d) {
  const pakai = new Set(); for (const [, o] of semuaObjek({ ...d, sumber: null })) for (const s of [].concat(o.sumber ?? [])) if (typeof s === 'string') pakai.add(s);
  d.sumber = Object.fromEntries(Object.entries(d.sumber).filter(([k]) => pakai.has(k))); return d;
}
export function rakit(kode, tanggal) {
  const o = { kode, lapis: 'publik', dibangun_pada: tanggal, sumber: {}, celah: [] };
  for (const [b, isi] of Object.entries(BAGIAN)) {
    const d = baca(path.join(ASAL, `${kode}-${b}.json`));
    for (const k of isi) o[k] = d[k];
    Object.assign(o.sumber, d.sumber); o.celah.push(...(d.celah || []));
  }
  // satu nilai karbon untuk semua kajian supaya rasio SROI bisa dibandingkan: tengah harga bayangan Bank Dunia, bawah IDXCarbon, atas RFF
  const m = path.join(ASAL, 'sroi-metode.json');
  if (fs.existsSync(m)) {
    const d = baca(m), ac = (id) => d.nilai_acuan.find((x) => x.id === id), usd = (id) => Math.round((ac(id).nilai / ac('kurs').nilai) * 10) / 10;
    const v = { nilai_satuan_usd: usd('karbon-bayangan-bank-dunia'), min_usd: usd('karbon-idxcarbon'), maks_usd: usd('karbon-sosial-rff') }, ks = ['karbon-bayangan-bank-dunia', 'karbon-idxcarbon', 'karbon-sosial-rff'].flatMap((x) => ac(x).sumber);
    for (const k of ks) o.sumber['m.' + k] = d.sumber[k];
    for (const h of o.sroi.hasil) if (h.cara_nilai === 'biaya-sosial-karbon') { const t = h.nilai_satuan_usd < 0 ? -1 : 1; Object.assign(h, { nilai_satuan_usd: t * v.nilai_satuan_usd, min_usd: t > 0 ? v.min_usd : -v.maks_usd, maks_usd: t > 0 ? v.maks_usd : -v.min_usd, sumber: [...new Set([...(h.sumber ?? []), ...ks.map((k) => 'm.' + k)])] });
      h.dasar = { id: `${h.dasar.id} Supaya bisa dibandingkan, hitungan memakai satu harga karbon di semua kajian, menggantikan harga lain yang disebut di atas: US$${v.nilai_satuan_usd} (harga bayangan Bank Dunia), rentang US$${v.min_usd} (IDXCarbon) sampai US$${v.maks_usd} (RFF).`, en: `${h.dasar.en} To keep studies comparable, one carbon price is used throughout, replacing any other price named above: US$${v.nilai_satuan_usd} (World Bank shadow price), range US$${v.min_usd} (IDXCarbon) to US$${v.maks_usd} (RFF).` }; }
  }
  return pangkas(o);
}
/** Sepuluh angka penting: digit terakhir Math.pow berbeda antar prosesor, jadi hasil bangun di laptop dan di CI harus tetap sama. */
const rapi = (v) => (typeof v === 'number' && !Number.isInteger(v) ? Number(v.toPrecision(10)) : v);
export function indeks(semua, tanggal) {
  const agenda = baca(path.join(ASAL, 'roadmap.json'));
  return { lapis: 'publik', dibangun_pada: tanggal, program: ROADMAP.map((r) => ({ ...r, ...agenda.program.find((x) => x.no === r.no),
    kajian: r.kajian.filter((k) => semua[k]).map((k) => { const d = semua[k], f = kelayakan(nilaiParam(d.keuangan.param)), s = sroi(d.sroi), das = d.model.skenario.find((x) => x.id === 'dasar') ?? d.model.skenario[0], m = model(k, nilaiParam(d.model.param, das.ubah));
      return { kode: k, ringkas: d.posisi.ringkas, tanggal: d.posisi.tanggal, siap: d.rantai.map((x) => x.kesiapan), utama: m.utama, nilai_utama: rapi(m.hasil[m.utama]), irr: rapi(f.irr), npv_usd: rapi(f.npv), sroi: rapi(s.rasio), sroi_bawah: rapi(s.rasio_bawah), sroi_atas: rapi(s.rasio_atas), simpul: d.jejaring.simpul.length, sumber_n: Object.keys(d.sumber).length }; }) })) };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const tanggal = process.argv.find((a) => a.startsWith('--tanggal='))?.slice(10) ?? new Date().toISOString().slice(0, 10), semua = {}, galat = [];
  for (const k of KODE) { if (!['a', 'b', 'c'].every((b) => fs.existsSync(path.join(ASAL, `${k}-${b}.json`)))) { galat.push(`${k}: bahan belum lengkap`); continue; } const d = rakit(k, tanggal), g = periksa(k, d); galat.push(...g); semua[k] = d; }
  if (galat.length) { console.error(galat.join('\n')); process.exitCode = 1; }
  if (!galat.length || process.argv.includes('--paksa')) {
    fs.mkdirSync(TUJUAN, { recursive: true });
    for (const [k, d] of Object.entries(semua)) fs.writeFileSync(path.join(TUJUAN, k + '.json'), JSON.stringify(d) + '\n');
    fs.writeFileSync(path.join(TUJUAN, 'indeks.json'), JSON.stringify(indeks(semua, tanggal)) + '\n');
    const m = path.join(ASAL, 'sroi-metode.json'); if (fs.existsSync(m)) fs.writeFileSync(path.join(TUJUAN, 'metode.json'), JSON.stringify({ lapis: 'publik', dibangun_pada: tanggal, ...baca(m) }) + '\n');
    console.log(Object.keys(semua).length, 'kajian');
  }
}
