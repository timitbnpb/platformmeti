/* "Terakhir dilihat" (butir 93): riwayat halaman profil yang dibuka di perangkat ini. Hanya localStorage, tidak pernah dikirim ke server,
   tampil dan bisa dihapus di panel cari (inti/cari_riwayat.js). Bagian atas murni (diuji tests/g3b-murni.test.mjs); pembungkus penyimpanan di bawah menelan galat mode privat. */
export const KUNCI_LIHAT = "jm.lihat.terakhir", MAKS_LIHAT = 8;
const PROFIL = /^\/(o|p|wilayah|meti-wilayah|teknologi|program|topik|event|orang|anggota)\/[^/]+\/?$/;

/** Halaman yang layak dicatat: profil entitas (bukan daftar, admin, atau halaman akun). */
export const bolehCatat = (jalur) => PROFIL.test(String(jalur || ""));

/** Judul tanpa nama situs ("PLTS Cirata | Direktori METI" -> "PLTS Cirata"), dipotong 120 huruf. */
export const judulLihat = (judul) => String(judul || "").split(" | ")[0].replace(/\s+/g, " ").trim().slice(0, 120);

/** Daftar baru: butir terbaru di depan, satu entri per alamat, paling banyak `maks`. Butir tanpa judul atau alamat ditolak. */
export function tambahLihat(daftar, butir, maks = MAKS_LIHAT) {
  const lama = Array.isArray(daftar) ? daftar.filter((x) => x && typeof x.u === "string" && typeof x.j === "string") : [];
  if (!butir || !butir.u || !butir.j) return lama.slice(0, maks);
  return [{ u: butir.u, j: butir.j, w: butir.w || 0 }, ...lama.filter((x) => x.u !== butir.u)].slice(0, maks);
}

export const bacaLihat = () => { try { return tambahLihat(JSON.parse(localStorage.getItem(KUNCI_LIHAT) || "[]"), null); } catch { return []; } };
export const hapusLihat = () => { try { localStorage.removeItem(KUNCI_LIHAT); } catch { /* penyimpanan dilarang: abaikan */ } };
/** Catat halaman sekarang (dipanggil saat halaman ditinggalkan, ketika judul sudah final). */
export function catatLihat() {
  if (!bolehCatat(location.pathname)) return;
  const j = judulLihat(document.title);
  if (!j) return;
  try { localStorage.setItem(KUNCI_LIHAT, JSON.stringify(tambahLihat(bacaLihat(), { u: location.pathname, j, w: Math.floor(Date.now() / 1000) }))); } catch { /* penyimpanan penuh atau dilarang: abaikan */ }
}
