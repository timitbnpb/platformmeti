// akun_kelola.js: sandi sementara, ganti surel, matikan dua langkah, pengajuan ganti surel, riwayat masuk, usul surel METI, pemberitahuan.
// Digabung ke rute akun.js. D1 lewat hak.js; aturan siapa-boleh-siapa di hak (jagaSasaran).
import * as hak from "./hak.js";
import { hashSandi, cocokSandi } from "./sandi.js";
import { perluTotp } from "./totp.js";
import { bacaBody, Galat, gagal, json, perlu, PRIVAT, RE_EMAIL } from "./util.js";

const ADM = ["admin", "super"];
const RE_ID = /^\d{1,12}$/;
const SALAH = () => new Galat("masukan_salah", 422);
// Tanpa huruf mirip (i l o I L O 0 1). 54 karakter; byte >= 216 dibuang agar rata. 20 karakter = 115 bit.
const ABJAD = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";

// Tindakan paling berisiko (kelola akun, kredensial, cabut sesi): admin/super wajib sudah mengaktifkan TOTP.
export async function pengelola(env, p) {
  const akun = perlu(p, ADM);
  if (await perluTotp(env, akun)) throw new hak.Galat("totp_wajib", 403);
  return akun;
}

export function sandiAcak(n = 20) {
  let s = "";
  while (s.length < n) for (const b of crypto.getRandomValues(new Uint8Array(32))) if (b < 216 && s.length < n) s += ABJAD[b % ABJAD.length];
  return s;
}
export function periksaAlasan(v) {
  const s = typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "";
  if (s.length < 5 || s.length > 200) throw SALAH();
  return s;
}
const surelSah = (v) => {
  const s = typeof v === "string" ? v.trim().toLowerCase() : "";
  if (s.length < 5 || s.length > 120 || !RE_EMAIL.test(s)) throw SALAH();
  return s;
};
// Reset, ganti surel, matikan dua langkah, tautan baru: 30 per jam per admin.
export async function batasKelola(env, akun) {
  if ((await hak.catatLaju(env, "koreksi:ak" + akun.id, 3600)) > 30) throw new Galat("laju_terlampaui");
}
const id = (p) => { if (!RE_ID.test(p.params.id)) throw new Galat("tidak_ditemukan"); return p.params.id; };

export const rute = {
  // Sandi hanya ada di jawaban ini (no-store); D1 menyimpan hash.
  "POST /api/admin/akun/:id/sandi-sementara": async (req, env, ctx, p) => {
    const akun = await pengelola(env, p);
    const alasan = periksaAlasan((await bacaBody(req, 2048)).alasan);
    await hak.akunSasaranKelola(env, akun, id(p));
    await batasKelola(env, akun);
    const sandi = sandiAcak();
    const r = await hak.akunSandiSementara(env, akun, p.params.id, await hashSandi(sandi), alasan);
    return json({ sandi, berlaku_sampai: r.sampai }, 200, PRIVAT);
  },

  "PUT /api/admin/akun/:id/surel": async (req, env, ctx, p) => {
    const akun = await pengelola(env, p);
    const b = await bacaBody(req, 2048);
    const surel = surelSah(b.surel), alasan = periksaAlasan(b.alasan);
    await batasKelola(env, akun);
    await hak.akunGantiSurel(env, akun, id(p), surel, alasan);
    return json({ ok: true }, 200, PRIVAT);
  },

  "POST /api/admin/akun/:id/matikan-dua-langkah": async (req, env, ctx, p) => {
    const akun = await pengelola(env, p);
    const alasan = periksaAlasan((await bacaBody(req, 2048)).alasan);
    await batasKelola(env, akun);
    return (await hak.akunMatikanTotp(env, akun, id(p), alasan)) ? json({ ok: true }, 200, PRIVAT) : gagal("konflik");
  },

  "GET /api/admin/akun/:id/riwayat-masuk": async (req, env, ctx, p) => json(await hak.riwayatMasuk(env, perlu(p, ADM), id(p)), 200, PRIVAT),

  // ---------------- pengajuan ganti surel milik sendiri ----------------
  "GET /api/akun/ganti-surel": async (req, env, ctx, p) => json({ baris: await hak.gantiSurelSaya(env, perlu(p)) }, 200, PRIVAT),

  "POST /api/akun/ganti-surel": async (req, env, ctx, p) => {
    const akun = perlu(p);
    const b = await bacaBody(req, 2048);
    const surel = surelSah(b.surel), alasan = periksaAlasan(b.alasan);
    if (surel === String(akun.surel).toLowerCase() || typeof b.sandi !== "string" || !b.sandi || b.sandi.length > 128) throw SALAH();
    if ((await hak.catatLaju(env, "ganti-sandi:gs" + akun.id, 3600)) > 5) return gagal("laju_terlampaui");
    const a = await hak.cariAkunUntukMasuk(env, akun.surel);
    if (!a || !(await cocokSandi(b.sandi, a.sandi, a.garam, a.iterasi))) return gagal("masuk_gagal");
    const r = await hak.gantiSurelAjukan(env, akun, surel, alasan, a.sandi);
    return r ? json(r, 201, PRIVAT) : gagal("masuk_gagal");
  },

  "GET /api/admin/ganti-surel": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    const q = new URL(req.url).searchParams;
    return json(await hak.gantiSurelAntrean(env, akun, q.get("status") || "baru", q.get("hal") ?? 1), 200, PRIVAT);
  },

  "POST /api/admin/ganti-surel/:id": async (req, env, ctx, p) => {
    const akun = await pengelola(env, p);
    const b = await bacaBody(req, 2048);
    if (!["setuju", "tolak"].includes(b.aksi)) throw SALAH();
    const catatan = b.aksi === "tolak" || b.catatan ? periksaAlasan(b.catatan) : null;
    await batasKelola(env, akun);
    return (await hak.gantiSurelPutus(env, akun, id(p), b.aksi, catatan)).ubah ? json({ ok: true }, 200, PRIVAT) : gagal("konflik");
  },

  // ---------------- usul alamat surel METI atas nama anggota ----------------
  // {akun_ids: [..]} atau {butir: [{akun_id, nama?}]}, alasan?, pratinjau? (hanya saran, tidak menyimpan)
  "POST /api/admin/surel-usul": async (req, env, ctx, p) => {
    const akun = await pengelola(env, p);
    const b = await bacaBody(req, 8192);
    const butir = Array.isArray(b.butir) ? b.butir : Array.isArray(b.akun_ids) ? b.akun_ids.map((akun_id) => ({ akun_id })) : null;
    if (!butir || butir.some((x) => !x || typeof x !== "object" || (x.nama != null && typeof x.nama !== "string"))) throw SALAH();
    const alasan = b.alasan ? periksaAlasan(b.alasan) : "Diusulkan admin atas nama anggota";
    if (!b.pratinjau) await batasKelola(env, akun);
    const r = await hak.surelUsul(env, akun, butir.map((x) => ({ akun_id: x.akun_id, nama: x.nama ? x.nama.trim().toLowerCase() : null })), alasan, !b.pratinjau);
    return json(r, 200, PRIVAT);
  },

  // Lonceng: tugas menurut peran + kabar pribadi.
  "GET /api/pemberitahuan": async (req, env, ctx, p) => json(await hak.pemberitahuan(env, perlu(p), new URL(req.url).searchParams.get("sejak")), 200, PRIVAT),
};
