// Indeks kemudahan perizinan per provinsi (Hipotesis): komponen dari data repo; komponen tanpa data dikeluarkan dari skor.
// Pakai: node scripts/pipa/perizinan_indeks.mjs  -> public/data/perizinan_provinsi.json
import fs from 'node:fs';
import path from 'node:path';

const AKAR = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const baca = (f) => JSON.parse(fs.readFileSync(path.join(AKAR, 'public/data', f), 'utf-8'));
const norma = (s) => String(s).toLowerCase().replace(/[^a-z]/g, '');
const wilayah = baca('wilayah.json').baris;
const kodeNama = new Map(wilayah.map((w) => [norma(w.nama), w.kode]));
const ALIAS = { diyogyakarta: '34', daerahistimewayogyakarta: '34', daerahkhususibukotajakarta: '31', banggkabelitung: '19', bangkabelitung: '19' };
const kode = (s) => kodeNama.get(norma(s)) || ALIAS[norma(s)] || null;

// OSS tidak diberi bobot: tidak ada data publik per provinsi, jadi komponennya selalu kosong.
export const BOBOT = { rued: 30, perda: 25, wkp: 20, berita: 15 };
const ruedJson = baca('rued.json'), rued = ruedJson.baris, regulasi = baca('regulasi.json').baris, wkp = baca('wkp.json').baris, berita = baca('berita.json').baris;
const idRued = new Set([...rued, ...(ruedJson.riwayat || [])].map((r) => r.perda_id));
const EBT = new Set(['perencanaan', 'perizinan', 'karbon', 'penyimpanan', 'surya', 'bioenergi', 'insentif', 'hidro', 'panas_bumi', 'efisiensi', 'energi_baru_umum', 'harga']);
// Bukan dokumen pendukung perizinan: pencabutan, peraturan yang sudah dicabut, formasi jabatan, pembentukan perusahaan daerah.
const BUKAN = /^pencabutan\b|formasi jabatan|pembentukan perusahaan daerah/i;
const kunciCabut = (r, nomor, tahun) => `${r.instansi_penerbit}|${Number(nomor)}|${tahun}`;
const dicabut = new Set(regulasi.map((r) => { const m = /^pencabutan .*?nomor (\d+) tahun (\d{4})/i.exec(r.judul); return m && kunciCabut(r, m[1], m[2]); }).filter(Boolean));
const perdaProv = new Map();
for (const r of regulasi) {
  if (r.jenis !== 'perda' || idRued.has(r.id) || !/^Pemerintah Provinsi /.test(r.instansi_penerbit || '')) continue;
  // perda ketenagalistrikan bertopik "jaringan": mengatur izin usaha listrik, jadi ikut dihitung
  if (!(r.topik || []).some((t) => EBT.has(t) || (t === 'jaringan' && /listrik/i.test(r.judul)))) continue;
  if (BUKAN.test(r.judul) || dicabut.has(kunciCabut(r, r.nomor, r.tahun))) continue;
  const k = kode(r.instansi_penerbit.replace('Pemerintah Provinsi ', ''));
  if (k) (perdaProv.get(k) || perdaProv.set(k, []).get(k)).push({ id: r.id, judul: r.judul, tahun: r.tahun, url: r.url_sumber, pdf: r.url_pdf });
}
const maksPerda = Math.max(1, ...[...perdaProv.values()].map((v) => v.length));
// kendala izin dari berita: judul memuat kata izin DAN nama provinsi (atau singkatan ESDM Jateng dst.)
const SINGK = { jateng: '33', jabar: '32', jatim: '35', sumut: '12', sumbar: '13', sumsel: '16', kalbar: '61', kaltim: '64', kalsel: '63', kalteng: '62', sulsel: '73', sulut: '71', sulteng: '72', ntb: '52', ntt: '53', diy: '34' };
const kata = /\b(izin|perizinan|amdal|pbg|rekomendasi)\b/i;
const beritaProv = new Map();
for (const b of berita) {
  if (!kata.test(b.judul || '')) continue;
  const tj = norma(b.judul), ks = new Set();
  for (const w of wilayah) if (tj.includes(norma(w.nama))) ks.add(w.kode);
  for (const [s, k] of Object.entries(SINGK)) if (new RegExp('\\b' + s + '\\b', 'i').test(b.judul)) ks.add(k);
  for (const k of ks) (beritaProv.get(k) || beritaProv.set(k, []).get(k)).push({ judul: b.judul, media: b.media, terbit: (b.terbit || '').slice(0, 10), url: b.url });
}
const wkpProv = new Map();
for (const w of wkp) { const k = kode(w.provinsi || ''); if (k) (wkpProv.get(k) || wkpProv.set(k, []).get(k)).push({ nama: w.nama, jenis: w.jenis, status: w.status }); }

const baris = wilayah.map((w) => {
  const rr = rued.find((r) => kode(r.provinsi) === w.kode);
  const pd = perdaProv.get(w.kode) || [], ber = beritaProv.get(w.kode) || [], wk = wkpProv.get(w.kode) || [];
  const komp = {
    rued: { skor: rr ? (rr.target != null ? 100 : 60) : null, nilai: rr ? { perda: rr.perda, tahun: Number(String(rr.perda).split('/')[1]) || null, target_angka: rr.target != null, url: rr.sumber_url, pdf: rr.url_pdf } : null, catatan: rr ? null : 'belum tercatat di direktori' },
    perda: { skor: pd.length ? Math.round((Math.min(pd.length, maksPerda) / maksPerda) * 100) : null, nilai: { n: pd.length, daftar: pd }, catatan: pd.length ? null : 'belum ada data' },
    wkp: wk.length ? { skor: wk.some((x) => x.status === 'lelang') ? 100 : wk.some((x) => ['produksi', 'pengembangan'].includes(x.status)) ? 80 : 50, nilai: { n: wk.length, daftar: wk } } : { skor: null, nilai: null, catatan: 'tidak ada WKP tercatat' },
    berita: ber.length ? { skor: Math.max(0, 100 - 40 * ber.length), nilai: { n: ber.length, daftar: ber.slice(0, 3) } } : { skor: null, nilai: null, catatan: 'tidak ada berita kendala izin' },
    oss: { skor: null, nilai: null, catatan: 'belum ada data publik' },
  };
  const hitung = (tanpa) => {
    let b = 0, s = 0, n = 0;
    for (const [k, v] of Object.entries(komp)) if (v.skor != null && k !== tanpa) { b += BOBOT[k]; s += v.skor * BOBOT[k]; n++; }
    return { b, skor: n >= 2 ? Math.round(s / b) : null }; // satu komponen saja belum cukup untuk memeringkat
  };
  const semua = hitung();
  // lelang panas bumi tidak berarti apa-apa bagi proyek surya atau bayu: investasi.mjs dan lokasi_hijau.mjs memakai skor kedua untuk selain panas bumi
  return { kode: w.kode, nama: w.nama, skor: semua.skor, skor_non_panas_bumi: hitung('wkp').skor, bobot_terpakai: semua.b, komponen: komp };
});
// Tanpa peringkat: bobot terisi berbeda antarprovinsi. /perizinan hanya menampilkan ada atau tidaknya dokumen; skor tinggal sebagai masukan Hipotesis pipa lain.
const out = {
  lapis: 'publik', dibangun_pada: new Date().toISOString().slice(0, 10), hipotesis: true, bobot: BOBOT,
  metode: 'Skor 0-100 = rata-rata tertimbang komponen yang punya data; komponen tanpa data dikeluarkan dan bobot dibagi ulang; provinsi dengan kurang dari dua komponen berdata tidak diberi skor. Hipotesis: bukan ukuran resmi kemudahan berusaha.',
  celah: [
    'Rata-rata lama izin realisasi tidak tersedia sebagai data publik (OSS tidak menerbitkan); hanya 3 pasangan AMDAL-COD di halaman izin dan kontrak, terlalu sedikit: tidak dipakai.',
    'Data layanan OSS dan PTSP daerah belum tersedia, sehingga tidak dihitung untuk semua provinsi.',
    'RUED dan perda pendukung dihitung dari yang tercatat di direktori METI; provinsi tanpa catatan bukan berarti tidak punya perda.',
    'Berita kendala izin: pencocokan judul dengan kata izin dan nama provinsi, jumlah sedikit.',
  ],
  sumber: [
    { judul: 'JDIH BPK: perda RUED dan perda provinsi', url: 'https://peraturan.bpk.go.id/', penerbit: 'BPK RI' },
    { judul: 'Daftar kurasi WKP dan lelang panas bumi', url: '/data/wkp.json', penerbit: 'METI (kurasi dari berita dan dokumen resmi)' },
  ],
  baris,
};
if (process.argv[1] === new URL(import.meta.url).pathname) {
  fs.writeFileSync(path.join(AKAR, 'public/data/perizinan_provinsi.json'), JSON.stringify(out) + '\n');
  console.log('perizinan:', baris.length, 'provinsi; perda>0:', baris.filter((r) => r.komponen.perda.nilai.n).length, 'wkp:', wkpProv.size, 'berita:', beritaProv.size, 'rued:', baris.filter((r) => r.komponen.rued.nilai).length);
}
