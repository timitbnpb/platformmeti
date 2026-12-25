// pengumuman.js (0065): pengumuman pengelola di situs dan bot WhatsApp. D1 hanya lewat hak.js.
import * as hak from "./hak.js";
import { bukti, hanyaKunci, pilih } from "./portal.js";
import { bacaBody, Galat, gagal, json, perlu, PRIVAT } from "./util.js";

const ADM = ["admin", "super"], RE_ID = /^\d{1,12}$/, KONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;
const NONAKTIF = () => json({ galat: "Fitur belum aktif.", kode: "fitur_belum_aktif" }, 503, PRIVAT);
const SALAH = () => new Galat("masukan_salah", 422);
// Pengumuman resmi boleh memuat surel atau nomor sekretariat, jadi tidak lewat teks() portal yang menolak kontak.
const isi = (v, min, maks) => { if (typeof v !== "string" || KONTROL.test(v)) throw SALAH(); const s = v.replace(/\r\n?/g, "\n").trim(); if (s.length < min || s.length > maks) throw SALAH(); return s; };
/** Tautan: halaman situs ini ("/kalender") atau https. Murni. */
export const tautanPengumuman = (v) => (v == null || v === "" ? null : typeof v === "string" && /^\/(?!\/)[\w\-./?=&#%]{0,290}$/.test(v) ? v : bukti(v, true));

/** Murni. Isi pengumuman dari badan permintaan; prov = pengumuman provinsi (tanpa sasaran dan WhatsApp). */
export function periksaPengumuman(b, prov = false) {
  const kini = Math.floor(Date.now() / 1000);
  hanyaKunci(b, ["judul", "isi", "tautan", "tingkat", "mulai", "selesai", ...(prov ? [] : ["sasaran", "wa"])]);
  const d = { judul: isi(b.judul, 5, 140), isi: isi(b.isi, 10, 1500), tautan: tautanPengumuman(b.tautan), tingkat: pilih(b.tingkat, hak.PENGUMUMAN_TINGKAT), sasaran: prov ? "semua" : pilih(b.sasaran, hak.PENGUMUMAN_SASARAN), wa: !prov && b.wa === true, mulai: b.mulai ?? kini, selesai: b.selesai };
  if (!Number.isInteger(d.mulai) || !Number.isInteger(d.selesai) || d.selesai <= Math.max(d.mulai, kini) || d.selesai - d.mulai > 366 * 86400 || (d.wa && d.sasaran !== "semua")) throw SALAH();
  return d;
}

export const rute = {
  "GET /api/pengumuman": async (req, env, ctx, p) => { const r = await hak.pengumumanAktif(env, perlu(p)); return r ? json({ baris: r }, 200, PRIVAT) : NONAKTIF(); },
  "POST /api/pengumuman/:id/baca": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
    if ((await hak.catatLaju(env, "koreksi:pn" + akun.id, 3600)) > 60) return gagal("laju_terlampaui");
    return (await hak.pengumumanBaca(env, akun, p.params.id)) ? json({ ok: true }, 200, PRIVAT) : NONAKTIF();
  },
  "GET /api/admin/pengumuman": async (req, env, ctx, p) => { const r = await hak.pengumumanAdmin(env, perlu(p, ADM)); return r ? json({ baris: r }, 200, PRIVAT) : NONAKTIF(); },
  "POST /api/admin/pengumuman": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), d = periksaPengumuman(await bacaBody(req, 16384));
    const r = await hak.pengumumanBuat(env, akun, d);
    return r ? json(r, 201, PRIVAT) : NONAKTIF();
  },
  "POST /api/admin/pengumuman/:id/cabut": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    if (!RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
    const r = await hak.pengumumanCabut(env, akun, p.params.id);
    return !r ? NONAKTIF() : r.ubah ? json({ ok: true }, 200, PRIVAT) : gagal("konflik");
  },
};
