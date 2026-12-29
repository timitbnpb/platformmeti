/* KTA offline (G45-1701): salinan kartu di IndexedDB perangkat ini, hanya atas persetujuan pengguna. Tanpa impor, supaya /offline.html bisa memuatnya dari cache.
   Yang disimpan hanya yang sudah tampil di /kta bagi pemiliknya (KPV gelombang-4 §3): gambar kartu depan dan belakang (QR = tautan verifikasi yang sama,
   tidak ada rahasia baru), nama cetak, nomor, jenis, masa berlaku, status saat disimpan, dan tanggal simpan. Tidak ada surel, telepon, atau salinan di server. */
export const NAMA_DB = "jm-kta";
const TOKO = "kartu", KUNCI = "saya";
const KOLOM = ["nama_cetak", "nomor_kta", "jenis", "berlaku_sampai", "status", "url_verifikasi"];

/** Rekaman yang disimpan: kolom terpilih dari /api/kta/saya, dua gambar kartu, dan cap waktu. Fungsi murni (diuji tests/kta-dompet.test.mjs). */
export function rekamKta(kta, { depan, belakang, foto = false, kini = new Date() } = {}) {
  const r = {};
  for (const k of KOLOM) r[k] = kta?.[k] ?? null;
  return { ...r, depan, belakang, foto: !!foto, disimpan: kini.toISOString() };
}
/** Token verifikasi di dalam tautan QR ("<id>.<32 heksa>"), atau null. */
export const tokenDari = (url) => (String(url ?? "").match(/\/kta\/v\/(\d{1,9}\.[0-9a-f]{32})$/) || [])[1] ?? null;

const buka = () => new Promise((ok, gagal) => {
  const r = indexedDB.open(NAMA_DB, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(TOKO);
  r.onsuccess = () => ok(r.result);
  r.onerror = () => gagal(r.error);
});
/* tiap operasi membuka dan menutup sambungan sendiri, supaya deleteDatabase (keluar akun) tidak terhalang */
async function jalan(mode, fn) {
  const db = await buka();
  try {
    return await new Promise((ok, gagal) => {
      const tx = db.transaction(TOKO, mode), q = fn(tx.objectStore(TOKO));
      tx.oncomplete = () => ok(q.result ?? null);
      tx.onerror = tx.onabort = () => gagal(tx.error);
    });
  } finally { db.close(); }
}
export const simpanKta = (rekaman) => jalan("readwrite", (s) => s.put(rekaman, KUNCI));
export const bacaKta = () => (globalThis.indexedDB ? jalan("readonly", (s) => s.get(KUNCI)).catch(() => null) : Promise.resolve(null));
export const hapusKta = () => jalan("readwrite", (s) => s.delete(KUNCI));

/* Tiket acara untuk dibuka tanpa sinyal (REKOMENDASI-150 nomor 105): satu rekaman per acara di toko yang sama, jadi ikut terhapus saat keluar akun
   (pwa.js menghapus seluruh basis data). Isinya hanya yang sudah tampil di /event bagi pemiliknya. */
export const simpanTiket = (t) => jalan("readwrite", (s) => s.put(t, "tiket:" + t.slug));
export const hapusTiket = (slug) => jalan("readwrite", (s) => s.delete("tiket:" + slug));
/** Tiket acara yang belum lewat (tanggal akhir >= hari ini, WIB). */
export const bacaTiket = () => (globalThis.indexedDB ? jalan("readonly", (s) => s.getAll(IDBKeyRange.bound("tiket:", "tiket:\uffff"))).then(
  (r) => (r ?? []).filter((t) => t.akhir >= new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)), () => []) : Promise.resolve([]));
