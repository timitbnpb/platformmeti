// macet.js (G45-505, fitur 71, migrasi 0050): putusan kurator atas peringatan proyek macet. Skor dan kelas ada di potret (public/data/proyek_macet.json, dibangun pipa);
// D1 hanya menyimpan putusan: abaikan (sampai tanggal, alasan wajib), pantau, selesai. Baca: semua yang masuk (cache 5 menit); tulis: kurator, pengurus, admin, super.
import * as hak from "./hak.js";
import { bacaBody, cachePrivat, gagal, hapusCachePrivat, json, perlu, PRIVAT } from "./util.js";

const TULIS = ["kurator", "pengurus", "admin", "super"];
const RE_PROYEK = /^[A-Za-z0-9_-]{2,60}$/;
export const KUNCI_CACHE_MACET = "https://cache.internal/macet-tinjauan";
export const MASA_CACHE_MACET = 300;
const hanyaKunci = (b, kunci) => Object.keys(b).every((k) => kunci.includes(k));

// Proyek harus ada di potret peringatan; potret tak terbaca = pemeriksaan dilewati (jangan memblokir kurator karena aset).
async function proyekAda(env, req, id) {
  try {
    const r = await env.ASSETS.fetch(new Request(new URL("/data/proyek_macet.json", req.url)));
    if (!r.ok) return true;
    return (await r.text()).includes(`"id":"${id}"`);
  } catch { return true; }
}

export const rute = {
  // Putusan aktif (kecil): { baris: [{ proyek_id, putusan, sampai }] }. Alasan dan nama pemutus tidak keluar di sini.
  "GET /api/macet/tinjauan": async (req, env, ctx, p) => {
    const akun = perlu(p);
    return cachePrivat(ctx, KUNCI_CACHE_MACET, MASA_CACHE_MACET, async () => ({ baris: await hak.macetTinjauDaftar(env, akun) }));
  },

  "GET /api/admin/macet": async (req, env, ctx, p) => {
    const akun = perlu(p, TULIS);
    return json({ baris: await hak.macetTinjauAdmin(env, akun) }, 200, PRIVAT);
  },

  "PUT /api/admin/macet/:proyek": async (req, env, ctx, p) => {
    const akun = perlu(p, TULIS);
    if (!RE_PROYEK.test(p.params.proyek)) return gagal("masukan_salah", 422);
    const b = await bacaBody(req, 1024);
    if (!hanyaKunci(b, ["putusan", "alasan", "sampai"])) return gagal("masukan_salah", 422);
    if (!(await proyekAda(env, req, p.params.proyek))) return gagal("tidak_ditemukan");
    await hak.macetTinjauSet(env, akun, p.params.proyek, b);
    await hapusCachePrivat(KUNCI_CACHE_MACET); // pembaca berikutnya melihat putusan baru
    return json({ ok: true }, 200, PRIVAT);
  },
};
