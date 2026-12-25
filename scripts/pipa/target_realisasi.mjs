// Pelacak target pemerintah vs realisasi -> public/data/target_realisasi.json (halaman /target).
// Pakai: node scripts/pipa/target_realisasi.mjs [--tanggal=YYYY-MM-DD]
// Hanya merakit data repo yang sudah bersumber (target.json, ember_bulanan, program_analisis, rued_capaian, berita) + definisi target bersumber di bawah.
// Status = turunan EST: laju historis (selisih ujung dibagi jumlah tahun, maks 10 pengamatan terakhir) dibanding laju yang dibutuhkan ke target.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const baca = (f) => JSON.parse(fs.readFileSync(path.join(AKAR, 'public/data', f), 'utf8'));

export const AMBANG = { dijalur: 0.9, tertinggal: 0.5 };

/* tahun pecahan dari tanggal ISO */
export const tahunPecahan = (iso) => {
  const d = new Date(iso + 'T00:00:00Z'), a = Date.UTC(d.getUTCFullYear(), 0, 1);
  return d.getUTCFullYear() + (d - a) / 864e5 / 365;
};

/* E-36, satu cara: selisih ujung dibagi jumlah tahun atas maks 10 titik terakhir; null bila kurang dari 2 titik */
export function lajuHistoris(seri) {
  const p = seri.slice(-10);
  if (p.length < 2) return null;
  const d = p.at(-1).t - p[0].t;
  return d ? (p.at(-1).v - p[0].v) / d : null;
}

/* status: tercapai | di-jalur | tertinggal | jauh-tertinggal | tidak-ada-data
   seriLaju: deret untuk laju bila titik terbaru berasal dari sumber lain. dasar: target "tambahan sejak dasar". lintasan: target tahunan resmi {tahun: nilai}. */
export function nilaiStatus({ seri, nilai, tahun, sebanding = true, awal = null, seriLaju = null, dasar = 0, lintasan = null, arah = null }, tSekarang) {
  const kosong = { status: 'tidak-ada-data', laju: null, butuh: null, rasio: null, capaian: null };
  if (!seri.length) return kosong;
  if (!sebanding) return kosong; // tanpa persen capaian untuk ukuran yang tidak sebanding
  const k = awal ?? seri[seri.length - 1], laju = lintasan ? null : lajuHistoris(seriLaju ?? seri);
  const capaian = arah === 'turun' ? null : ((k.v - dasar) / (nilai - dasar)) * 100;
  const hasil = (status, butuh = null, rasio = null) => ({ status, laju, butuh, rasio, capaian });
  if (k.v >= nilai) return hasil('tercapai');
  const tutup = (r) => (r >= AMBANG.dijalur ? 'di-jalur' : r >= AMBANG.tertinggal ? 'tertinggal' : 'jauh-tertinggal');
  if (tahun <= k.t) return hasil(capaian < 60 ? 'jauh-tertinggal' : 'tertinggal');
  const butuh = (nilai - k.v) / (tahun - k.t);
  if (lintasan) return hasil(lintasan[Math.floor(k.t)] == null ? 'tidak-ada-data' : tutup(k.v / lintasan[Math.floor(k.t)] >= 1 ? 1 : 0.5), butuh);
  if (laju == null) return hasil('tidak-ada-data', butuh);
  if (tahun <= tSekarang) { // tenggat lewat tanpa pengamatan sesudahnya
    const proy = (k.v + laju * (tahun - k.t)) / nilai;
    return hasil(proy < 0.9 ? (proy < 0.6 ? 'jauh-tertinggal' : 'tertinggal') : 'tidak-ada-data', butuh, laju / butuh);
  }
  if (laju <= 0) return hasil('jauh-tertinggal', butuh, 0);
  return hasil(tutup(laju / butuh), butuh, laju / butuh);
}

const bil = (id, en) => ({ id, en });
const ST = (...a) => a.map(([t, v]) => ({ t, v }));

/* ---------- rangkaian dari data repo ---------- */
function rangkaian(D) {
  const ember = D.ember.baris, jml = (th, nm) => ember.filter((b) => b.tahun === th && nm.includes(b.sumber_listrik)).reduce((s, b) => s + b.generasi_twh, 0);
  const tahunEmber = [...new Set(ember.map((b) => b.tahun))].sort();
  const bauranEmber = tahunEmber.map((th) => ({ t: th, v: +(jml(th, ['Bioenergy', 'Hydro', 'Solar', 'Wind', 'Other renewables']) / jml(th, ['Total generation']) * 100).toFixed(2) }));
  const emisiEmber = tahunEmber.map((th) => ({ t: th, v: ember.find((b) => b.tahun === th && b.sumber_listrik === 'Total generation')?.emisi_mtco2e })).filter((x) => x.v != null);
  const kap = D.target.kapasitas_ebt;
  // titik bersumber lain dari Statistik (2025: Laporan Kinerja) tampil, tetapi tidak ikut menghitung laju
  const url = new Map(D.target.sumber.map((x) => [x.id, x.url])), deret = (kol) => kap.map((x) => ({ t: x.tahun, v: x[kol], ...(String(x.sumber_id).startsWith('stat-') ? {} : { url: url.get(x.sumber_id) }) }));
  const statSaja = (kol) => kap.filter((x) => String(x.sumber_id).startsWith('stat-')).map((x) => ({ t: x.tahun, v: x[kol] }));
  return {
    lajuEbt: statSaja('total_ebt_mw'), lajuSurya: statSaja('surya_mw'),
    primerEI: D.target.realisasi.energi_primer_ebt_persen_ei.map((x) => ({ t: x.tahun, v: x.nilai })),
    bauranEmber, emisiEmber,
    kapEbt: deret('total_ebt_mw'), kapSurya: deret('surya_mw'),
  };
}

const U = {
  ken79: 'https://peraturan.bpk.go.id/Details/5523', ken40: 'https://peraturan.bpk.go.id/Details/328789',
  rukn: 'https://gatrik.esdm.go.id/gatrik/gatrik-api//storage/migrasi/download_index/files/28dd4-rukn.pdf',
  ruptl: 'https://gatrik.esdm.go.id/gatrik/gatrik-api//storage/migrasi/download_index/files/b967d-ruptl-pln-2025-2034-pub-.pdf',
  stat: 'https://gatrik.esdm.go.id/gatrik/gatrik-api//storage/migrasi/download_index/files/91fa8-buku-statistik-ketenagalistrikan-2024.pdf',
  owid: 'https://github.com/owid/energy-data', ember: 'https://ember-energy.org/data/yearly-electricity-data/',
  cipp: 'https://jetp-id.org/storage/executive-summary-jetp-cipp-2023-vshare_en-1700472885.pdf',
  sembur: 'https://www.jawapos.com/energi/2607200274/kementerian-esdm-targetkan-penyaluran-biodiesel-b50-capai-100-persen-pada-oktober-2026',
};

/* definisi target. seri: array {t,v,tgl?,url?}; kat: bauran|kapasitas|emisi|bahan-bakar|kendaraan */
function definisi(R) {
  const rukn = D0.target.target.find((x) => x.id === 'rukn-2025-pembangkitan').seri;
  const seriRukn = Object.entries(rukn).filter(([y]) => +y <= 2034).map(([y, v]) => [+y, v]);
  const tglE = D0.ember.meta.diperbarui, tglT = D0.target.meta.diperbarui;
  // E-15: angka utama ESDM. ESDM hanya punya satu angka, jadi laju tahunan dipinjam dari deret Energy Institute yang tampil sebagai pembanding.
  const esdm = D0.angka.angka.find((x) => x.id === 'bauran_energi_primer');
  const primer = { seri: R.primerEI, awal: { t: esdm.tahun, v: esdm.nilai, url: esdm.sumber.url }, sumber: { judul: esdm.sumber.nama, url: esdm.sumber.url, tgl: esdm.sumber.tanggal_periksa }, sumberPembanding: { judul: 'Energy Institute via Our World in Data (energi primer, metode substitusi)', url: U.owid, tgl: tglT }, sumberNilai: 'ESDM' };
  // E-36: realisasi bauran listrik = angka resmi ESDM; satu titik, jadi tanpa laju historis
  const listrik = D0.angka.angka.find((x) => x.id === 'pangsa_listrik_terbarukan'), ember = R.bauranEmber.at(-1);
  const esdmL = { seri: [{ t: listrik.tahun, v: listrik.nilai, url: listrik.sumber.url }], sumber: { judul: listrik.sumber.nama, url: listrik.sumber.url, tgl: listrik.sumber.tanggal_periksa } };
  const angkaTeks = (v, l) => v.toLocaleString(l);
  const kapSum = { judul: 'Laporan Kinerja Ditjen EBTKE 2025 (angka 2025) dan Statistik Ketenagalistrikan 2020 serta 2024 (riwayat), Kementerian ESDM', url: D0.target.sumber.find((x) => x.id === 'lakin-ebtke-2025').url, tgl: tglT };
  const kini = R.kapEbt.at(-1);
  const catEI = bil('Realisasi memakai angka ESDM (15,75 persen, 2025). ESDM baru punya satu angka di sini, jadi laju per tahun dipinjam dari deret Energy Institute (10,95 persen, 2024) yang digambar sebagai pembanding. Status ini perkiraan.', 'Actuals use the ESDM figure (15.75 percent, 2025). Only one ESDM figure is available here, so the yearly pace is borrowed from the Energy Institute series (10.95 percent, 2024), drawn for comparison. This status is an estimate.');
  return [
    { id: 'ken-2025-lama', kat: 'bauran', nama: bil('KEN lama: bauran energi baru dan terbarukan energi primer 23% (2025)', 'Old KEN: 23% renewables in primary energy (2025)'), dokumen: 'PP 79/2014 tentang Kebijakan Energi Nasional (dicabut PP 40/2025)', pasal: 'Pasal 9 huruf f butir 1, hlm 8', url: U.ken79, satuan: 'persen', nilai: 23, tahun: 2025, ...primer, catatan: catEI, kunci: /bauran (energi|ebt)|kebijakan energi nasional/i },
    { id: 'ken-2030', kat: 'bauran', nama: bil('KEN (PP 40/2025): bauran energi baru dan terbarukan energi primer 19-23% pada 2030', 'National energy policy (PP 40/2025): 19-23% renewables in primary energy by 2030'), dokumen: 'PP 40/2025 tentang Kebijakan Energi Nasional', pasal: 'Pasal 10 huruf a butir 1, hlm 16', url: U.ken40, satuan: 'persen', nilai: 19, maks: 23, tahun: 2030, ...primer, catatan: catEI, kunci: /bauran (energi|ebt)|kebijakan energi nasional/i },
    { id: 'ken-2050', kat: 'bauran', nama: bil('KEN (PP 40/2025): bauran energi baru dan terbarukan energi primer 53-55% pada 2050', 'National energy policy (PP 40/2025): 53-55% renewables in primary energy by 2050'), dokumen: 'PP 40/2025 tentang Kebijakan Energi Nasional', pasal: 'Pasal 10 huruf a butir 3, hlm 16', url: U.ken40, satuan: 'persen', nilai: 53, maks: 55, tahun: 2050, ...primer, catatan: catEI, kunci: /bauran (energi|ebt)|kebijakan energi nasional/i },
    { id: 'rukn-2030', kat: 'bauran', nama: bil('RUKN: energi terbarukan 21% produksi listrik (2030)', 'RUKN: 21% renewables in power generation (2030)'), dokumen: 'RUKN, Kepmen ESDM 85.K/TL.01/MEM.L/2025', pasal: 'Tabel 8, hlm 177', url: U.rukn, satuan: 'persen', nilai: 21, tahun: 2030, ...esdmL, seriTarget: seriRukn, lintasan: rukn, catatan: bil(`Realisasi memakai angka Kementerian ESDM (${angkaTeks(listrik.nilai, 'id')} persen, ${listrik.tahun}), dibanding target tahunan RUKN ${angkaTeks(rukn[listrik.tahun], 'id')} persen untuk tahun yang sama. Baru satu angka resmi, jadi laju per tahun belum bisa dihitung. Pembanding: Ember ${angkaTeks(+ember.v.toFixed(1), 'id')} persen (${ember.t}, cakupan berbeda).`, `Actuals use the Energy Ministry figure (${listrik.nilai} percent, ${listrik.tahun}) against the RUKN annual target of ${rukn[listrik.tahun]} percent for the same year. There is only one official figure, so no yearly pace can be computed. Comparison: Ember ${+ember.v.toFixed(1)} percent (${ember.t}, different coverage).`), kunci: /RUKN|RUPTL|bauran/i },
    { id: 'rukn-2034', kat: 'bauran', nama: bil('RUKN: energi terbarukan 29,4% produksi listrik (2034)', 'RUKN: 29.4% renewables in power generation (2034)'), dokumen: 'RUKN, Kepmen ESDM 85.K/TL.01/MEM.L/2025', pasal: 'Tabel 8, hlm 177', url: U.rukn, satuan: 'persen', nilai: 29.4, tahun: 2034, ...esdmL, seriTarget: seriRukn, lintasan: rukn, catatan: bil('RUPTL 2025-2034 menargetkan 34,3 persen untuk 2034 (hlm 5), lebih tinggi dari RUKN.', 'RUPTL 2025-2034 targets 34.3 percent for 2034 (p. 5), above RUKN.'), kunci: /RUKN|RUPTL/i },
    { id: 'jetp-ebt', kat: 'bauran', nama: bil('JETP/CIPP: energi terbarukan 44% pembangkitan on-grid (2030)', 'JETP/CIPP: 44% on-grid renewable generation (2030)'), dokumen: 'JETP CIPP 2023, ringkasan eksekutif', pasal: 'Ringkasan eksekutif (target 2030)', url: U.cipp, satuan: 'persen', nilai: 44, tahun: 2030, ...esdmL, sebanding: false, catatan: bil('CIPP menaikkan target awal Joint Statement 2022 (34 persen) menjadi 44 persen untuk jaringan on-grid saja. Angka ESDM yang ditampilkan mencakup sektor ketenagalistrikan, jadi tidak diberi status.', 'CIPP raised the 2022 Joint Statement target (34 percent) to 44 percent, on-grid only. The Ministry figure shown covers the electricity sector, so no status is given.'), kunci: /JETP/i },
    { id: 'ruptl-ebt-2034', kat: 'kapasitas', nama: bil('RUPTL 2025-2034: tambah 42.569 MW energi baru dan terbarukan', 'RUPTL 2025-2034: add 42,569 MW new and renewable energy'), dokumen: 'RUPTL PLN 2025-2034 (Kepmen ESDM 188.K/TL.03/MEM.L/2025)', pasal: 'hlm 5', url: U.ruptl, satuan: 'mw', nilai: +(D0.target.meta.kapasitas_ebt_dasar_mw + 42569).toFixed(2), tahun: 2034, seri: R.kapEbt, seriLaju: R.lajuEbt, dasar: D0.target.meta.kapasitas_ebt_dasar_mw, sumber: kapSum, catatan: bil(`Target ditampilkan sebagai kapasitas total (13.856 MW dasar 2024 ditambah 42.569 MW). Tambahan itu mencakup 500 MW nuklir (terbarukan saja 42.069 MW), dan dasar 13.856 MW tahun 2024 berbeda dari angka utama 15.162 MW tahun 2025. Capaian dihitung hanya dari tambahan sejak 2024: ${angkaTeks(Math.round(kini.v - D0.target.meta.kapasitas_ebt_dasar_mw), 'id')} MW sampai ${kini.t}. Angka ${kini.t} dan dasar 2024 berasal dari laporan berbeda, jadi ini perkiraan; laju historis dihitung dari Statistik Ketenagalistrikan saja.`, `Target shown as total capacity (13,856 MW 2024 base plus 42,569 MW). The addition includes 500 MW of nuclear (renewables alone 42,069 MW), and the 13,856 MW 2024 base differs from the 15,162 MW headline figure for 2025. Progress counts only the addition since 2024: ${angkaTeks(Math.round(kini.v - D0.target.meta.kapasitas_ebt_dasar_mw), 'en')} MW by ${kini.t}. The ${kini.t} figure and the 2024 base come from different reports, so this is an estimate; historical pace uses the electricity statistics only.`), kunci: /RUPTL/i },
    { id: 'rukn-2060', kat: 'kapasitas', nama: bil('RUKN: 281.300 MW pembangkit terbarukan (2060)', 'RUKN: 281,300 MW renewable capacity (2060)'), dokumen: 'RUKN, Kepmen ESDM 85.K/TL.01/MEM.L/2025', pasal: 'hlm 134', url: U.rukn, satuan: 'mw', nilai: 281300, tahun: 2060, seri: R.kapEbt, seriLaju: R.lajuEbt, sumber: kapSum, catatan: bil('Terbarukan = PLTS, PLTB, PLTA, PLTP, bio, laut (dihitung dari rincian RUKN).', 'Renewables = solar, wind, hydro, geothermal, bio, ocean (summed from RUKN breakdown).'), kunci: /RUKN/i },
    { id: 'plts-100gw', kat: 'kapasitas', nama: bil('Program PLTS 100 GW (2029)', '100 GW solar program (2029)'), dokumen: 'Program Presiden; rancangan Perpres PLTS 100 GWp menunggu pengesahan Presiden (22 Desember 2026)', pasal: 'belum ada pasal (rancangan)', url: 'https://industri.kontan.co.id/news/pemerintah-susun-perpres-demi-kawal-ambisi-prabowo-capai-target-kapasitas-plts-100-gw', satuan: 'mw', nilai: 100000, tahun: 2029, seri: R.kapSurya, seriLaju: R.lajuSurya, sumber: kapSum, catatan: bil('Sumber target berupa berita (Kontan, September 2026). Realisasi surya terpasang 2025 dari Laporan Kinerja Ditjen EBTKE; laju historis dihitung dari Statistik Ketenagalistrikan 2015 sampai 2024.', 'Target source is a news report (Kontan, September 2026). Installed solar 2025 is from the ministry performance report; historical pace uses the 2015 to 2024 electricity statistics.'), kunci: /PLTS 100|100 GW/i },
    { id: 'plts-atap-2025', kat: 'kapasitas', nama: bil('Kuota PLTS atap 2025: 1.004 MW', 'Rooftop solar 2025 quota: 1,004 MW'), dokumen: 'Permen ESDM 2/2024 (kuota nasional)', pasal: 'kuota 2025 menurut Bisnis.com 2024-06-04', url: 'https://ekonomi.bisnis.com/read/20240604/44/1771106/kuota-plts-atap-resmi-diketok-bauran-ebt-diharapkan-melesat', satuan: 'mw', nilai: 1004, tahun: 2026, tahunTampil: 2025, seri: [{ t: tahunPecahan('2025-05-31'), v: 445, tgl: '2025-05', url: 'https://insight.kontan.co.id/news/rapor-setahun-permen-esdm-plts-atap-iklim-usaha-dinilai-jadi-lebih-pasti' }, { t: tahunPecahan('2026-04-21'), v: 895, tgl: '2026-04-21', url: 'https://katadata.co.id/amp/ekonomi-hijau/energi-baru/69e7351f2b007/kapasitas-plts-atap-capai-1-3-gw-tumbuh-hampir-10-kali-lipat-sejak-2024' }, { t: tahunPecahan('2026-06-30'), v: 938, tgl: '2026-06', url: 'https://industri.kontan.co.id/news/antrean-plts-atap-industri-218-mw-skema-pendaftaran-baru-dinilai-jadi-angin-segar' }], sumber: { judul: 'Katadata: kapasitas PLTS atap (895 MW menurut Dirjen EBTKE, April 2026)', url: 'https://katadata.co.id/amp/ekonomi-hijau/energi-baru/69e7351f2b007/kapasitas-plts-atap-capai-1-3-gw-tumbuh-hampir-10-kali-lipat-sejak-2024', tgl: '2026-04-21' }, catatan: bil('Kuota tahunan bukan target kapasitas nasional. Terpasang terbaru sekitar 938 MWp pada Juni 2026 menurut asosiasi surya AESI (media); Dirjen EBTKE menyebut 895 MW pada April 2026. Kuota klaster 2026 adalah 1.065 MW (Kepdirjen 279.K/2024), sedangkan 485 MW adalah kuota yang dibuka pada periode Januari 2026; kuota itu cepat habis dan PLN mengusulkan tambahan 229 MW (Katadata, Juli 2026).', 'An annual quota, not a national capacity target. The latest installed figure is about 938 MWp in June 2026 according to the solar association AESI (media); the ministry cited 895 MW in April 2026. The 2026 cluster quota is 1,065 MW (Decision 279.K/2024), while 485 MW is what was opened in the January 2026 window; it ran out quickly and PLN proposed 229 MW more (Katadata, July 2026).'), kunci: /PLTS atap/i },
    { id: 'ndc-2030', kat: 'emisi', nama: bil('E-NDC: turun 31,89% emisi (2030, upaya sendiri)', 'E-NDC: 31.89% emission cut (2030, unconditional)'), dokumen: 'Enhanced NDC 2022 (dikutip RUKN)', pasal: 'RUKN hlm 89', url: U.rukn, satuan: 'persen', nilai: 31.89, maks: 43.2, tahun: 2030, seri: [], sebanding: false, catatan: bil('Realisasi penurunan emisi nasional resmi belum tersedia di halaman ini. Dengan dukungan internasional target 43,2 persen. Target 2035 dari Second NDC ada di kartu berikutnya.', 'Official national emission-cut actuals are not yet available on this page. With international support the target is 43.2 percent. The 2035 Second NDC target is on the next card.'), kunci: /NDC|penurunan emisi|net zero/i },
    { id: 'ndc-2035', kat: 'emisi', nama: bil('Second NDC: emisi 2035 sebesar 1,26 sampai 1,49 miliar ton CO2e', 'Second NDC: 1.26 to 1.49 billion tonnes CO2e in 2035'), dokumen: 'Second NDC (Oktober 2025), menurut Climate Action Tracker', pasal: 'skenario bersyarat, termasuk sektor lahan', url: D0.target.sumber.find((x) => x.id === 'cat-ndc-2035').url, satuan: 'juta_ton', nilai: 1257, maks: 1489, tahun: 2035, arah: 'turun', seri: [], sebanding: false, catatan: bil('Angka ini hitungan lembaga kajian Climate Action Tracker atas Second NDC, bukan kutipan dokumen resmi. Realisasi emisi nasional yang sebanding belum ada di data, jadi tidak diberi status.', 'These figures are the Climate Action Tracker estimate of the Second NDC, not quoted from the official document. No comparable national emissions actual is in the data, so no status is given.'), kunci: /NDC/i },
    { id: 'jetp-emisi', kat: 'emisi', nama: bil('JETP/CIPP: puncak emisi listrik on-grid maks 250 Mt (2030)', 'JETP/CIPP: on-grid power emissions peak at 250 Mt max (2030)'), dokumen: 'JETP CIPP 2023, ringkasan eksekutif', pasal: 'Ringkasan eksekutif (target 2030)', url: U.cipp, satuan: 'juta_ton', nilai: 250, tahun: 2030, arah: 'turun', seri: R.emisiEmber, sebanding: false, sumber: { judul: 'Ember Yearly Electricity Data (emisi pembangkitan, termasuk captive)', url: U.ember, tgl: tglE }, catatan: bil('Tidak sebanding: Ember menghitung seluruh pembangkitan termasuk captive (372,6 Mt, 2025), batas CIPP hanya on-grid. Ditampilkan sebagai konteks arah, tanpa status.', 'Not comparable: Ember counts all generation including captive (372.6 Mt, 2025), the CIPP cap is on-grid only. Shown as directional context, without a status.'), kunci: /JETP|emisi/i },
    { id: 'jetp-dana', kat: 'emisi', nama: bil('JETP: komitmen pendanaan US$21,8 miliar (Februari 2026)', 'JETP: US$21.8 billion funding commitment (February 2026)'), dokumen: 'JETP Indonesia (Joint Statement 2022, CIPP 2023)', pasal: 'angka Februari 2026 menurut Kemenko Perekonomian', url: 'https://www.ekon.go.id/publikasi/detail/6800/pencapaian-proyek-jetp-2026-perkuat-arah-transisi-energi-dan-ketahanan-energi-nasional', satuan: 'usd_miliar', nilai: 21.8, tahun: 2030, seri: ST([2026.08, 3.4]).map((x) => ({ ...x, tgl: '2026-01', url: 'https://www.merdeka.com/uang/read/8078535/menko-airlangga-sebut-realisasi-pendanaan-jetp-capai-usd34-miliar' })), sumber: { judul: 'Merdeka.com: realisasi pendanaan JETP US$3,4 miliar (Menko Airlangga)', url: 'https://www.merdeka.com/uang/read/8078535/menko-airlangga-sebut-realisasi-pendanaan-jetp-capai-usd34-miliar', tgl: '2026-01-31' }, catatan: bil('Komitmen US$20 miliar saat diumumkan (2022), 21,6 miliar pada CIPP (2023), dan 21,8 miliar menurut Kemenko Perekonomian (Februari 2026). Satu pengamatan realisasi (US$3,4 miliar, Januari 2026), jadi laju belum bisa dihitung. Angka US$3,1 miliar disetujui menurut IEEFA (Februari 2026) memakai ukuran yang berbeda. Kebutuhan investasi sampai 2030 diperkirakan US$66,9 miliar.', 'US$20 billion when announced (2022), 21.6 billion in the CIPP (2023) and 21.8 billion per the Coordinating Ministry for Economic Affairs (February 2026). A single actual (US$3.4 billion, January 2026), so no pace can be computed. The US$3.1 billion approved figure from IEEFA (February 2026) is a different measure. Investment need to 2030 is estimated at US$66.9 billion.'), kunci: /JETP/i },
    { id: 'pensiun-pltu', kat: 'emisi', nama: bil('Pensiun dini PLTU: 15 unit kandidat', 'Early coal retirement: 15 candidate plants'), dokumen: 'Perpres 112/2022; identifikasi ESDM Feb 2026', pasal: 'Perpres 112/2022 (jadwal pensiun belum ditetapkan)', url: 'https://ekonomi.bisnis.com/read/20260203/44/1949836/esdm-identifikasi-15-pltu-yang-berpotensi-dipensiunkan-dini', satuan: 'pltu', nilai: 15, tahun: 2030, seri: [{ t: 2026.09, v: 0, tgl: '2026-02-03', url: 'https://ekonomi.bisnis.com/read/20260203/44/1949836/esdm-identifikasi-15-pltu-yang-berpotensi-dipensiunkan-dini' }], sumber: { judul: 'Bisnis.com: ESDM identifikasi 15 PLTU berpotensi dipensiunkan dini; kasus Cirebon-1 dibatalkan Des 2025', url: 'https://ekonomi.bisnis.com/read/20260203/44/1949836/esdm-identifikasi-15-pltu-yang-berpotensi-dipensiunkan-dini', tgl: '2026-02-03' }, catatan: bil('Belum ada PLTU yang resmi dipensiunkan; angka 15 adalah kandidat, bukan target resmi bertahun, dan 2030 hanya penanda horizon.', 'No plant has been officially retired; 15 is a candidate count, not an official dated target, and 2030 is only a horizon marker.'), kunci: /pensiun/i },
    { id: 'b50-campuran', kat: 'bahan-bakar', nama: bil('B50: campuran biodiesel 50% (2026)', 'B50: 50% biodiesel blend (2026)'), dokumen: 'Kepmen ESDM 257.K/EK.01/MEM.E/2026', pasal: 'mandatori B50 berlaku 1 Juli 2026', url: 'https://finance.detik.com/energi/d-8554850/b50-mulai-berlaku-hari-ini-diresmikan-prabowo-awal-juli', satuan: 'persen', nilai: 50, tahun: 2026, seri: [{ t: 2025, v: 40, tgl: '2025-01-01' }, { t: tahunPecahan('2026-07-01'), v: 50, tgl: '2026-07-01', url: 'https://finance.detik.com/energi/d-8554850/b50-mulai-berlaku-hari-ini-diresmikan-prabowo-awal-juli' }], sumber: { judul: 'Detik: B50 mulai berlaku (B40 sejak 1 Januari 2025)', url: 'https://finance.detik.com/energi/d-8554850/b50-mulai-berlaku-hari-ini-diresmikan-prabowo-awal-juli', tgl: '2026-07-01' }, catatan: bil('Kewajiban campuran berlaku sejak 1 Juli 2026; penyaluran di lapangan masih bertahap (lihat kartu berikut).', 'The blend mandate applies since 1 July 2026; field distribution is still phased (see next card).'), kunci: /B50|B40|biodiesel/i },
    { id: 'b50-sebar', kat: 'bahan-bakar', nama: bil('B50: penyaluran 100% SPBU (1 Okt 2026)', 'B50: 100% station distribution (1 Oct 2026)'), dokumen: 'Target ESDM (Kepmen 257.K/EK.01/MEM.E/2026)', pasal: 'target penyaluran penuh 1 Oktober 2026', url: U.sembur, satuan: 'persen', nilai: 100, tahun: tahunPecahan('2026-10-01'), seri: [{ t: tahunPecahan('2026-07-01'), v: 0, tgl: '2026-07-01' }, { t: tahunPecahan('2026-07-20'), v: 67, tgl: '2026-07-20', url: U.sembur }, { t: tahunPecahan('2026-09-05'), v: 94.4, tgl: '2026-09-05', url: 'https://katadata.co.id/berita/energi/6a9fd7f63c4d2/pertamina-sebut-94-spbu-nya-jual-b50-362-unit-masih-transisi' }], sumber: { judul: 'Katadata: 6.050 dari 6.412 SPBU jual B50', url: 'https://katadata.co.id/berita/energi/6a9fd7f63c4d2/pertamina-sebut-94-spbu-nya-jual-b50-362-unit-masih-transisi', tgl: '2026-09-08' }, catatan: bil('Realisasi terakhir yang ditemukan 94,4 persen (6.050 dari 6.412 SPBU penyalur Biosolar, data 5 September 2026). Tenggat 1 Oktober sudah lewat; angka sesudahnya belum ditemukan.', 'Last figure found is 94.4 percent (6,050 of 6,412 Biosolar stations, data of 5 September 2026). The 1 October deadline has passed; no later figure was found.'), kunci: /B50/i },
    { id: 'cofiring-2026', kat: 'bahan-bakar', nama: bil('Co-firing biomassa PLTU: 3,65 juta ton (2026)', 'Biomass co-firing: 3.65 million tons (2026)'), dokumen: 'Permen ESDM 12/2023; target PLN EPI', pasal: 'target pasokan 2026 menurut InvestorTrust', url: 'https://investortrust.id/business/110828/pln-epi-targetkan-pasokan-biomassa-3-65-juta-ton-pada-2026-percepat-co-firing-di-52-pltu', satuan: 'juta_ton', nilai: 3.65, tahun: 2027, tahunTampil: 2026, seri: [{ t: 2026, v: 0, tgl: '2026-01-01' }, { t: tahunPecahan('2026-08-26'), v: 1.4, tgl: '2026-08-26', url: 'https://insight.kontan.co.id/news/pln-kebut-biomassa-co-firing-pltu-masif' }, { t: tahunPecahan('2026-12-22'), v: 2.22, tgl: '2026-12-22', url: 'https://katadata.co.id/berita/energi/6b2a5ea4cb3a6/pln-epi-serap-2-22-juta-ton-biomassa-di-2026-klaim-tertinggi-di-asia' }], sumber: { judul: 'Katadata: PLN EPI serap 2,22 juta ton biomassa di 2026', url: 'https://katadata.co.id/berita/energi/6b2a5ea4cb3a6/pln-epi-serap-2-22-juta-ton-biomassa-di-2026-klaim-tertinggi-di-asia', tgl: '2026-12-22' }, catatan: bil('Realisasi sekitar 2,22 juta ton di 52 PLTU sepanjang 2026 (PLN EPI, menurut Katadata 22 Desember 2026). Tenggat dihitung akhir 2026; titik awal 0 diasumsikan 1 Januari 2026. Pembanding: pasokan PLN EPI 2025 sekitar 2,35 juta ton (media), lebih tinggi dari angka 2026 ini; artikel Katadata juga menyebut target sekitar 3,5 juta ton tanpa tahun yang jelas.', 'About 2.22 million tonnes at 52 plants over 2026 (PLN EPI, per Katadata, 22 December 2026). Deadline taken as end of 2026; zero start assumed 1 January 2026. Comparison: PLN EPI supplied about 2.35 million tonnes in 2025 (media), above this 2026 figure; the Katadata article also cites a target of about 3.5 million tonnes without a clear year.'), kunci: /co-?firing|biomassa/i },
    { id: 'kendaraan-15juta', kat: 'kendaraan', nama: bil('Kendaraan listrik: 15 juta unit (2030)', 'Electric vehicles: 15 million units (2030)'), dokumen: 'Perpres 55/2019 jo. Perpres 79/2023; angka dari Kemenko Marves', pasal: 'angka 2 juta mobil + 13 juta motor menurut Kementerian ESDM (bukan pasal)', url: 'https://www.esdm.go.id/id/media-center/arsip-berita/ini-target-pemerintah-untuk-populasi-kendaraan-listrik-di-tahun-2030', satuan: 'unit', nilai: 15000000, tahun: 2030, seri: [{ t: 2025.5, v: 274000, tgl: '2025', url: 'https://www.cnnindonesia.com/ekonomi/20260203131144-85-1324022/kendaraan-listrik-tembus-274-ribu-esdm-kebut-infrastruktur' }], sumber: { judul: 'CNN Indonesia: kendaraan listrik tembus 274 ribu (ESDM)', url: 'https://www.cnnindonesia.com/ekonomi/20260203131144-85-1324022/kendaraan-listrik-tembus-274-ribu-esdm-kebut-infrastruktur', tgl: '2026-02-03' }, catatan: bil('Satu pengamatan (sekitar 274 ribu kendaraan listrik berbasis baterai, 2025), jadi laju belum bisa dihitung. Pembanding target dan realisasi mungkin berbeda cakupan roda dua dan empat.', 'A single observation (about 274 thousand battery EVs, 2025), so no pace can be computed. Target and actuals may differ in two- and four-wheeler coverage.'), kunci: /kendaraan listrik|mobil listrik|motor listrik/i },
    { id: 'spklu-2030', kat: 'kendaraan', nama: bil('SPKLU nasional 62.000 unit (2030)', '62,000 public chargers (2030)'), dokumen: 'Target ESDM (Perpres 55/2019 jo. 79/2023)', pasal: 'angka menurut Jawa Pos 2026-05-11', url: 'https://www.jawapos.com/energi/2605110427/esdm-patok-target-fantastis-jumlah-spklu-62-ribu-hingga-2030-saat-ini-baru-4892-unit', satuan: 'unit', nilai: 62000, tahun: 2030, seri: [{ t: tahunPecahan('2026-05-11'), v: 4892, tgl: '2026-05-11', url: 'https://www.jawapos.com/energi/2605110427/esdm-patok-target-fantastis-jumlah-spklu-62-ribu-hingga-2030-saat-ini-baru-4892-unit' }, { t: tahunPecahan('2026-11-30'), v: 5677, tgl: '2026-11', url: 'https://cnnindonesia.com/otomotif/20261215121810-603-1439013/5677-spklu-sudah-beroperasi-di-indonesia' }], sumber: { judul: 'CNN Indonesia: 5.677 SPKLU sudah beroperasi di Indonesia', url: 'https://cnnindonesia.com/otomotif/20261215121810-603-1439013/5677-spklu-sudah-beroperasi-di-indonesia', tgl: '2026-12-16' }, catatan: bil('5.677 unit per November 2026; target 2026 sebanyak 9.633 unit. Rentang pengamatan kurang dari setahun, jadi laju belum ditampilkan.', '5,677 units as of November 2026; the 2026 target is 9,633. The observations span less than a year, so no pace is shown.'), kunci: /SPKLU/i },
  ];
}

let D0;
const KATA_RESMI = /ESDM|Bahlil|Menteri|Menko|Presiden|Prabowo|PLN|Kemen|Dirjen|Wamen|Pemerintah|BKPM|Danantara|Airlangga|Eniya/i;

export function bangun(D, hariIni) {
  D0 = D;
  const tSek = tahunPecahan(hariIni), R = rangkaian(D);
  const hasil = definisi(R).map((d) => {
    const seri = d.seri.map((x) => ({ ...x, v: +x.v.toFixed(3) })), s = nilaiStatus({ seri, nilai: d.nilai, tahun: d.tahun, sebanding: d.sebanding !== false, awal: d.awal, seriLaju: d.seriLaju, dasar: d.dasar, lintasan: d.lintasan, arah: d.arah }, tSek);
    const k = d.awal ?? seri[seri.length - 1];
    const deret = (d.seriLaju ?? seri).slice(-10);
    if (deret.length > 1 && deret.at(-1).t - deret[0].t < 1) { s.laju = null; s.butuh = null; s.rasio = null; } // pengamatan < 1 tahun: laju setahun tidak bermakna
    const jalur = k && d.tahun > k.t ? [[+k.t.toFixed(3), k.v], [+d.tahun.toFixed(3), d.nilai]] : [];
    const proyeksi = k && s.laju != null && d.tahun > k.t ? [[+k.t.toFixed(3), k.v], [+d.tahun.toFixed(3), +(k.v + s.laju * (d.tahun - k.t)).toFixed(3)]] : [];
    const pejabat = D.berita.baris.filter((b) => d.kunci.test(b.judul) && KATA_RESMI.test(b.judul)).sort((a, b) => b.terbit.localeCompare(a.terbit)).slice(0, 4)
      .map((b) => ({ judul: b.judul, url: b.url, media: b.media, tanggal: b.terbit.slice(0, 10) }));
    const { kunci, seri: _s, sumber, sumberNilai, awal: _a, seriLaju: _l, lintasan: _n, ...sisa } = d; void _a; void _l; void _n; void kunci; void _s; void sumberNilai;
    return {
      ...sisa, seri, seriTarget: d.seriTarget ?? null, sumberRealisasi: sumber, jalur, proyeksi, pejabat,
      terbaru: k ? { t: k.t, v: k.v, tanggal: k.tgl ?? String(Math.floor(k.t)), url: k.url ?? sumber.url } : null,
      capaianPersen: s.capaian == null ? null : +s.capaian.toFixed(1), butuhPerTahun: s.butuh == null ? null : +s.butuh.toFixed(3),
      lajuHistoris: s.laju == null ? null : +s.laju.toFixed(3), rasioLaju: s.rasio == null ? null : +s.rasio.toFixed(2), status: s.status,
    };
  });
  const rued = D.rued.baris.map((r) => ({
    kode: r.kode, provinsi: r.provinsi, perda: r.perda, target: r.target_2025_persen, realisasi: r.realisasi_persen, tahunRealisasi: r.realisasi_tahun,
    rasio: r.rasio_persen, status: r.status === 'tercapai' ? 'tercapai' : r.status === 'di-jalur' ? 'di-jalur' : r.status === 'tertinggal' ? 'tertinggal' : 'tidak-ada-data',
    url: r.sumber_url, pdf: r.url_pdf, alasan: r.alasan_kosong,
  }));
  return {
    lapis: 'publik', dibangun_pada: hariIni, jumlah: hasil.length,
    metode: 'Status turunan EST: laju historis = selisih pengamatan pertama dan terakhir dibagi jumlah tahun, paling banyak 10 pengamatan terakhir (kapasitas memakai Statistik Ketenagalistrikan 2015 sampai 2024); target listrik RUKN dibanding target tahun yang sama; laju dibutuhkan = (target - realisasi terbaru) / sisa tahun. Rasio laju >= 0,9 di jalur; 0,5-0,9 tertinggal; < 0,5 jauh tertinggal. Satu pengamatan saja, tidak sebanding, atau tenggat lewat tanpa angka baru = tidak ada data.',
    ambang: AMBANG, ruedMetode: D.rued.metode, target: hasil, rued,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = process.argv.find((a) => a.startsWith('--tanggal='));
  const hari = arg ? arg.slice(10) : new Date().toISOString().slice(0, 10);
  const D = { target: baca('target.json'), ember: baca('ember_bulanan.json'), berita: baca('berita.json'), rued: baca('rued_capaian.json'), angka: baca('angka_kunci.json') };
  const o = bangun(D, hari);
  fs.writeFileSync(path.join(AKAR, 'public/data/target_realisasi.json'), JSON.stringify(o) + '\n');
  console.log('target_realisasi:', o.jumlah, 'target;', o.target.map((x) => x.id + '=' + x.status + (x.rasioLaju != null ? '(' + x.rasioLaju + ')' : '')).join(' '));
}
