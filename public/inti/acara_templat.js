// acara_templat.js: templat ruang acara (R-1), murni dan dipakai peramban serta Worker. Isinya kunci i18n, bukan teks.
// tugas: [kunci, hari sebelum mulai]; angka negatif = sesudah acara.
export const BAGIAN = ["agenda", "peserta", "kursi", "bahan", "risalah", "setoran", "sponsor", "booth", "mou", "rekomendasi", "tugas", "hitung_mundur", "daring", "penilaian", "temu"];

const tugas = (...d) => d.map(([k, hari]) => ["acara.tugas." + k, hari]);
const sesi = (...d) => d.map((k) => "acara.sesi." + k);
const kelompok = (...d) => d.map((k) => "acara.kelompok." + k);
const DASAR = ["agenda", "peserta", "bahan", "tugas", "hitung_mundur"];

export const TEMPLAT = {
  rakernas: {
    bagian: [...DASAR, "kursi", "risalah", "setoran", "sponsor", "rekomendasi", "daring"],
    sesi: sesi("registrasi", "pembukaan", "paparan", "sidang_komisi", "pleno", "penutupan"),
    kelompok: kelompok("pimpinan", "pengurus", "wilayah", "tamu"),
    tugas: tugas(["panitia", 90], ["tempat", 75], ["undangan", 30], ["setoran", 21], ["bahan", 7], ["daftar_hadir", 1], ["risalah", -7], ["laporan", -30],
      // butir 64: naskah demo dan daftar periksa peluncuran
      ["naskah_demo", 14], ["periksa_akun", 7], ["periksa_isi", 3], ["gladi_demo", 3], ["periksa_cadangan", 1]),
  },
  munas: {
    bagian: [...DASAR, "kursi", "risalah", "setoran", "sponsor", "rekomendasi", "daring"],
    sesi: sesi("registrasi", "pembukaan", "pengesahan_tata_tertib", "laporan_pertanggungjawaban", "sidang_komisi", "pemilihan", "penutupan"),
    kelompok: kelompok("peserta_sah", "peninjau", "tamu"),
    tugas: tugas(["panitia", 120], ["pemberitahuan", 90], ["peserta_sah", 45], ["pencalonan", 45], ["undangan", 30], ["bahan", 14], ["daftar_hadir", 1], ["risalah", -14], ["serah_terima", -30]),
  },
  konferensi: {
    bagian: [...DASAR, "kursi", "sponsor", "booth", "mou", "rekomendasi", "daring", "penilaian", "temu"],
    sesi: sesi("registrasi", "pembukaan", "pleno", "panel", "pameran", "penutupan"),
    kelompok: kelompok("pimpinan", "pembicara", "sponsor", "peserta", "tamu"),
    tugas: tugas(["panitia", 180], ["tempat", 150], ["sponsor", 120], ["pembicara", 90], ["undangan", 45], ["bahan", 7], ["daftar_hadir", 1], ["laporan", -30], ["mou_30", -30], ["mou_90", -90]),
  },
  seminar: {
    bagian: [...DASAR, "sponsor", "rekomendasi", "daring"],
    sesi: sesi("registrasi", "paparan", "diskusi", "penutupan"),
    kelompok: kelompok("pembicara", "peserta", "tamu"),
    tugas: tugas(["pembicara", 30], ["undangan", 21], ["bahan", 3], ["daftar_hadir", 1], ["laporan", -14]),
  },
  pelantikan: {
    bagian: [...DASAR, "kursi", "daring"],
    sesi: sesi("registrasi", "pembacaan_sk", "pelantikan", "sambutan", "penutupan"),
    kelompok: kelompok("dilantik", "pimpinan", "tamu"),
    tugas: tugas(["sk", 30], ["undangan", 21], ["tempat", 21], ["daftar_hadir", 1], ["laporan", -14]),
  },
  // butir 75: turnamen (misalnya golf); acara lampau dimuat sebagai arsip berstatus selesai
  turnamen: {
    bagian: [...DASAR, "sponsor"],
    sesi: sesi("registrasi", "pertandingan", "penyerahan_hadiah", "penutupan"),
    kelompok: kelompok("peserta", "sponsor", "tamu"),
    tugas: tugas(["panitia", 60], ["tempat", 45], ["sponsor", 45], ["undangan", 21], ["daftar_hadir", 1], ["laporan", -14]),
  },
  rapat: {
    bagian: ["agenda", "peserta", "bahan", "risalah", "tugas", "hitung_mundur", "daring"],
    sesi: sesi("pembukaan", "pembahasan", "putusan"),
    kelompok: kelompok("pengurus"),
    tugas: tugas(["undangan", 7], ["bahan", 3], ["risalah", -3]),
  },
};
export const TEMPLAT_KODE = Object.keys(TEMPLAT);
