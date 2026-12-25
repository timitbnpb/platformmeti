// "Angka bicara": kalimat "7 dari 10 ..." per halaman, teknologi, provinsi, dan sektor, dihitung dari public/data.
// Halaman mengganti {p} dengan pecahan n/dari (public/inti/pecahan.js). Tidak ada angka yang diketik.
// Kosong bukan nol: baris tanpa nilai keluar dari penyebut dan jumlahnya ditulis di metode. Penyebut di bawah 5 tidak terbit.
// Pakai: node scripts/pipa/angka_bicara.mjs [--tanggal=2026-12-25]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { rasioBerhasil, MIN_SAMPEL } from '../../public/inti/pecahan.js';

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TERTUTUP = ['anggota', 'pengurus', 'admin', 'kontak-pribadi'];
export const MIN_PENYEBUT = 5;
const TEK = {
  surya: { hal: '/surya', id: 'surya', en: 'solar' },
  bayu: { hal: '/angin', id: 'angin', en: 'wind' },
  hidro: { hal: '/hidro', id: 'hidro', en: 'hydro' },
  'panas-bumi': { hal: '/panas-bumi', id: 'panas bumi', en: 'geothermal' },
  bioenergi: { hal: '/bioenergi', id: 'bioenergi', en: 'bioenergy' },
  'biomassa-sampah': { hal: '/sampah-energi', id: 'biomassa dan sampah', en: 'biomass and waste' },
  penyimpanan: { hal: '/baterai-ev', id: 'penyimpanan energi', en: 'energy storage' },
  nuklir: { hal: '/nuklir', id: 'nuklir', en: 'nuclear' },
};

const isi = (v) => v !== null && v !== undefined && v !== '' && !(Array.isArray(v) && !v.length);
/** [n, dari, dikeluarkan]: dari = baris yang nilai `ambil`-nya terisi. */
function hitung(baris, ambil, cocok) {
  const ada = baris.filter((b) => isi(ambil(b)));
  return [ada.filter((b) => cocok(ambil(b), b)).length, ada.length, baris.length - ada.length];
}
/** Jumlah MW (atau satuan lain) yang dibulatkan: n = bagian yang cocok. */
function bobot(baris, nilai, cocok) {
  const ada = baris.filter((b) => Number.isFinite(nilai(b)));
  return [Math.round(ada.filter(cocok).reduce((s, b) => s + nilai(b), 0)), Math.round(ada.reduce((s, b) => s + nilai(b), 0)), baris.length - ada.length];
}
const persen = (n, d) => Math.round((n / d) * 100);

const TEK_ZH = { 'biomass and waste': '生物质和垃圾', 'energy storage': '储能', solar: '太阳能', wind: '风能', hydro: '水电', geothermal: '地热', bioenergy: '生物能源', nuclear: '核能' };
/** Kalimat Inggris -> Mandarin. Kunci pola: provinsi <P>, teknologi <T>, angka #; di pola zh "#2" berarti angka kedua, "#" berikutnya berurutan. */
export function zhKan(en, pola, provinsi) {
  if (!en) return en;
  const rp = new RegExp(`\\b(?:${Object.keys(provinsi).sort((a, b) => b.length - a.length).join('|')})\\b`, 'g');
  const rt = new RegExp(`\\b(?:${Object.keys(TEK_ZH).join('|')})\\b`, 'gi');
  const hasil = [];
  for (const kal of en.split(/(?<=\.)\s+(?=[A-Z0-9])/)) {
    const P = [], T = [], N = [];
    const kunci = kal.replace(rp, (m) => (P.push(provinsi[m]), '<P>')).replace(rt, (m) => (T.push(TEK_ZH[m.toLowerCase()]), '<T>')).replace(/\d+(?:[.,]\d+)*/g, (m) => (N.push(m), '#'));
    if (!Object.hasOwn(pola, kunci)) return null;
    let i = 0, j = 0, n = 0;
    hasil.push(pola[kunci].replace(/<P>/g, () => P[i++]).replace(/<T>/g, () => T[j++] ?? T[0]).replace(/#/g, () => N[n++]));
  }
  return hasil.join('');
}

export function bangun(tanggal) {
  const baca = (f) => {
    const d = JSON.parse(fs.readFileSync(path.join(AKAR, 'public/data', f + '.json'), 'utf8'));
    return TERTUTUP.includes(d.lapis) ? {} : d;
  };
  const butir = [];
  /** t = {id,en} kalimat, arti, met. Butir dengan penyebut kecil, nol, atau seluruhnya tidak diterbitkan (remeh). */
  function B(id, halaman, jenis, asal, [n, dari, keluar = 0], kalimat, arti, met, opsi = {}) {
    if (!Number.isInteger(n) || !(dari >= MIN_PENYEBUT) || n <= 0 || n >= dari) return false;
    const buang = keluar > 0
      ? { id: ` ${keluar} baris tanpa nilai dikeluarkan dari penyebut.`, en: ` ${keluar} rows with no value are left out of the denominator.` }
      : { id: '', en: '' };
    butir.push({
      id, halaman: [].concat(halaman), tek: opsi.tek ?? null, prov: opsi.prov ?? null, n, dari,
      kalimat: { id: kalimat[0], en: kalimat[1] }, arti: { id: arti[0], en: arti[1] },
      metode: { id: met[0] + buang.id, en: met[1] + buang.en },
      asal: asal.map((a) => a + '.json'), jenis,
    });
    return true;
  }
  const DAFTAR = ['Penyebut: proyek yang tercatat di daftar gabungan platform; proyek kecil yang tidak pernah diumumkan tidak masuk, sehingga angkanya condong ke proyek besar. Baris yang diduga ganda tidak dihitung.',
    'Denominator: projects recorded in the platform\'s merged list; small projects never announced are missing, so the figure leans toward large projects. Suspected duplicate rows are not counted.'];
  const JELAS = ['Hanya proyek yang nasibnya jelas (beroperasi, ditunda, atau dibatalkan); rencana, izin, konstruksi, dan yang tidak diketahui tidak dihitung. Proyek kecil yang tidak tercatat tidak masuk, dan proyek yang gagal diam-diam cenderung tidak diberitakan sehingga rasio bisa terlalu baik.',
    'Only projects with a clear outcome (operating, postponed or cancelled); planned, permitting, under construction and unknown are not counted. Small unrecorded projects are missing, and projects that fail quietly tend not to be reported, so the ratio may look better than reality.'];
  const TEPAT = (apa) => [`Penyebut: ${apa[0]}.`, `Denominator: ${apa[1]}.`];

  // ---------- proyek ----------
  // Baris bertanda ragu (kemungkinan ganda) dikeluarkan, sama seperti ringkasan proyek_terpadu dan indeks.
  const semuaProyek = baca('proyek_terpadu').baris;
  const proyek = semuaProyek.filter((b) => !b.ragu);
  const idRagu = new Set(semuaProyek.filter((b) => b.ragu).map((b) => b.id));
  const tahun = +tanggal.slice(0, 4);
  const belum = (b) => ['rencana', 'izin', 'konstruksi', 'ditunda'].includes(b.status);
  const lewatCod = (baris) => hitung(baris.filter(belum), (b) => b.cod_terbaru ?? b.cod_rencana, (c) => c < tahun);
  const METCOD = ['Penyebut: proyek berstatus rencana, izin, konstruksi, atau ditunda yang punya tahun operasi (perkiraan terbaru bila ada, selain itu tahun rencana). Lewat target belum berarti gagal, dan sebagian status mungkin belum diperbarui.',
    'Denominator: planned, permitting, under-construction or postponed projects with an operation year (latest estimate if any, otherwise the planned year). Being past target does not mean failure, and some statuses may not be updated.'];
  const rasioNas = rasioBerhasil(proyek);

  B('proyek-operasi', ['/proyek', '/', '/teknologi'], 'proyek', ['proyek_terpadu'], hitung(proyek, (b) => b.status, (s) => s === 'beroperasi'),
    ['{p} proyek energi terbarukan dan pendukungnya yang tercatat sudah menghasilkan atau menyimpan listrik.', '{p} recorded renewable and supporting energy projects are already generating or storing power.'],
    ['Panjang daftar proyek tidak sama dengan kapasitas yang tersedia; baca status sebelum mengutip jumlahnya.', 'A long project list is not the same as available capacity; check status before quoting the count.'], DAFTAR);
  B('proyek-rasio', ['/proyek', '/investasi', '/'], 'proyek', ['proyek_terpadu'], [rasioNas.beroperasi, rasioNas.jelas],
    ['Di antara proyek yang nasibnya sudah jelas, {p} berakhir beroperasi; sisanya ditunda atau dibatalkan.', 'Among projects with a clear outcome, {p} ended up operating; the rest were postponed or cancelled.'],
    ['Penundaan dan pembatalan adalah risiko nyata yang perlu masuk hitungan jadwal dan pendanaan.', 'Delay and cancellation are real risks that belong in schedule and financing plans.'], JELAS);
  B('proyek-lewat-cod', ['/proyek', '/target'], 'proyek', ['proyek_terpadu'], lewatCod(proyek),
    ['{p} proyek yang belum beroperasi sudah melewati tahun target operasinya.', '{p} projects not yet operating are already past their target operation year.'],
    ['Tahun target di daftar proyek sebaiknya diperlakukan sebagai rencana, bukan jadwal pasti.', 'Target years in the project list are best treated as intentions, not firm schedules.'], METCOD);
  B('proyek-titik-kasar', ['/proyek', '/peta', '/cek-lokasi'], 'proyek', ['proyek_terpadu'], hitung(proyek, (b) => b.presisi, (p) => p !== 'titik_persis'),
    ['{p} titik proyek di peta hanya menunjukkan pusat kabupaten atau provinsi, bukan lokasi tapaknya.', '{p} project points on the map show only a district or province centre, not the actual site.'],
    ['Jangan memakai titik di peta untuk menilai jarak ke jaringan, hutan, atau permukiman tanpa memeriksa ketelitiannya.', 'Do not use map points to judge distance to the grid, forests or settlements without checking their precision.'],
    TEPAT(['semua proyek di daftar gabungan, tanpa baris yang diduga ganda', 'all projects in the merged list, excluding suspected duplicates']));
  B('proyek-tanpa-pemilik', ['/proyek', '/direktori'], 'proyek', ['proyek_terpadu'], [proyek.filter((b) => !b.pemilik).length, proyek.length],
    ['{p} proyek tercatat belum punya nama pemilik atau pengembang.', '{p} recorded projects have no owner or developer named.'],
    ['Tanpa nama pengembang, calon mitra dan pemberi dana sulit menelusuri siapa yang bertanggung jawab.', 'Without a developer name, partners and financiers cannot easily trace who is responsible.'],
    ['Penyebut: semua proyek tanpa baris yang diduga ganda. Kosong berarti belum tercatat di platform, bukan berarti tidak ada pemiliknya.', 'Denominator: all projects excluding suspected duplicates. Blank means not recorded by the platform, not that no owner exists.']);
  B('proyek-batal-mw', ['/proyek', '/investasi'], 'proyek', ['proyek_terpadu'], bobot(proyek, (b) => b.mw, (b) => ['ditunda', 'dibatalkan'].includes(b.status)),
    ['Dari seluruh kapasitas proyek yang tercatat, {p} bagian berada pada proyek yang ditunda atau dibatalkan.', 'Of all recorded project capacity, {p} sits in projects that are postponed or cancelled.'],
    ['Kapasitas di atas kertas bisa jauh lebih besar daripada yang sedang benar-benar dikejar.', 'Paper capacity can be well above what is actually being pursued.'],
    ['Penyebut: jumlah megawatt proyek yang kapasitasnya tercatat, dibulatkan. Beberapa proyek raksasa sangat memengaruhi angka ini.', 'Denominator: total megawatts of projects with recorded capacity, rounded. A few very large projects strongly affect this figure.']);

  const macet = baca('proyek_macet').baris.filter((b) => !idRagu.has(b.id));
  const METMACET = ['Skor macet berstatus hipotesis: menandai proyek yang datanya janggal, bukan menyatakan gagal. Hanya proyek rencana dan konstruksi yang datanya cukup untuk dinilai.',
    'The stall score is a hypothesis: it flags projects for review and does not declare failure. Only planned and under-construction projects with enough data are scored.'];
  B('macet-waspada', ['/proyek', '/risiko'], 'proyek', ['proyek_macet'], hitung(macet, (b) => b.kelas, (k) => k !== 'normal'),
    ['{p} proyek rencana dan konstruksi yang bisa dinilai menunjukkan tanda perlu ditinjau karena diduga tersendat.', '{p} scoreable planned or under-construction projects show signs that they may be stalling and need review.'],
    ['Daftar ini berguna sebagai antrean cek lapangan sebelum proyek diasumsikan jalan.', 'This list works as a field-check queue before assuming a project is moving.'], METMACET);
  B('macet-cod', ['/proyek'], 'proyek', ['proyek_macet'], hitung(macet, (b) => b.cod_target, (c) => Math.max(...[].concat(c)) < tahun),
    ['{p} proyek yang dipantau kemacetannya masih mencantumkan target operasi yang tahunnya sudah lewat.', '{p} projects on the stall watch still carry a target operation year that has already passed.'],
    ['Target yang tidak diperbarui membuat rencana pasokan terlihat lebih cepat daripada kenyataannya.', 'Targets that are not updated make supply plans look faster than they are.'], METMACET);

  const risiko = baca('risiko_proyek').baris.filter((b) => !idRagu.has(b.id));
  const tinggiR = (k) => k === 'tinggi' || k === 'sangat-tinggi';
  const METR = ['Skor risiko tapak berstatus hipotesis, dihitung dari kawasan hutan, gambut, wilayah adat, dan indeks bahaya pada titik yang sering hanya sekelas kabupaten.',
    'The site risk score is a hypothesis, built from forest zoning, peat, customary land and hazard indices at points that are often only district-level.'];
  B('risiko-tinggi', ['/risiko', '/proyek', '/cek-lokasi'], 'proyek', ['risiko_proyek'], hitung(risiko, (b) => b.kelas, tinggiR),
    ['Menurut skor sementara platform, {p} proyek yang bisa dinilai berada di tapak berisiko lingkungan atau sosial tinggi.', 'On the platform\'s provisional score, {p} scoreable projects sit on sites with high environmental or social risk.'],
    ['Tapak semacam ini perlu uji lapangan dan persetujuan warga lebih awal, sebelum jadwal dikunci.', 'Such sites need field checks and community consent early, before schedules are locked.'], METR);

  // ---------- per teknologi ----------
  const rasio = [];
  for (const [tek, t] of Object.entries(TEK)) {
    const p = proyek.filter((b) => b.tek === tek);
    const hal = [t.hal, '/teknologi'];
    const o = { tek };
    const op = hitung(p, (b) => b.status, (s) => s === 'beroperasi');
    B(`${tek}-operasi`, hal, 'sektor', ['proyek_terpadu'], op,
      [`{p} proyek ${t.id} yang tercatat sudah beroperasi.`, `{p} recorded ${t.en} projects are already operating.`],
      op[0] * proyek.length > proyek.filter((b) => b.status === 'beroperasi').length * op[1]
        ? [`Porsi yang sudah jalan lebih besar daripada gabungan semua teknologi, jadi ${t.id} punya lebih banyak contoh operasi untuk dipelajari.`, `The share already running is above the all-technology figure, so ${t.en} offers more operating examples to learn from.`]
        : [`Porsi yang sudah jalan lebih kecil daripada gabungan semua teknologi; sebagian besar ${t.id} masih harus dibuktikan di lapangan.`, `The share already running is below the all-technology figure; much of ${t.en} still has to be proven on the ground.`], DAFTAR, o);
    const r = rasioBerhasil(p);
    B(`${tek}-rasio`, [t.hal, '/proyek'], 'sektor', ['proyek_terpadu'], [r.beroperasi, r.jelas],
      [`Dari proyek ${t.id} yang nasibnya sudah jelas, {p} benar-benar beroperasi.`, `Of ${t.en} projects with a clear outcome, {p} actually reached operation.`],
      r.jelas < MIN_SAMPEL
        ? ['Sampelnya sangat kecil, sehingga satu proyek saja bisa mengubah gambaran.', 'The sample is very small, so a single project can change the picture.']
        : r.persen >= rasioNas.persen
          ? ['Angka ini setara atau lebih baik daripada gabungan semua teknologi, tetapi proyek yang masih berjalan belum ikut dihitung.', 'This matches or beats the all-technology figure, but projects still under way are not counted.']
          : ['Rasionya di bawah rasio gabungan semua teknologi, sehingga cadangan waktu dan biaya perlu lebih longgar.', 'Its ratio is below the all-technology ratio, so time and cost buffers should be more generous.'], JELAS, o);
    B(`${tek}-lewat-cod`, [t.hal], 'proyek', ['proyek_terpadu'], lewatCod(p),
      [`Untuk ${t.id}, {p} proyek yang belum jalan sudah lewat tahun target operasinya.`, `For ${t.en}, {p} unfinished projects are past their target operation year.`],
      ['Tanyakan jadwal terbaru ke pengembang sebelum memasukkan proyek ini ke rencana pasokan.', 'Ask developers for current schedules before counting these projects in supply plans.'], METCOD, o);
    B(`${tek}-risiko`, [t.hal, '/risiko'], 'proyek', ['risiko_proyek'], hitung(risiko.filter((b) => b.tek === tek), (b) => b.kelas, tinggiR),
      [`{p} tapak proyek ${t.id} yang bisa dinilai tergolong berisiko tinggi.`, `{p} scoreable ${t.en} project sites fall in the high-risk classes.`],
      ['Pilihan tapak perlu diperiksa sejak awal; skor ini penanda, bukan putusan layak atau tidak.', 'Site choice needs early checking; the score is a flag, not a verdict on feasibility.'], METR, o);
    B(`${tek}-mw-operasi`, [t.hal], 'sektor', ['proyek_terpadu'], bobot(p, (b) => b.mw, (b) => b.status === 'beroperasi'),
      [`Dari seluruh kapasitas proyek ${t.id} di daftar ini, {p} bagian sudah beroperasi.`, `Of all listed ${t.en} project capacity, {p} is already operating.`],
      ['Hitungan megawatt bisa berbeda jauh dari hitungan jumlah proyek karena ukuran proyek tidak seragam.', 'A megawatt count can differ widely from a project count because project sizes vary.'],
      ['Penyebut: jumlah megawatt proyek di daftar gabungan yang kapasitasnya tercatat, dibulatkan. Bukan kapasitas terpasang resmi nasional.', 'Denominator: megawatts of merged-list projects with recorded capacity, rounded. This is not the official national installed capacity.'], o);
    for (const [prov, pp] of [[null, p], ...[...new Set(p.map((b) => b.prov_kode).filter(Boolean))].sort().map((k) => [k, p.filter((b) => b.prov_kode === k)])]) {
      const x = rasioBerhasil(pp);
      if (x.jelas < MIN_PENYEBUT) continue;
      rasio.push({ tek, prov, beroperasi: x.beroperasi, dibatalkan: x.dibatalkan, ditunda: x.ditunda, berjalan: x.berjalan, 'tidak-diketahui': x['tidak-diketahui'], jelas: x.jelas, persen: Math.round(x.persen * 10) / 10, rentang: x.rentang.map((v) => Math.round(v * 10) / 10) });
    }
  }

  // ---------- per provinsi ----------
  const peluang = baca('peluang').baris;
  const desa = baca('desa_listrik').baris;
  const listrik = baca('kelistrikan').baris;
  const banding = baca('banding_provinsi').baris;
  const idm = baca('desa_energi').baris;
  const radar = baca('radar_kabupaten').baris;
  const ruptl = baca('ruptl').baris;
  const kin = baca('kinerja_pembangkit').wilayah;
  const lahan = Object.values(baca('klaim_lahan').kabupaten ?? {});
  const jum = (a, f) => a.reduce((s, x) => s + (f(x) ?? 0), 0);
  const nas = {
    op: persen(proyek.filter((b) => b.status === 'beroperasi').length, proyek.length),
    ebt: persen(jum(banding, (b) => b.sistem?.ebt_mw), jum(banding, (b) => b.sistem?.kapasitas_total_mw)),
    nonPln: (jum(desa, (d) => d.desa_non_pln) / jum(desa, (d) => d.jumlah_desa)) * 100,
    idm: persen(jum(idm, (d) => d.mandiri + d.maju), jum(idm, (d) => d.total_desa_lapor)),
    nonPlnRt: (jum(listrik, (d) => d.rumah_tangga_berlistrik_non_pln) / jum(listrik, (d) => d.rumah_tangga_berlistrik_jumlah)) * 100,
  };
  const skorUrut = radar.map((r) => r.skor).filter(Number.isFinite).sort((a, b) => a - b);
  const median = skorUrut[Math.floor(skorUrut.length / 2)];
  const banding2 = (p, acuan, id, en) => (p > acuan
    ? [`Di atas angka gabungan nasional (sekitar ${acuan} persen), ${id[0]}.`, `Above the national figure (about ${acuan} percent), ${en[0]}.`]
    : p < acuan
      ? [`Di bawah angka gabungan nasional (sekitar ${acuan} persen), ${id[1]}.`, `Below the national figure (about ${acuan} percent), ${en[1]}.`]
      : [`Setara dengan angka gabungan nasional (sekitar ${acuan} persen), jadi provinsi ini bisa dibaca sebagai gambaran rata-rata.`, `On par with the national figure (about ${acuan} percent), so this province reads as a typical case.`]);

  for (const { kode, nama } of peluang) {
    const o = { prov: kode };
    const hal = ['/wilayah', '/pemda'];
    const p = proyek.filter((b) => b.prov_kode === kode);
    const mulai = butir.length;
    const boleh = () => butir.length - mulai < 6;
    const op = hitung(p, (b) => b.status, (s) => s === 'beroperasi');
    B(`p${kode}-operasi`, [...hal, '/proyek'], 'daerah', ['proyek_terpadu'], op,
      [`Di ${nama}, {p} proyek energi yang tercatat sudah beroperasi.`, `In ${nama}, {p} recorded energy projects are operating.`],
      banding2(persen(op[0], op[1] || 1), nas.op, ['lebih banyak proyek di sini yang sudah bisa ditengok langsung', 'sebagian besar rencana di sini masih menunggu dibangun'], ['more projects here can already be visited', 'most plans here are still waiting to be built']), DAFTAR, o);
    const r = rasioBerhasil(p);
    B(`p${kode}-rasio`, [...hal, '/proyek'], 'daerah', ['proyek_terpadu'], [r.beroperasi, r.jelas],
      [`Dari proyek di ${nama} yang nasibnya sudah jelas, {p} sampai beroperasi.`, `Of projects in ${nama} with a clear outcome, {p} made it to operation.`],
      r.dibatalkan ? [`Ada ${r.dibatalkan} proyek batal dan ${r.ditunda} tertunda; riwayatnya layak dibaca sebelum menawarkan proyek serupa.`, `There are ${r.dibatalkan} cancelled and ${r.ditunda} postponed projects; their history is worth reading before proposing similar ones.`]
        : ['Belum ada pembatalan tercatat, tetapi penundaan tetap perlu ditanyakan penyebabnya.', 'No cancellations are recorded, but the reasons for delays still need asking.'], JELAS, o);
    const s = banding.find((b) => b.kode === kode)?.sistem;
    if (s && boleh()) {
      const e = [Math.round(s.ebt_mw), Math.round(s.kapasitas_total_mw)];
      B(`p${kode}-bauran`, [...hal, '/sistem'], 'daerah', ['banding_provinsi'], e,
        [`Dari kapasitas pembangkit di ${nama}, {p} bagian memakai energi terbarukan.`, `Of generating capacity in ${nama}, {p} uses renewable energy.`],
        banding2(persen(e[0], e[1]), nas.ebt, ['modal awal transisi di provinsi ini relatif kuat', 'ruang penggantian pembangkit fosil masih lebar'], ['this province starts the transition from a stronger base', 'there is still wide room to replace fossil plants']),
        ['Penyebut: kapasitas terpasang semua jenis menurut Statistik Ketenagalistrikan, dibulatkan ke megawatt. Kapasitas bukan produksi listrik.', 'Denominator: installed capacity of all types from the official electricity statistics, rounded to megawatts. Capacity is not the same as generation.'], o);
    }
    const d = desa.find((x) => x.kode === kode);
    if (d && boleh()) B(`p${kode}-desa-non-pln`, [...hal, '/akses-energi'], 'desa', ['desa_listrik'], [d.desa_non_pln, d.jumlah_desa],
      [`Di ${nama}, {p} desa mendapat listrik dari sumber selain PLN.`, `In ${nama}, {p} villages get electricity from a source other than PLN.`],
      (d.desa_non_pln / d.jumlah_desa) * 100 > nas.nonPln
        ? ['Porsi ini lebih tinggi daripada angka nasional, sehingga keandalan pembangkit setempat dan pengelolanya perlu dipantau.', 'This share is higher than the national one, so local generators and their operators need watching.']
        : ['Porsi ini kecil dibanding angka nasional, tetapi desa tersebut tetap bergantung pada pengelola setempat.', 'This share is small compared with the national one, yet these villages still depend on local operators.'],
      TEPAT([`seluruh desa di provinsi ini menurut data ${d.tahun}`, `all villages in the province per ${d.tahun} data`]), o);
    if (d && boleh()) B(`p${kode}-desa-gelap`, [...hal, '/akses-energi'], 'desa', ['desa_listrik'], [d.belum_berlistrik, d.jumlah_desa],
      [`Masih ada desa gelap di ${nama}: {p} desa belum berlistrik.`, `Some villages in ${nama} are still dark: {p} villages have no electricity.`],
      ['Sasaran desa belum berlistrik jelas jumlahnya, sehingga bisa dijadikan program yang terukur.', 'The number of unelectrified villages is clear, so it can anchor a measurable programme.'],
      TEPAT([`seluruh desa di provinsi ini menurut data ${d.tahun}`, `all villages in the province per ${d.tahun} data`]), o);
    const i = idm.find((x) => x.kode === kode);
    if (i && boleh()) B(`p${kode}-desa-maju`, [...hal, '/desa-energi'], 'desa', ['desa_energi'], [i.mandiri + i.maju, i.total_desa_lapor],
      [`{p} desa di ${nama} berstatus maju atau mandiri dalam Indeks Desa.`, `{p} villages in ${nama} are rated advanced or self-reliant in the Village Index.`],
      banding2(persen(i.mandiri + i.maju, i.total_desa_lapor), nas.idm, ['lebih banyak desa yang punya dasar kelembagaan untuk mengelola pembangkit sendiri', 'pendampingan pengelola perlu disiapkan bersama pembangkit desa'], ['more villages have an institutional base to run their own generators', 'operator coaching should come with any village generator']),
      ['Penyebut: desa yang melapor di Indeks Desa 2024. Status desa mengukur pembangunan secara umum, bukan kemampuan energi.', 'Denominator: villages reporting to the 2024 Village Index. The status measures general development, not energy capability.'], o);
    const k = listrik.find((x) => x.kode === kode);
    if (k && boleh()) B(`p${kode}-rt-non-pln`, [...hal, '/akses-energi'], 'daerah', ['kelistrikan'], [k.rumah_tangga_berlistrik_non_pln, k.rumah_tangga_berlistrik_jumlah],
      [`Di ${nama}, {p} rumah tangga berlistrik memakai pasokan di luar PLN.`, `In ${nama}, {p} electrified households use non-PLN supply.`],
      (k.rumah_tangga_berlistrik_non_pln / k.rumah_tangga_berlistrik_jumlah) * 100 > nas.nonPlnRt
        ? ['Ketergantungan pada pasokan non PLN di sini melebihi rata-rata, jadi mutu dan jam nyala layak dicek.', 'Reliance on non-PLN supply here is above average, so quality and hours of supply deserve checking.']
        : ['Kelompok kecil ini mudah terlewat dalam angka rasio elektrifikasi.', 'This small group is easy to miss inside the electrification ratio.'],
      TEPAT([`rumah tangga berlistrik menurut Statistik Ketenagalistrikan ${k.tahun}`, `electrified households per ${k.tahun} electricity statistics`]), o);
    if (boleh()) B(`p${kode}-ruptl-ipp`, [...hal, '/jaringan'], 'daerah', ['ruptl'], hitung(ruptl.filter((x) => x.provinsi === nama), (x) => x.pengembang_status, (v) => v === 'IPP'),
      [`Dalam RUPTL untuk ${nama}, {p} rencana pembangkit dan penyimpanan terbarukan disiapkan untuk pengembang swasta.`, `In the RUPTL for ${nama}, {p} renewable generation and storage plans are set aside for private developers.`],
      ['Ini daftar awal peluang bagi swasta, tetapi pengadaannya tetap ditentukan PLN.', 'This is a starting list of private opportunities, though procurement is still decided by PLN.'],
      ['Penyebut: baris rencana RUPTL 2025-2034 di provinsi ini yang status pengembangnya tercantum.', 'Denominator: RUPTL 2025-2034 entries in this province with a stated developer status.'], o);
    const w = kin.find((x) => x.kode === kode)?.tek;
    if (w && boleh()) B(`p${kode}-diesel`, [...hal, '/kinerja'], 'daerah', ['kinerja_pembangkit'], [Math.round(w.pltd.kap_mw), Math.round(Object.values(w).reduce((t, x) => t + (x.kap_mw ?? 0), 0))],
      [`Dari kapasitas pembangkit di ${nama}, {p} bagian berupa mesin diesel.`, `Of generating capacity in ${nama}, {p} is diesel engines.`],
      ['Semakin besar porsi diesel, semakin besar paparan biaya listrik daerah terhadap harga bahan bakar.', 'The larger the diesel share, the more local power cost is exposed to fuel prices.'],
      ['Penyebut: kapasitas semua jenis pembangkit di provinsi menurut Statistik Ketenagalistrikan, dibulatkan ke megawatt.', 'Denominator: capacity of all plant types in the province per the electricity statistics, rounded to megawatts.'], o);
    if (boleh()) B(`p${kode}-lahan`, [...hal, '/cek-lokasi'], 'daerah', ['klaim_lahan'], hitung(lahan.filter((x) => x.prov === kode), (x) => x.tumpang, (v) => Object.values(v).some((ha) => ha > 0)),
      [`Di ${nama}, {p} kabupaten dan kota punya lahan yang klaimnya tampak bertumpuk di peta.`, `In ${nama}, {p} regencies and cities have land where claims appear to overlap on maps.`],
      ['Pilih tapak pembangkit dengan memeriksa lapisan izin satu per satu sebelum membebaskan lahan.', 'Pick plant sites by checking each permit layer before acquiring land.'],
      ['Penyebut: kabupaten dan kota di data klaim lahan. Peta konsesi dan kawasan berbeda tahun dan skala, jadi tumpang tindih bersifat indikatif.', 'Denominator: regencies and cities in the land claim data. Concession and zoning maps differ in year and scale, so overlaps are indicative.'], o);
    if (boleh()) B(`p${kode}-radar`, [...hal, '/radar'], 'daerah', ['radar_kabupaten'], hitung(radar.filter((x) => x.prov === kode), (x) => x.skor, (v) => v > median),
      [`{p} kabupaten dan kota di ${nama} punya skor peluang di atas nilai tengah nasional.`, `{p} regencies and cities in ${nama} score above the national median for opportunity.`],
      ['Skor ini berguna untuk memilih daerah yang disurvei dulu, bukan sebagai bukti kelayakan.', 'The score helps pick which areas to survey first; it does not prove feasibility.'],
      ['Penyebut: kabupaten dan kota yang skornya bisa dihitung. Skor radar berstatus hipotesis dan sebagian komponennya hanya tersedia per provinsi.', 'Denominator: regencies and cities with a computable score. The radar score is a hypothesis and some components exist only at province level.'], o);
    for (const [t, idn, en, arti] of [
      ['gas', 'gas', 'gas', ['Pasokan listrik di sini ikut bergantung pada ketersediaan dan harga gas.', 'Power supply here also depends on gas availability and price.']],
      ['surya', 'tenaga surya', 'solar', ['Porsi surya ini belum memuat seluruh atap dan sistem mandiri yang tidak masuk statistik.', 'This solar share does not include every rooftop and stand-alone system missing from statistics.']],
    ]) {
      if (w && boleh()) B(`p${kode}-kap-${t}`, [...hal, '/kinerja'], 'daerah', ['kinerja_pembangkit'], [Math.round(w[t].kap_mw), Math.round(Object.values(w).reduce((a, x) => a + (x.kap_mw ?? 0), 0))],
        [`Dari kapasitas pembangkit di ${nama}, {p} bagian memakai ${idn}.`, `Of generating capacity in ${nama}, {p} uses ${en}.`], arti,
        ['Penyebut: kapasitas semua jenis pembangkit di provinsi menurut Statistik Ketenagalistrikan, dibulatkan ke megawatt.', 'Denominator: capacity of all plant types in the province per the electricity statistics, rounded to megawatts.'], o);
    }
    // cadangan untuk provinsi yang butir di atasnya kosong (misalnya semua desa sudah berlistrik PLN)
    if (boleh()) B(`p${kode}-titik`, [...hal, '/peta'], 'daerah', ['proyek_terpadu'], hitung(p, (b) => b.presisi, (v) => v !== 'titik_persis'),
      [`Di ${nama}, {p} titik proyek di peta hanya menunjukkan pusat wilayah, bukan tapaknya.`, `In ${nama}, {p} project points on the map show only an area centre, not the site.`],
      ['Survei lokasi masih diperlukan sebelum menilai jarak ke jaringan atau permukiman.', 'A site survey is still needed before judging distance to the grid or settlements.'], DAFTAR, o);
    if (boleh()) B(`p${kode}-pemilik`, [...hal, '/direktori'], 'daerah', ['proyek_terpadu'], [p.filter((b) => !b.pemilik).length, p.length],
      [`Di ${nama}, {p} proyek tercatat belum punya nama pengembang.`, `In ${nama}, {p} recorded projects have no developer named.`],
      ['Dinas daerah bisa membantu melengkapi siapa penanggung jawab tiap proyek.', 'Regional agencies can help fill in who is responsible for each project.'], DAFTAR, o);
  }

  // ---------- akses, desa, sistem, wilayah ----------
  B('desa-gelap-nasional', ['/akses-energi', '/'], 'desa', ['desa_listrik'], [desa.filter((d) => d.belum_berlistrik > 0).length, desa.length],
    ['{p} provinsi masih punya desa yang belum berlistrik.', '{p} provinces still have villages without electricity.'],
    ['Rasio nasional yang tinggi tidak berarti pekerjaan akses sudah selesai di semua tempat.', 'A high national ratio does not mean the access job is finished everywhere.'],
    TEPAT(['provinsi dalam data desa berlistrik', 'provinces in the village electrification data']));
  B('desa-non-pln-nasional', ['/akses-energi', '/desa-energi'], 'desa', ['desa_listrik'], [jum(desa, (d) => d.desa_non_pln), jum(desa, (d) => d.jumlah_desa)],
    ['{p} desa di Indonesia dilistriki bukan oleh PLN.', '{p} villages in Indonesia are powered by someone other than PLN.'],
    ['Desa-desa ini adalah tempat pertama untuk memeriksa apakah pembangkit setempat masih menyala.', 'These villages are the first place to check whether local generators still run.'],
    TEPAT(['semua desa di data provinsi', 'all villages in the provincial data']));
  const spklu = baca('akses_energi').provinsi;
  B('akses-desa-belum', ['/akses-energi'], 'desa', ['akses_energi'], hitung(spklu, (x) => x.desa_non_pln, (v) => v === 0),
    ['{p} provinsi tidak lagi punya desa di luar layanan PLN.', '{p} provinces have no villages left outside PLN service.'],
    ['Sisa pekerjaan akses terpusat di provinsi lain, sehingga anggaran bisa diarahkan ke sana.', 'The remaining access work is concentrated in other provinces, so budgets can be steered there.'],
    TEPAT(['provinsi dalam data akses energi', 'provinces in the energy access data']));

  const dem = baca('desa_energi_mandiri').baris;
  const METDEM = ['Kumpulan kasus dari pemberitaan, bukan sampel acak: pembangkit desa yang bermasalah lebih mungkin diberitakan. Jangan dibaca sebagai tingkat kegagalan nasional.',
    'A collection of cases from news reports, not a random sample: troubled village generators are more likely to be reported. Do not read it as a national failure rate.'];
  B('dem-berhenti', ['/desa-energi', '/'], 'desa', ['desa_energi_mandiri'], hitung(dem, (b) => b.status, (s) => s !== 'hidup'),
    ['Dari pembangkit desa yang kisahnya terkumpul di sini, {p} sudah rusak atau mati.', 'Of the village generators whose stories are collected here, {p} are broken or dead.'],
    ['Biaya perawatan dan pengelola setempat perlu direncanakan sejak awal, bukan sesudah alat diserahkan.', 'Upkeep costs and a local operator need planning from the start, not after handover.'], METDEM);
  B('dem-plts', ['/desa-energi', '/surya'], 'desa', ['desa_energi_mandiri'], hitung(dem, (b) => b.jenis, (j) => j === 'plts-komunal'),
    ['{p} kasus pembangkit desa yang tercatat adalah PLTS komunal.', '{p} recorded village generator cases are communal solar plants.'],
    ['Baterai dan inverter PLTS komunal layak masuk daftar suku cadang yang disiapkan sejak pengadaan.', 'Batteries and inverters for communal solar belong on the spare-parts list from procurement onward.'], METDEM);
  B('dem-sebab', ['/desa-energi', '/metode'], 'desa', ['desa_energi_mandiri'], [dem.filter((b) => (b.penyebab ?? []).some((x) => x !== 'tak_diketahui')).length, dem.length],
    ['Untuk {p} kasus pembangkit desa, penyebab gangguannya sempat tercatat.', 'For {p} village generator cases, a cause of the trouble was recorded.'],
    ['Catatan penyebab memungkinkan perbaikan rancangan; kasus tanpa catatan tidak bisa dipelajari.', 'Recorded causes allow design fixes; cases without them teach little.'], METDEM);

  const metWil = (apa) => TEPAT([`${apa[0]}`, `${apa[1]}`]);
  B('prov-bauran-rendah', ['/wilayah', '/banding', '/peta'], 'daerah', ['banding_provinsi'], hitung(banding, (b) => b.sistem?.pangsa_ebt_persen, (v) => v < 15),
    ['Di {p} provinsi, energi terbarukan masih di bawah 15 persen dari kapasitas pembangkit.', 'In {p} provinces, renewables are still below 15 percent of generating capacity.'],
    ['Rata-rata nasional menutupi provinsi yang pembangkitnya hampir seluruhnya fosil.', 'The national average hides provinces whose plants are almost entirely fossil.'],
    metWil(['provinsi dengan data kapasitas', 'provinces with capacity data']));
  B('prov-bpp-mahal', ['/banding', '/wilayah', '/kinerja'], 'daerah', ['banding_provinsi'], hitung(banding, (b) => b.tarif?.selisih_persen_vs_nasional, (v) => v > 0),
    ['{p} provinsi punya biaya pokok pembangkitan di atas rata-rata nasional.', '{p} provinces have generation costs above the national average.'],
    ['Di provinsi berbiaya tinggi, pembangkit terbarukan lebih mudah bersaing dengan pasokan yang ada.', 'In high-cost provinces, renewables compete more easily with existing supply.'],
    ['Penyebut: provinsi yang biaya pokoknya tercatat di Kepmen ESDM; tahun datanya 2020.', 'Denominator: provinces with a cost figure in the ministerial decree; the data year is 2020.']);
  const izin = baca('perizinan_provinsi').baris;
  B('izin-rued', ['/perizinan', '/pemda', '/banding'], 'aturan', ['perizinan_provinsi'], hitung(izin, (b) => b.komponen?.rued?.skor, (v) => v >= 100),
    ['{p} provinsi yang dinilai sudah punya Perda energi daerah dengan target angka.', '{p} scored provinces already have a regional energy bylaw with a numeric target.'],
    ['Target tertulis memberi dasar bagi dinas untuk menganggarkan dan menagih capaian.', 'A written target gives agencies a basis to budget and to be held to account.'],
    ['Penyebut: provinsi dengan komponen RUED yang bisa dinilai. Indeks perizinan berstatus hipotesis.', 'Denominator: provinces where the regional plan component could be scored. The permitting index is a hypothesis.']);
  B('izin-tanpa-skor', ['/perizinan', '/indeks'], 'aturan', ['perizinan_provinsi'], [izin.filter((b) => b.skor === null || b.skor === undefined).length, izin.length],
    ['Untuk {p} provinsi, data belum cukup untuk memberi skor kemudahan perizinan.', 'For {p} provinces there is not yet enough data to score permitting ease.'],
    ['Provinsi tanpa skor bukan berarti buruk; artinya keterbukaan datanya perlu dikejar.', 'A missing score does not mean a province is poor; it means its data needs chasing.'],
    metWil(['semua provinsi', 'all provinces']));
  B('izin-perda', ['/perizinan', '/regulasi'], 'aturan', ['perizinan_provinsi'], hitung(izin, (b) => b.komponen?.perda?.nilai?.n, (v) => v > 0),
    ['{p} provinsi tercatat punya Perda energi lain di luar rencana umumnya.', '{p} provinces have a recorded energy bylaw beyond their general energy plan.'],
    ['Aturan turunan menentukan apakah target daerah punya alat pelaksanaan.', 'Follow-on rules decide whether regional targets have tools to act on.'],
    ['Penyebut: provinsi dengan data Perda. Perda yang belum masuk basis data platform tidak terhitung.', 'Denominator: provinces with bylaw data. Bylaws not yet in the platform database are not counted.']);

  const rk = radar.filter((r2) => isi(r2.skor));
  B('radar-provinsi-saja', ['/radar', '/kawasan'], 'daerah', ['radar_kabupaten'], hitung(radar, (b) => b.dasar, (v) => v === 'provinsi'),
    ['{p} kabupaten dan kota di radar peluang dinilai hanya dari data tingkat provinsi.', '{p} regencies and cities on the radar are scored from province-level data only.'],
    ['Dua kabupaten bertetangga bisa berskor mirip karena datanya sama, bukan karena peluangnya sama.', 'Neighbouring regencies may score alike because they share data, not because their prospects match.'],
    TEPAT(['seluruh kabupaten dan kota di radar', 'all regencies and cities on the radar']));
  B('radar-tinggi', ['/radar', '/peta'], 'daerah', ['radar_kabupaten'], hitung(rk, (b) => b.skor, (v) => v >= 60),
    ['Hanya {p} kabupaten dan kota yang skor peluangnya mencapai 60 dari 100.', 'Only {p} regencies and cities reach an opportunity score of 60 out of 100.'],
    ['Daerah berskor tinggi sedikit, sehingga urutan prioritas survei bisa dibuat pendek.', 'High scorers are few, so a survey priority list can be kept short.'],
    ['Penyebut: kabupaten dan kota yang skornya bisa dihitung. Skor berstatus hipotesis.', 'Denominator: regencies and cities with a computable score. The score is a hypothesis.']);
  B('radar-kosong', ['/radar', '/metode'], 'daerah', ['radar_kabupaten'], [radar.length - rk.length, radar.length],
    ['{p} kabupaten dan kota belum bisa diberi skor peluang karena komponen datanya kurang.', '{p} regencies and cities cannot yet be given an opportunity score for lack of data.'],
    ['Wilayah tanpa skor jangan dianggap tidak berpeluang.', 'Unscored areas should not be read as having no potential.'],
    TEPAT(['seluruh kabupaten dan kota di radar', 'all regencies and cities on the radar']));

  const sis = baca('transisi').sistem;
  B('sistem-rm', ['/sistem', '/keandalan'], 'sektor', ['transisi'], hitung(sis, (b) => b.reserve_margin_persen?.[0], (v) => v > 35),
    ['{p} sistem kelistrikan punya cadangan daya di atas 35 persen.', '{p} power systems hold a reserve margin above 35 percent.'],
    ['Cadangan besar memberi ruang mengurangi pembangkit fosil, tetapi juga bisa menahan masuknya pembangkit baru.', 'A large reserve leaves room to cut fossil plants, but it can also hold back new capacity.'],
    ['Penyebut: sistem dalam neraca daya RUPTL 2025-2034; tahun awal neraca.', 'Denominator: systems in the RUPTL 2025-2034 power balance, first balance year.']);
  B('sistem-ebt', ['/sistem', '/transisi-pltu'], 'sektor', ['transisi'], hitung(sis, (b) => b.bauran_ebt_persen?.[0], (v) => v < 23),
    ['Di {p} sistem kelistrikan, bauran energi terbarukan dalam neraca awal RUPTL masih di bawah 23 persen.', 'In {p} power systems, the renewable share in the first RUPTL balance is still below 23 percent.'],
    ['Sistem-sistem ini memerlukan tambahan pembangkit terbarukan atau sambungan antarwilayah.', 'These systems need added renewable capacity or links to other regions.'],
    ['Penyebut: sistem dengan angka bauran di neraca RUPTL. Ambang 23 persen mengikuti target bauran lama.', 'Denominator: systems with a mix figure in the RUPTL balance. The 23 percent line follows the earlier mix target.']);
  const kon = baca('sistem_pln').interkoneksi;
  B('sambung-kajian', ['/jaringan', '/sistem'], 'sektor', ['sistem_pln'], hitung(kon, (b) => b.status, (s) => s === 'kajian' || s === 'kajian-lanjut'),
    ['{p} rencana sambungan listrik antarwilayah masih di tahap kajian.', '{p} planned links between regions are still at the study stage.'],
    ['Manfaat jaringan antarpulau belum bisa dihitung sebagai pasokan sampai kajiannya berujung konstruksi.', 'Inter-island benefits cannot count as supply until studies turn into construction.'],
    TEPAT(['daftar sambungan antarsistem yang tercatat', 'the recorded list of system interconnections']));
  const jar = baca('jaringan_modul').antar_pulau;
  B('antarpulau-kapasitas', ['/jaringan'], 'sektor', ['jaringan_modul'], [jar.filter((b) => !isi(b.kapasitas_mw)).length, jar.length],
    ['{p} rencana kabel antarpulau dan super grid belum punya angka kapasitas yang tercatat.', '{p} inter-island and super grid plans have no recorded capacity figure.'],
    ['Tanpa angka kapasitas, perannya dalam menyalurkan listrik terbarukan belum bisa dinilai.', 'Without a capacity figure, their role in moving renewable power cannot be judged.'],
    TEPAT(['daftar rencana antarpulau dan super grid', 'the list of inter-island and super grid plans']));
  B('antarpulau-operasi', ['/jaringan', '/peta'], 'sektor', ['jaringan_modul'], hitung(jar, (b) => b.status, (s) => s === 'beroperasi' || s === 'konstruksi'),
    ['Baru {p} rencana sambungan antarpulau yang sudah beroperasi atau sedang dibangun.', 'Only {p} inter-island link plans are operating or under construction.'],
    ['Potensi terbarukan di satu pulau sebagian besar belum bisa dikirim ke pulau lain.', 'Most renewable potential on one island cannot yet be sent to another.'],
    TEPAT(['daftar rencana antarpulau dan super grid', 'the list of inter-island and super grid plans']));
  const keand = baca('keandalan');
  B('keandalan-simpan', ['/keandalan', '/baterai-ev'], 'sektor', ['keandalan'], hitung(keand.sistem, (b) => b.penyimpanan_ruptl_mw, (v) => v > 0),
    ['{p} sistem kelistrikan sudah memuat penyimpanan energi dalam rencana RUPTL.', '{p} power systems already include energy storage in the RUPTL plan.'],
    ['Sistem tanpa penyimpanan akan lebih sulit menampung surya dan angin dalam porsi besar.', 'Systems without storage will find it harder to absorb large shares of solar and wind.'],
    TEPAT(['sistem dalam neraca keandalan', 'systems in the reliability balance']));
  B('keandalan-saidi', ['/keandalan', '/kinerja'], 'sektor', ['keandalan'], hitung(keand.tren_nasional, (b) => b.saidi_jam, (v) => v > 10),
    ['Dalam {p} tahun data, rata-rata lama listrik padam per pelanggan melebihi 10 jam.', 'In {p} years of data, average outage time per customer exceeded 10 hours.'],
    ['Keandalan naik turun antartahun, sehingga satu tahun yang baik belum menjadi tren.', 'Reliability swings from year to year, so one good year is not yet a trend.'],
    ['Penyebut: tahun dengan angka SAIDI nasional, gabungan RUPTL dan statistik; definisi antar sumber bisa berbeda.', 'Denominator: years with a national SAIDI figure from the RUPTL and statistics; definitions may differ between sources.']);
  const fk = (t) => kin.filter((w) => w.tek[t]?.kap_mw > 0).map((w) => w.tek[t]);
  const fkTercatat = (b) => (b.prod_gwh > 0 ? b.fk : null); // produksi 0 = belum tercatat
  B('kinerja-pltd', ['/kinerja', '/wilayah'], 'sektor', ['kinerja_pembangkit'], hitung(fk('pltd'), fkTercatat, (v) => v < 20),
    ['Di {p} provinsi yang punya PLTD, mesin diesel dipakai kurang dari seperlima kemampuannya.', 'In {p} provinces with diesel plants, the engines run below one fifth of their capability.'],
    ['Diesel yang jarang jalan tetap butuh perawatan; ini tempat hibrida surya dan baterai layak dikaji.', 'Idle diesel still needs upkeep; these are places to study solar and battery hybrids.'],
    ['Penyebut: provinsi dengan kapasitas PLTD yang produksinya tercatat di statistik resmi.', 'Denominator: provinces with diesel capacity and recorded output in official statistics.']);
  B('kinerja-surya', ['/kinerja', '/surya'], 'sektor', ['kinerja_pembangkit'], hitung(fk('surya'), fkTercatat, (v) => v < 10),
    ['Di {p} provinsi yang punya PLTS, faktor kapasitas tercatat di bawah 10 persen.', 'In {p} provinces with solar plants, the recorded capacity factor is below 10 percent.'],
    ['Angka serendah ini perlu diperiksa: bisa karena pembangkit terganggu atau pencatatan produksi yang tidak lengkap.', 'Figures this low need checking: plants may be faulty or output may be incompletely recorded.'],
    ['Penyebut: provinsi dengan kapasitas dan produksi surya tercatat. Produksi PLTS atap dan komunal sering tidak masuk statistik.', 'Denominator: provinces with recorded solar capacity and output. Rooftop and communal output is often missing from statistics.']);
  const dd = baca('dedieselisasi').baris;
  B('diesel-pangsa', ['/kinerja', '/akses-energi', '/transisi-pltu'], 'sektor', ['dedieselisasi'], hitung(dd, (b) => b.pangsa_pltd, (v) => v > 10),
    ['Di {p} provinsi, diesel menyumbang lebih dari sepersepuluh produksi listrik.', 'In {p} provinces, diesel supplies more than a tenth of electricity output.'],
    ['Provinsi ini paling terpapar harga solar dan paling layak didahulukan untuk dedieselisasi.', 'These provinces are most exposed to fuel prices and deserve priority for diesel replacement.'],
    ['Penyebut: provinsi dengan data produksi PLTD dan total dari Statistik Ketenagalistrikan.', 'Denominator: provinces with diesel and total output data from electricity statistics.']);

  const air = baca('air_energi');
  const METAIR = ['Skor risiko air berstatus hipotesis, gabungan indikator El Nino, hujan, tanah, dan tampungan; lokasi sebagian pembangkit hanya sekelas kabupaten.',
    'The water risk score is a hypothesis combining El Nino, rainfall, soil and storage indicators; some plant locations are only district-level.'];
  B('air-pembangkit', ['/air-energi', '/hidro'], 'proyek', ['air_energi'], hitung(air.pembangkit, (b) => b.kelas, tinggiR),
    ['Menurut skor sementara platform, {p} pembangkit air menghadapi risiko pasokan air tinggi.', 'On the platform\'s provisional score, {p} hydro plants face high water supply risk.'],
    ['Produksi PLTA bisa turun pada tahun kering, jadi rencana pasokan perlu sumber cadangan.', 'Hydro output can fall in dry years, so supply plans need a backup source.'], METAIR, { tek: 'hidro' });
  B('air-das', ['/air-energi', '/risiko'], 'daerah', ['air_energi'], hitung(air.das, (b) => b.kelas, tinggiR),
    ['Skor sementara platform menempatkan {p} daerah aliran sungai penopang pembangkit di kelas risiko air tinggi.', 'The platform\'s provisional score puts {p} power-feeding river basins in the high water risk classes.'],
    ['Daerah aliran sungai di kelas ini layak didahulukan dalam pemantauan hulu.', 'River basins in these classes deserve priority in upstream monitoring.'], METAIR, { tek: 'hidro' });
  B('air-mikro', ['/air-energi', '/hidro'], 'proyek', ['air_energi'], hitung(air.pembangkit, (b) => b.jenis, (j) => j === 'PLTM'),
    ['{p} pembangkit air yang terpantau berukuran minihidro.', '{p} monitored hydro plants are mini-hydro sized.'],
    ['Pembangkit kecil tanpa waduk lebih cepat merasakan perubahan debit sungai.', 'Small plants without reservoirs feel changes in river flow sooner.'],
    TEPAT(['pembangkit air di modul air dan energi', 'hydro plants in the water and energy module']), { tek: 'hidro' });

  // ---------- teknologi: data khusus ----------
  const atap = baca('rantai_plts').pabrikan;
  B('surya-pabrik-lokal', ['/surya', '/industri', '/rantai-global'], 'pelaku', ['rantai_plts'], hitung(atap, (b) => b.pasar, (v) => v === 'ekspor'),
    ['{p} pabrik modul dan sel surya yang terdata hanya melayani pasar ekspor.', '{p} listed solar module and cell factories serve export markets only.'],
    ['Kapasitas pabrik di dalam negeri tidak seluruhnya bisa diandalkan untuk proyek lokal.', 'Not all domestic factory capacity can be relied on for local projects.'],
    TEPAT(['pabrikan di peta rantai PLTS', 'manufacturers on the solar supply chain map']), { tek: 'surya' });
  B('surya-pabrik-tkdn', ['/surya', '/industri'], 'pelaku', ['rantai_plts'], [atap.filter((b) => isi(b.tkdn)).length, atap.length],
    ['{p} pabrik surya yang terdata punya angka TKDN tercatat.', '{p} listed solar factories have a recorded local content figure.'],
    ['Pembeli proyek pemerintah perlu memastikan sertifikat sebelum memilih pemasok.', 'Buyers for government projects should confirm certificates before choosing a supplier.'],
    TEPAT(['pabrikan di peta rantai PLTS', 'manufacturers on the solar supply chain map']), { tek: 'surya' });
  const isuSurya = baca('surya_modul').isu;
  B('surya-isu', ['/surya'], 'sektor', ['surya_modul'], hitung(isuSurya, (b) => b.tingkat, (v) => v === 'tinggi'),
    ['{p} persoalan rantai surya yang dicatat tergolong berdampak tinggi.', '{p} recorded solar supply chain issues are rated high impact.'],
    ['Persoalan berdampak tinggi layak dipantau sebelum menaikkan target pemasangan.', 'High impact issues deserve watching before raising installation targets.'],
    ['Penyebut: daftar persoalan yang disusun tim platform; tingkatnya penilaian, bukan ukuran.', 'Denominator: the issue list compiled by the platform team; levels are a judgement, not a measurement.'], { tek: 'surya' });

  const psel = baca('psel').baris;
  B('psel-operasi', ['/sampah-energi'], 'proyek', ['psel'], hitung(psel, (b) => b.status, (s) => s === 'beroperasi'),
    ['{p} proyek pembangkit listrik dari sampah sudah beroperasi.', '{p} waste-to-power projects are operating.'],
    ['Kota yang menunggu PSEL tetap perlu cara lain mengelola sampahnya dalam waktu dekat.', 'Cities waiting for these plants still need other ways to handle waste in the near term.'],
    TEPAT(['proyek PSEL yang statusnya tercatat', 'waste-to-power projects with a recorded status']), { tek: 'biomassa-sampah' });
  B('psel-teknologi', ['/sampah-energi'], 'proyek', ['psel'], [psel.filter((b) => !isi(b.teknologi)).length, psel.length],
    ['{p} proyek PSEL belum punya keterangan teknologi pengolahnya di sumber terbuka.', '{p} waste-to-power projects have no processing technology disclosed in open sources.'],
    ['Tanpa keterangan teknologi, warga sulit menilai emisi dan abu yang akan dihasilkan.', 'Without it, residents cannot judge the emissions and ash to expect.'],
    TEPAT(['semua proyek PSEL tercatat', 'all recorded waste-to-power projects']), { tek: 'biomassa-sampah' });
  B('psel-kota', ['/sampah-energi', '/kebijakan'], 'aturan', ['psel'], hitung(psel, (b) => b.perpres_35_2018, (v) => v === true),
    ['{p} proyek PSEL berada di kota yang disebut Perpres 35/2018.', '{p} waste-to-power projects are in cities named by Presidential Regulation 35/2018.'],
    ['Penunjukan dalam aturan belum menjamin proyek sampai beroperasi.', 'Being named in a regulation does not guarantee a project reaches operation.'],
    TEPAT(['semua proyek PSEL tercatat', 'all recorded waste-to-power projects']), { tek: 'biomassa-sampah' });

  const mandat = baca('bioenergi').mandat;
  B('bio-mandat-nabati', ['/bioenergi', '/program'], 'aturan', ['bioenergi'], hitung(mandat, (b) => b.jenis, (v) => v === 'biodiesel'),
    ['{p} mandat bahan bakar nabati yang tercatat mengatur biodiesel.', '{p} recorded biofuel mandates concern biodiesel.'],
    ['Pengalaman mandat terkumpul di biodiesel; bioetanol dan avtur nabati masih di tahap lebih awal.', 'Mandate experience is concentrated in biodiesel; bioethanol and bio jet fuel are at an earlier stage.'],
    TEPAT(['daftar mandat di halaman bioenergi', 'the mandate list on the bioenergy page']), { tek: 'bioenergi' });
  const isuBio = baca('bioenergi').isu;
  B('bio-isu-hutan', ['/bioenergi', '/isu'], 'sektor', ['bioenergi'], hitung(isuBio, (b) => b.kat, (v) => v === 'deforestasi' || v === 'iluc'),
    ['{p} isu bioenergi yang dicatat menyangkut hutan atau alih guna lahan.', '{p} recorded bioenergy issues concern forests or land use change.'],
    ['Asal bahan baku perlu dapat ditelusuri agar klaim hijaunya bisa dipertanggungjawabkan.', 'Feedstock origin needs to be traceable for green claims to hold up.'],
    ['Penyebut: daftar isu yang dikurasi; memuat klaim pihak yang belum tentu sudah diuji.', 'Denominator: a curated issue list that includes claims not necessarily tested.'], { tek: 'bioenergi' });

  const tkdn = baca('tkdn_produk').baris;
  const METTKDN = ['Penyebut: baris sertifikat TKDN di bidang ini, bukan jumlah pabrik atau volume produksi; satu pabrikan bisa punya banyak baris.',
    'Denominator: local content certificate rows in this category, not factory count or output; one maker can hold many rows.'];
  for (const [kat, idn, en, hal, tek] of [['baterai', 'baterai', 'battery', '/baterai-ev', 'penyimpanan'], ['modul', 'modul surya', 'solar module', '/surya', 'surya'], ['trafo', 'trafo', 'transformer', '/jaringan', null], ['kabel', 'kabel', 'cable', '/jaringan', null]]) {
    B(`tkdn-${kat}`, [hal, '/industri'], 'pasar', ['tkdn_produk'], hitung(tkdn.filter((b) => b.kategori === kat), (b) => b.tkdn_persen, (v) => v >= 40),
      [`{p} sertifikat TKDN ${idn} mencantumkan kandungan dalam negeri minimal 40 persen.`, `{p} ${en} local content certificates state at least 40 percent domestic content.`],
      ['Pilihan produk yang memenuhi ambang 40 persen menentukan seberapa longgar pengadaan bisa memilih.', 'The pool meeting the 40 percent line decides how much choice procurement has.'], METTKDN, { tek });
  }
  B('tkdn-modul-jenis', ['/industri'], 'pasar', ['tkdn_produk'], hitung(tkdn, (b) => b.kategori, (v) => v === 'kabel' || v === 'trafo'),
    ['{p} sertifikat TKDN yang terkumpul adalah kabel atau trafo, bukan modul, inverter, atau turbin.', '{p} collected local content certificates are for cables or transformers, not modules, inverters or turbines.'],
    ['Pemasok dalam negeri yang tersertifikasi lebih banyak di perlengkapan jaringan daripada di alat pembangkit.', 'Certified domestic supply is deeper in grid hardware than in generating equipment.'], METTKDN);

  const bev = baca('baterai_ev').kebijakan;
  B('ev-kebijakan', ['/baterai-ev', '/kebijakan'], 'aturan', ['baterai_ev'], hitung(bev, (b) => b.status, (v) => v === 'berlaku'),
    ['{p} kebijakan baterai dan kendaraan listrik yang dicatat masih berlaku.', '{p} recorded battery and electric vehicle policies are still in force.'],
    ['Periksa masa berlaku insentif sebelum memasukkannya ke hitungan harga.', 'Check incentive expiry dates before building them into price calculations.'],
    TEPAT(['daftar kebijakan di halaman baterai dan kendaraan listrik', 'the policy list on the battery and electric vehicle page']), { tek: 'penyimpanan' });

  const h2 = baca('hidrogen');
  const METH2 = ['Penyebut: daftar di halaman hidrogen yang disusun dari siaran dan pemberitaan; status bisa sudah berubah.',
    'Denominator: the list on the hydrogen page compiled from releases and news; statuses may have changed.'];
  B('h2-produksi', ['/hidrogen'], 'proyek', ['hidrogen'], hitung(h2.produksi, (b) => b.status, (v) => v === 'beroperasi'),
    ['Baru {p} inisiatif produksi hidrogen dan turunannya yang beroperasi.', 'Only {p} hydrogen and derivative production initiatives are operating.'],
    ['Rencana hidrogen jauh lebih banyak daripada pasokan yang sudah tersedia.', 'Hydrogen plans far outnumber available supply.'], METH2);
  B('h2-lokasi', ['/hidrogen'], 'proyek', ['hidrogen'], hitung(h2.lokasi, (b) => b.status, (v) => v === 'studi' || v === 'rencana' || v === 'tak-jelas' || v === 'kerja-sama'),
    ['{p} lokasi hidrogen yang dipetakan masih berupa studi, rencana, kerja sama, atau belum jelas tahapnya.', '{p} mapped hydrogen sites are still at study, plan, partnership or unclear stage.'],
    ['Pengumuman kerja sama belum sama dengan fasilitas yang dibangun.', 'A partnership announcement is not the same as a built facility.'], METH2);
  B('h2-tonase', ['/hidrogen'], 'proyek', ['hidrogen'], [h2.produksi.filter((b) => !isi(b.ton_tahun)).length, h2.produksi.length],
    ['{p} inisiatif produksi hidrogen belum menyebut berapa ton per tahun.', '{p} hydrogen production initiatives state no annual tonnage.'],
    ['Tanpa volume, sumbangannya pada kebutuhan industri belum bisa dihitung.', 'Without volume, their contribution to industrial demand cannot be computed.'], METH2);

  const gas = baca('gas');
  const METGAS = ['Penyebut: fasilitas yang didaftar di halaman gas; bukan sensus seluruh infrastruktur gas.',
    'Denominator: facilities listed on the gas page; not a census of all gas infrastructure.'];
  B('gas-lng', ['/gas'], 'sektor', ['gas'], hitung(gas.lng.terminal, (b) => b.status, (v) => v === 'beroperasi'),
    ['{p} fasilitas LNG yang didaftar (terminal regasifikasi dan kilang) terkonfirmasi beroperasi.', '{p} listed LNG facilities (regasification terminals and liquefaction plants) are confirmed operating.'],
    ['Pembangkit gas baru bergantung pada terminal yang benar-benar siap menyalurkan.', 'New gas plants depend on terminals that can actually deliver.'], METGAS);
  B('gas-fk', ['/gas', '/kinerja'], 'sektor', ['kinerja_pembangkit'], hitung(fk('gas'), fkTercatat, (v) => v < 100 / 3),
    ['Di {p} provinsi yang punya pembangkit gas, mesinnya dipakai kurang dari sepertiga kemampuannya.', 'In {p} provinces with gas plants, the units run below one third of their capability.'],
    ['Sebelum menambah pembangkit gas, periksa dulu pemakaian yang sudah ada di provinsi itu.', 'Check how existing units are used in a province before adding more gas plants.'],
    ['Penyebut: provinsi dengan kapasitas pembangkit gas yang produksinya tercatat di Statistik Ketenagalistrikan.', 'Denominator: provinces with gas capacity and recorded output in the electricity statistics.']);
  B('gas-bukti', ['/gas', '/metode'], 'sektor', ['gas'], hitung(gas.sumber, (b) => b.tingkat_bukti, (v) => v === 'media' || v === 'via-pihak-ketiga'),
    ['{p} sumber di halaman gas berasal dari media atau pihak ketiga, bukan dokumen resmi.', '{p} sources on the gas page come from media or third parties rather than official documents.'],
    ['Angka gas sebaiknya diperiksa ulang sebelum dipakai untuk keputusan besar.', 'Gas figures should be rechecked before major decisions rest on them.'],
    TEPAT(['daftar sumber halaman gas', 'the source list of the gas page']));

  const nk = baca('nuklir');
  const o1 = { tek: 'nuklir' };
  B('nuklir-bukti', ['/nuklir', '/metode'], 'sektor', ['nuklir'], hitung(nk.sumber, (b) => b.tingkat_bukti, (v) => v === 'resmi' || v === 'kajian'),
    ['Hanya {p} rujukan tentang nuklir di platform ini yang berupa dokumen resmi atau kajian.', 'Only {p} nuclear references on this platform are official documents or studies.'],
    ['Banyak kabar rencana PLTN berupa pernyataan di media; bedakan dari keputusan resmi.', 'Much nuclear plant news is statements in the media; separate it from formal decisions.'],
    TEPAT(['daftar sumber halaman nuklir', 'the source list of the nuclear page']), o1);
  B('nuklir-tapak', ['/nuklir', '/peta'], 'proyek', ['nuklir'], hitung(nk.tapak.sorotan, (b) => b.status, (v) => v === 'kandidat'),
    ['{p} tapak nuklir yang disorot masih berstatus kandidat.', '{p} highlighted nuclear sites are still only candidates.'],
    ['Kandidat belum berarti lokasi terpilih; warga setempat masih perlu dilibatkan.', 'A candidate is not a chosen site; local residents still need to be involved.'],
    TEPAT(['tapak yang disorot di halaman nuklir', 'sites highlighted on the nuclear page']), o1);
  B('nuklir-vendor', ['/nuklir', '/teknologi'], 'pelaku', ['nuklir'], hitung(nk.teknologi.vendor, (b) => b.status, (v) => v !== 'evaluasi-tapak'),
    ['{p} penyedia reaktor yang dibicarakan untuk Indonesia belum tercatat mengantongi persetujuan evaluasi tapak.', '{p} reactor vendors discussed for Indonesia have no recorded site evaluation approval.'],
    ['Minat vendor tidak sama dengan izin, sehingga jadwal PLTN masih sangat terbuka.', 'Vendor interest is not a licence, so nuclear timelines remain wide open.'],
    TEPAT(['penyedia reaktor yang tercatat', 'recorded reactor vendors']), o1);

  const pltu = baca('pltu').baris;
  const pltuAktif = pltu.filter((b) => b.st === 'operasi');
  const METPLTU = ['Penyebut: kompleks PLTU di data Global Energy Monitor; satu kompleks bisa berisi beberapa unit.',
    'Denominator: coal plant sites in Global Energy Monitor data; one site may hold several units.'];
  B('pltu-muda', ['/transisi-pltu'], 'sektor', ['pltu'], hitung(pltuAktif.filter((b) => b.ku !== 'tak-diketahui'), (b) => b.ku, (v) => v === 'u0' || v === 'u10'),
    ['{p} kompleks PLTU yang beroperasi dan diketahui umurnya masih tergolong muda, di bawah 20 tahun.', '{p} operating coal sites of known age are still young, under 20 years.'],
    ['Pensiun dini pada armada muda berarti ada sisa kontrak dan modal yang harus diselesaikan.', 'Retiring a young fleet early means unfinished contracts and capital to settle.'], METPLTU);
  B('pltu-captive', ['/transisi-pltu', '/industri'], 'sektor', ['pltu'], [pltu.filter((b) => b.captive).length, pltu.length],
    ['{p} kompleks PLTU di data ini melayani industri sendiri (captive).', '{p} coal sites in this data serve an industry of their own (captive).'],
    ['Transisi PLTU tidak cukup diurus lewat PLN saja; pabrik dan smelter ikut menentukan.', 'Coal transition cannot be handled through PLN alone; factories and smelters also decide.'], METPLTU);
  B('pltu-tambah', ['/transisi-pltu', '/target'], 'sektor', ['pltu'], hitung(pltu, (b) => b.st, (v, b) => ['konstruksi', 'pra-konstruksi', 'rencana'].includes(v) || (v === 'operasi' && (b.mw_konstruksi > 0 || b.mw_rencana > 0))),
    ['{p} kompleks PLTU yang tercatat masih punya unit yang dibangun atau direncanakan.', '{p} recorded coal sites still have units being built or planned.'],
    ['Selama daftar ini belum kosong, emisi dari batu bara masih bisa bertambah.', 'As long as this list is not empty, coal emissions can still grow.'], METPLTU);

  const wkp = baca('wkp').baris;
  const METWKP = ['Penyebut: wilayah kerja dan penugasan panas bumi yang dikumpulkan platform, bukan daftar lengkap seluruh WKP.',
    'Denominator: geothermal working areas and assignments collected by the platform, not the full official list.'];
  B('wkp-produksi', ['/panas-bumi'], 'proyek', ['wkp'], hitung(wkp, (b) => b.status, (v) => v === 'produksi'),
    ['Dari wilayah panas bumi yang dipantau di sini, {p} sudah berproduksi.', 'Of the geothermal areas tracked here, {p} are producing.'],
    ['Daftar ini berisi banyak wilayah baru, jadi hasilnya baru akan terlihat beberapa tahun lagi.', 'The list holds many new areas, so results will show only in a few years.'], METWKP, { tek: 'panas-bumi' });
  B('wkp-rencana-mw', ['/panas-bumi', '/lelang'], 'proyek', ['wkp'], [wkp.filter((b) => !isi(b.rencana_mw)).length, wkp.length],
    ['{p} wilayah panas bumi yang dipantau belum punya angka rencana kapasitas.', '{p} tracked geothermal areas have no planned capacity figure.'],
    ['Peserta lelang perlu data sumber daya yang lebih jelas untuk menghitung risiko pengeboran.', 'Bidders need clearer resource data to weigh drilling risk.'], METWKP, { tek: 'panas-bumi' });

  const angin = baca('angin');
  B('angin-isu', ['/angin'], 'sektor', ['angin'], hitung(angin.isu_baru, (b) => b.status, (v) => v === 'aktif'),
    ['{p} persoalan pengembangan angin yang dicatat masih aktif.', '{p} recorded wind development issues are still active.'],
    ['Hambatan tarif, pelabuhan, dan komponen perlu diurai bersamaan, bukan satu per satu.', 'Tariff, port and component hurdles need tackling together, not one at a time.'],
    TEPAT(['persoalan di halaman angin', 'issues on the wind page']), { tek: 'bayu' });
  B('angin-bukti', ['/angin', '/metode'], 'sektor', ['angin'], hitung(angin.sumber, (b) => b.tingkat_bukti, (v) => v === 'resmi' || v === 'kajian'),
    ['{p} rujukan di halaman angin berupa dokumen resmi atau kajian.', '{p} references on the wind page are official documents or studies.'],
    ['Sisanya berupa media atau kompilasi pihak ketiga, sehingga layak dicek silang.', 'The rest are media or third-party compilations and worth cross-checking.'],
    TEPAT(['daftar sumber halaman angin', 'the source list of the wind page']), { tek: 'bayu' });
  const hid = baca('hidro');
  B('hidro-bukti', ['/hidro', '/metode'], 'sektor', ['hidro'], hitung(hid.sumber, (b) => b.tingkat_bukti, (v) => v === 'media'),
    ['{p} rujukan di halaman hidro berasal dari pemberitaan media.', '{p} references on the hydro page come from media reports.'],
    ['Perkembangan proyek air banyak diketahui lewat berita, jadi konfirmasi resmi tetap diperlukan.', 'Much hydro project progress is known through news, so official confirmation is still needed.'],
    TEPAT(['daftar sumber halaman hidro', 'the source list of the hydro page']), { tek: 'hidro' });

  // ---------- investasi, lelang, transaksi, karbon, pasar ----------
  const lel = baca('lelang').putaran;
  const METLEL = ['Penyebut: putaran pengadaan yang dikumpulkan dari pemberitaan; pengadaan yang tidak diumumkan tidak masuk.',
    'Denominator: procurement rounds collected from news; unannounced procurement is missing.'];
  B('lelang-pemenang', ['/lelang', '/proyek'], 'pasar', ['lelang'], hitung(lel, (b) => b.tahap, (v) => ['pemenang', 'ppa', 'cod'].includes(v)),
    ['{p} putaran lelang yang tercatat sudah sampai penetapan pemenang atau lebih jauh.', '{p} recorded procurement rounds have reached a winner or further.'],
    ['Pengumuman lelang tidak otomatis menjadi pembangkit; ikuti tahapnya sampai kontrak jual beli.', 'An announced auction is not automatically a plant; follow it through to a power purchase agreement.'], METLEL);
  B('lelang-harga', ['/lelang', '/investasi'], 'pasar', ['lelang'], [lel.filter((b) => !isi(b.harga)).length, lel.length],
    ['Harga pemenang atau penawaran {p} putaran lelang tidak tersedia di sumber terbuka.', 'No winning or bid price is publicly available for {p} procurement rounds.'],
    ['Tanpa harga terbuka, pengembang baru sulit menakar tawaran yang wajar.', 'Without open prices, newcomers struggle to judge a fair bid.'], METLEL);
  B('lelang-peserta', ['/lelang'], 'pasar', ['lelang'], [lel.filter((b) => isi(b.peserta_jumlah)).length, lel.length],
    ['Hanya {p} putaran lelang yang menyebut jumlah pesertanya.', 'Only {p} procurement rounds disclose how many bidders took part.'],
    ['Tingkat persaingan sulit dinilai dari luar.', 'How competitive the rounds were is hard to judge from outside.'], METLEL);
  const tdr = baca('lelang').putaran.filter((p) => p.kategori === 'pemerintah' && p.teknologi === 'panas-bumi');
  B('tender-selesai', ['/lelang', '/panas-bumi'], 'pasar', ['lelang'], hitung(tdr, (b) => b.tahap, (v) => ['pengumuman', 'prakualifikasi', 'penawaran'].includes(v)),
    ['{p} lelang panas bumi yang dipantau belum mengumumkan hasil.', '{p} tracked geothermal tenders have not announced a result.'],
    ['Peluang masuk masih terbuka untuk pantauan, tetapi jadwalnya perlu dicek ke kementerian.', 'These remain worth watching, though schedules should be confirmed with the ministry.'],
    TEPAT(['daftar tender panas bumi yang dikumpulkan', 'the collected geothermal tender list']), { tek: 'panas-bumi' });

  const trx = baca('transaksi').baris;
  const METTRX = ['Penyebut: transaksi yang diberitakan dan dikumpulkan platform; transaksi tertutup tidak masuk.',
    'Denominator: reported deals collected by the platform; private deals are missing.'];
  B('trx-selesai', ['/transaksi', '/investasi'], 'dana', ['transaksi'], hitung(trx, (b) => b.status, (v) => v === 'selesai'),
    ['{p} transaksi energi terbarukan yang tercatat sudah rampung, bukan sekadar diumumkan.', '{p} recorded renewable energy deals are completed, not merely announced.'],
    ['Angka pengumuman investasi perlu dipisahkan dari dana yang benar-benar berpindah.', 'Announced investment should be kept apart from money that actually moved.'], METTRX);
  B('trx-nilai', ['/transaksi'], 'dana', ['transaksi'], [trx.filter((b) => !isi(b.nilai)).length, trx.length],
    ['{p} transaksi tidak membuka nilainya.', '{p} deals do not disclose their value.'],
    ['Total nilai transaksi yang dihitung dari sumber terbuka pasti lebih kecil daripada kenyataan.', 'Any total computed from open sources will understate the real amount.'], METTRX);
  B('trx-panasbumi', ['/transaksi', '/panas-bumi'], 'dana', ['transaksi'], hitung(trx, (b) => b.teknologi, (v) => [].concat(v).includes('panas-bumi')),
    ['Dari transaksi yang teknologinya jelas, {p} terkait panas bumi.', 'Of deals with a clear technology, {p} involve geothermal.'],
    ['Minat modal yang tercatat belum merata antar teknologi.', 'Recorded capital interest is uneven across technologies.'], METTRX);

  const dana = baca('pendanaan').pendanaan.filter((b) => b.jenis_entri === 'proyek');
  const METDANA = ['Penyebut: entri pendanaan berjenis proyek; mencakup sumber publik dan registri, sehingga tidak seluruh pendanaan tercatat.',
    'Denominator: project-type funding entries from public sources and registries, so not all funding is captured.'];
  B('dana-berjalan', ['/investasi', '/program'], 'dana', ['pendanaan'], hitung(dana, (b) => b.status, (v) => v === 'selesai'),
    ['{p} proyek berdana yang tercatat statusnya sudah selesai.', '{p} recorded funded projects are marked completed.'],
    ['Portofolio lama memberi contoh struktur pendanaan, tetapi belum tentu masih dibuka.', 'Older portfolios show how deals were structured but may no longer be open.'], METDANA);
  B('dana-jenis', ['/investasi'], 'dana', ['pendanaan'], [dana.filter((b) => !isi(b.jenis)).length, dana.length],
    ['{p} entri proyek pendanaan tidak menyebut bentuk dananya, apakah hibah, pinjaman, atau lainnya.', '{p} funded project entries do not say whether the money is a grant, a loan or something else.'],
    ['Daerah yang mencari hibah perlu memastikan bentuk dana langsung ke pemberi.', 'Regions seeking grants need to confirm the instrument with the funder.'], METDANA);
  const pi = baca('pendanaan_internasional').baris;
  B('dana-int-berjalan', ['/investasi', '/indeks'], 'dana', ['pendanaan_internasional'], hitung(pi.filter((b) => b.status !== 'tidak-dilaporkan'), (b) => b.status, (v) => v === 'berjalan-menurut-tanggal'),
    ['{p} komitmen pendanaan luar negeri yang statusnya dilaporkan masih dalam masa berjalan.', '{p} foreign funding commitments with a reported status are still within their running period.'],
    ['Sebagian besar catatan bisa berupa riwayat, jadi jangan dibaca sebagai dana yang tersedia hari ini.', 'Much of the record may be history, so do not read it as money available today.'],
    ['Penyebut: aktivitas IATI dan Bank Dunia yang punya status; status ditentukan dari tanggal, bukan konfirmasi lapangan.', 'Denominator: IATI and World Bank activities with a status; status is derived from dates, not field confirmation.']);

  const an = baca('analisis_finansial').baris;
  B('finansial-rencana', ['/ruang-analisis', '/analisis-lima', '/kalkulator-dampak', '/alat'], 'proyek', ['analisis_finansial'], hitung(an, (b) => b.status, (v) => v === 'rencana'),
    ['{p} proyek yang dimodelkan keuangannya masih berstatus rencana.', '{p} financially modelled projects are still only planned.'],
    ['Model pada tahap rencana berguna untuk menyaring, bukan untuk memutuskan investasi.', 'Planning-stage models help screen options, not decide investments.'],
    TEPAT(['proyek dengan model keuangan contoh', 'projects with a sample financial model']));

  const kr = baca('karbon_registri').baris;
  const METKR = ['Penyebut: proyek Indonesia di registri Verra, Gold Standard, Plan Vivo, dan IDXCarbon yang terambil.',
    'Denominator: Indonesian projects retrieved from the Verra, Gold Standard, Plan Vivo and IDXCarbon registries.'];
  B('karbon-energi', ['/karbon', '/pasar-listrik-hijau'], 'pasar', ['karbon_registri'], hitung(kr, (b) => b.sektor, (v) => v === 'energi-terbarukan'),
    ['{p} proyek karbon di registri yang terambil bersektor energi terbarukan.', '{p} carbon projects in the retrieved registries are in renewable energy.'],
    ['Pasar karbon tidak hanya soal hutan, tetapi aturan kelayakan proyek energi perlu dicek per standar.', 'Carbon markets are not only about forests, though energy eligibility rules differ by standard.'], METKR);
  B('karbon-terbit', ['/karbon'], 'pasar', ['karbon_registri'], hitung(kr, (b) => b.status, (v) => ['terdaftar', 'terdaftar_terlambat_verifikasi', 'desain_tersertifikasi', 'tersertifikasi', 'tercatat_bursa'].includes(v)),
    ['{p} proyek karbon yang terambil sudah terdaftar, tersertifikasi, atau tercatat di bursa.', '{p} retrieved carbon projects are registered, certified or listed on the exchange.'],
    ['Sisanya masih dalam proses, baru dicantumkan, atau berhenti, jadi pembeli kredit perlu memeriksa status di registri.', 'The rest are in process, only listed or stopped, so credit buyers should check registry status.'], METKR);
  const ik = baca('integritas_karbon');
  B('karbon-bendera', ['/karbon', '/risiko'], 'pasar', ['integritas_karbon'], [ik.dengan_bendera, ik.jumlah_proyek],
    ['{p} proyek karbon yang diperiksa memunculkan setidaknya satu penanda untuk ditinjau.', '{p} screened carbon projects raise at least one flag for review.'],
    ['Banyak penanda menyangkut data registri yang kurang lengkap; penanda bukan bukti pelanggaran.', 'Many flags concern incomplete registry data; a flag is not evidence of wrongdoing.'],
    ['Penyebut: proyek karbon yang diperiksa otomatis terhadap tumpang tindih registri dan konsesi; lokasi sering perkiraan.', 'Denominator: carbon projects automatically screened for registry and concession overlaps; locations are often approximate.']);

  const kor = baca('korporat').perusahaan;
  const sb = baca('komitmen_iklim').baris.filter((b) => b.registri === 'SBTi');
  const METSB = ['Penyebut: organisasi beroperasi di Indonesia yang tercatat di registri SBTi; status jangka pendek.',
    'Denominator: organisations operating in Indonesia listed in the SBTi registry; near-term status.'];
  B('sbti-tervalidasi', ['/pasar-listrik-hijau', '/korporat'], 'pelaku', ['komitmen_iklim'], hitung(sb, (b) => b.status_jangka_pendek, (v) => v === 'Validated Targets'),
    ['{p} perusahaan di registri SBTi sudah punya target iklim yang divalidasi.', '{p} companies in the SBTi registry have a validated climate target.'],
    ['Perusahaan dengan target tervalidasi adalah calon pembeli listrik terbarukan yang punya alasan jelas.', 'Companies with validated targets are renewable power buyers with a clear motive.'], METSB);
  B('sbti-dicabut', ['/korporat', '/pasar-listrik-hijau'], 'pelaku', ['komitmen_iklim'], hitung(sb, (b) => b.status_jangka_pendek, (v) => v === 'Commitment Removed'),
    ['Komitmen {p} perusahaan di registri SBTi sudah dicabut dari daftar.', 'The commitment of {p} companies in the SBTi registry has been removed.'],
    ['Pengumuman komitmen perlu dicek ulang berkala karena tidak semua berlanjut ke target.', 'Announced commitments need periodic rechecking since not all turn into targets.'], METSB);
  const ppa = baca('korporat').ppa;
  B('ppa-skema', ['/pasar-listrik-hijau', '/korporat'], 'pasar', ['korporat'], hitung(ppa, (b) => b.skema, (v) => v === 'ppa'),
    ['{p} kesepakatan listrik hijau korporasi yang tercatat berbentuk perjanjian jual beli listrik.', '{p} recorded corporate green power deals take the form of a power purchase agreement.'],
    ['Pembeli juga memakai jalur lain seperti atap, sewa, pembangkit sendiri, atau sertifikat.', 'Buyers also use other routes such as rooftop, leasing, own generation or certificates.'],
    TEPAT(['kesepakatan korporasi yang diumumkan dan terkumpul', 'announced corporate agreements collected']));
  B('korporat-asing', ['/korporat'], 'pelaku', ['korporat'], hitung(kor, (b) => b.negara, (v) => v !== 'ID'),
    ['{p} perusahaan berkomitmen iklim di daftar ini berkantor pusat di luar Indonesia.', '{p} climate-committed companies listed here are headquartered outside Indonesia.'],
    ['Permintaan listrik hijau banyak datang lewat rantai pasok perusahaan global.', 'Much green power demand arrives through global companies\' supply chains.'],
    TEPAT(['perusahaan di modul korporat', 'companies in the corporate module']));

  // ---------- industri dan kawasan ----------
  const hil = baca('hilirisasi').baris;
  B('hilir-captive', ['/industri', '/transisi-pltu'], 'sektor', ['hilirisasi'], hitung(hil, (b) => b.sumber_listrik, (v) => v === 'captive-pltu'),
    ['{p} fasilitas hilirisasi mineral yang dipetakan bersandar pada PLTU milik sendiri.', '{p} mapped mineral processing facilities rely on their own coal plants.'],
    ['Produk turunan nikel dan logam lain membawa jejak batu bara ke pembeli akhir.', 'Downstream nickel and metal products carry a coal footprint to end buyers.'],
    ['Penyebut: fasilitas hilirisasi yang sumber listriknya tercatat.', 'Denominator: processing facilities with a recorded power source.']);
  const cap = baca('captive_power').pembangkit;
  B('captive-nikel', ['/industri', '/transisi-pltu'], 'sektor', ['captive_power'], hitung(cap, (b) => b.industri, (v) => /nikel|nickel/i.test([].concat(v).join(' '))),
    ['{p} PLTU captive yang dipantau terkait industri nikel.', '{p} tracked captive coal plants are tied to the nickel industry.'],
    ['Pengganti batu bara untuk nikel akan menentukan sebagian besar pekerjaan transisi captive.', 'Replacing coal for nickel will shape much of the captive transition.'],
    ['Penyebut: PLTU captive di data Global Energy Monitor yang jenis industrinya tercatat.', 'Denominator: captive coal plants in Global Energy Monitor data with a recorded industry.']);
  const kw = baca('kawasan_industri').baris;
  const METKW = ['Penyebut: kawasan industri dan KEK dari direktori resmi dan asosiasi; status pasokan hanya dari sumber terbuka.',
    'Denominator: industrial estates and special economic zones from official and association directories; supply status from open sources only.'];
  B('kawasan-gelap-data', ['/kawasan', '/industri'], 'daerah', ['kawasan_industri'], hitung(kw, (b) => b.kejelasan, (v) => v === 'tidak-diketahui'),
    ['Sumber listrik {p} kawasan industri dan KEK belum bisa diketahui dari data terbuka.', 'The power source of {p} industrial estates and economic zones cannot be told from open data.'],
    ['Penyewa yang perlu listrik hijau harus bertanya langsung ke pengelola kawasan.', 'Tenants needing green power have to ask estate managers directly.'], METKW);
  B('kawasan-ebt', ['/kawasan', '/cek-lokasi'], 'daerah', ['kawasan_industri'], hitung(kw.filter((b) => b.kejelasan !== 'tidak-diketahui'), (b) => b.kejelasan, (v) => v === 'fosil'),
    ['Dari kawasan yang sumber listriknya diketahui, {p} hanya tercatat memakai pasokan fosil, tanpa energi terbarukan terpasang atau direncanakan.', 'Of estates whose power source is known, {p} have only fossil supply recorded, with no renewables installed or planned.'],
    ['Kawasan ini adalah sasaran awal untuk PLTS atap atau sambungan listrik hijau.', 'These estates are early targets for rooftop solar or green power supply.'], METKW);
  B('kawasan-kebutuhan', ['/kawasan'], 'daerah', ['kawasan_industri'], [kw.filter((b) => isi(b.kebutuhan_mw_kek) || isi(b.kebutuhan_mva) || isi(b.kebutuhan_mw_captive)).length, kw.length],
    ['Hanya {p} kawasan yang punya angka kebutuhan listrik tercatat.', 'Only {p} estates have a recorded electricity demand figure.'],
    ['Perencanaan pasokan hijau untuk industri masih kekurangan data permintaan.', 'Green supply planning for industry still lacks demand data.'], METKW);
  const lh = baca('lokasi_hijau').kawasan;
  B('lokasi-titik', ['/cek-lokasi', '/kawasan'], 'daerah', ['lokasi_hijau'], hitung(lh, (b) => b.titik_tepat, (v) => v === false),
    ['Titik {p} kawasan di pencari lokasi hijau belum tepat di tapaknya.', 'The point for {p} estates in the green site finder is not yet exactly on site.'],
    ['Jarak ke gardu dan proyek terdekat untuk kawasan ini hanya perkiraan.', 'Distances to substations and nearby projects for these are estimates only.'],
    TEPAT(['kawasan di modul lokasi hijau', 'estates in the green site module']));
  const klaim = Object.values(baca('klaim_lahan').proyek);
  B('klaim-konsesi', ['/cek-lokasi', '/peta', '/karbon'], 'proyek', ['klaim_lahan'], hitung(klaim.filter((b) => b.jenis === 'ebt'), (b) => b.konsesi, (v) => (Array.isArray(v) ? v.length : Object.keys(Object(v)).length) > 0),
    ['{p} proyek energi yang diperiksa berada di atau dekat konsesi sawit atau konsesi kehutanan.', '{p} screened energy projects sit on or near oil palm or forestry concessions.'],
    ['Tumpang tindih di peta perlu dicek lewat dokumen izin sebelum disimpulkan sebagai sengketa.', 'Map overlaps need checking against permit documents before being called disputes.'],
    ['Penyebut: proyek dengan titik tapak atau pusat kabupaten, diperiksa dalam radius sekitar 1 km. Titik pusat kabupaten bukan tapak sebenarnya.', 'Denominator: projects with a site or district-centre point, checked within about 1 km. A district centre is not the actual site.']);

  const tingkatGlobal = baca('global/radar_rantai');
  B('rantai-pabrik-baru', ['/rantai-global', '/pasar'], 'pasar', ['global/radar_rantai'], [tingkatGlobal.per_jenis['pabrik-baru'] + tingkatGlobal.per_jenis.ekspansi, tingkatGlobal.jumlah],
    ['{p} kejadian rantai pasok global yang dicatat berupa pabrik baru atau perluasan kapasitas.', '{p} recorded global supply chain events are new factories or capacity expansions.'],
    ['Tambahan pasokan global bisa menekan harga, sekaligus menekan pabrik lokal yang kurang siap.', 'Added global supply can lower prices while squeezing less prepared local factories.'],
    TEPAT(['peristiwa 2024-2026 yang dipilih platform, bukan seluruh peristiwa dunia', 'events from 2024-2026 selected by the platform, not all world events']));
  const psurya = baca('global/pemasok_surya').baris;
  B('rantai-pemasok-cn', ['/rantai-global', '/surya'], 'pelaku', ['global/pemasok_surya'], hitung(psurya, (b) => b.negara_iso2, (v) => v === 'CN'),
    ['{p} pemasok komponen surya global yang dipetakan berasal dari Tiongkok.', '{p} mapped global solar component suppliers come from China.'],
    ['Ketergantungan pada satu negara asal adalah risiko pasokan yang layak direncanakan.', 'Dependence on one country of origin is a supply risk worth planning for.'],
    ['Penyebut: perusahaan di daftar pemasok platform yang negaranya tercatat; jumlah perusahaan bukan pangsa produksi.', 'Denominator: firms in the platform supplier list with a recorded country; firm count is not production share.']);
  const rp = baca('rantai_pasok').teknologi;
  B('rantai-tipis', ['/rantai-global', '/teknologi'], 'pasar', ['rantai_pasok'], hitung(rp, (b) => b.tipis, (v) => v === true),
    ['{p} teknologi punya rantai pasok dalam negeri yang tergolong tipis.', '{p} technologies have a thin domestic supply chain.'],
    ['Teknologi berpasokan tipis rawan tertunda ketika permintaan naik serentak.', 'Thinly supplied technologies risk delays when demand rises all at once.'],
    ['Penyebut: teknologi yang dipetakan rantai pasoknya; penilaian tipis berdasarkan pemasok yang tercatat.', 'Denominator: technologies with a mapped supply chain; thinness is judged from recorded suppliers.']);
  const py = baca('penyedia_teknologi').baris;
  B('penyedia-sertifikasi', ['/industri', '/sektor', '/direktori'], 'pelaku', ['penyedia_teknologi'], hitung(py, (b) => b.tingkat_bukti, (v) => v === 'kata-pihak' || v === 'situs-sendiri'),
    ['Keterangan {p} penyedia teknologi bersumber dari pengakuan perusahaan sendiri atau situsnya.', 'Information on {p} technology providers comes from the firms\' own claims or websites.'],
    ['Minta referensi proyek dan sertifikat sebelum menunjuk pemasok.', 'Ask for project references and certificates before appointing a supplier.'],
    TEPAT(['penyedia teknologi di direktori platform', 'technology providers in the platform directory']));

  // ---------- aturan, target, program, debat ----------
  const reg = baca('regulasi').baris;
  const METREG = ['Penyebut: aturan yang ada di basis data platform; status mengikuti keterangan sumber pada tanggal diambil.',
    'Denominator: rules in the platform database; status follows the source at the time it was retrieved.'];
  B('reg-mati', ['/regulasi', '/kebijakan'], 'aturan', ['regulasi'], hitung(reg, (b) => b.status, (v) => v === 'dicabut' || v === 'diubah'),
    ['{p} aturan energi yang dikumpulkan sudah dicabut atau diubah.', '{p} collected energy rules have been repealed or amended.'],
    ['Periksa status sebelum mengutip aturan lama dalam proposal atau kontrak.', 'Check status before quoting an older rule in a proposal or contract.'], METREG);
  B('reg-perda', ['/regulasi', '/pemda'], 'aturan', ['regulasi'], hitung(reg, (b) => b.jenis, (v) => v === 'perda'),
    ['{p} aturan di basis data ini adalah aturan daerah.', '{p} rules in this database are regional rules.'],
    ['Pengembang perlu membaca aturan daerah, bukan hanya aturan pusat.', 'Developers need to read regional rules, not only national ones.'], METREG);
  B('reg-baru', ['/regulasi'], 'aturan', ['regulasi'], hitung(reg, (b) => b.tahun, (v) => v >= tahun - 2),
    [`{p} aturan yang dikumpulkan terbit sejak ${tahun - 2}.`, `{p} collected rules were issued since ${tahun - 2}.`],
    ['Perubahan yang rapat menuntut pemantauan aturan secara berkala.', 'Frequent change calls for regular monitoring of rules.'], METREG);
  const ki = baca('kebijakan_info').program;
  B('program-berjalan', ['/kebijakan', '/program'], 'aturan', ['kebijakan_info'], hitung(ki, (b) => b.tahap, (v) => v === 'berjalan' || v === 'konstruksi'),
    ['{p} program energi pemerintah yang dipantau sudah berjalan atau dibangun.', '{p} tracked government energy programmes are running or under construction.'],
    ['Program di tahap rencana belum bisa dihitung sebagai capaian.', 'Programmes still at planning stage cannot be counted as achievements.'],
    TEPAT(['program yang dipantau di halaman kebijakan', 'programmes tracked on the policy page']));
  const pa = baca('program_analisis').baris;
  B('program-rencana', ['/program', '/kajian-program'], 'aturan', ['program_analisis'], hitung(pa, (b) => b.tahap, (v) => v === 'rencana' || v === 'lelang'),
    ['{p} program yang dianalisis masih di tahap rencana atau lelang.', '{p} analysed programmes are still at planning or auction stage.'],
    ['Ruang memberi masukan masih terbuka sebelum rancangan mengeras.', 'There is still room to give input before designs harden.'],
    TEPAT(['program di halaman program', 'programmes on the programme page']));
  B('program-realisasi', ['/program', '/kajian-program'], 'aturan', ['program_analisis'], [pa.filter((b) => isi(b.realisasi)).length, pa.length],
    ['{p} program punya catatan realisasi yang bisa dibandingkan dengan targetnya.', '{p} programmes have a delivery record to compare with their targets.'],
    ['Program tanpa catatan realisasi sulit dimintai pertanggungjawaban.', 'Programmes without delivery records are hard to hold to account.'],
    TEPAT(['program di halaman program', 'programmes on the programme page']));
  B('program-pendanaan', ['/program', '/kajian-program'], 'dana', ['program_analisis'], [pa.filter((b) => !isi(b.pendanaan)).length, pa.length],
    ['{p} program belum punya rincian pendanaan yang bisa ditampilkan.', '{p} programmes have no funding detail to show.'],
    ['Kejelasan sumber dana menentukan apakah jadwal program bisa dipercaya.', 'Clarity on funding decides whether a programme schedule can be trusted.'],
    TEPAT(['program di halaman program', 'programmes on the programme page']));
  const tr = baca('target_realisasi').target;
  const trN = tr.filter((b) => b.status !== 'tidak-ada-data');
  const METTR = ['Penyebut: sasaran resmi yang bisa dibandingkan dengan data realisasi; sasaran tanpa data dikeluarkan. Status jalur adalah hitungan platform.',
    'Denominator: official targets that can be compared with actual data; targets without data are left out. The track status is the platform\'s calculation.'];
  B('target-tertinggal', ['/target', '/', '/insight'], 'sektor', ['target_realisasi'], hitung(trN, (b) => b.status, (v) => v === 'tertinggal' || v === 'jauh-tertinggal'),
    ['{p} sasaran energi yang bisa diukur sedang tertinggal dari jalurnya.', '{p} measurable energy targets are behind their track.'],
    ['Tanpa percepatan, sebagian sasaran berisiko meleset dari tahun yang ditetapkan.', 'Without acceleration, some targets risk missing their set year.'], METTR);
  B('target-tanpa-data', ['/target', '/data'], 'sektor', ['target_realisasi'], [tr.length - trN.length, tr.length],
    ['{p} sasaran energi belum punya data realisasi untuk diuji.', '{p} energy targets have no actual data to test them against.'],
    ['Sasaran yang tidak terukur tidak bisa dikoreksi tepat waktu.', 'Unmeasured targets cannot be corrected in time.'],
    TEPAT(['semua sasaran yang dicatat', 'all recorded targets']));
  const rued = baca('rued_capaian').baris;
  const METRUED = ['Penyebut: provinsi dengan Perda RUED yang punya target angka; capaian dihitung dari kapasitas terbarukan terhadap kapasitas total dan berstatus hipotesis.',
    'Denominator: provinces whose regional plan has a numeric target; achievement is computed from renewable against total capacity and is a hypothesis.'];
  B('rued-tertinggal', ['/target', '/pemda', '/wilayah'], 'daerah', ['rued_capaian'], hitung(rued.filter((b) => isi(b.target_2025_persen)), (b) => b.status, (v) => v === 'tertinggal'),
    ['{p} provinsi bertarget sedang tertinggal dari sasaran bauran 2025 di Perda energinya.', '{p} provinces with targets are behind the 2025 mix goal in their energy bylaw.'],
    ['Target daerah perlu ditinjau bersama rencana pembangkit, bukan dibiarkan menjadi angka di lampiran.', 'Regional targets need reviewing alongside plant plans rather than sitting in an annex.'], METRUED);
  B('rued-ada', ['/pemda', '/kebijakan'], 'aturan', ['rued_capaian'], [rued.length, peluang.length],
    ['{p} provinsi sudah punya Perda RUED yang terbaca oleh platform.', '{p} provinces have a regional energy plan bylaw read by the platform.'],
    ['Provinsi lain belum punya pegangan hukum daerah yang bisa diperiksa di sini.', 'Other provinces have no regional legal anchor that can be checked here.'],
    ['Penyebut: seluruh provinsi. Perda yang belum ditemukan bisa saja sudah ada.', 'Denominator: all provinces. A bylaw not found may still exist.']);
  const ikn = baca('izin_kontrak').klausul;
  B('klausul-risiko', ['/perizinan', '/panduan'], 'aturan', ['izin_kontrak'], hitung(ikn, (b) => b.risiko_tingkat, (v) => v === 'tinggi'),
    ['{p} klausul kontrak jual beli listrik yang dibahas berisiko tinggi bagi pengembang.', '{p} power purchase clauses discussed carry high risk for developers.'],
    ['Klausul inilah yang layak dinegosiasikan dan diperiksa penasihat hukum lebih dulu.', 'These clauses are the ones to negotiate and have counsel review first.'],
    ['Penyebut: klausul yang dibahas di halaman perizinan; tingkat risiko adalah penilaian tim platform.', 'Denominator: clauses discussed on the permitting page; risk levels are the platform team\'s judgement.']);
  const isu = baca('isu').baris;
  const METISU = ['Penyebut: isu yang dipantau platform dari media, kajian, dan sumber resmi; bukan semua persoalan yang ada.',
    'Denominator: issues tracked by the platform from media, studies and official sources; not every existing problem.'];
  B('isu-aktif', ['/isu', '/sikap', '/'], 'sektor', ['isu'], hitung(isu, (b) => b.status, (v) => v === 'aktif'),
    ['{p} isu energi yang dipantau masih aktif.', '{p} tracked energy issues are still active.'],
    ['Sedikit isu yang benar-benar tutup, sehingga tindak lanjut perlu dijadwalkan.', 'Few issues truly close, so follow-up needs scheduling.'], METISU);
  B('isu-daerah', ['/isu', '/pemda'], 'daerah', ['isu'], hitung(isu, (b) => b.tingkat, (v) => v === 'daerah'),
    ['{p} isu yang dipantau terjadi di tingkat daerah.', '{p} tracked issues play out at regional level.'],
    ['Banyak gesekan transisi diputuskan di daerah, jadi pelibatan warga setempat penting.', 'Much transition friction is settled locally, so community engagement matters.'], METISU);
  B('isu-posisi', ['/sikap', '/tentang'], 'sektor', ['isu'], [isu.filter((b) => isi(b.posisi_meti)).length, isu.length],
    ['Baru {p} isu yang dipantau sudah punya posisi METI tercatat.', 'Only {p} tracked issues have a recorded METI position so far.'],
    ['Isu tanpa posisi adalah antrean bahan bagi kelompok kerja.', 'Issues without a position form a work queue for the working groups.'], METISU);
  const dpr = baca('dpr_energi');
  B('dpr-sikap', ['/dpr-energi', '/sikap'], 'pelaku', ['dpr_energi'], [new Set(dpr.sikap.map((x) => x.anggota)).size, dpr.anggota.length],
    ['Hanya {p} anggota komisi energi DPR yang pernyataan energinya terekam di sini.', 'Only {p} members of the parliamentary energy committee have an energy statement recorded here.'],
    ['Posisi sebagian besar anggota belum bisa dipetakan dari sumber terbuka yang dikumpulkan.', 'Most members\' positions cannot yet be mapped from the open sources collected.'],
    ['Penyebut: anggota komisi di data platform. Tidak terekam bukan berarti tidak bersikap.', 'Denominator: committee members in the platform data. Not recorded does not mean no position.']);
  B('dpr-resmi', ['/dpr-energi', '/sikap'], 'pelaku', ['dpr_energi'], hitung(dpr.sikap, (b) => dpr.sumber[b.sumber_id]?.tingkat_bukti, (v) => v === 'resmi'),
    ['{p} pernyataan anggota DPR yang direkam bersumber dari kanal resmi.', '{p} recorded statements by members of parliament come from official channels.'],
    ['Pernyataan yang hanya muncul di media sebaiknya dikonfirmasi sebelum dikutip.', 'Statements found only in media are best confirmed before quoting.'],
    TEPAT(['pernyataan yang direkam', 'recorded statements']));
  B('dpr-jawa', ['/dpr-energi'], 'pelaku', ['dpr_energi'], hitung(dpr.anggota, (b) => b.kode_provinsi, (v) => String(v).startsWith('3')),
    ['{p} anggota komisi energi DPR berasal dari daerah pemilihan di Jawa.', '{p} members of the parliamentary energy committee represent constituencies in Java.'],
    ['Daerah di luar Jawa dengan persoalan akses perlu memastikan suaranya sampai ke komisi.', 'Regions outside Java with access problems need to make sure they are heard in the committee.'],
    TEPAT(['anggota komisi yang provinsi daerah pemilihannya tercatat', 'committee members with a recorded constituency province']));

  // ---------- pelaku, pengetahuan, kabar ----------
  const org = baca('organisasi').baris;
  const METORG = ['Penyebut: organisasi di direktori platform, bukan seluruh pelaku energi Indonesia; isian kosong berarti belum dicatat.',
    'Denominator: organisations in the platform directory, not every energy actor in Indonesia; blanks mean not yet recorded.'];
  B('org-situs', ['/direktori', '/jejaring'], 'pelaku', ['organisasi'], [org.filter((b) => isi(b.situs)).length, org.length],
    ['{p} organisasi di direktori mencantumkan situs resmi.', '{p} organisations in the directory list an official website.'],
    ['Sisanya lebih sulit dihubungi dan diverifikasi.', 'The rest are harder to contact and verify.'], METORG);
  B('org-surya', ['/sektor', '/direktori', '/surya'], 'pelaku', ['organisasi'], hitung(org, (b) => b.kepakaran, (v) => v.includes('surya')),
    ['Dari organisasi yang kepakarannya tercatat, {p} bergerak di surya.', 'Of organisations with recorded expertise, {p} work in solar.'],
    ['Pencari mitra surya punya lebih banyak nama untuk dibandingkan; periksa peran tiap organisasi.', 'Those seeking solar partners have more names to compare; check each organisation\'s role.'], METORG, { tek: 'surya' });
  B('org-panasbumi', ['/sektor', '/jejaring', '/panas-bumi'], 'pelaku', ['organisasi'], hitung(org, (b) => b.kepakaran, (v) => v.includes('panas-bumi')),
    ['Hanya {p} organisasi berkepakaran tercatat yang menyebut panas bumi.', 'Only {p} organisations with recorded expertise mention geothermal.'],
    ['Pilihan mitra panas bumi yang tercatat lebih sempit, jadi penjajakan perlu dimulai lebih awal.', 'Recorded geothermal partner options are narrower, so outreach should start early.'], METORG, { tek: 'panas-bumi' });
  B('org-relasi', ['/jejaring', '/sektor'], 'pelaku', ['organisasi'], [org.filter((b) => isi(b.induk)).length, org.length],
    ['{p} organisasi di direktori tercatat punya induk usaha.', '{p} organisations in the directory have a recorded parent company.'],
    ['Menelusuri induk usaha membantu melihat siapa yang sebenarnya memegang banyak proyek.', 'Tracing parents shows who really holds many projects.'], METORG);
  const orang = baca('orang').baris;
  B('orang-jabat', ['/direktori', '/jejaring'], 'pelaku', ['orang'], hitung(orang, (b) => b.status, (v) => v === 'mantan'),
    ['Dari profil direktori yang status jabatannya tercatat, {p} sudah berstatus mantan.', 'Of directory profiles with a recorded post status, {p} are marked as former holders.'],
    ['Pastikan jabatan terbaru sebelum mengirim surat atau undangan.', 'Confirm the current post before sending a letter or invitation.'],
    ['Penyebut: profil yang status jabatannya tercatat; hanya fakta jabatan publik yang dipakai.', 'Denominator: profiles with a recorded post status; only public job facts are used.']);
  const kv = baca('kerja_vokasi');
  B('vokasi-jawa', ['/kerja'], 'pelaku', ['kerja_vokasi'], hitung(kv.lsp, (b) => b.provinsi, (v) => String(v).startsWith('3')),
    ['{p} lembaga sertifikasi profesi bidang energi terbarukan yang lokasinya tercatat ada di Jawa.', '{p} renewable energy certification bodies with a recorded location are in Java.'],
    ['Tenaga kerja di luar Jawa bisa terbebani ongkos perjalanan untuk sertifikasi.', 'Workers outside Java may bear travel costs to get certified.'],
    ['Penyebut: LSP berskema energi terbarukan yang provinsinya tercatat.', 'Denominator: certification bodies with renewable schemes and a recorded province.']);
  B('vokasi-prodi', ['/kerja'], 'pelaku', ['kerja_vokasi'], hitung(kv.prodi, (b) => b.jenis, (v) => v === 'politeknik'),
    ['{p} program studi energi terbarukan yang terdata diselenggarakan politeknik.', '{p} listed renewable energy study programmes are run by polytechnics.'],
    ['Perusahaan yang mencari teknisi bisa memulai kerja sama magang dengan politeknik.', 'Firms seeking technicians can start internships with polytechnics.'],
    TEPAT(['program studi yang terdata di modul kerja', 'study programmes listed in the jobs module']));
  B('vokasi-lsp-pihak', ['/kerja'], 'pelaku', ['kerja_vokasi'], hitung(kv.lsp, (b) => b.jenis, (v) => v === 'LSP Pihak Ketiga'),
    ['{p} LSP yang terdata adalah pihak ketiga yang terbuka menguji peserta umum.', '{p} listed certification bodies are third-party bodies that can test the general public.'],
    ['Pencari kerja mandiri sebaiknya mencari jenis LSP ini lebih dulu.', 'Independent job seekers should look for this type first.'],
    TEPAT(['LSP yang terdata di modul kerja', 'certification bodies listed in the jobs module']));
  const ino = baca('inovasi').inovasi;
  B('inovasi-purwarupa', ['/teknologi', '/pengetahuan'], 'sektor', ['inovasi'], hitung(ino.filter((b) => b.asal === 'kampus'), (b) => b.status, (v) => v === 'purwarupa'),
    ['{p} inovasi kampus yang tahapnya tercatat masih berupa purwarupa.', '{p} university innovations with a recorded stage are still prototypes.'],
    ['Purwarupa memerlukan mitra uji sebelum bisa dibeli atau ditiru pihak lain.', 'Prototypes need a testing partner before others can buy or copy them.'],
    ['Penyebut: inovasi asal kampus di katalog platform yang statusnya tercatat.', 'Denominator: university innovations in the platform catalogue with a recorded status.']);
  B('inovasi-terpasang', ['/penerapan', '/teknologi'], 'sektor', ['inovasi'], hitung(ino.filter((b) => b.asal === 'kampus'), (b) => b.status, (v) => v === 'terpasang' || v === 'uji lapangan'),
    ['{p} inovasi kampus sudah terpasang atau diuji di lapangan.', '{p} university innovations are installed or being field tested.'],
    ['Inovasi yang sudah diuji di lapangan adalah calon paling siap untuk ditiru daerah lain.', 'Field-tested innovations are the readiest for other regions to copy.'],
    ['Penyebut: inovasi asal kampus yang statusnya tercatat.', 'Denominator: university innovations with a recorded status.']);
  const pen = baca('penerapan/indeks').sektor;
  B('penerapan-kasus', ['/penerapan'], 'sektor', ['penerapan/indeks'], hitung(pen, (b) => b.kasus_n, (v) => v >= 10),
    ['{p} sektor penerapan sudah punya minimal sepuluh contoh kasus untuk dipelajari.', '{p} application sectors already have at least ten case examples to learn from.'],
    ['Sektor dengan contoh sedikit memerlukan uji coba lebih hati-hati.', 'Sectors with few examples call for more careful pilots.'],
    TEPAT(['sektor di halaman penerapan', 'sectors on the application page']));
  B('penerapan-sumber', ['/penerapan', '/kebutuhan'], 'sektor', ['penerapan/indeks'], hitung(pen, (b) => b.sumber_n, (v) => v >= 25),
    ['{p} sektor penerapan ditopang sedikitnya 25 sumber rujukan.', '{p} application sectors rest on at least 25 reference sources.'],
    ['Sektor dengan rujukan tipis layak ditambah bahan sebelum dijadikan dasar program.', 'Thinly referenced sectors deserve more material before programmes are built on them.'],
    TEPAT(['sektor di halaman penerapan', 'sectors on the application page']));
  const am = baca('amdal').baris;
  const METAM = ['Penyebut: pengumuman dokumen lingkungan bidang pembangkit yang terambil dari Amdalnet; bukan seluruh izin lingkungan.',
    'Denominator: power-related environmental document notices retrieved from Amdalnet; not every environmental permit.'];
  B('amdal-ringan', ['/perizinan', '/risiko'], 'aturan', ['amdal'], hitung(am, (b) => b.jenis_dokumen, (v) => v === 'UKL-UPL'),
    ['{p} pengumuman lingkungan untuk pembangkit cukup memakai UKL-UPL, bukan AMDAL penuh.', '{p} environmental notices for power plants use the lighter UKL-UPL instead of a full AMDAL.'],
    ['Jalur dokumen menentukan lama persiapan, jadi periksa golongan usaha lebih dulu.', 'The document route sets preparation time, so check the project class first.'], METAM);
  B('amdal-pusat', ['/perizinan'], 'aturan', ['amdal'], hitung(am, (b) => b.kewenangan, (v) => v === 'Pusat'),
    ['{p} pengumuman lingkungan pembangkit ditangani pemerintah pusat.', '{p} environmental notices for power plants are handled by the central government.'],
    ['Pemerintah daerah tidak selalu menjadi pintu persetujuan lingkungan.', 'Regional governments are not always the door for environmental approval.'], METAM);
  const ber = baca('berita').baris;
  const METBER = ['Penyebut: berita yang tercatat di platform; pilihan media dan kata kunci memengaruhi isinya.',
    'Denominator: news harvested by the platform; outlet and keyword choice shape the set.'];
  B('berita-proyek', ['/berita'], 'sektor', ['berita'], [ber.filter((b) => isi(b.proyek_ids)).length, ber.length],
    ['{p} berita yang terkumpul bisa ditautkan ke proyek tertentu.', '{p} collected news items can be linked to a specific project.'],
    ['Berita lain lebih banyak bicara kebijakan dan rencana umum daripada proyek yang bisa dilacak.', 'The rest speak more of policy and broad plans than of traceable projects.'], METBER);
  B('berita-inggris', ['/berita'], 'sektor', ['berita'], hitung(ber, (b) => b.bahasa, (v) => v === 'en'),
    ['{p} berita di kumpulan ini berbahasa Inggris.', '{p} news items in this collection are in English.'],
    ['Pembaca yang hanya mengikuti media Indonesia bisa melewatkan sorotan dari luar.', 'Readers following only Indonesian media may miss outside coverage.'], METBER);
  B('berita-wilayah', ['/berita'], 'daerah', ['berita'], [ber.filter((b) => isi(b.wilayah)).length, ber.length],
    ['{p} berita menyebut wilayah tertentu yang bisa dipetakan.', '{p} news items mention a specific area that can be mapped.'],
    ['Berita bertanda wilayah membantu dinas dan warga memantau daerahnya sendiri.', 'Area-tagged news helps agencies and residents follow their own region.'], METBER);
  const sp = baca('siaran_pers').baris;
  B('siaran-liputan', ['/siaran-pers', '/tentang'], 'pelaku', ['siaran_pers'], hitung(sp, (b) => b.jenis, (v) => v === 'liputan_kegiatan'),
    ['{p} tulisan di ruang siaran berupa liputan kegiatan, bukan pernyataan sikap.', '{p} items in the press room are event coverage rather than position statements.'],
    ['Pembaca yang mencari posisi resmi perlu memilah jenis tulisannya.', 'Readers looking for official positions need to filter by item type.'],
    TEPAT(['tulisan di ruang siaran', 'items in the press room']));
  B('siaran-media', ['/siaran-pers', '/berita'], 'pelaku', ['siaran_pers'], hitung(sp, (b) => b.jenis, (v) => v === 'liputan_media'),
    ['{p} tulisan di ruang siaran berasal dari liputan media.', '{p} press room items come from media coverage.'],
    ['Liputan media menunjukkan isu mana yang berhasil terdengar di luar organisasi.', 'Media coverage shows which issues carried beyond the organisation.'],
    TEPAT(['tulisan di ruang siaran', 'items in the press room']));
  const kal = baca('kalender').baris;
  B('kalender-meti', ['/kalender', '/tentang'], 'pelaku', ['kalender'], hitung(kal, (b) => [b.mitra, b.penyelenggara].flat().filter(Boolean), (v) => v.some((x) => /\bMETI\b/.test(x))),
    ['{p} entri kalender yang mencantumkan mitra atau penyelenggara melibatkan METI.', '{p} calendar entries naming a partner or organiser involve METI.'],
    ['Kalender memuat juga agenda pihak lain yang bisa dijajaki anggota.', 'The calendar also carries other parties\' events that members can explore.'],
    TEPAT(['entri kalender yang mitra atau penyelenggaranya tercatat', 'calendar entries with a named partner or organiser']));
  B('kalender-aturan', ['/kalender'], 'sektor', ['kalender'], hitung(kal, (b) => b.jenis, (v) => v === 'regulasi'),
    ['{p} entri kalender menandai terbitnya aturan, bukan acara yang bisa dihadiri.', '{p} calendar entries mark a rule being issued rather than an event to attend.'],
    ['Saring menurut jenis bila yang dicari adalah forum untuk hadir.', 'Filter by type when looking for forums to attend.'],
    TEPAT(['entri kalender platform', 'platform calendar entries']));
  const pus = baca('pustaka').baris;
  B('pustaka-kajian', ['/pustaka', '/topik'], 'sektor', ['pustaka'], hitung(pus, (b) => b.jenis, (v) => v !== 'regulasi'),
    ['Hanya {p} dokumen pustaka yang berupa kajian, laporan, panduan, atau paparan.', 'Only {p} library documents are studies, reports, guides or presentations.'],
    ['Pustaka saat ini kuat di naskah aturan; bahan analisis masih perlu ditambah.', 'The library is currently strong on legal texts; analysis material still needs adding.'],
    TEPAT(['dokumen di pustaka', 'documents in the library']));
  B('pustaka-inggris', ['/pustaka'], 'sektor', ['pustaka'], hitung(pus, (b) => b.bahasa, (v) => v === 'en'),
    ['{p} dokumen pustaka tersedia dalam bahasa Inggris.', '{p} library documents are available in English.'],
    ['Mitra asing akan memerlukan ringkasan terjemahan untuk sebagian besar rujukan.', 'Foreign partners will need translated summaries for most references.'],
    TEPAT(['dokumen di pustaka', 'documents in the library']));
  B('pustaka-tautan', ['/pustaka', '/setor-dokumen'], 'sektor', ['pustaka'], [pus.filter((b) => !isi(b.url)).length, pus.length],
    ['{p} dokumen pustaka belum punya tautan sumber publik.', '{p} library documents have no public source link yet.'],
    ['Pemilik dokumen bisa membantu dengan menyetor tautan resminya.', 'Document owners can help by submitting an official link.'],
    TEPAT(['dokumen di pustaka', 'documents in the library']));
  const sej = baca('sejarah').peristiwa;
  B('sejarah-baru', ['/sejarah'], 'sektor', ['sejarah'], hitung(sej, (b) => b.tahun, (v) => v >= 2010),
    ['{p} tonggak sejarah energi terbarukan yang dipilih terjadi sejak 2010.', '{p} selected renewable energy milestones happened since 2010.'],
    ['Sebagian besar ceritanya masih muda, jadi banyak hasilnya baru bisa dinilai nanti.', 'Much of the story is recent, so many outcomes can only be judged later.'],
    TEPAT(['peristiwa yang dipilih untuk linimasa sejarah', 'events chosen for the history timeline']));
  B('sejarah-bukti', ['/sejarah', '/metode'], 'sektor', ['sejarah'], hitung(sej, (b) => b.bukti, (v) => v === 'resmi'),
    ['{p} peristiwa di linimasa sejarah didukung sumber resmi.', '{p} events in the history timeline are backed by official sources.'],
    ['Peristiwa lama lebih sering bersandar pada ensiklopedia atau media.', 'Older events more often rest on encyclopaedias or media.'],
    TEPAT(['peristiwa di linimasa sejarah', 'events in the history timeline']));
  B('sejarah-aturan', ['/sejarah', '/kebijakan'], 'sektor', ['sejarah'], hitung(sej, (b) => b.kat, (v) => v === 'regulasi' || v === 'kelembagaan'),
    ['{p} tonggak sejarah yang dipilih berupa aturan atau pembentukan lembaga, bukan pembangunan fisik.', '{p} selected milestones are rules or institutions rather than physical builds.'],
    ['Perjalanan energi terbarukan dibentuk kebijakan sama kuatnya dengan proyek.', 'Policy has shaped the renewable story as much as projects have.'],
    TEPAT(['peristiwa di linimasa sejarah', 'events in the history timeline']));
  const keb = baca('kebutuhan').praktik;
  B('praktik-asia', ['/kebutuhan', '/pengetahuan'], 'sektor', ['kebutuhan'], hitung(keb, (b) => b.negara, (v) => ['IN', 'CN', 'VN', 'TH', 'PH', 'MY', 'SG', 'JP', 'KR', 'BD'].includes(v)),
    ['{p} praktik baik yang dikumpulkan berasal dari negara Asia.', '{p} collected good practices come from Asian countries.'],
    ['Contoh dari Asia sering lebih dekat kondisinya, meski tetap perlu disesuaikan.', 'Asian examples are often closer in conditions, though still need adapting.'],
    TEPAT(['praktik baik di halaman kebutuhan', 'good practices on the needs page']));
  const pan = baca('panduan').mitos;
  B('mitos-salah', ['/panduan', '/pengetahuan'], 'sektor', ['panduan'], hitung(pan, (b) => b.vonis, (v) => v === 'salah'),
    ['{p} anggapan umum yang diuji di halaman panduan ternyata salah.', '{p} common beliefs tested on the guides page turn out to be false.'],
    ['Periksa anggapan lama sebelum menolak atau menerima usulan energi terbarukan.', 'Check old beliefs before rejecting or accepting a renewable proposal.'],
    TEPAT(['anggapan yang dipilih untuk diuji, bukan survei pendapat', 'beliefs chosen for testing, not an opinion survey']));
  const kat = baca('katalog_data').berkas;
  B('katalog-csv', ['/data'], 'sektor', ['katalog_data'], [kat.filter((b) => isi(b.csv)).length, kat.length],
    ['{p} berkas di katalog data bisa diunduh sebagai tabel CSV.', '{p} files in the data catalogue can be downloaded as CSV tables.'],
    ['Berkas CSV bisa langsung diolah di lembar kerja tanpa pemrograman.', 'CSV files can be worked in a spreadsheet without programming.'],
    TEPAT(['berkas di katalog data', 'files in the data catalogue']));
  B('katalog-lisensi', ['/data'], 'sektor', ['katalog_data'], [kat.filter((b) => !isi(b.lisensi)).length, kat.length],
    ['{p} berkas data belum mencantumkan lisensi di katalog.', '{p} data files state no licence in the catalogue.'],
    ['Sebelum menerbitkan ulang, telusuri ketentuan sumber aslinya.', 'Before republishing, check the terms of the original source.'],
    TEPAT(['berkas di katalog data', 'files in the data catalogue']));
  const idx = baca('indeks').proyek;
  B('indeks-tipis', ['/indeks', '/metode'], 'proyek', ['indeks'], hitung(idx, (b) => b.kategori, (v) => v === 'data_tipis'),
    ['Data {p} proyek terlalu tipis untuk dinilai sehat atau bermasalah dengan yakin.', 'Data on {p} projects is too thin to call them healthy or troubled with confidence.'],
    ['Skor pada proyek berdata tipis sebaiknya dipakai untuk mencari data, bukan untuk memvonis.', 'Scores for thin-data projects should prompt data gathering, not verdicts.'],
    ['Penyebut: proyek yang masuk indeks platform; indeks berstatus hipotesis.', 'Denominator: projects in the platform index; the index is a hypothesis.']);
  const pasar = baca('pasar');
  const langkah = (titik, k) => titik.slice(1).map((t, i) => t[k] - titik[i][k]);
  B('modul-turun', ['/pasar', '/surya'], 'pasar', ['pasar'], hitung(langkah(pasar.modul.titik, 'y'), (v) => v, (v) => v < 0),
    ['Harga modul surya dunia turun dalam {p} pergantian tahun yang tercatat.', 'World solar module prices fell in {p} recorded year-on-year steps.'],
    ['Arah jangka panjangnya turun, tetapi ada tahun yang naik sehingga anggaran perlu cadangan.', 'The long trend is down, yet some years rose, so budgets need a buffer.'],
    ['Penyebut: selisih antar titik harga tahunan berurutan (USD per watt, IRENA lewat Our World in Data).', 'Denominator: differences between consecutive yearly price points (USD per watt, IRENA via Our World in Data).']);
  B('karbon-harga-turun', ['/pasar', '/karbon'], 'pasar', ['pasar'], hitung(langkah(pasar.karbon.titik, 'nilai'), (v) => v, (v) => v < 0),
    ['Harga karbon di bursa turun dibanding bulan tercatat sebelumnya pada {p} pergantian bulan.', 'The exchange carbon price fell from the previous recorded month in {p} monthly steps.'],
    ['Pendapatan karbon sebaiknya tidak dijadikan penopang utama kelayakan proyek.', 'Carbon revenue should not be the main prop of a project\'s viability.'],
    ['Penyebut: selisih antar bulan tercatat harga karbon (rupiah per ton setara CO2). Volume bulanan bisa sangat kecil.', 'Denominator: differences between recorded monthly carbon prices (rupiah per tonne CO2 equivalent). Monthly volume can be very thin.']);
  const ra = baca('ruang_analisis').baris;
  B('analisis-peta', ['/ruang-analisis', '/insight'], 'sektor', ['ruang_analisis'], hitung(ra, (b) => b.bentuk, (v) => v === 'peta' || v === 'sebar' || v === 'panas'),
    ['{p} analisis siap pakai membandingkan banyak daerah atau variabel sekaligus lewat peta, sebaran, atau peta panas.', '{p} ready-made analyses compare many places or variables at once through maps, scatter plots or heatmaps.'],
    ['Gunakan untuk mencari daerah yang menyimpang dari pola, lalu periksa datanya.', 'Use them to spot places that break the pattern, then check their data.'],
    TEPAT(['analisis di ruang analisis', 'analyses in the analysis room']));
  const topik = baca('topik/indeks').topik;
  B('topik-pakar', ['/topik', '/pengetahuan'], 'sektor', ['topik/indeks'], hitung(topik, (b) => b.hitung?.pakar, (v) => v >= 20),
    ['{p} topik sudah terhubung dengan sedikitnya 20 pakar.', '{p} topics are linked to at least 20 experts.'],
    ['Topik dengan sedikit pakar perlu penjaringan narasumber lebih dulu.', 'Topics with few experts need speaker scouting first.'],
    TEPAT(['topik di halaman topik', 'topics on the topics page']));
  const tabel = baca('dokumen_data').dokumen.flatMap((x) => x.tabel);
  B('tabel-tinjau', ['/dokumen-data', '/data'], 'sektor', ['dokumen_data'], hitung(tabel, (b) => b.perlu_tinjau, (v) => v > 0),
    ['{p} tabel hasil ekstraksi dokumen masih memuat baris yang perlu ditinjau.', '{p} tables extracted from documents still contain rows needing review.'],
    ['Cocokkan baris bertanda dengan halaman dokumen asli sebelum mengutipnya.', 'Check flagged rows against the original document page before quoting them.'],
    TEPAT(['tabel yang diekstrak', 'extracted tables']));
  const sk = baca('sumber_katalog').baris;
  B('sumber-lisensi', ['/metode', '/data'], 'sektor', ['sumber_katalog'], [sk.filter((b) => isi(b.lisensi)).length, sk.length],
    ['{p} sumber data utama mencantumkan ketentuan pemakaiannya.', '{p} main data sources state their terms of use.'],
    ['Ketentuan sumber menentukan boleh tidaknya data disebarkan ulang.', 'Source terms decide whether data may be redistributed.'],
    TEPAT(['sumber di katalog sumber', 'entries in the source catalogue']));
  const rm = baca('roadmap').PROGRAM;
  B('roadmap-pasti', ['/roadmap', '/tentang'], 'sektor', ['roadmap'], hitung(rm, (b) => b.kelas, (v) => v === 'Pasti'),
    ['{p} program roadmap METI berkelas pasti jalan; sisanya bersyarat.', '{p} METI roadmap programmes are firm; the rest are conditional.'],
    ['Program bersyarat baru dimulai bila dana atau mitranya tersedia.', 'Conditional programmes start only when funding or partners are available.'],
    TEPAT(['program dalam roadmap', 'programmes in the roadmap']));
  B('roadmap-baru', ['/roadmap'], 'sektor', ['roadmap'], hitung(rm, (b) => b.status, (v) => v === 'Baru'),
    ['{p} program roadmap merupakan inisiatif baru.', '{p} roadmap programmes are new initiatives.'],
    ['Inisiatif baru belum punya rekam jalan, sehingga tonggak awalnya perlu diawasi.', 'New initiatives have no track record, so early milestones need watching.'],
    TEPAT(['program dalam roadmap', 'programmes in the roadmap']));
  B('roadmap-tergantung', ['/roadmap'], 'sektor', ['roadmap'], [rm.filter((b) => isi(b.tergantung)).length, rm.length],
    ['{p} program roadmap bergantung pada program lain untuk bisa jalan.', '{p} roadmap programmes depend on another programme to proceed.'],
    ['Keterlambatan satu program dapat merambat ke program yang menunggunya.', 'A delay in one programme can spread to those waiting on it.'],
    TEPAT(['program dalam roadmap', 'programmes in the roadmap']));
  const prd = baca('produk_meti').baris;
  B('produk-kegiatan', ['/produk-meti'], 'pelaku', ['produk_meti'], hitung(prd, (b) => b.jenis, (v) => v === 'kegiatan'),
    ['{p} produk yang terdaftar berupa kegiatan.', '{p} listed products are activities.'],
    ['Kegiatan membangun jejaring, tetapi keluarannya perlu dicatat agar bisa dikutip.', 'Activities build networks, but their outputs need recording to be quotable.'],
    TEPAT(['produk yang terdaftar di halaman produk', 'products listed on the products page']));
  B('produk-sikap', ['/produk-meti'], 'pelaku', ['produk_meti'], hitung(prd, (b) => b.jenis, (v) => v === 'sikap' || v === 'masukan' || v === 'roadmap'),
    ['{p} produk METI yang terdaftar berupa sikap, masukan kebijakan, atau peta jalan.', '{p} listed METI products are positions, policy inputs or roadmaps.'],
    ['Produk jenis ini yang paling bisa dikutip saat membahas kebijakan.', 'These are the most quotable in policy discussion.'],
    TEPAT(['produk yang terdaftar di halaman produk', 'products listed on the products page']));
  const mw = baca('meti-wilayah').provinsi;
  B('meti-wilayah-orang', ['/meti-wilayah'], 'daerah', ['meti-wilayah'], [mw.filter((b) => isi(b.individu)).length, mw.length],
    ['Baru {p} provinsi yang punya anggota perorangan METI tercatat.', 'Only {p} provinces have recorded individual METI members.'],
    ['Provinsi lainnya bisa menjadi prioritas penjajakan keanggotaan.', 'The remaining provinces can be priorities for membership outreach.'],
    TEPAT(['semua provinsi', 'all provinces']));

  // ---------- potensi, energi laut, belajar dari Uruguay ----------
  const sd = baca('potensi/dunia').sumber_daya;
  const anggapan = sd.flatMap((x) => x.klaim);
  B('potensi-klaim-keliru', ['/potensi', '/pengetahuan'], 'sektor', ['potensi/dunia'], hitung(anggapan, (k) => k.nilai, (v) => v === "keliru"),
    ['{p} anggapan umum tentang kekayaan energi dan mineral Indonesia yang diperiksa ternyata keliru.', '{p} common beliefs about Indonesia\'s energy and mineral wealth turned out to be wrong when checked.'],
    ['Periksa ukuran dan tahunnya sebelum mengutip peringkat dunia, karena cadangan, produksi, dan kapasitas sering tertukar.', 'Check the measure and year before quoting a world rank, because reserves, output and capacity are often mixed up.'],
    TEPAT(['anggapan yang dipilih penyusun lalu dicocokkan dengan sumber terbuka; bukan sampel acak', 'beliefs picked by the authors and checked against open sources; not a random sample']));
  B('potensi-tiga-besar', ['/potensi', '/rantai-global'], 'sektor', ['potensi/dunia'], [sd.filter((x) => x.ukuran.some((u) => u.peringkat_dunia >= 1 && u.peringkat_dunia <= 3)).length, sd.length],
    ['Indonesia masuk tiga besar dunia pada {p} sumber daya yang dibahas.', 'Indonesia ranks in the world top three for {p} resources covered.'],
    ['Peringkat tinggi di bahan mentah belum berarti kuat di pabrik dan teknologinya.', 'A high rank in raw resources does not mean strength in manufacturing and technology.'],
    TEPAT(['sumber daya di halaman potensi; peringkat bisa berupa cadangan, produksi, atau kapasitas terpasang', 'resources on the potential page; the rank may refer to reserves, output or installed capacity']));
  const kini = (x) => x.nilai && Object.values(x.nilai);
  const bijih = baca('potensi/lapisan').lapisan.find((x) => x.id === 'nikel_cadangan');
  B('potensi-nikel-provinsi', ['/potensi', '/industri'], 'daerah', ['potensi/lapisan'], [kini(bijih).filter((v) => v != null).length, kini(bijih).length],
    ['Hanya {p} provinsi yang punya cadangan nikel tercatat.', 'Only {p} provinces have recorded nickel reserves.'],
    ['Manfaat dan dampak tambang nikel terpusat di sedikit daerah, sehingga pembagian hasil dan pemulihan lahan perlu perhatian khusus.', 'Benefits and harm from nickel mining fall on few regions, so revenue sharing and land restoration need close attention.'],
    TEPAT(['semua provinsi; yang kosong tidak punya angka di neraca, belum tentu tidak punya bijih', 'all provinces; blanks have no figure in the balance sheet, not necessarily no ore']));
  const laut = baca('energi_laut');
  B('laut-dunia-berhenti', ['/energi-laut', '/risiko'], 'proyek', ['energi_laut'], hitung(laut.dunia, (x) => x.status, (v) => v === 'berhenti'),
    ['{p} proyek energi laut dunia yang dibahas sudah berhenti.', '{p} ocean energy projects covered worldwide have stopped.'],
    ['Alat di laut sering kalah oleh kerusakan dan habisnya dana, jadi proyek percontohan perlu dana perawatan sejak awal.', 'Devices at sea often lose to damage and to money running out, so pilots need maintenance funding from the start.'],
    TEPAT(['proyek yang dipilih penyusun sebagai pelajaran; sebagian memang uji coba berjangka waktu', 'projects picked by the authors as lessons; some were time-limited trials by design']));
  B('laut-indonesia-rencana', ['/energi-laut'], 'proyek', ['energi_laut'], hitung(laut.indonesia, (x) => x.status, (v) => v === 'rencana'),
    ['{p} kegiatan energi laut di Indonesia yang tercatat masih berupa rencana, dan belum satu pun beroperasi komersial.', '{p} recorded ocean energy activities in Indonesia are still plans, and none operates commercially.'],
    ['Pengumuman kerja sama belum sama dengan pembangkit; tanyakan kontrak listrik dan dananya.', 'A cooperation announcement is not a power plant; ask about the power contract and the funding.'],
    TEPAT(['kegiatan energi ombak, arus, dan panas laut yang ditemukan di sumber terbuka', 'wave, current and ocean thermal activities found in open sources']));
  const lok = laut.gelombang.lokasi;
  B('laut-ombak-kuat', ['/energi-laut', '/cek-lokasi'], 'daerah', ['energi_laut'], hitung(lok, (x) => x.kw_per_m, (v) => v >= 15),
    ['{p} titik pantai yang dihitung punya daya ombak sedikitnya 15 kW per meter.', '{p} coastal points modelled have at least 15 kW of wave power per metre.'],
    ['Titik kuat umumnya menghadap Samudra Hindia; pengukuran di lapangan tetap wajib sebelum memilih tapak.', 'Strong points mostly face the Indian Ocean; field measurement is still essential before choosing a site.'],
    ['Penyebut: titik yang dipilih penyusun. Nilainya hitungan model cuaca 2021-2025 pada kisi sekitar 50 km, bukan pengukuran pelampung.', 'Denominator: points picked by the authors. Values come from 2021-2025 weather model data on a grid of about 50 km, not buoy measurements.']);
  const dk = baca('uruguay/dana-kerja');
  B('uruguay-keahlian-tanpa-data', ['/jalan-uruguay', '/kerja'], 'pelaku', ['uruguay/dana-kerja'], [dk.keahlian.filter((x) => /^Belum ditemukan data jumlah/.test(x.tersedia_kini.id)).length, dk.keahlian.length],
    ['Jumlah tenaga ahli yang tersedia sekarang belum ditemukan untuk {p} keahlian yang dibutuhkan transisi.', 'No current headcount was found for {p} skills the transition needs.'],
    ['Tanpa data jumlah orang, target pelatihan hanya tebakan; pendataan keahlian perlu didahulukan.', 'Without headcounts, training targets are guesses; a skills survey should come first.'],
    TEPAT(['keahlian yang dibahas di halaman belajar dari Uruguay', 'skills covered on the learning from Uruguay page']));
  B('uruguay-dana-siap', ['/jalan-uruguay', '/investasi'], 'sektor', ['uruguay/dana-kerja'], hitung(dk.dana, (x) => x.kesiapan, (v) => v >= 3),
    ['{p} sumber dana yang dibahas dinilai cukup siap dipakai (skor 3 dari 4).', '{p} funding sources covered are rated fairly ready to use (score 3 of 4).'],
    ['Mulailah dari sumber yang siap sambil membenahi syarat pada sumber lainnya.', 'Start with the ready sources while fixing the conditions on the others.'],
    ['Penyebut: sumber dana di halaman belajar dari Uruguay. Kesiapan adalah penilaian penyusun, bukan pernyataan pemberi dana.', 'Denominator: funding sources on the learning from Uruguay page. Readiness is the authors\' judgement, not a statement by the funders.']);

  butir.sort((a, b) => a.id.localeCompare(b.id, 'en'));
  // Mandarin: per kalimat, dari pola kalimat Inggris (data/angka_bicara_zh.json). Pola yang belum ada = tanpa zh, layar memakai en.
  const { pola, provinsi } = JSON.parse(fs.readFileSync(path.join(AKAR, 'data/angka_bicara_zh.json'), 'utf8'));
  for (const b of butir) for (const k of ['kalimat', 'arti', 'metode']) { const z = zhKan(b[k].en, pola, provinsi); if (z !== null) b[k].zh = z; }
  return { lapis: 'publik', dibangun_pada: tanggal, butir, rasio };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const tanggal = process.argv.find((a) => a.startsWith('--tanggal='))?.slice(10) ?? new Date().toISOString().slice(0, 10);
  const d = bangun(tanggal);
  fs.writeFileSync(path.join(AKAR, 'public/data/angka_bicara.json'), JSON.stringify(d) + '\n');
  console.log(d.butir.length, 'butir,', d.rasio.length, 'rasio');
}
