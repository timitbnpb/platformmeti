// survei.js (sisa audit 69): survei anggota tahunan (migrasi 0055). Rute tipis: gerbang, laju, lalu hak.js (satu-satunya pintu D1).
import * as hak from "./hak.js";
import { bacaBody, gagal, json, perlu, PRIVAT } from "./util.js";

const NONAKTIF = () => json({ galat: "Fitur belum aktif.", kode: "fitur_belum_aktif" }, 503, PRIVAT);
const AGREGAT = ["pengurus", "admin", "super"];

export const rute = {
  // Tahun berjalan, jawaban saya (atau null), dan daftar pilihan tiap butir.
  "GET /api/survei-tahunan": async (req, env, ctx, p) => {
    const akun = perlu(p);
    const r = await hak.surveiSaya(env, akun);
    return r ? json({ ...r, pilihan: hak.SURVEI_TAHUNAN }, 200, PRIVAT) : NONAKTIF();
  },

  // Isi atau ubah jawaban tahun berjalan: { kepuasan 1-5, rekomendasi 0-10, tantangan, manfaat [1-3], prioritas [1-3] }.
  "POST /api/survei-tahunan": async (req, env, ctx, p) => {
    const akun = perlu(p);
    const b = await bacaBody(req, 1024);
    if ((await hak.catatLaju(env, "koreksi:st" + akun.id, 3600)) > 30) return gagal("laju_terlampaui");
    const r = await hak.surveiJawab(env, akun, b);
    return r ? json({ ok: true, tahun: r.tahun }, 200, PRIVAT) : NONAKTIF();
  },

  // Agregat bersupresi untuk pengurus, admin, super. ?tahun=YYYY (bawaan tahun berjalan).
  "GET /api/survei-tahunan/agregat": async (req, env, ctx, p) => {
    const akun = perlu(p, AGREGAT);
    const t = new URL(req.url).searchParams.get("tahun");
    if (t !== null && !/^\d{4}$/.test(t)) return gagal("masukan_salah", 422);
    const r = await hak.surveiAgregat(env, akun, t === null ? undefined : Number(t));
    return r ? json(r, 200, PRIVAT) : NONAKTIF();
  },
};
