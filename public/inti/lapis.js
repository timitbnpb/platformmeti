/* Klasifikasi informasi: satu sumber untuk "siapa boleh melihat apa" (murni, tanpa DOM). Dipakai tab Lapis akses di /admin dan dijaga tests/lapis.test.mjs.
   Ini peta, bukan penjaga: yang menolak tetap server (gerbang masuk di src/worker.js dan peran di src/hak.js).
   Lima lapis dari paling terbuka: publik, akun (sudah masuk), anggota (KTA berlaku), pengelola (staf, wilayah, atau pemilik halaman), admin. */
import { SEMUA } from "/inti/peta_situs.js";

export const LAPIS = ["publik", "akun", "anggota", "pengelola", "admin"];
/* Halaman yang lebih sempit daripada "akun". Selebihnya: publik bila bertanda publik di peta situs, lainnya akun. */
const SEMPIT = { "/admin": "admin", "/otorisasi": "pengelola", "/portal": "pengelola", "/meti-wilayah-kelola": "pengelola", "/kelola-halaman": "pengelola", "/direktori-anggota": "anggota" };
/* Usulan halaman yang layak dibuka untuk umum: hanya angka agregat, dokumen resmi, atau informasi organisasi yang memang sudah publik; tanpa data orang. Belum dibuka sampai diputuskan pengurus. */
export const USULAN_PUBLIK = ["/pasar", "/kebutuhan", "/pengetahuan", "/panduan", "/target", "/regulasi", "/kalender", "/siaran-pers", "/metode", "/sejarah", "/produk-meti", "/meti-wilayah", "/baru"];
export const lapisHalaman = (x) => SEMPIT[x.jalur] ?? (x.publik ? "publik" : "akun");
export const halaman = () => SEMUA.filter((x) => x.jalur !== "/404").map((x) => ({ jalur: x.jalur, ikon: x.ikon, lapis: lapisHalaman(x), usulan: USULAN_PUBLIK.includes(x.jalur) ? "publik" : lapisHalaman(x) }));

/* Jenis data: k = kunci teks lap.d.<k>; lapis = yang berlaku di server sekarang; pribadi = memuat data orang. */
export const DATA = [
  { k: "agregat", lapis: "publik" }, { k: "organisasi_meti", lapis: "publik" }, { k: "kta_cek", lapis: "publik" },
  { k: "proyek", lapis: "akun" }, { k: "regulasi", lapis: "akun" }, { k: "harga", lapis: "akun" }, { k: "berita", lapis: "akun" }, { k: "lembaga", lapis: "akun" },
  { k: "tokoh", lapis: "akun", pribadi: 1 }, { k: "diskusi", lapis: "akun", pribadi: 1 }, { k: "setoran_semua", lapis: "akun" }, { k: "suara_hasil", lapis: "akun" },
  { k: "direktori_anggota", lapis: "anggota", pribadi: 1 }, { k: "materi_anggota", lapis: "anggota" },
  { k: "setoran_meti", lapis: "pengelola" }, { k: "naskah_draf", lapis: "pengelola" }, { k: "data_wilayah", lapis: "pengelola" },
  { k: "pendaftaran", lapis: "admin", pribadi: 1 }, { k: "iuran", lapis: "admin", pribadi: 1 }, { k: "kas", lapis: "admin" }, { k: "jejak", lapis: "admin", pribadi: 1 }, { k: "trafik", lapis: "admin" },
  { k: "pesan", lapis: "pemilik", pribadi: 1 }, { k: "kontak", lapis: "pemilik", pribadi: 1 }, { k: "pilihan_suara", lapis: "rahasia", pribadi: 1 },
];
