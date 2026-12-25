#!/usr/bin/env node
// public/data/basis_angka.json: tabel "mengapa angkanya berbeda" di /metode. Tiap nilai dibaca dari potret yang dipakai halamannya
// (bukan diketik ulang), berikut basis, tahun, dan sumber. Tanpa jaringan, tanpa jam; nilai yang tidak ada ditulis null ("belum ada data").
//   node scripts/pipa/basis_angka.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const AKAR = fileURLToPath(new URL('../../', import.meta.url));
const teks = (f) => fs.readFileSync(AKAR + f, 'utf8');
const baca = (f) => JSON.parse(teks('public/data/' + f + '.json'));
const bi = (id, en) => ({ id, en });

export function bangun() {
  const [ringkas, eks, lembar, wil, sis, rm, tr, rekon, terpadu, proyek, atap, sm, rantai, nuklir, ruptl, cap, inv, dana] =
    ['ringkas', 'ringkasan_eksekutif', 'lembar_fakta', 'wilayah', 'sistem_pln', 'roadmap', 'target_realisasi', 'rekonsiliasi', 'proyek_terpadu', 'proyek', 'plts_atap', 'surya_modul', 'rantai_plts', 'nuklir', 'ruptl', 'captive_power', 'investasi', 'pendanaan'].map(baca);
  const E = (k) => eks.angka.find((a) => a.kode === k);
  const L = (id) => lembar.lembar[0].angka.find((a) => a.id === id);
  const T = (id) => tr.target.find((t) => t.id === id);
  const beranda = baca('angka_kunci').angka.find((a) => a.id === 'bauran_energi_primer'); // angka yang tayang di beranda
  const jml = (a) => Math.round(a.reduce((s, x) => s + (x || 0), 0) * 100) / 100;
  const sah = terpadu.baris.filter((r) => !r.ragu && r.status !== 'ditunda' && r.status !== 'dibatalkan'); // E-37
  const angin = rekon.besaran.find((b) => b.id === 'pembangkitan-bayu-2024');
  const real = sm.atap.realisasi.at(-1);
  const baris = [];
  const b = (grup, angka, nilai, satuan, tahun, basis, sumber, di) => baris.push({ grup, angka, nilai: nilai ?? null, satuan, tahun: tahun ?? null, basis, sumber, di });

  const kap = bi('Kapasitas EBT', 'Renewable capacity');
  b(kap, bi('Kapasitas proyek tercatat', 'Capacity of recorded projects'), ringkas.kartu.find((k) => k.kode === 'kapasitas').nilai, 'MW', null, bi('Proyek daftar rinci, rencana dan terpasang. Bukan kapasitas terpasang.', 'Detailed project list, planned and installed. Not installed capacity.'), 'RUPTL 2025-2034; METI', '/');
  b(kap, bi('Terpasang, ESDM', 'Installed, ESDM'), E('kapasitas').nilai, 'MW', E('kapasitas').tahun, bi('Statistik Ketenagalistrikan.', 'Electricity Statistics.'), E('kapasitas').sumber.penerbit, '/ringkasan');
  b(kap, bi('Terpasang, IRENA', 'Installed, IRENA'), L('kapasitas_ebt').nilai, 'MW', L('kapasitas_ebt').tahun, bi('Definisi IRENA, on-grid dan off-grid.', 'IRENA definition, on-grid and off-grid.'), 'IRENASTAT', '/lembar, /asean');
  b(kap, bi('Terpasang, jumlah 38 provinsi', 'Installed, sum of 38 provinces'), jml(wil.baris.map((w) => w.terpasang_mw?.nilai)), 'MW', wil.baris.find((w) => w.terpasang_mw)?.terpasang_mw.tahun, bi('Penjumlahan tabel provinsi HEESI.', 'Sum of the HEESI provincial table.'), 'HEESI 2025, ESDM', '/wilayah, /sistem');
  b(kap, bi('Terpasang, jumlah sistem listrik', 'Installed, sum of power systems'), jml(sis.baris.map((s) => s.kapasitas_mw.ebt)), 'MW', sis.baris[0].tahun_statistik, bi('Pembagian per sistem kelistrikan.', 'Split by power system.'), 'Statistik Ketenagalistrikan 2024', '/sistem');
  b(kap, bi('Titik awal jalur roadmap', 'Roadmap starting point'), rm.NASIONAL.kap2026, 'GW', 2026, bi('Titik awal grafik roadmap METI (ajuan).', 'Starting point of the METI roadmap chart (proposal).'), 'METI', '/roadmap');

  const mix = bi('Bauran EBT', 'Renewable share');
  b(mix, bi('Energi primer, Energy Institute', 'Primary energy, Energy Institute'), T('ken-2030').terbaru.v, '%', Number(T('ken-2030').terbaru.tanggal), bi('Energi primer, metode substitusi. Bukan angka resmi ESDM.', 'Primary energy, substitution method. Not the official ESDM figure.'), 'Energy Institute via Our World in Data', '/target');
  b(mix, bi('Energi primer, ESDM', 'Primary energy, ESDM'), beranda?.nilai ?? null, '%', beranda?.tahun ?? null, bi('Energi primer, capaian yang dikutip media.', 'Primary energy, as quoted by the media.'), 'ESDM via katadata.co.id', '/');
  b(mix, bi('Produksi listrik, Ember', 'Electricity output, Ember'), T('rukn-2030').terbaru.v, '%', Number(T('rukn-2030').terbaru.tanggal), bi('Pembangkitan listrik termasuk captive.', 'Electricity generation including captive.'), 'Ember', '/target');
  b(mix, bi('Produksi listrik, IRENA', 'Electricity output, IRENA'), L('pangsa_pembangkitan').nilai, '%', L('pangsa_pembangkitan').tahun, bi('Pembangkitan listrik, definisi IRENA.', 'Electricity generation, IRENA definition.'), 'IRENASTAT', '/lembar');
  b(mix, bi('Produksi listrik, Our World in Data', 'Electricity output, Our World in Data'), E('bauran').nilai, '%', E('bauran').tahun, bi('Pembangkitan listrik, olahan data Ember.', 'Electricity generation, derived from Ember.'), 'Our World in Data', '/ringkasan, /asean, /kebijakan');

  const pj = bi('Jumlah proyek', 'Project counts');
  b(pj, bi('Proyek terlacak (angka yang dikutip)', 'Tracked projects (the figure to quote)'), sah.length, 'proyek', null, bi('Daftar terpadu tanpa proyek ditunda, dibatalkan, dan pasangan yang diragukan kembar.', 'Unified list without postponed, cancelled or suspected duplicate projects.'), 'RUPTL, GEM, berita, METI', '/, /tentang, /insight, /proyek');
  b(pj, bi('Baris daftar terpadu', 'Rows in the unified list'), terpadu.baris.length, 'proyek', null, bi('Termasuk pasangan yang diragukan; dipakai peta dan modul teknologi.', 'Includes suspected duplicates; used by maps and technology modules.'), 'METI', '/surya, /angin, /hidro');
  b(pj, bi('Proyek di daftar rinci', 'Projects in the detailed list'), proyek.baris.length, 'proyek', null, bi('Proyek yang punya halaman profil.', 'Projects with a profile page.'), 'METI', '/proyek, /indeks, /teknologi');
  b(pj, bi('Proyek terlambat (angka yang dikutip)', 'Late projects (the figure to quote)'), E('proyek').tambahan.terlambat, 'proyek', E('proyek').tahun, bi('Dari daftar terlacak: belum beroperasi dan COD rencana sudah lewat.', 'Tracked list: not operating and planned COD has passed.'), 'METI', '/proyek, /ringkasan');

  const wind = bi('Pembangkitan angin', 'Wind generation');
  for (const [id, ket] of [['ember', bi('Dipakai di lembar dan rekonsiliasi.', 'Used in fact sheets and reconciliation.')], ['esdm', bi('Pembanding: produksi PLN termasuk beli dari swasta.', 'Comparison: PLN output including purchases.')], ['irena', bi('Tidak dipakai: setara faktor kapasitas 0,6 persen.', 'Not used: implies a 0.6 percent capacity factor.')]]) {
    const s = angin.sumber.find((x) => x.id === id);
    b(wind, bi(id.toUpperCase(), id.toUpperCase()), s.satuan === 'TWh' ? Math.round(s.nilai * 1000) : s.nilai, s.satuan === 'TWh' ? 'GWh' : s.satuan, s.tahun_data, ket, { esdm: 'Statistik Ketenagalistrikan 2024', ember: 'Ember', irena: 'IRENASTAT' }[id], '/lembar, /rekonsiliasi');
  }

  const pv = bi('PLTS atap', 'Rooftop solar');
  b(pv, bi('Kuota 2025 (angka yang dikutip)', '2025 quota (the figure to quote)'), sm.atap.jumlah[sm.atap.tahun.indexOf(2025)], 'MW', 2025, bi('Kuota resmi nasional.', 'Official national quota.'), 'Permen ESDM 2/2024', '/target');
  b(pv, bi('Kuota 2026 (angka yang dikutip)', '2026 quota (the figure to quote)'), sm.atap.jumlah[sm.atap.tahun.indexOf(2026)], 'MW', 2026, bi('Kuota resmi per sistem.', 'Official quota by power system.'), 'Kepdirjen 279.K/TL.03/DJL.2/2024', '/surya, /target, /program');
  b(pv, bi('Dibuka Januari 2026', 'Opened January 2026'), sm.atap.kuota_2026_januari.dibuka_mw, 'MW', 2026, bi('Jendela permohonan Januari, termasuk daftar tunggu.', 'January application window, waiting list included.'), 'Katadata', '/surya');
  b(pv, bi('Tambahan menurut RUPTL', 'Addition in the RUPTL'), atap.total.per_tahun['2026'], 'MW', 2026, bi('Rencana tambahan PLN, bukan kuota.', 'PLN planned addition, not a quota.'), 'RUPTL 2025-2034, Tabel 2.6', '/surya');
  b(pv, bi('Terpasang (angka yang dikutip)', 'Installed (the figure to quote)'), real.mw, 'MWp', Number(real.tanggal.slice(0, 4)), bi('Kumulatif pelanggan PLN per November 2025.', 'Cumulative PLN customers as of November 2025.'), 'Katadata', '/surya, /target, /program');
  for (const k of sm.atap.klaim_belum_rekonsiliasi) b(pv, bi('Klaim April 2026', 'April 2026 claim'), k.mw, 'MW', 2026, bi('Basis tidak dijelaskan; pada acara yang sama Dirjen EBTKE menyebut 895 MW.', 'Basis not stated; at the same event the Director General cited 895 MW.'), 'Katadata', '/surya');

  const nk = bi('Nuklir', 'Nuclear');
  b(nk, bi('RUPTL, skenario RE Base', 'RUPTL, RE Base scenario'), nuklir.rencana.angka.find((a) => a.k === 'ruptl').nilai, 'MW', 2033, bi('250 MW Sumatera (2032) dan 250 MW Kalimantan Barat (2033).', '250 MW Sumatra (2032) and 250 MW West Kalimantan (2033).'), 'RUPTL 2025-2034', '/nuklir, /asean');
  b(nk, bi('Yang sudah ada di daftar proyek', 'Already in the project list'), ruptl.ringkasan.mw_per_teknologi.nuklir, 'MW', 2032, bi('Baru baris Sumatera (Bangka Belitung).', 'Only the Sumatra (Bangka Belitung) row.'), 'METI', '/proyek, /peta');
  b(nk, bi('Rosatom, PLTN terapung Halmahera', 'Rosatom floating plant, Halmahera'), 200, 'MW', 2026, bi('Kesepakatan 19 Oktober 2026, di luar RUPTL.', 'Agreement of 19 October 2026, outside the RUPTL.'), 'World Nuclear News', '/nuklir');

  const gw = bi('Sasaran 100 GW', '100 GW goals');
  b(gw, bi('Program PLTS 100 GWp pemerintah', 'Government 100 GWp solar programme'), rantai.program.target_gwp, 'GWp', sm.program.target.tahun_selesai, bi('Surya saja; tahun selesai dari berita, belum ada peraturan.', 'Solar only; completion year from news, no regulation yet.'), 'Kementerian ESDM; media', '/target, /program, /surya');
  b(gw, bi('Kebutuhan per tahun program itu', 'Annual need for that programme'), Math.round(T('plts-100gw').butuhPerTahun / 100) / 10, 'GW', T('plts-100gw').tahun, bi('(100 GW dikurangi 0,9 GW terpasang 2024) dibagi 5 tahun. Dibulatkan jadi 20 GWp bila tidak dikurangi.', '(100 GW minus 0.9 GW installed in 2024) over 5 years. 20 GWp if nothing is subtracted.'), 'METI (hitungan)', '/target, /insight, /rantai');
  b(gw, bi('Ambisi Buku Saku METI', 'METI pocket book ambition'), 100, 'GW', 2036, bi('Semua energi terbarukan, bukan hanya surya.', 'All renewables, not only solar.'), 'METI', '/roadmap');

  const lain = bi('Lain-lain', 'Other');
  b(lain, bi('Komitmen awal JETP', 'Initial JETP commitment'), 20, 'US$ miliar', 2022, bi('Pengumuman November 2022.', 'November 2022 announcement.'), 'JETP', '/insight, /jaringan');
  b(lain, bi('Komitmen JETP terbaru', 'Latest JETP commitment'), T('jetp-dana').nilai, 'US$ miliar', 2026, bi('Komitmen yang diperbarui, Februari 2026.', 'Updated commitment, February 2026.'), 'Kemenko Perekonomian', '/target, /program');
  b(lain, bi('PLTU captive nikel, dibagi rata', 'Nickel captive coal, split evenly'), cap.meta.per_industri.nikel, 'MW', null, bi('Pembangkit multi-industri dibagi rata antarindustri.', 'Multi-industry plants split evenly between industries.'), 'Global Energy Monitor', '/industri');
  b(lain, bi('PLTU captive nikel, utuh', 'Nickel captive coal, whole plants'), cap.meta.mw_operasi_nikel, 'MW', null, bi('Seluruh kapasitas pembangkit yang melayani nikel.', 'Full capacity of every plant serving nickel.'), 'Global Energy Monitor', '/baterai-ev');
  b(lain, bi('Kurs asumsi biaya', 'Cost assumption exchange rate'), inv.kurs, 'Rp/US$', null, bi('Asumsi bulat untuk hitungan biaya.', 'Round assumption for cost calculations.'), 'METI (asumsi)', '/investasi');
  b(lain, bi('Kurs pasar', 'Market exchange rate'), dana.kurs.usd_idr, 'Rp/US$', Number(dana.kurs.tanggal.slice(0, 4)), bi('Kurs 30 Oktober 2026 untuk nilai transaksi.', 'Rate of 30 October 2026 for transaction values.'), 'open.er-api.com', '/transaksi, /pendanaan, /kuadran');

  return { lapis: 'publik', dibangun_pada: [eks, lembar, tr, rekon, terpadu].map((d) => d.dibangun_pada).sort().at(-1), jumlah: baris.length, baris };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const d = bangun();
  fs.writeFileSync(AKAR + 'public/data/basis_angka.json', JSON.stringify(d) + '\n');
  console.log('basis_angka', d.jumlah);
}
