// Papan pribadi Ruang analisis: beberapa papan bernama, disimpan di perangkat. Murni kecuali muat/simpan.
// Isi papan yang sedang dibuka SELALU = daftar bintang (jm-papan-analisis) milik inti/analisis_kartu.js,
// jadi bintang di halaman mana pun menambah atau melepas dari papan aktif tanpa menyentuh mesin kartu.
export const KUNCI = "jm-papan-daftar", KUNCI_BINTANG = "jm-papan-analisis";
export const BATAS_BAGI = 40;

const baca = (s, k) => { try { return JSON.parse(s.getItem(k)); } catch { return null; } };
const tulis = (s, k, v) => { try { s.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const unik = (a) => [...new Set(Array.isArray(a) ? a.filter((x) => typeof x === "string") : [])];
const baru = (no, isi = []) => ({ id: String(no), nama: "", catatan: "", isi, lebar: {} });

export function muat(s = globalThis.localStorage) {
  const d = baca(s, KUNCI), bintang = unik(baca(s, KUNCI_BINTANG));
  const daftar = (Array.isArray(d?.daftar) ? d.daftar : []).filter((p) => p?.id).map((p) => ({ ...baru(p.id, unik(p.isi)), nama: String(p.nama || ""), catatan: String(p.catatan || ""), lebar: { ...p.lebar } }));
  if (!daftar.length) daftar.push(baru(1));
  const aktif = daftar.find((p) => p.id === d?.aktif) || daftar[0];
  aktif.isi = bintang;
  return { aktif: aktif.id, daftar };
}
export const aktif = (k) => k.daftar.find((p) => p.id === k.aktif);
export function simpan(k, s = globalThis.localStorage) {
  return tulis(s, KUNCI, k) && tulis(s, KUNCI_BINTANG, aktif(k).isi);
}
export function tambah(k, isi = [], nama = "") {
  const no = 1 + Math.max(0, ...k.daftar.map((p) => +p.id || 0));
  k.daftar.push({ ...baru(no, unik(isi)), nama });
  k.aktif = String(no);
  return aktif(k);
}
export function hapus(k, id) {
  k.daftar = k.daftar.filter((p) => p.id !== id);
  if (!k.daftar.length) k.daftar.push(baru(1));
  if (!k.daftar.some((p) => p.id === k.aktif)) k.aktif = k.daftar[0].id;
}
/** Pindahkan id ke posisi ke (dijepit ke rentang daftar). */
export function pindah(isi, id, ke) {
  const tanpa = isi.filter((x) => x !== id);
  if (tanpa.length === isi.length) return isi;
  tanpa.splice(Math.max(0, Math.min(ke, tanpa.length)), 0, id);
  return tanpa;
}
/** Tautan bagikan: hanya id analisis. Nama, catatan, ukuran, dan data tidak ikut. */
export const kueriBagi = (isi) => (isi.length ? "bagi=" + isi.slice(0, BATAS_BAGI).map(encodeURIComponent).join(",") : "");
/** id dari tautan, hanya yang ada di katalog. */
export const bacaBagi = (teks, kenal) => unik(String(teks || "").split(",")).filter((id) => kenal.has(id)).slice(0, BATAS_BAGI);
