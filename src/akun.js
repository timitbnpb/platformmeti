// akun.js: rute admin akun (JM-B05, sisi Worker). Semua tulis lewat hak.tulis (daftar putih, jejak satu batch, aturan super).
// Aktivasi, ganti sandi, masuk/keluar ada di sesi.js. Rute jejak di jejak.js, digabung di sini agar worker.js cukup mengimpor satu.
import * as hak from "./hak.js";
import { acak, bacaBody, gagal, ipHash, json, perlu, PRIVAT, RE_EMAIL, sha } from "./util.js";
import { rute as ruteJejak } from "./jejak.js";
import { rute as ruteKelola, pengelola, periksaAlasan, batasKelola } from "./akun_kelola.js";

const ADM = ["admin", "super"];
const PERAN_AKUN = ["anggota", "pengurus", "kurator", "wilayah", "admin", "super"];
const STATUS = ["menunggu", "aktif", "nonaktif"];
const BERLAKU = 72 * 3600;
const RE_PROV = /^\d{2}$/;

const ip = (env, req) => ipHash(env, req).catch(() => null);

// Token acak 32 byte; hanya SHA-256-nya disimpan. Tautan hanya ada di respons ini, tidak dicatat di mana pun.
async function tautanBaru(req) {
  const token = acak(32);
  const sampai = Math.floor(Date.now() / 1000) + BERLAKU;
  return { hash: await sha(token), sampai, tautan: `${new URL(req.url).origin}/aktivasi#t=${token}` };
}

export const rute = {
  ...ruteJejak,
  ...ruteKelola,

  // GET /api/admin/akun?cari&peran&status&provinsi&urut&hal   (tanpa kolom rahasia; Admin tak melihat akun super)
  "GET /api/admin/akun": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    const q = new URL(req.url).searchParams;
    const peran = q.get("peran") || null, status = q.get("status") || null, prov = q.get("provinsi") || null, urut = q.get("urut") || "-dibuat";
    if ((peran && !PERAN_AKUN.includes(peran)) || (status && !STATUS.includes(status)) || (prov && !RE_PROV.test(prov)) || !hak.URUT_AKUN.includes(urut.replace(/^-/, ""))) return gagal("masukan_salah", 422);
    const d = await hak.akunDaftarAdmin(env, akun, { cari: q.get("cari"), peran, status, prov, tanpaJabatan: q.get("tanpa_jabatan") === "1", urut, hal: q.get("hal") ?? 1 });
    return json({ ...d, saya: akun.id }, 200, PRIVAT); // saya: layar menyembunyikan tindakan atas akun sendiri
  },

  // POST /api/admin/akun {surel, nama, peran, cakupan_prov?}: akun 'menunggu' + tautan aktivasi SEKALI.
  "POST /api/admin/akun": async (req, env, ctx, p) => {
    const akun = await pengelola(env, p);
    const b = await bacaBody(req);
    const surel = typeof b.surel === "string" ? b.surel.trim().toLowerCase() : "";
    if (!RE_EMAIL.test(surel) || surel.length < 5 || surel.length > 120) return gagal("masukan_salah", 422);
    if (typeof b.nama !== "string" || !b.nama.trim() || b.nama.length > 120) return gagal("masukan_salah", 422);
    if (!PERAN_AKUN.includes(b.peran)) return gagal("masukan_salah", 422);
    const prov = b.cakupan_prov ?? null;
    if ((b.peran === "wilayah") !== (prov !== null) || (prov !== null && !RE_PROV.test(String(prov)))) return gagal("masukan_salah", 422);
    const t = await tautanBaru(req);
    const data = { surel, nama: b.nama.trim(), peran: b.peran };
    if (prov !== null) data.cakupan_prov = String(prov);
    const { id } = await hak.tulis(env, akun, "akun", "tambah", data, null, { aktivasi_hash: t.hash, aktivasi_sampai: t.sampai, ipHash: await ip(env, req) });
    return json({ id, tautan_aktivasi: t.tautan, berlaku_sampai: t.sampai }, 201, PRIVAT);
  },

  // PATCH /api/admin/akun/:id {nama?, peran?, cakupan_prov?, status?}; nonaktif mencabut semua sesi dalam batch yang sama.
  "PATCH /api/admin/akun/:id": async (req, env, ctx, p) => {
    const akun = await pengelola(env, p);
    const b = await bacaBody(req);
    if (b.status !== undefined && !STATUS.includes(b.status)) return gagal("masukan_salah", 422);
    // Aktifkan lagi: akun yang belum pernah punya sandi kembali ke 'menunggu' (perlu tautan aktivasi).
    if (b.status === "aktif" && !(await hak.akunSasaran(env, akun, p.params.id)).ada_sandi) b.status = "menunggu";
    await hak.tulis(env, akun, "akun", "ubah", b, p.params.id, { ipHash: await ip(env, req) });
    return json({ ok: true }, 200, PRIVAT);
  },

  // POST /api/admin/akun/:id/aktivasi {alasan?}: tautan baru (aktivasi ulang / reset sandi), sekali tampil, 72 jam. Akun aktif = reset: alasan wajib.
  "POST /api/admin/akun/:id/aktivasi": async (req, env, ctx, p) => {
    const akun = await pengelola(env, p);
    const b = req.headers.get("content-type") ? await bacaBody(req, 2048) : {};
    const s = await hak.akunSasaranKelola(env, akun, p.params.id);
    const alasan = s.status === "aktif" ? periksaAlasan(b.alasan) : null;
    await batasKelola(env, akun);
    const t = await tautanBaru(req);
    await hak.tulis(env, akun, "akun", "ubah", {}, p.params.id, { aktivasi_hash: t.hash, aktivasi_sampai: t.sampai, jejakKe: { ringkas: "tautan aktivasi baru" + (alasan ? ": " + alasan : "") }, ipHash: await ip(env, req) });
    return json({ tautan_aktivasi: t.tautan, berlaku_sampai: t.sampai }, 200, PRIVAT);
  },

  // DELETE /api/admin/akun/:id/sesi: cabut semua sesi akun itu.
  "DELETE /api/admin/akun/:id/sesi": async (req, env, ctx, p) => {
    const akun = await pengelola(env, p);
    await hak.tulis(env, akun, "sesi", "cabut", {}, p.params.id, { ipHash: await ip(env, req) });
    return json({ ok: true }, 200, PRIVAT);
  },
};
