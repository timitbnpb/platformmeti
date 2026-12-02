// klub.js (G45-1103, fitur 80, migrasi 0048): Klub Pembeli Hijau. Gabung hanya oleh pemilik atau pengelola organisasi (hak organisasi, G-8), persetujuan admin/super,
// agregat dengan supresi sel kecil di server (hak.klubAgregat). Tanpa transaksi, uang, atau kontak; respons tanpa akun_id.
import * as hak from "./hak.js";
import { bacaBody, gagal, json, perlu, PRIVAT } from "./util.js";

const ADM = ["admin", "super"];
const RE_ORG = /^[A-Za-z0-9_-]{2,60}$/, RE_ID = /^\d{1,12}$/;
const salah = () => gagal("masukan_salah", 422);
const hanyaKunci = (b, kunci) => Object.keys(b).every((k) => kunci.includes(k));
const STATUS = ["menunggu", "aktif", "ditolak", "keluar"];

export const rute = {
  "GET /api/klub/saya": async (req, env, ctx, p) => {
    const akun = perlu(p);
    return json(await hak.klubSaya(env, akun), 200, PRIVAT);
  },

  // { organisasi_id, tampil_nama: boolean, setuju: true }. Laju 10 per jam per akun (bersama kunci koreksi).
  "POST /api/klub/gabung": async (req, env, ctx, p) => {
    const akun = perlu(p);
    const b = await bacaBody(req, 1024);
    if (!hanyaKunci(b, ["organisasi_id", "tampil_nama", "setuju"]) || typeof b.organisasi_id !== "string" || !RE_ORG.test(b.organisasi_id)
      || typeof b.tampil_nama !== "boolean" || b.setuju !== true) return salah();
    if ((await hak.catatLaju(env, "koreksi:kl" + akun.id, 3600)) > 10) return gagal("laju_terlampaui");
    const r = await hak.klubGabung(env, akun, b.organisasi_id, { tampilNama: b.tampil_nama, setuju: b.setuju });
    if (r.tanpaHak) return gagal("dilarang");
    if (r.sudah) return gagal("konflik");
    return json({ id: r.id, status: "menunggu" }, 201, PRIVAT);
  },

  "POST /api/klub/keluar": async (req, env, ctx, p) => {
    const akun = perlu(p);
    const b = await bacaBody(req, 512);
    if (!hanyaKunci(b, ["organisasi_id"]) || typeof b.organisasi_id !== "string" || !RE_ORG.test(b.organisasi_id)) return salah();
    if ((await hak.catatLaju(env, "koreksi:kl" + akun.id, 3600)) > 10) return gagal("laju_terlampaui");
    const r = await hak.klubKeluar(env, akun, b.organisasi_id);
    if (r.tanpaHak) return gagal("dilarang");
    if (!r.ubah) return gagal("tidak_ditemukan");
    return json({ ok: true }, 200, PRIVAT);
  },

  "GET /api/klub/agregat": async (req, env, ctx, p) => {
    const akun = perlu(p);
    return json(await hak.klubAgregat(env, akun), 200, PRIVAT);
  },

  "GET /api/admin/klub": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    const status = new URL(req.url).searchParams.get("status") || "menunggu";
    if (!STATUS.includes(status)) return salah();
    return json({ baris: await hak.klubAntrean(env, akun, status) }, 200, PRIVAT);
  },

  // aksi: setujui | tolak ({alasan} wajib) | cabut ({alasan}? opsional)
  "POST /api/admin/klub/:id/:aksi": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    const { id, aksi } = p.params;
    if (!RE_ID.test(id) || !["setujui", "tolak", "cabut"].includes(aksi)) return salah();
    const b = await bacaBody(req, 1024);
    if (!hanyaKunci(b, ["alasan"])) return salah();
    const r = await hak.klubPutus(env, akun, id, aksi, b);
    if (!r.ubah) return gagal("konflik");
    return json({ ok: true }, 200, PRIVAT);
  },
};
