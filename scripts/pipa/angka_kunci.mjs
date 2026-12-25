#!/usr/bin/env node
// Registri angka kunci: satu angka utama per besaran (ESDM bila ada, E-15) beserta pembanding bernama dan bertahun.
// Turunan murni dari public/data dan data/angka_kunci_kurasi.json; keluaran public/data/angka_kunci.json. Sumber lain tidak dirata-rata.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { agregat, aktif, terbarukan, lewatCod, kanonik } from '../../public/inti/agregat_proyek.js';

const AKAR = new URL('../../', import.meta.url);
const J = (f) => JSON.parse(fs.readFileSync(new URL(f, AKAR), 'utf8'));
export const muat = () => ({
  ...Object.fromEntries(['target', 'kapasitas_tren', 'statistik_pln', 'ember_bulanan', 'akses_energi', 'desa_listrik', 'proyek_terpadu', 'wilayah', 'organisasi', 'orang', 'regulasi'].map((n) => [n, J(`public/data/${n}.json`)])),
  kurasi: J('data/angka_kunci_kurasi.json'), kapasitas_resmi: J('public/data/resmi/kapasitas_pembangkit_provinsi.json'),
});
const bulat = (x, d = 2) => Math.round(x * 10 ** d) / 10 ** d;
const jumlah = (a) => a.reduce((s, x) => s + x, 0);
const T = (id, en) => ({ id, en });

export function bangun(D) {
  const tg = D.target, sid = new Map(tg.sumber.map((s) => [s.id, s]));
  const sumberTg = (id) => ({ nama: sid.get(id).judul, url: sid.get(id).url, tanggal_periksa: tg.meta.diperbarui });
  const stat = { ...sumberTg('stat-2024') }, lakin = { ...sumberTg('lakin-ebtke-2025'), pendek: 'Kementerian ESDM' }, rilis = sumberTg('esdm-listrik-2025');
  const irena = D.kapasitas_tren.sumber.find((s) => s.id === 's-irena');
  const sIrena = { nama: irena.judul, url: irena.url, tanggal_periksa: D.kapasitas_tren.dibangun_pada };
  const irenaTh = Math.max(...D.kapasitas_tren.baris.map((b) => b.tahun));
  const irenaMw = (f) => bulat(jumlah(D.kapasitas_tren.baris.filter((b) => b.tahun === irenaTh && f(b)).map((b) => b.kapasitas_mw)));
  const ember = D.ember_bulanan.sumber[0];
  const sEmber = { nama: `${ember.judul}`, url: ember.url, tanggal_periksa: D.ember_bulanan.meta.diperbarui };
  const emberTotal = D.ember_bulanan.baris.filter((b) => b.sumber_listrik === 'Total generation').sort((a, b) => a.tahun - b.tahun);
  const eb = emberTotal.at(-1);
  const terbarukanEmber = bulat(jumlah(D.ember_bulanan.baris.filter((b) => b.tahun === eb.tahun && ['Bioenergy', 'Hydro', 'Other renewables', 'Solar', 'Wind'].includes(b.sumber_listrik)).map((b) => b.porsi_persen)), 1);
  const akhir = (a) => a.at(-1);
  const re = tg.realisasi, kap = tg.kapasitas_ebt, kapAkhir = akhir(kap);
  const kap24 = kap.find((x) => x.tahun === 2024); // baris Statistik Ketenagalistrikan terakhir: riwayat sekaligus penyebut yang sebanding
  const heesi = D.wilayah.baris.map((w) => w.terpasang_mw).filter(Boolean), sHeesi = heesi[0];
  const statPln = D.statistik_pln;
  const totalMw = bulat(jumlah(statPln.baris.map((b) => b.kapasitas_terpasang_mw.total)), 0), thMw = statPln.baris[0].kapasitas_tahun;
  // porsi EBT: pembilang kap24 (2024), maka penyebutnya juga 2024
  const totalMw24 = bulat(jumlah(statPln.baris.map((b) => b.kapasitas_2024_mw.total)), 0);
  const target = (id) => tg.target.find((t) => t.id === id);
  const tgt = (id) => { const t = target(id); return { t, sumber: sumberTg(t.dokumen) }; };
  const barisAktif = kanonik(D.proyek_terpadu).filter(aktif), ag = agregat(barisAktif.filter(terbarukan)), tp = D.proyek_terpadu.dibangun_pada, th = Number(tp.slice(0, 4));
  const sProyek = { nama: 'Daftar proyek terpadu METI (RUPTL 2025-2034, Global Energy Monitor, berita)', url: '/data/proyek_terpadu.json', tanggal_periksa: tp };
  const akses = D.akses_energi, sAkses = (id) => ({ nama: akses.sumber[id].judul, url: akses.sumber[id].url, tanggal_periksa: akses.dibangun_pada });
  const desa = D.desa_listrik.nasional;
  const reg = D.regulasi.baris;
  const hitungan = (nama, berkas) => ({ nama, url: `/data/${berkas}.json`, tanggal_periksa: D[berkas].dibangun_pada });

  const A = [];
  const tambah = (id, besaran, nama, definisi, nilai, satuan, tahun, sumber, tingkat_bukti, lain = {}) =>
    A.push({ id, nama, definisi, besaran, nilai, satuan, tahun, sumber, tingkat_bukti, pembanding: [], ...lain, dipakai_di: [] });
  const banding = (nama, nilai, tahun, url, catatan) => ({ nama, nilai, tahun, url, catatan });

  const k = D.kurasi.bauran_primer_esdm, ei = akhir(re.energi_primer_ebt_persen_ei), pln = akhir(re.bauran_primer_pembangkit_pln_ebt_persen);
  tambah('bauran_energi_primer', 'energi-primer', T('Bauran energi terbarukan (energi primer)', 'Renewable share of primary energy'),
    T('Porsi energi terbarukan dalam pasokan energi primer nasional menurut Kementerian ESDM.', 'Renewable share of national primary energy supply as reported by the Energy Ministry.'),
    k.nilai, '%', k.tahun, k.sumber, k.tingkat_bukti, { pembanding: [
      banding(D.kurasi.bauran_semester.nama, D.kurasi.bauran_semester.nilai, D.kurasi.bauran_semester.tahun, D.kurasi.bauran_semester.url, D.kurasi.bauran_semester.catatan),
      banding('Energy Institute via Our World in Data', bulat(ei.nilai), ei.tahun, sumberTg('owid-energi').url, 'Metode substitusi: berbeda cara menghitung, tidak dapat disandingkan langsung.'),
      banding('Statistik Ketenagalistrikan ESDM (pembangkit PLN saja)', pln.nilai, pln.tahun, stat.url, 'Hanya energi primer pembangkit PLN, bukan nasional.')] });
  const owid = akhir(re.pembangkitan_ebt_persen), esdm = akhir(re.pembangkitan_ebt_persen_esdm);
  tambah('pangsa_listrik_terbarukan', 'pembangkitan', T('Listrik dari energi terbarukan', 'Electricity from renewables'),
    T('Porsi energi terbarukan di sektor ketenagalistrikan menurut Kementerian ESDM, bukan dalam kapasitas atau energi primer.', 'Renewable share of the electricity sector as reported by the Energy Ministry, not of capacity or primary energy.'),
    esdm.nilai, '%', esdm.tahun, { ...rilis, pendek: 'Kementerian ESDM' }, 'resmi', {
      pembanding: [banding('Our World in Data', bulat(owid.nilai, 1), owid.tahun, sumberTg('owid-energi').url, 'Persen produksi listrik menurut cakupan OWID.'),
        banding('Ember', terbarukanEmber, eb.tahun, ember.url, 'Persen produksi listrik menurut cakupan Ember.')] });
  tambah('kapasitas_terbarukan', 'kapasitas', T('Kapasitas terpasang energi terbarukan', 'Installed renewable capacity'),
    T('Hidro, panas bumi, surya termasuk atap, bayu, dan bioenergi; gasifikasi batu bara dan panas buang tidak dihitung.', 'Hydro, geothermal, solar including rooftop, wind and bioenergy; coal gasification and waste heat excluded.'),
    bulat(kapAkhir.total_ebt_mw, 0), 'MW', kapAkhir.tahun, lakin, 'resmi', {
      pembanding: [banding('Statistik Ketenagalistrikan ESDM', bulat(kap24.total_ebt_mw, 0), kap24.tahun, stat.url, 'Riwayat; cakupan Statistik Ketenagalistrikan.'),
        banding('Rilis Kementerian ESDM', D.kurasi.kapasitas_rilis.nilai, D.kurasi.kapasitas_rilis.tahun, rilis.url, D.kurasi.kapasitas_rilis.catatan),
        banding('Kementerian ESDM, semester I 2026 (diberitakan CNBC Indonesia)', D.kurasi.kapasitas_semester.nilai, D.kurasi.kapasitas_semester.tahun, D.kurasi.kapasitas_semester.url, D.kurasi.kapasitas_semester.catatan),
        banding('HEESI Kementerian ESDM (jumlah provinsi)', bulat(jumlah(heesi.map((h) => h.nilai)), 0), sHeesi.tahun, sHeesi.url, 'Rincian per provinsi, cakupan berbeda.'),
        banding('IRENA', irenaMw((b) => b.teknologi === 'total_ebt'), irenaTh, sIrena.url, 'Metode dan cakupan IRENA.')],
      seri: kap.map((x) => ({ t: x.tahun, v: bulat(x.total_ebt_mw, 0) })) });
  // total dan porsi 2025 keduanya HEESI (jumlah provinsi) supaya satu cakupan; 2024 menjadi riwayat
  const h = D.kapasitas_resmi, sH = { nama: h.sumber, url: h.url, tanggal_periksa: h.tanggal_ambil };
  const total25 = bulat(h.total.total, 0), ebt25 = jumlah(heesi.map((x) => x.nilai));
  tambah('kapasitas_pembangkit_total', 'kapasitas', T('Kapasitas pembangkit terpasang, semua jenis', 'Installed power capacity, all sources'),
    T('Jumlah 38 provinsi, PLN dan non-PLN, semua jenis pembangkit.', 'Sum of 38 provinces, PLN and non-PLN, all plant types.'),
    total25, 'MW', h.tahun, sH, 'resmi', {
      pembanding: [banding('Statistik Ketenagalistrikan ESDM', totalMw, thMw, statPln.url_kapasitas, 'Cakupan Statistik Ketenagalistrikan.'),
        banding('IRENA', irenaMw((b) => ['total_ebt', 'total_non_ebt'].includes(b.teknologi)), irenaTh, sIrena.url, 'Metode dan cakupan IRENA.')] });
  const pangsaIrena = akhir(D.kapasitas_tren.pangsa);
  tambah('pangsa_kapasitas_terbarukan', 'kapasitas', T('Porsi terbarukan dalam kapasitas pembangkit', 'Renewable share of installed capacity'),
    T('Kapasitas energi terbarukan dibagi kapasitas semua jenis, keduanya HEESI Kementerian ESDM.', 'Renewable capacity divided by total capacity, both from the Energy Ministry HEESI handbook.'),
    bulat(ebt25 / total25 * 100, 1), '%', h.tahun, sH, 'turunan', {
      pembanding: [banding('Statistik Ketenagalistrikan ESDM', bulat(kap24.total_ebt_mw / totalMw24 * 100, 1), kap24.tahun, stat.url, 'Riwayat; cakupan Statistik Ketenagalistrikan.'),
        banding('IRENA', pangsaIrena.nilai, pangsaIrena.tahun, sIrena.url, 'Metode dan cakupan IRENA.')] });
  for (const [id, kolom, tek, nama] of [['surya', 'surya_mw', 'surya', T('surya', 'solar')], ['hidro', 'hidro_mw', 'hidro', T('hidro', 'hydro')], ['panas_bumi', 'panas_bumi_mw', 'panas-bumi', T('panas bumi', 'geothermal')], ['bayu', 'bayu_mw', 'bayu', T('bayu', 'wind')], ['bioenergi', 'bioenergi_mw', 'bioenergi', T('bioenergi', 'bioenergy')]])
    tambah(`kapasitas_${id}`, 'kapasitas', T(`Kapasitas terpasang ${nama.id}`, `Installed ${nama.en} capacity`),
      T(`Kapasitas terpasang pembangkit ${nama.id} menurut Laporan Kinerja Ditjen EBTKE.`, `Installed ${nama.en} capacity per the Energy Ministry renewable directorate performance report.`),
      bulat(kapAkhir[kolom], 0), 'MW', kapAkhir.tahun, lakin, 'resmi', {
        pembanding: [banding('Statistik Ketenagalistrikan ESDM', bulat(kap24[kolom], 0), kap24.tahun, stat.url, 'Riwayat; cakupan Statistik Ketenagalistrikan.'), banding('IRENA', irenaMw((b) => b.taksonomi === tek), irenaTh, sIrena.url, 'Metode dan cakupan IRENA.')],
        seri: kap.map((x) => ({ t: x.tahun, v: bulat(x[kolom], 0) })) });

  const ken = tgt('ken-2030-ebt-primer');
  tambah('target_ken_2030', 'energi-primer', T('Target KEN 2030: bauran energi terbarukan', '2030 national energy policy target'),
    T('Rentang target porsi energi terbarukan dalam energi primer menurut PP 40/2025.', 'Target range for the renewable share of primary energy under PP 40/2025.'),
    ken.t.min, '%', 2030, ken.sumber, 'resmi', { nilai_maks: ken.t.maks });
  const rukn = target('rukn-2025-pembangkitan');
  tambah('target_rukn_2030', 'pembangkitan', T('Target RUKN 2030: listrik terbarukan', '2030 RUKN renewable electricity target'),
    T('Target porsi energi terbarukan dalam produksi listrik menurut RUKN.', 'Target renewable share of electricity generation in the national electricity plan (RUKN).'),
    rukn.seri['2030'], '%', 2030, sumberTg('rukn-2025'), 'resmi', { seri: Object.entries(rukn.seri).map(([t, v]) => ({ t: Number(t), v })) });
  const rb = tgt('ruptl-2034-bauran'), rk = tgt('ruptl-2034-kapasitas');
  tambah('target_ruptl_2034', 'pembangkitan', T('Target RUPTL 2034: listrik terbarukan', '2034 RUPTL renewable electricity target'),
    T('Target porsi energi terbarukan dalam produksi listrik menurut RUPTL PLN.', 'Target renewable share of electricity generation in the PLN supply plan (RUPTL).'), rb.t.min, '%', 2034, rb.sumber, 'resmi');
  tambah('tambahan_kapasitas_ruptl', 'kapasitas', T('Tambahan energi baru dan terbarukan RUPTL 2025 sampai 2034', 'RUPTL new and renewable capacity additions 2025 to 2034'),
    T('Rencana tambahan pembangkit energi baru dan terbarukan 2025 sampai 2034, termasuk nuklir 500 MW (energi terbarukan saja 42.069 MW); bukan kapasitas terpasang.', 'Planned new and renewable additions over 2025 to 2034, including 500 MW of nuclear (renewables alone 42,069 MW); not installed capacity.'), rk.t.min, 'MW', 2034, rk.sumber, 'resmi');

  tambah('proyek_terlacak', 'proyek', T('Proyek terlacak', 'Tracked projects'),
    T('Proyek pembangkit dan penyimpanan aktif di daftar terpadu METI; yang ditunda, dibatalkan, dan dugaan kembar tidak dihitung.', 'Active generation and storage projects in the merged METI list; delayed, cancelled and suspected duplicates excluded.'),
    barisAktif.length, 'proyek', th, sProyek, 'turunan');
  tambah('kapasitas_proyek', 'proyek', T('Kapasitas proyek terlacak', 'Capacity of tracked projects'),
    T('Jumlah kapasitas proyek energi terbarukan yang aktif, termasuk rencana; ditunda, dibatalkan, penyimpanan, dan nuklir tidak dihitung. Bukan kapasitas terpasang.', 'Total capacity of active renewable energy projects including planned ones; delayed, cancelled, storage and nuclear excluded. Not installed capacity.'),
    ag.mw, 'MW', th, sProyek, 'turunan');
  for (const [st, nama, def] of [
    ['beroperasi', T('Kapasitas proyek beroperasi', 'Operating project capacity'), T('Proyek energi terbarukan terlacak berstatus beroperasi.', 'Tracked renewable projects with operating status.')],
    ['konstruksi', T('Kapasitas proyek konstruksi', 'Project capacity under construction'), T('Proyek energi terbarukan terlacak berstatus konstruksi.', 'Tracked renewable projects under construction.')],
    ['rencana', T('Kapasitas proyek rencana', 'Planned project capacity'), T('Proyek energi terbarukan terlacak berstatus rencana; tahap izin, ditunda, dan status tidak diketahui tidak termasuk.', 'Tracked renewable projects with planned status; permitting, delayed and unknown status excluded.')]])
    tambah(`kapasitas_proyek_${st}`, 'proyek', nama, def, Math.round(ag.status[st]?.mw || 0), 'MW', th, sProyek, 'turunan', { jumlah_proyek: ag.status[st]?.n || 0, ...(st === 'konstruksi' ? { lewat_jadwal: barisAktif.filter((r) => terbarukan(r) && r.status === st && lewatCod(r, th)).length } : {}) });

  const re24 = akses.nasional.re_2024_persen, re26 = akses.nasional.re_2026;
  tambah('rasio_elektrifikasi', 'akses', T('Rasio elektrifikasi', 'Electrification ratio'),
    T('Porsi rumah tangga berlistrik menurut statistik tahunan ESDM.', 'Share of households with electricity per the annual Energy Ministry statistics.'), re24, '%', 2024, sAkses('gatrik-2024'), 'resmi', {
      pembanding: [banding('ESDM, data triwulan I 2026 (diberitakan media)', re26.re_persen, 2026, akses.sumber[re26.sumber_id].url, 'Definisi dan basis rumah tangga berbeda dari statistik tahunan.')] });
  tambah('desa_berlistrik', 'akses', T('Desa berlistrik', 'Villages with electricity'),
    T('Desa berlistrik PLN atau non-PLN dibagi jumlah desa.', 'Villages supplied by PLN or other providers divided by all villages.'), desa.persen_berlistrik, '%', desa.tahun,
    { nama: D.desa_listrik.sumber, url: D.desa_listrik.url, tanggal_periksa: D.desa_listrik.tanggal_ambil }, 'resmi', { seri: desa.tren.map((x) => ({ t: x.tahun, v: x.persen })) });
  tambah('emisi_listrik', 'emisi', T('Emisi pembangkitan listrik', 'Power sector emissions'),
    T('Emisi gas rumah kaca dari produksi listrik, setara CO2.', 'Greenhouse gas emissions from electricity generation, CO2 equivalent.'), bulat(eb.emisi_mtco2e, 1), 'juta ton CO2e', eb.tahun, sEmber, 'via-pihak-ketiga',
    { seri: emberTotal.map((x) => ({ t: x.tahun, v: bulat(x.emisi_mtco2e, 1) })) });
  const jp = D.kurasi.jetp;
  tambah('dana_jetp', 'investasi', T('Komitmen pendanaan JETP', 'JETP financing commitment'),
    T('Komitmen mitra internasional yang diumumkan, bukan dana yang sudah cair.', 'Announced commitment by international partners, not funds disbursed.'), jp.nilai, 'miliar USD', jp.tahun, jp.sumber, jp.tingkat_bukti);
  tambah('jumlah_organisasi', 'pelaku', T('Organisasi di direktori', 'Organisations in the directory'), T('Organisasi bersumber URL di direktori METI.', 'Sourced organisations in the METI directory.'),
    D.organisasi.baris.length, 'organisasi', Number(D.organisasi.dibangun_pada.slice(0, 4)), hitungan('Direktori METI', 'organisasi'), 'turunan');
  tambah('jumlah_orang', 'pelaku', T('Profesional dan tokoh di direktori', 'People in the directory'), T('Orang dengan jabatan publik bersumber; baris ganda sudah digabung.', 'People with sourced public roles; duplicates merged.'),
    D.orang.baris.length, 'orang', Number(D.orang.dibangun_pada.slice(0, 4)), hitungan('Direktori METI', 'orang'), 'turunan');
  tambah('regulasi_berlaku', 'pelaku', T('Regulasi berlaku tercatat', 'Regulations in force on record'), T('Aturan berstatus berlaku di daftar regulasi METI; bukan seluruh aturan Indonesia.', 'Rules marked in force in the METI regulation list; not every Indonesian rule.'),
    reg.filter((x) => x.status === 'berlaku').length, 'aturan', Number(D.regulasi.dibangun_pada.slice(0, 4)), hitungan('Daftar regulasi METI', 'regulasi'), 'turunan');
  return { lapis: 'publik', dibangun_pada: D.proyek_terpadu.dibangun_pada, jumlah: A.length, angka: A };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const d = bangun(muat());
  fs.writeFileSync(new URL('public/data/angka_kunci.json', AKAR), JSON.stringify(d) + '\n');
  console.log('angka_kunci:', d.jumlah, 'besaran');
}
