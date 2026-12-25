#!/usr/bin/env node
// public/data/mitra_negara.json: profil negara mitra energi Indonesia. Kerangka kerja sama dikurasi di sini (tiap butir bersumber resmi yang dibuka);
// pendanaan, proyek, dan perusahaan dihitung dari data terbit yang sudah ada.  node scripts/pipa/mitra_negara.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { kanonik, aktif, terbarukan, agregat } from '../../public/inti/agregat_proyek.js';
import { namaBaku } from './lanskap_dunia.mjs';

const baca = (f) => JSON.parse(fs.readFileSync(new URL('../../public/data/' + f, import.meta.url), 'utf8'));
const DIPERIKSA = '2026-12-25';
const k = (tanggal, id, en, url) => ({ tanggal, id, en, url });
const JETP = 'https://www.pm.gc.ca/en/news/statements/2022/11/15/joint-statement-new-just-energy-transition-partnership';
const BMZ = 'https://www.bmz.de/en/news/archive-press-releases/statement-flasbarth-withdrawal-us-jetps-248278';

export const KERANGKA = {
  JP: [k('2022-01-10', 'Nota kerja sama mewujudkan transisi energi (Menteri ESDM dan Menteri METI)', 'Memorandum of cooperation on the realization of energy transitions (energy and METI ministers)', 'https://setkab.go.id/en/indonesia-japan-ink-deal-on-energy-transition/'),
    k('2022-11-15', 'JETP: anggota kelompok mitra internasional', 'JETP: member of the International Partners Group', JETP),
    k('2024-10-28', 'Pengakuan timbal balik Joint Crediting Mechanism (JCM) untuk sertifikasi penurunan emisi', 'Mutual recognition arrangement for the Joint Crediting Mechanism (JCM)', 'https://www.env.go.jp/en/press/press_03514.html')],
  CN: [k('2024-11-09', 'Dua MoU mineral: mineral hijau (MOFCOM) dan sumber daya mineral (NDRC)', 'Two mineral MoUs: green minerals (MOFCOM) and mineral resources (NDRC)', 'https://www.esdm.go.id/id/media-center/arsip-berita/disaksikan-presiden-xi-jinping-dan-presiden-prabowo-menteri-bahlil-mendatangani-dua-mou-strategis-bidang-mineral')],
  KR: [k('2026-04-01', 'MoU energi bersih: surya, angin, panas bumi, penyimpanan, jaringan pintar, rantai baterai', 'Clean energy MoU: solar, wind, geothermal, storage, smart grids, battery chain', 'https://www.esdm.go.id/id/media-center/arsip-berita/kolaborasi-strategis-indonesia-korea-sepakati-bisnis-energi-hijau')],
  US: [k('2022-11-15', 'JETP: ikut pernyataan bersama sebagai pemimpin bersama Jepang', 'JETP: joined the joint statement as co-lead with Japan', JETP),
    k('2025-03-06', 'Amerika Serikat keluar dari JETP; Jerman memimpin bersama Jepang', 'The United States withdrew from JETP; Germany co-leads with Japan', BMZ)],
  DE: [k('2022-11-15', 'JETP: anggota kelompok mitra internasional', 'JETP: member of the International Partners Group', JETP),
    k('2025-03-06', 'JETP: memimpin kelompok mitra bersama Jepang', 'JETP: co-leads the partners group with Japan', BMZ)],
  NL: [k('2022-09-01', 'MoU kerja sama transisi energi untuk menghadapi perubahan iklim', 'MoU on cooperation in the field of energy transition to combat climate change', 'https://www.esdm.go.id/id/media-center/arsip-berita/lawatan-ke-belanda-menteri-arifin-undang-perusahaan-belanda-investasi-energi-bersih-dan-infrastruktur-ketenagalistrikan-antarpulau')],
  DK: [k('2022-11-15', 'JETP: anggota kelompok mitra internasional', 'JETP: member of the International Partners Group', JETP),
    k('2025-04-21', 'Protokol perubahan ketiga energi terbarukan dan konservasi (program INDODEPP)', 'Third amending protocol on renewable energy and conservation (INDODEPP programme)', 'https://esdm.go.id/id/media-center/arsip-berita/perkuat-satu-dekade-kerja-sama-indonesia-denmark-sepakati-perluasan-kerja-sama-energi')],
  AE: [k('2022-11-16', 'MoU Masdar, Indonesia Investment Authority, dan Pertamina Power Indonesia: energi terbarukan dan penyimpanan', 'MoU of Masdar, the Indonesia Investment Authority and Pertamina Power Indonesia on renewables and storage', 'https://www.mofa.gov.ae/en/Missions/Jakarta/Media-hub/News/MoUs-and-agreements')],
  SG: [k('2025-06-13', 'Tiga MoU: perdagangan listrik lintas batas, penangkapan dan penyimpanan karbon, kawasan industri berkelanjutan', 'Three MoUs: cross-border electricity trade, carbon capture and storage, sustainable industrial zone', 'https://www.meti.gov.sg/newsroom/singapore-and-indonesia-sign-three-memoranda-of-understanding-with-indonesia-on-cross-border-electricity-trade--carbon-capture-and-storage--and-sustainable-industrial-zone/')],
  AU: [k('2026-08-20', 'Kemitraan KINETIK untuk infrastruktur dan iklim, AUD 600 juta selama sepuluh tahun', 'KINETIK infrastructure and climate partnership, AUD 600 million over ten years', 'https://indonesia.embassy.gov.au/jakt/MR26_054.html')],
};
// Pemilik utama proyek di proyek_terpadu.json yang negara induknya dikenali dari nama badan hukumnya (EST; daftar tidak lengkap).
export const PEMILIK = {
  JP: ['Marubeni Corp', 'Sumitomo Corporation', 'INPEX Corp', 'Kansai Electric Power Co'], CN: ['China Guodian Corp', 'Envision Group'],
  KR: ['Korea Midland Power CO LTD (KOMIPO)', 'Korea Midland Power Co Ltd'], US: ['Chevron Geothermal Salak Ltd and Dayabumi Salak Pratama Ltd (IPP)'],
  DE: ['ib vogt gmbH'], SG: ['Sunseap Group Pte Ltd', 'Sembcorp Industries Ltd', 'PacificLight Power Pte Ltd', 'KS Orka Renewables Pte Ltd', 'PT Nusantara Sembcorp Solar Energi'],
  AE: [], NL: [], DK: [], AU: ['Countrywide Hydrogen'],
};

export function susun() {
  const iati = new Map(baca('pendanaan.json').negara.map((n) => [n.iso2, n]));
  const cn = baca('global/pembiayaan_luar.json').baris.filter((x) => (x.pemberi || '').startsWith('China'));
  const proyek = kanonik(baca('proyek_terpadu.json')).filter((r) => aktif(r) && terbarukan(r));
  const L = baca('global/lanskap_dunia.json');
  const firma = [...L.perusahaan, ...L.startup].map((x) => ({ n: x.negara_iso2, nama: x.nama, id: x.org_id || x.id }))
    .concat(baca('global/pemasok_surya.json').baris.map((x) => ({ n: x.negara_iso2, nama: x.nama, id: x.id })),
      baca('global/pemasok_lain.json').baris.map((x) => ({ n: x.negara_iso2, nama: x.nama, id: x.organisasi_id })),
      baca('global/pemasok_wte.json').baris.map((x) => ({ n: x.negara, nama: x.nama, id: x.organisasi_id_ada || null })));
  const negara = Object.entries(KERANGKA).map(([iso2, kerangka]) => {
    const f = new Map(); for (const x of firma) if (x.n === iso2 && !f.has(namaBaku(x.nama))) f.set(namaBaku(x.nama), { nama: x.nama, id: x.id || null });
    const p = proyek.filter((r) => PEMILIK[iso2].includes(r.pemilik?.nama)), a = agregat(p), d = iati.get(iso2);
    const th = d && d.rincian.map((r) => r.tahun).filter(Boolean).sort();
    return {
      iso2, kerangka,
      iati: d ? { usd: d.total_usd, n: d.jumlah_proyek, dari: th[0], sampai: th.at(-1) } : null,
      pinjaman_tiongkok: iso2 === 'CN' ? { usd_juta: Math.round(cn.reduce((s, x) => s + (x.nilai_usd_juta || 0), 0)), n: cn.length, ebt: cn.filter((x) => x.ebt).length, dari: Math.min(...cn.map((x) => x.tahun)), sampai: Math.max(...cn.map((x) => x.tahun)) } : null,
      proyek: { n: a.jumlah, mw: a.mw, nama: p.map((r) => r.nama) },
      perusahaan: { n: f.size, contoh: [...f.values()].slice(0, 6) },
    };
  });
  return { lapis: 'publik', dibangun_pada: DIPERIKSA, negara };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const d = susun();
  fs.writeFileSync(new URL('../../public/data/mitra_negara.json', import.meta.url), JSON.stringify(d) + '\n');
  for (const n of d.negara) console.log(n.iso2, n.iati?.usd, n.proyek.n, n.proyek.mw, n.perusahaan.n);
}
