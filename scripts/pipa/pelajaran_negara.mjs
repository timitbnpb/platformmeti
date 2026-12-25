// data/negara/pelajaran_negara.json (riset tersanggah, 25 Des 2026) menjadi public/data/uruguay/negara.json (ringkas, deret porsi, pelajaran)
// dan negara_rinci.json (dibuka per negara). Alamat sumber dikumpulkan ke satu peta id. Jalankan: node scripts/pipa/pelajaran_negara.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { keteranganPembaca, CATATAN_RISET } from './teks_pembaca.mjs';

const AKAR = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');

export function bangun(d0) {
  const d = JSON.parse(JSON.stringify(d0), (k, v) => (typeof v === 'string' ? keteranganPembaca(v) : v));
  const sumber = {}, kunci = new Map();
  /** Alamat http menjadi id; rujukan berkas repo dibuang. */
  const idSumber = (u) => {
    if (!/^https:\/\//.test(u || '')) return null;
    if (!kunci.has(u)) { const id = 'n' + (kunci.size + 1); kunci.set(u, id); sumber[id] = { judul: new URL(u).hostname.replace(/^www\./, ''), penerbit: d.diperiksa, url: u }; }
    return kunci.get(u);
  };
  const ids = (a) => [...new Set([].concat(a ?? []).map(idSumber).filter(Boolean))];
  const deret = (a) => ({ nilai: a.map((x) => [x.tahun, x.persen]), sumber: ids(a.map((x) => x.sumber)) });
  const porsi = (x) => ({ tahun: x.tahun, persen: x.persen, sumber: ids(x.sumber), ...(x.ukuran ? { ukuran: x.ukuran } : {}), ...(x.catatan ? { catatan: x.catatan } : {}) });
  const rinci = {}, negara = d.negara.map((n) => {
    rinci[n.id] = {
      modal_awal: n.modal_awal, langkah: n.langkah.map((x) => ({ tahun: x.tahun, apa: x.apa, sumber: ids(x.sumber) })),
      aturan_lembaga: n.aturan_lembaga, pembiayaan: n.pembiayaan, cara_menyeimbangkan: n.cara_menyeimbangkan, biaya_warga: n.biaya_warga,
      ditiru: n.ditiru, tidak_bisa_ditiru: n.tidak_bisa_ditiru, masih_lemah: n.masih_lemah, sumber: ids(n.sumber),
    };
    return {
      id: n.id, iso3: n.iso3, nama: n.nama, ringkas: n.ringkas, porsi_listrik: deret(n.porsi_listrik), porsi_energi_total: porsi(n.porsi_energi_total),
      bauran_terbaru: n.bauran_terbaru, bauran_tahun: n.bauran_terbaru_tahun, bauran_sumber: ids(n.bauran_terbaru_sumber), ...(n.catatan ? { catatan: n.catatan } : {}),
    };
  });
  const pi = d.pembanding_indonesia;
  const ringkas = {
    diperiksa: d.diperiksa, catatan: d.catatan, tidak_dimuat: d.tidak_dimuat,
    indonesia: { porsi_listrik: deret(pi.porsi_listrik), porsi_energi_total: porsi(pi.porsi_energi_total), porsi_listrik_esdm: porsi(pi.porsi_listrik_esdm) },
    negara,
    pelajaran: d.pelajaran_indonesia.map((p) => ({ ...p, keadaan_indonesia: { id: p.keadaan_indonesia.id, en: p.keadaan_indonesia.en, sumber: ids(p.keadaan_indonesia.sumber) } })),
    sumber: {}, // diisi di bawah
  };
  const pakai = (x) => new Set(JSON.stringify(x).match(/"n\d+"/g)?.map((s) => s.slice(1, -1)) ?? []);
  const ambil = (x) => Object.fromEntries([...pakai(x)].map((i) => [i, sumber[i]]));
  ringkas.sumber = ambil(ringkas);
  return { ringkas, rinci: { negara: rinci, sumber: ambil(rinci) } };
}

export function periksa({ ringkas: r, rinci }) {
  const g = [], sah = (ids, peta) => ids?.length && ids.every((i) => peta[i]?.url);
  if (r.negara.length !== 11) g.push('negara harus 11');
  for (const n of r.negara) {
    if (!n.porsi_listrik.nilai.length || !sah(n.porsi_listrik.sumber, r.sumber)) g.push(`${n.id}: porsi listrik tanpa angka atau sumber`);
    if (n.porsi_listrik.nilai.some(([th, v]) => !(th > 1900 && v >= 0 && v <= 100))) g.push(`${n.id}: porsi di luar 0..100`);
    if (!sah(n.porsi_energi_total.sumber, r.sumber) || !n.porsi_energi_total.tahun) g.push(`${n.id}: energi total tanpa sumber`);
    const x = rinci.negara[n.id];
    if (!x?.langkah.length || !x.ditiru.length || !x.tidak_bisa_ditiru.length) g.push(`${n.id}: rincian kurang (langkah, ditiru, tidak bisa ditiru)`);
    else if (x.langkah.some((l) => !sah(l.sumber, rinci.sumber))) g.push(`${n.id}: langkah tanpa sumber`);
  }
  if (!r.negara.find((n) => n.id === 'kosta-rika')?.catatan?.id?.includes('termal')) g.push('kosta-rika: catatan pembangkit termal wajib');
  if (r.pelajaran.some((p) => p.tanda !== 'analisis')) g.push('pelajaran wajib bertanda analisis');
  const teks = JSON.stringify([r, rinci]);
  if (/[\u2013\u2014\u00b7]/.test(teks)) g.push('garis panjang');
  if (/public\/|data\/[\w/]+\.json/.test(teks)) g.push('catatan internal');
  if (CATATAN_RISET.test(teks)) g.push('catatan riset');
  return g;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const h = bangun(JSON.parse(fs.readFileSync(path.join(AKAR, 'data/negara/pelajaran_negara.json'), 'utf8')));
  const g = periksa(h);
  if (g.length) { console.error(g.join('\n')); process.exit(1); }
  fs.writeFileSync(path.join(AKAR, 'public/data/uruguay/negara.json'), JSON.stringify(h.ringkas) + '\n');
  fs.writeFileSync(path.join(AKAR, 'public/data/uruguay/negara_rinci.json'), JSON.stringify(h.rinci) + '\n');
}
