// statistik_anggota.js (G45-303, fitur 70): GET /api/admin/keanggotaan/statistik. Agregat keanggotaan tanpa nama atau kontak; sel kecil ditekan di server (src/anon.js).
// Wilayah dikunci ke cakupan_prov akunnya (parameter klien diabaikan). Cache Cache API 10 menit per (peran, provinsi, rentang); respons ke klien tetap PRIVAT.
import * as hak from "./hak.js";
import { cachePrivat, gagal, perlu } from "./util.js";

export const MASA_CACHE_STAT = 600;
/** Kunci cache internal (bukan URL publik): peran dan provinsi efektif ikut, jadi WL tidak pernah berbagi hasil dengan pengurus. */
export function kunciCacheStat(akun, dari, sampai, prov) {
  const lingkup = akun.peran === "wilayah" ? akun.cakupan_prov ?? "x" : prov ?? "semua";
  return `https://cache.internal/statistik-anggota/${akun.peran}/${lingkup}/${dari}/${sampai}`;
}

export const rute = {
  "GET /api/admin/keanggotaan/statistik": async (req, env, ctx, p) => {
    const akun = perlu(p, ["pengurus", "admin", "super", "wilayah"]);
    const q = new URL(req.url).searchParams;
    const dari = q.get("dari") || undefined, sampai = q.get("sampai") || undefined, prov = q.get("prov") || undefined;
    let R;
    try { R = hak.rentangStat(dari, sampai); } catch { return gagal("masukan_salah", 422); } // validasi sebelum menyentuh cache atau D1
    if (prov !== undefined && !/^\d{2}$/.test(prov)) return gagal("masukan_salah", 422);
    const kunci = kunciCacheStat(akun, R.dari, R.sampai, akun.peran === "wilayah" ? null : prov ?? null);
    return cachePrivat(ctx, kunci, MASA_CACHE_STAT, () => hak.statistikKeanggotaan(env, akun, { dari: R.dari, sampai: R.sampai, prov: prov ?? null }));
  },
};
