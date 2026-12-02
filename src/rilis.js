// rilis.js (G45-1403, G45-1501; fitur 94 tur dan 100 apa yang baru; migrasi 0049). Tur dan penanda dilihat = preferensi pribadi (milik sendiri). Catatan rilis: baca semua yang masuk (hanya terbit), tulis admin dan super.
import * as hak from "./hak.js";
import { teks } from "./portal.js";
import { bacaBody, gagal, json, perlu, PRIVAT } from "./util.js";

const ADM = ["admin", "super"];
const RE_TUR = /^[a-z0-9_-]{1,30}$/, RE_ID = /^\d{1,12}$/;
const salah = () => gagal("masukan_salah", 422);
const hanyaKunci = (b, kunci) => Object.keys(b).every((k) => kunci.includes(k));

// Versi terbaru tiap jalur dari berkas teks (public/data/teks_tur.json, milik layar). Bentuk yang dikenal: { versi: { dasar: 1, ... } }; berkas tak terbaca atau jalur tak tercatat = 1.
async function versiTur(env, req) {
  try {
    const r = await env.ASSETS.fetch(new Request(new URL("/data/teks_tur.json", req.url)));
    if (!r.ok) return {};
    const v = (await r.json())?.versi;
    return v && typeof v === "object" ? v : {};
  } catch { return {}; }
}
const angkaVersi = (v) => (Number.isInteger(v) && v >= 1 && v <= 1000 ? v : 1);

// Isian catatan dari badan: teks() menolak surel, telepon, dan kata kunci data pribadi; tautan hanya jalur dalam situs (diperiksa lagi di hak dan SQL).
function periksaRilis(b) {
  if (!hanyaKunci(b, ["id", "jenis", "judul", "isi", "tautan", "judul_en", "isi_en", "terbit"]) || typeof b.terbit !== "boolean") return null;
  try {
    return {
      jenis: b.jenis, judul: teks(b.judul, 120, { wajib: true }), isi: teks(b.isi, 600, { baris: true, wajib: true }), tautan: b.tautan ?? null,
      judul_en: b.judul_en == null || b.judul_en === "" ? null : teks(b.judul_en, 120, { wajib: true }), isi_en: b.isi_en == null || b.isi_en === "" ? null : teks(b.isi_en, 600, { baris: true, wajib: true }), terbit: b.terbit,
    };
  } catch { return null; }
}

export const rute = {
  // Jalur yang boleh diikuti akun ini dan apakah tur itu perlu tampil: { tur: [{ tur, versi, tampil, hasil }] }. tampil = belum selesai atau dilewati pada versi terbaru.
  "GET /api/tur": async (req, env, ctx, p) => {
    const akun = perlu(p);
    const [jalur, ada, versi] = await Promise.all([hak.turJalur(env, akun), hak.turAmbil(env, akun), versiTur(env, req)]);
    return json({ tur: jalur.map((t) => { const v = angkaVersi(versi[t]), s = ada[t]; return { tur: t, versi: v, tampil: !s || s.versi < v, hasil: s?.hasil ?? null }; }) }, 200, PRIVAT);
  },

  // { versi, hasil: selesai|lewati }. Tur di luar jalur akun = 403; versi di atas versi terbaru berkas teks = 422.
  "POST /api/tur/:tur/selesai": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!RE_TUR.test(p.params.tur)) return salah();
    const b = await bacaBody(req, 256);
    if (!hanyaKunci(b, ["versi", "hasil"]) || !Number.isInteger(b.versi) || !["selesai", "lewati"].includes(b.hasil)) return salah();
    if (b.versi > angkaVersi((await versiTur(env, req))[p.params.tur])) return salah();
    const r = await hak.turSelesai(env, akun, p.params.tur, b.versi, b.hasil);
    return r.tolak ? gagal("dilarang") : json({ ok: true }, 200, PRIVAT);
  },

  // ?sejak=<epoch detik>. Admin dan super: ?status=draf|semua juga memuat draf. jumlah_baru untuk titik di menu.
  "GET /api/baru": async (req, env, ctx, p) => {
    const akun = perlu(p);
    const q = new URL(req.url).searchParams;
    const sejak = q.get("sejak");
    if (sejak !== null && !/^\d{1,12}$/.test(sejak)) return salah();
    const status = q.get("status");
    if (status !== null && (!["terbit", "draf", "semua"].includes(status) || (status !== "terbit" && !ADM.includes(akun.peran)))) return status !== null && ["terbit", "draf", "semua"].includes(status) ? gagal("dilarang") : salah();
    return json(await hak.rilisDaftar(env, akun, { status, sejak: sejak === null ? null : Number(sejak) }), 200, PRIVAT);
  },

  "POST /api/baru/lihat": async (req, env, ctx, p) => {
    const akun = perlu(p);
    await bacaBody(req, 64);
    return json(await hak.baruLihat(env, akun), 200, PRIVAT);
  },

  "GET /api/admin/rilis": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    return json(await hak.rilisDaftar(env, akun, { status: "semua" }), 200, PRIVAT);
  },

  "POST /api/admin/rilis": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    const b = await bacaBody(req, 4096);
    const d = "id" in b ? null : periksaRilis(b);
    if (!d) return salah();
    const r = await hak.rilisSimpan(env, akun, d);
    return json({ ok: true, id: r.id }, 201, PRIVAT);
  },

  // badan memuat `id` dan seluruh isian
  "PATCH /api/admin/rilis": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    const b = await bacaBody(req, 4096);
    const d = periksaRilis(b);
    if (!d || !RE_ID.test(String(b.id))) return salah();
    const r = await hak.rilisSimpan(env, akun, d, b.id);
    return r ? json({ ok: true, id: r.id }, 200, PRIVAT) : gagal("tidak_ditemukan");
  },

  // ?id=<angka>
  "DELETE /api/admin/rilis": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    const id = new URL(req.url).searchParams.get("id");
    if (!RE_ID.test(String(id))) return salah();
    const r = await hak.rilisHapus(env, akun, id);
    return r.ubah ? json({ ok: true }, 200, PRIVAT) : gagal("tidak_ditemukan");
  },
};
