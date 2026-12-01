// org_pengguna.js (G45-104, fitur 65, migrasi 0045): akun perusahaan multi-pengguna. Pemilik mengundang lewat tautan sekali pakai (hanya hash tersimpan, 72 jam),
// penerima menerima dengan akun yang surelnya sama. Surel tidak pernah dikembalikan; anggota ditunjuk dengan id keanggotaan, bukan akun_id.
// D1 hanya lewat hak.js; tiap handler membuka dengan gerbang sesi/peran (perlu) sebelum baca body.
import * as hak from "./hak.js";
import { acak, bacaBody, gagal, json, perlu, PRIVAT, RE_EMAIL, sha } from "./util.js";

const RE_OID = /^[A-Za-z0-9_-]{2,60}$/, RE_ID = /^\d{1,12}$/;
const salah = () => gagal("masukan_salah", 422);
const penuh = (batas) => json({ galat: `Kursi organisasi penuh (batas ${batas}).`, kode: "kuota_penuh", batas }, 409, PRIVAT);
const hanyaKunci = (b, kunci) => Object.keys(b).every((k) => kunci.includes(k));
const lajuLewat = async (env, kunci, maks) => (await hak.catatLaju(env, "koreksi:" + kunci, 3600)) > maks;

export const rute = {
  // Organisasi milik akun ini (peran, kursi).
  "GET /api/org/saya": async (req, env, ctx, p) => {
    const akun = perlu(p);
    return json({ organisasi: await hak.orgSayaDaftar(env, akun) }, 200, PRIVAT);
  },

  // Tim satu organisasi: pemilik/pengelola lengkap, anggota hanya nama, organisasi lain 403.
  "GET /api/org/:oid/pengguna": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!RE_OID.test(p.params.oid)) return salah();
    return json(await hak.orgDaftar(env, akun, p.params.oid), 200, PRIVAT);
  },

  // Buat undangan: tautan tampil SEKALI di respons ini. Surel hanya di-hash; tidak disimpan.
  "POST /api/org/:oid/undangan": async (req, env, ctx, p) => {
    const akun = perlu(p);
    const oid = p.params.oid;
    if (!RE_OID.test(oid)) return salah();
    const b = await bacaBody(req, 1024);
    const surel = typeof b.surel === "string" ? b.surel.trim().toLowerCase() : "";
    if (!hanyaKunci(b, ["surel", "peran"]) || !RE_EMAIL.test(surel) || surel.length < 5 || surel.length > 120 || !["pengelola", "anggota"].includes(b.peran)) return salah();
    if (await lajuLewat(env, "ou" + oid, 20)) return gagal("laju_terlampaui");
    const token = acak(32);
    const r = await hak.orgUndang(env, akun, oid, { surelHash: await sha(surel), tokenHash: await sha(token), peran: b.peran });
    if (r.penuh) return penuh(r.batas);
    return json({ id: r.id, peran: b.peran, token, tautan: new URL("/portal#undangan=" + token, req.url).href, berlaku_jam: 72 }, 201, PRIVAT);
  },

  "DELETE /api/org/:oid/undangan/:id": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!RE_OID.test(p.params.oid) || !RE_ID.test(p.params.id)) return salah();
    const r = await hak.orgBatalUndangan(env, akun, p.params.oid, p.params.id);
    return r.ubah ? json({ ok: true }, 200, PRIVAT) : gagal("tidak_ditemukan");
  },

  // Terima: token di BADAN (bukan URL). Semua kegagalan seragam 404 (tidak membocorkan keberadaan akun atau undangan).
  "POST /api/org/undangan/terima": async (req, env, ctx, p) => {
    const akun = perlu(p);
    const b = await bacaBody(req, 512);
    if (!hanyaKunci(b, ["token"]) || typeof b.token !== "string" || !/^[0-9a-f]{64}$/.test(b.token)) return salah();
    if (await lajuLewat(env, "ot" + akun.id, 10)) return gagal("laju_terlampaui");
    const r = await hak.orgTerima(env, akun, { tokenHash: await sha(b.token), surelHash: await sha(String(akun.surel ?? "").trim().toLowerCase()) });
    if (r.penuh) return penuh(null);
    if (!r.ok) return gagal("tidak_ditemukan");
    return json({ ok: true, organisasi_id: r.organisasi_id, peran_org: r.peran_org }, 200, PRIVAT);
  },

  // Ubah peran (pemilik): pengelola atau anggota.
  "PATCH /api/org/:oid/pengguna/:akun": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!RE_OID.test(p.params.oid) || !RE_ID.test(p.params.akun)) return salah();
    const b = await bacaBody(req, 256);
    if (!hanyaKunci(b, ["peran"]) || !["pengelola", "anggota"].includes(b.peran)) return salah();
    const r = await hak.orgUbahPeran(env, akun, p.params.oid, p.params.akun, b.peran);
    return r.ubah ? json({ ok: true }, 200, PRIVAT) : gagal("tidak_ditemukan");
  },

  // Cabut anggota, atau keluar sendiri (:akun = id keanggotaan sendiri).
  "DELETE /api/org/:oid/pengguna/:akun": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!RE_OID.test(p.params.oid) || !RE_ID.test(p.params.akun)) return salah();
    const r = await hak.orgCabut(env, akun, p.params.oid, p.params.akun);
    return r.ubah ? json({ ok: true, keluar: r.keluar }, 200, PRIVAT) : gagal("tidak_ditemukan");
  },

  // Pindah kepemilikan: {id} = id keanggotaan calon pemilik.
  "POST /api/org/:oid/pemilik": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!RE_OID.test(p.params.oid)) return salah();
    const b = await bacaBody(req, 256);
    if (!hanyaKunci(b, ["id"]) || !Number.isInteger(b.id) || b.id < 1) return salah();
    const r = await hak.orgPindahPemilik(env, akun, p.params.oid, b.id);
    return r.ubah ? json({ ok: true }, 200, PRIVAT) : gagal("tidak_ditemukan");
  },

  // Admin: organisasi, kategori, kursi.
  "GET /api/admin/org": async (req, env, ctx, p) => {
    const akun = perlu(p, ["admin", "super"]);
    return json({ organisasi: await hak.orgAdminDaftar(env, akun) }, 200, PRIVAT);
  },

  "PUT /api/admin/org/:oid/atur": async (req, env, ctx, p) => {
    const akun = perlu(p, ["admin", "super"]);
    if (!RE_OID.test(p.params.oid)) return salah();
    const b = await bacaBody(req, 256);
    if (!hanyaKunci(b, ["kategori"]) || !(b.kategori === null || typeof b.kategori === "string")) return salah();
    return json({ ok: true, ...(await hak.orgAturKategori(env, akun, p.params.oid, b.kategori)) }, 200, PRIVAT);
  },
};
