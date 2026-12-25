// saran.js (0068): saran dan masukan pengguna. D1 hanya lewat hak.js.
import * as hak from "./hak.js";
import { hanyaKunci, pilih, teks } from "./portal.js";
import { bacaBody, Galat, gagal, json, perlu, PRIVAT } from "./util.js";

const ADM = ["admin", "super"], RE_ID = /^\d{1,12}$/;
const NONAKTIF = () => json({ galat: "Fitur belum aktif.", kode: "fitur_belum_aktif" }, 503, PRIVAT);
const SALAH = () => new Galat("masukan_salah", 422);

export const rute = {
  // ?milik=1: kiriman saya. Tanpa itu: yang ditayangkan pengelola, paling banyak didukung dulu.
  "GET /api/saran": async (req, env, ctx, p) => {
    const q = new URL(req.url).searchParams, r = await hak.saranDaftar(env, perlu(p), { milik: q.get("milik") === "1", hal: q.get("hal") ?? 1 });
    return r ? json(r, 200, PRIVAT) : NONAKTIF();
  },
  "POST /api/saran": async (req, env, ctx, p) => {
    const akun = perlu(p), b = await bacaBody(req, 12288);
    hanyaKunci(b, ["jenis", "topik", "judul", "isi", "tampil_nama"]);
    const d = { jenis: pilih(b.jenis, hak.SARAN_JENIS), topik: pilih(b.topik, hak.SARAN_TOPIK), judul: teks(b.judul, 140, { wajib: true }), isi: teks(b.isi, 2000, { baris: true, wajib: true }), tampil_nama: b.tampil_nama === true };
    if (d.judul.length < 5 || d.isi.length < 10) throw SALAH();
    if ((await hak.catatLaju(env, "koreksi:sr" + akun.id, 86400)) > 10) return gagal("laju_terlampaui");
    const r = await hak.saranBaru(env, akun, d);
    return r ? json(r, 201, PRIVAT) : NONAKTIF();
  },
  "POST /api/saran/:id/dukung": async (req, env, ctx, p) => {
    const akun = perlu(p), b = await bacaBody(req, 256);
    if (!RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
    if (typeof b.dukung !== "boolean") throw SALAH();
    if ((await hak.catatLaju(env, "koreksi:sd" + akun.id, 3600)) > 100) return gagal("laju_terlampaui");
    const r = await hak.saranDukung(env, akun, p.params.id, b.dukung);
    return !r ? NONAKTIF() : r.ada ? json({ dukung: r.dukung }, 200, PRIVAT) : gagal("tidak_ditemukan");
  },
  "GET /api/admin/saran": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), q = new URL(req.url).searchParams, r = await hak.saranAdmin(env, akun, pilih(q.get("status") || "baru", hak.SARAN_STATUS), q.get("hal") ?? 1);
    return r ? json(r, 200, PRIVAT) : NONAKTIF();
  },
  "POST /api/admin/saran/:id": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), b = await bacaBody(req, 8192);
    if (!RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
    hanyaKunci(b, ["status", "tayang", "tanggapan"]);
    const d = { status: pilih(b.status, hak.SARAN_STATUS), tayang: b.tayang === true, tanggapan: teks(b.tanggapan, 1500, { baris: true }) };
    if (["selesai", "tidak"].includes(d.status) && !d.tanggapan) throw SALAH();
    const r = await hak.saranTanggapi(env, akun, p.params.id, d);
    return !r ? NONAKTIF() : r.ubah ? json({ ok: true }, 200, PRIVAT) : gagal("tidak_ditemukan");
  },
};
