#!/usr/bin/env node
// G45-1201: lembar fakta siap kutip (fitur 90). Membaca potret yang sudah ada (kapasitas_tren, wilayah, proyek, target_realisasi, rekonsiliasi),
// menulis public/data/lembar_fakta.json: satu lembar nasional, 38 provinsi, 6 teknologi; 6 sampai 10 angka per lembar.
// Tiap angka punya sumber (nama + url), tanggal, tingkat_bukti, dan est (true = hitungan platform, wajib `cara`). Tanpa jaringan, tanpa jam, tanpa D1:
// tanggal beku = dibangun_pada terbaru dari potret masukan; dua kali jalan = byte sama. Angka rujukan rekonsiliasi (57) dipakai bila besaran ada.
// Angka tanpa url, tanggal, atau tingkat_bukti ditolak dan dihitung (KP D5). Tanpa angka karangan: nilai kosong = angka tidak dibuat.
//   node scripts/pipa/lembar_fakta.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

import { aktif, barisRinci, terbarukan } from '../../public/inti/agregat_proyek.js';
import { kodeProvinsi } from './_panen_umum.mjs';

const AKAR = fileURLToPath(new URL('../../', import.meta.url));
const baca = (f) => JSON.parse(fs.readFileSync(AKAR + 'public/data/' + f, 'utf8'));
export const MIN_ANGKA = 6, MAKS_ANGKA = 10;
export const TEKNOLOGI = [
  { ref: 'surya', id: 'Surya', en: 'Solar', tren: ['surya'], wil: 'surya', rekon: 'surya' },
  { ref: 'bayu', id: 'Bayu', en: 'Wind', tren: ['bayu'], wil: 'bayu', rekon: 'bayu' },
  { ref: 'hidro', id: 'Hidro', en: 'Hydro', tren: ['hidro'], wil: 'hidro', rekon: 'hidro' },
  { ref: 'panas-bumi', id: 'Panas bumi', en: 'Geothermal', tren: ['panas-bumi'], wil: 'panas-bumi', rekon: 'panas-bumi' },
  { ref: 'bioenergi', id: 'Bioenergi', en: 'Bioenergy', tren: ['bioenergi'], wil: 'bioenergi', rekon: null },
  { ref: 'biomassa-sampah', id: 'Biomassa dan sampah', en: 'Biomass and waste', tren: ['biomassa-sampah'], wil: null, rekon: null },
];
const EST_RESMI = /Kementerian ESDM|Ditjen .*ESDM|ESDM/;
const bi = (id, en) => ({ id, en });
const NAMA_RUJUKAN = { irena: 'IRENA', ember: 'Ember', 'lakin-ebtke': 'Laporan Kinerja Ditjen EBTKE 2025, Kementerian ESDM' };
const ada = (v) => typeof v === 'number' && Number.isFinite(v);
const bulat = (v, d = 2) => Math.round(v * 10 ** d) / 10 ** d;
const maks = (l) => l.filter(Boolean).sort().at(-1) ?? null;

/** Angka tunggal; null bila nilai bukan angka. `est` menuntut `cara`. */
function angka({ id, label, nilai, satuan, tahun = null, sumber, url, tanggal, tingkat_bukti, est = false, cara = null, rekon = null }) {
  if (!ada(nilai)) return null;
  return { id, label, nilai, satuan, tahun, sumber: { nama: sumber ?? null, url: url ?? null }, tanggal: tanggal ?? null, tingkat_bukti: tingkat_bukti ?? null, est, cara: est ? cara : null, rekon };
}
const sahD5 = (a) => a.sumber.nama && a.sumber.url && /^\d{4}-\d{2}-\d{2}$/.test(a.tanggal ?? '') && a.tingkat_bukti && (!a.est || (a.cara?.id && a.cara?.en));

export function bangun({ tren, wilayah, proyek: rinci, terpadu, target, rekon }) {
  // proyek terlacak = baris kanonik dataset terpadu (sama dengan /proyek); rincian dari proyek.json
  const proyek = { dibangun_pada: terpadu.dibangun_pada, baris: barisRinci(terpadu, rinci).filter((p) => aktif({ status: p.status?.[0]?.nilai })) };
  const diProv = (kode) => proyek.baris.filter((p) => String(kodeProvinsi(p.lokasi?.provinsi)?.kode) === String(kode)).length;
  const tanggalBeku = maks([tren.dibangun_pada, wilayah.dibangun_pada, proyek.dibangun_pada, target.dibangun_pada, rekon.dibangun_pada]);
  const sumberTren = Object.fromEntries(tren.sumber.map((s) => [s.id, s]));
  const besaran = new Map(rekon.besaran.map((b) => [b.id, b]));
  let ditolak = 0;

  const dariTren = (r, tek) => {
    const s = sumberTren[r.sumber_id];
    return { sumber: s?.judul, url: s?.url, tanggal: r.tanggal, tingkat_bukti: r.tingkat_bukti };
  };
  /** Kapasitas terbaru satu teknologi (jumlah baris bertaksonomi sama pada tahun terbaru yang terisi). */
  const kapasitas = (tek) => {
    const rows = tren.baris.filter((r) => tek.tren.includes(r.taksonomi) && ada(r.kapasitas_mw));
    const tahun = Math.max(...rows.map((r) => r.tahun));
    if (!rows.length) return null;
    const isi = rows.filter((r) => r.tahun === tahun);
    return { tahun, nilai: bulat(isi.reduce((a, r) => a + r.kapasitas_mw, 0)), jumlahBaris: isi.length, baris: isi[0], semua: rows };
  };
  const kapasitasAngka = (tek, kunci = 'kapasitas') => {
    const k = kapasitas(tek);
    if (!k) return null;
    const lab = bi(`Kapasitas terpasang ${tek.id.toLowerCase()} ${k.tahun}`, `Installed ${tek.en.toLowerCase()} capacity ${k.tahun}`);
    const b = tek.rekon && k.jumlahBaris === 1 ? besaran.get(`kapasitas-${tek.rekon}-${k.tahun}`) : null;
    if (b?.rujukan && b.satuan === 'MW') {
      return angka({ id: kunci, label: lab, nilai: bulat(b.rujukan.nilai), satuan: 'MW', tahun: b.rujukan.tahun_data, sumber: NAMA_RUJUKAN[b.rujukan.id] ?? b.rujukan.id, url: b.rujukan.url, tanggal: b.rujukan.tanggal_periksa, tingkat_bukti: b.rujukan.tingkat_bukti, rekon: b.id });
    }
    return angka({ id: kunci, label: lab, nilai: k.nilai, satuan: 'MW', tahun: k.tahun, ...dariTren(k.baris), est: k.jumlahBaris > 1, cara: bi('Jumlah kapasitas beberapa kelas sumber IRENA pada tahun yang sama.', 'Sum of several IRENA source classes in the same year.') });
  };

  // ---- nasional
  const totalEbt = tren.baris.filter((r) => r.teknologi === 'total_ebt' && ada(r.kapasitas_mw)).sort((a, b) => b.tahun - a.tahun)[0];
  const pangsa = (ind) => tren.pangsa.filter((p) => p.indikator === ind && ada(p.nilai)).sort((a, b) => b.tahun - a.tahun)[0];
  const pKap = pangsa('pangsa_kapasitas_ebt_persen'), pBang = pangsa('pangsa_pembangkitan_ebt_persen');
  const ken = target.target.find((t) => t.id === 'ken-2030'), listrik = target.target.find((t) => t.id === 'rukn-2030');
  const bEbt = totalEbt && besaran.get(`kapasitas-ebt-${totalEbt.tahun}`);
  const persenId = (v) => v.toLocaleString('id');
  const nasional = [
    bEbt?.rujukan ? angka({ id: 'kapasitas_ebt', label: bi(`Kapasitas terpasang energi terbarukan ${bEbt.rujukan.tahun_data}`, `Installed renewable capacity ${bEbt.rujukan.tahun_data}`), nilai: bEbt.rujukan.nilai, satuan: 'MW', tahun: bEbt.rujukan.tahun_data, sumber: NAMA_RUJUKAN[bEbt.rujukan.id] ?? bEbt.rujukan.id, url: bEbt.rujukan.url, tanggal: bEbt.rujukan.tanggal_periksa, tingkat_bukti: bEbt.rujukan.tingkat_bukti, rekon: bEbt.id }) : totalEbt && angka({ id: 'kapasitas_ebt', label: bi(`Kapasitas terpasang energi terbarukan ${totalEbt.tahun}`, `Installed renewable capacity ${totalEbt.tahun}`), nilai: bulat(totalEbt.kapasitas_mw), satuan: 'MW', tahun: totalEbt.tahun, ...dariTren(totalEbt) }),
    pKap && angka({ id: 'pangsa_kapasitas', label: bi(`Pangsa energi terbarukan dalam kapasitas terpasang ${pKap.tahun}`, `Renewable share of installed capacity ${pKap.tahun}`), nilai: pKap.nilai, satuan: '%', tahun: pKap.tahun, ...dariTren(pKap) }),
    listrik?.terbaru ? angka({ id: 'pangsa_pembangkitan', label: bi(`Pangsa energi terbarukan di sektor listrik ${listrik.terbaru.t}`, `Renewable share of the electricity sector ${listrik.terbaru.t}`), nilai: listrik.terbaru.v, satuan: '%', tahun: listrik.terbaru.t, sumber: listrik.sumberRealisasi?.judul, url: listrik.sumberRealisasi?.url, tanggal: listrik.sumberRealisasi?.tgl, tingkat_bukti: 'resmi' }) : pBang && angka({ id: 'pangsa_pembangkitan', label: bi(`Pangsa energi terbarukan dalam pembangkitan listrik ${pBang.tahun}`, `Renewable share of electricity generation ${pBang.tahun}`), nilai: pBang.nilai, satuan: '%', tahun: pBang.tahun, ...dariTren(pBang) }),
    ...['surya', 'hidro', 'panas-bumi', 'bayu'].map((r) => kapasitasAngka(TEKNOLOGI.find((t) => t.ref === r), 'kapasitas_' + r)),
    angka({ id: 'proyek_terlacak', label: bi('Proyek energi terbarukan terlacak di platform', 'Renewable energy projects tracked on the platform'), nilai: proyek.baris.length, satuan: 'proyek', tahun: null, sumber: 'Basis proyek METI (proyek_terpadu.json)', url: '/proyek', tanggal: proyek.dibangun_pada, tingkat_bukti: 'turunan', est: true, cara: bi('Jumlah baris di basis proyek platform; bukan jumlah seluruh proyek di Indonesia.', 'Number of rows in the platform project base; not all projects in Indonesia.') }),
    ken && angka({ id: 'target_ken_2030', label: bi(`Target bauran energi baru dan terbarukan energi primer ${ken.tahun} (batas bawah)`, `Renewable primary energy mix target ${ken.tahun} (lower bound)`), nilai: ken.nilai, satuan: '%', tahun: ken.tahun, sumber: ken.dokumen + ', ' + ken.pasal, url: ken.url, tanggal: target.dibangun_pada, tingkat_bukti: 'resmi' }),
    ken && angka({ id: 'capaian_ken_2030', label: bi('Capaian terhadap target KEN 2030', 'Progress toward the 2030 national energy policy target'), nilai: ken.capaianPersen, satuan: '%', tahun: ken.terbaru?.t ?? null, sumber: ken.sumberRealisasi?.judul, url: ken.sumberRealisasi?.url, tanggal: target.dibangun_pada, tingkat_bukti: 'turunan', est: true, cara: ken.terbaru && bi(`Bauran energi primer ${ken.terbaru.t} menurut Kementerian ESDM (${persenId(ken.terbaru.v)}%) dibagi batas bawah target (${ken.nilai}%).`, `${ken.terbaru.t} primary energy share reported by the Energy Ministry (${ken.terbaru.v}%) divided by the lower bound of the target (${ken.nilai}%).`) }),
  ];

  // ---- provinsi
  const provinsi = wilayah.baris.map((w) => {
    const tek = (w.per_teknologi_mw && w.terpasang_mw) ? TEKNOLOGI.filter((t) => t.wil && ada(w.per_teknologi_mw[t.wil]) && w.per_teknologi_mw[t.wil] > 0).sort((a, b) => w.per_teknologi_mw[b.wil] - w.per_teknologi_mw[a.wil] || a.ref.localeCompare(b.ref)).slice(0, 2) : [];
    const lis = w.listrik ?? {}, idn = w.identitas ?? {};
    const resmi = (o) => o?.tingkat_bukti ?? (EST_RESMI.test(o?.sumber ?? '') ? 'resmi' : null);
    const dari = (o, tgl) => ({ sumber: typeof o?.sumber === 'string' ? o.sumber : o?.sumber?.sumber, url: o?.url ?? o?.sumber?.url, tanggal: o?.tanggal ?? o?.sumber?.tanggal ?? tgl, tingkat_bukti: resmi(o) ?? resmi(o?.sumber) });
    return {
      jenis: 'provinsi', ref: w.kode, nama: bi(w.nama, w.nama),
      angka: [
        angka({ id: 'penduduk', label: bi(`Penduduk ${idn.penduduk_tahun ?? ''}`.trim(), `Population ${idn.penduduk_tahun ?? ''}`.trim()), nilai: idn.penduduk, satuan: 'jiwa', tahun: idn.penduduk_tahun, ...dari(idn.sumber) }),
        angka({ id: 'pdrb', label: bi(`PDRB ${idn.pdrb?.tahun ?? ''}`.trim(), `GRDP ${idn.pdrb?.tahun ?? ''}`.trim()), nilai: idn.pdrb?.triliun, satuan: 'triliun rupiah', tahun: idn.pdrb?.tahun, ...dari(idn.pdrb) }),
        angka({ id: 'kapasitas_listrik', label: bi(`Kapasitas terpasang pembangkit, semua jenis ${lis.kapasitas_jenis_mw?.tahun ?? ''}`.trim(), `Installed generation capacity, all types ${lis.kapasitas_jenis_mw?.tahun ?? ''}`.trim()), nilai: lis.kapasitas_jenis_mw?.total, satuan: 'MW', tahun: lis.kapasitas_jenis_mw?.tahun, ...dari(lis.kapasitas_jenis_mw) }),
        angka({ id: 'rasio_elektrifikasi', label: bi(`Rasio elektrifikasi ${w.rasio_elektrifikasi?.tahun ?? ''}`.trim(), `Electrification ratio ${w.rasio_elektrifikasi?.tahun ?? ''}`.trim()), nilai: w.rasio_elektrifikasi?.nilai, satuan: '%', tahun: w.rasio_elektrifikasi?.tahun, ...dari(w.rasio_elektrifikasi) }),
        angka({ id: 'desa_berlistrik', label: bi(`Desa berlistrik ${lis.desa_berlistrik?.tahun ?? ''}`.trim(), `Electrified villages ${lis.desa_berlistrik?.tahun ?? ''}`.trim()), nilai: lis.desa_berlistrik?.persen, satuan: '%', tahun: lis.desa_berlistrik?.tahun, ...dari(lis.desa_berlistrik) }),
        angka({ id: 'ebt_terpasang', label: bi(`Kapasitas energi terbarukan terpasang ${w.terpasang_mw?.tahun ?? ''}`.trim(), `Installed renewable capacity ${w.terpasang_mw?.tahun ?? ''}`.trim()), nilai: w.terpasang_mw?.nilai, satuan: 'MW', tahun: w.terpasang_mw?.tahun, ...dari(w.terpasang_mw, w.diperbarui) }),
        ...tek.map((t) => angka({ id: 'ebt_' + t.ref, label: bi(`Kapasitas ${t.id.toLowerCase()} terpasang ${w.terpasang_mw.tahun}`, `Installed ${t.en.toLowerCase()} capacity ${w.terpasang_mw.tahun}`), nilai: w.per_teknologi_mw[t.wil], satuan: 'MW', tahun: w.terpasang_mw.tahun, ...dari(w.terpasang_mw, w.diperbarui) })),
        angka({ id: 'proyek_terlacak', label: bi('Proyek di daftar platform', 'Projects in the platform list'), nilai: diProv(w.kode), satuan: 'proyek', tahun: null, sumber: 'Basis proyek METI (proyek_terpadu.json)', url: '/proyek', tanggal: proyek.dibangun_pada, tingkat_bukti: 'turunan', est: true, cara: bi('Jumlah proyek di basis platform yang berlokasi di provinsi ini; bukan semua proyek di provinsi.', 'Number of projects in the platform base located in this province; not all projects there.') }),
      ],
    };
  });

  // ---- teknologi
  const pb = (t) => proyek.baris.filter((p) => p.teknologi === t.ref);
  const teknologi = TEKNOLOGI.map((t) => {
    const k = kapasitas(t);
    const pembangkit = (() => {
      const rows = tren.baris.filter((r) => t.tren.includes(r.taksonomi) && ada(r.pembangkitan_gwh));
      if (!rows.length) return null;
      const th = Math.max(...rows.map((r) => r.tahun)), isi = rows.filter((r) => r.tahun === th);
      return { tahun: th, nilai: bulat(isi.reduce((a, r) => a + r.pembangkitan_gwh, 0)), baris: isi[0], gabung: isi.length > 1 };
    })();
    // faktor kapasitas di bawah 5 persen pada armada >= 100 MW tidak masuk akal: lebih baik kosong daripada dikutip
    const mustahil = pembangkit && k && k.tahun >= pembangkit.tahun && k.nilai >= 100 && pembangkit.nilai / (k.nilai * 8.76) < 0.05;
    const bGen = pembangkit && !pembangkit.gabung && t.rekon ? besaran.get(`pembangkitan-${t.rekon}-${pembangkit.tahun}`) : null, ruj = bGen?.dasar_rujukan === 'putusan' ? bGen.rujukan : null;
    const lama = k && tren.baris.filter((r) => t.tren.includes(r.taksonomi) && r.tahun === k.tahun - 5 && ada(r.kapasitas_mw));
    const mwProyek = pb(t).map((p) => p.kapasitas?.find((c) => /^MWp?$/.test(c.satuan))?.nilai).filter(ada);
    const status = (s) => pb(t).filter((p) => p.status?.[0]?.nilai === s).length;
    const wilTek = t.wil ? wilayah.baris.filter((w) => ada(w.per_teknologi_mw?.[t.wil])).sort((a, b) => b.per_teknologi_mw[t.wil] - a.per_teknologi_mw[t.wil] || a.kode.localeCompare(b.kode))[0] : null;
    const proyekSrc = { sumber: 'Basis proyek METI (proyek_terpadu.json)', url: '/proyek', tanggal: proyek.dibangun_pada, tingkat_bukti: 'turunan' };
    return {
      jenis: 'teknologi', ref: t.ref, nama: bi(t.id, t.en),
      angka: [
        kapasitasAngka(t, 'kapasitas'),
        ruj ? angka({ id: 'pembangkitan', label: bi(`Pembangkitan listrik ${ruj.tahun_data}`, `Electricity generation ${ruj.tahun_data}`), nilai: bulat(ruj.satuan === 'TWh' ? ruj.nilai * 1000 : ruj.nilai), satuan: 'GWh', tahun: ruj.tahun_data, sumber: NAMA_RUJUKAN[ruj.id] ?? ruj.id, url: ruj.url, tanggal: ruj.tanggal_periksa, tingkat_bukti: ruj.tingkat_bukti, rekon: bGen.id }) : pembangkit && !mustahil && angka({ id: 'pembangkitan', label: bi(`Pembangkitan listrik ${pembangkit.tahun}`, `Electricity generation ${pembangkit.tahun}`), nilai: pembangkit.nilai, satuan: 'GWh', tahun: pembangkit.tahun, ...dariTren(pembangkit.baris), est: pembangkit.gabung, cara: bi('Jumlah beberapa kelas sumber IRENA pada tahun yang sama.', 'Sum of several IRENA source classes in the same year.') }),
        k && totalEbt && totalEbt.tahun === k.tahun && angka({ id: 'pangsa_ebt', label: bi(`Pangsa dalam kapasitas energi terbarukan nasional ${k.tahun}`, `Share of national renewable capacity ${k.tahun}`), nilai: bulat((k.nilai / totalEbt.kapasitas_mw) * 100, 1), satuan: '%', tahun: k.tahun, ...dariTren(k.baris), est: true, cara: bi('Kapasitas teknologi dibagi total kapasitas energi terbarukan nasional (IRENA, tahun sama).', 'Technology capacity divided by total national renewable capacity (IRENA, same year).') }),
        k && lama?.length && angka({ id: 'tambahan_5_tahun', label: bi(`Perubahan kapasitas ${k.tahun - 5} sampai ${k.tahun}`, `Capacity change ${k.tahun - 5} to ${k.tahun}`), nilai: bulat(k.nilai - lama.reduce((a, r) => a + r.kapasitas_mw, 0)), satuan: 'MW', tahun: k.tahun, ...dariTren(k.baris), est: true, cara: bi(`Kapasitas ${k.tahun} dikurangi kapasitas ${k.tahun - 5} (IRENA).`, `${k.tahun} capacity minus ${k.tahun - 5} capacity (IRENA).`) }),
        angka({ id: 'proyek_terlacak', label: bi('Proyek di daftar platform', 'Projects in the platform list'), nilai: pb(t).length, satuan: 'proyek', ...proyekSrc, est: true, cara: bi('Jumlah baris basis proyek platform untuk teknologi ini; bukan semua proyek di Indonesia.', 'Number of platform project-base rows for this technology; not all projects in Indonesia.') }),
        mwProyek.length > 0 && angka({ id: 'kapasitas_proyek', label: bi('Kapasitas proyek terlacak', 'Capacity of tracked projects'), nilai: bulat(mwProyek.reduce((a, b) => a + b, 0)), satuan: 'MW', ...proyekSrc, est: true, cara: bi(`Jumlah kapasitas ${mwProyek.length} proyek yang menyatakan kapasitas MW atau MWp; sebagian proyek tanpa kapasitas.`, `Sum of capacity of ${mwProyek.length} projects stating MW or MWp; some projects have no stated capacity.`) }),
        angka({ id: 'proyek_konstruksi', label: bi('Proyek terlacak berstatus konstruksi', 'Tracked projects under construction'), nilai: status('konstruksi'), satuan: 'proyek', ...proyekSrc, est: true, cara: bi('Jumlah proyek dengan status pertama konstruksi di basis platform.', 'Number of projects whose first status is construction in the platform base.') }),
        angka({ id: 'proyek_beroperasi', label: bi('Proyek terlacak berstatus beroperasi', 'Tracked projects in operation'), nilai: status('beroperasi'), satuan: 'proyek', ...proyekSrc, est: true, cara: bi('Jumlah proyek dengan status pertama beroperasi di basis platform.', 'Number of projects whose first status is operating in the platform base.') }),
        wilTek && angka({ id: 'provinsi_terbesar', label: bi(`Provinsi dengan kapasitas ${t.id.toLowerCase()} terpasang terbesar: ${wilTek.nama}`, `Province with largest installed ${t.en.toLowerCase()} capacity: ${wilTek.nama}`), nilai: wilTek.per_teknologi_mw[t.wil], satuan: 'MW', tahun: wilTek.terpasang_mw?.tahun ?? null, sumber: wilTek.terpasang_mw?.sumber, url: wilTek.terpasang_mw?.url, tanggal: wilTek.terpasang_mw?.tanggal ?? wilTek.diperbarui, tingkat_bukti: EST_RESMI.test(wilTek.terpasang_mw?.sumber ?? '') ? 'resmi' : null, est: true, cara: bi('Provinsi dengan kapasitas terpasang tertinggi untuk teknologi ini di antara 38 provinsi.', 'Province with the highest installed capacity for this technology among the 38 provinces.') }),
      ],
    };
  });

  const lembar = [{ jenis: 'nasional', ref: 'indonesia', nama: bi('Indonesia', 'Indonesia'), angka: nasional }, ...provinsi, ...teknologi].map((l) => {
    const semua = l.angka.filter(Boolean);
    const sah = semua.filter(sahD5);
    ditolak += semua.length - sah.length;
    const dipakai = sah.slice(0, MAKS_ANGKA);
    return { ...l, tanggal_beku: tanggalBeku, angka: dipakai, kurang: dipakai.length < MIN_ANGKA };
  });
  return {
    lapis: 'publik', dibangun_pada: tanggalBeku, tingkat_bukti: 'turunan',
    meta: {
      jumlah: lembar.length, per_jenis: { nasional: 1, provinsi: provinsi.length, teknologi: teknologi.length }, angka_ditolak: ditolak, lembar_kurang: lembar.filter((l) => l.kurang).length,
      min_angka: MIN_ANGKA, maks_angka: MAKS_ANGKA, sumber: ['kapasitas_tren.json', 'wilayah.json', 'proyek_terpadu.json', 'target_realisasi.json', 'rekonsiliasi.json'],
      aturan: 'Angka tanpa sumber, tanggal, atau tingkat bukti tidak dimuat. est = hitungan platform (rumus di cara). Angka rujukan rekonsiliasi dipakai bila besaran ada. Tanpa unduhan berkas (Q-09).',
    },
    lembar,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const d = bangun({ tren: baca('kapasitas_tren.json'), wilayah: baca('wilayah.json'), proyek: baca('proyek.json'), terpadu: baca('proyek_terpadu.json'), target: baca('target_realisasi.json'), rekon: baca('rekonsiliasi.json') });
  fs.writeFileSync(AKAR + 'public/data/lembar_fakta.json', JSON.stringify(d) + '\n');
  console.log('lembar', d.meta.jumlah, 'ditolak', d.meta.angka_ditolak, 'kurang', d.meta.lembar_kurang);
}
