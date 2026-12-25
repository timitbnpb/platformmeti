// baca_artikel.js: jumlah dibaca artikel Siaran pers (0093, KEPUTUSAN-METI E-68). D1 hanya lewat hak.js.
// Layar mengirim satu pembacaan setelah artikel terlihat beberapa detik. Dihitung sekali per pembaca per artikel per hari lewat sidik bergaram harian;
// perayap dan alat otomatis dibalas sukses tanpa dihitung. Angka dibaca dari jumlah terkumpul dan disimpan sementara di cache.
import * as hak from "./hak.js";
import { klasifikasi, tglWIB } from "./lalin.js";
import { adaSiaran } from "./siaran.js";
import { cachePrivat, gagal, json, perlu, PRIVAT, sha } from "./util.js";

const RE_ID = /^[A-Za-z0-9_-]{2,60}$/;
const BATAS_BACA = 120; // pembacaan per jam per akun
export const manusia = (req) => klasifikasi(req.headers.get("user-agent") || "", req.cf || {}, { bahasa: req.headers.get("accept-language") }).jenis === "manusia";

export const rute = {
  // { n: { id artikel: jumlah } }: hanya artikel yang pernah dibaca. Sama untuk semua akun, jadi disimpan 2 menit.
  "GET /api/baca": async (req, env, ctx, p) => {
    const akun = perlu(p);
    return cachePrivat(ctx, "https://cache.internal/baca-artikel", 120, () => hak.bacaJumlah(env, akun));
  },
  "POST /api/baca/:id": async (req, env, ctx, p) => {
    const akun = perlu(p), { id } = p.params;
    if (!RE_ID.test(id)) return gagal("tidak_ditemukan");
    if (!manusia(req)) return json({ ok: true }, 200, PRIVAT);
    if ((await hak.catatLaju(env, "koreksi:bc" + akun.id, 3600)) > BATAS_BACA) return gagal("laju_terlampaui");
    if (!(await adaSiaran(env, new URL(req.url), id)) && !(await hak.bacaArtikelD1(env, akun, id))) return gagal("tidak_ditemukan");
    const r = await hak.bacaCatat(env, akun, id, tglWIB(Date.now()), async (garam) => (await sha(`${garam}|baca|${akun.id}|${id}`)).slice(0, 16));
    return json({ ok: true, n: r.n }, 200, PRIVAT);
  },
};
