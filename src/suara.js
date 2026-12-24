// suara.js: pemungutan suara (0066): pemilu METI, keputusan, jajak pendapat. Satu orang satu suara, rahasia, dua kunci (penyusun dan pengesah berbeda).
// Rute memilih tidak menulis jejak: catatan waktu per akun bisa dipakai menebak kertas suaranya. D1 hanya lewat hak.js.
import * as hak from "./hak.js";
import { hanyaKunci, pilih, teks } from "./portal.js";
import { acak, bacaBody, Galat, gagal, json, perlu, PRIVAT } from "./util.js";

const ADM = ["admin", "super"];
const RE_ID = /^\d{1,12}$/, RE_KODE = /^[0-9a-f]{24}$/;
const NONAKTIF = () => json({ galat: "Fitur belum aktif.", kode: "fitur_belum_aktif" }, 503, PRIVAT);
const SALAH = () => new Galat("masukan_salah", 422);
const bulat = (v, min, maks) => { if (!Number.isInteger(v) || v < min || v > maks) throw SALAH(); return v; };
const MIN_MASA = 600, MAKS_MASA = 60 * 86400;

/** Murni, diekspor untuk uji. */
export function periksaAcara(b, kini = Math.floor(Date.now() / 1000)) {
  hanyaKunci(b, ["jenis", "judul", "uraian", "pemilih", "maks_pilihan", "kuorum", "mulai", "selesai", "calon"]);
  const d = {
    jenis: pilih(b.jenis, hak.JENIS_SUARA), pemilih: pilih(b.pemilih, hak.PEMILIH_SUARA), judul: teks(b.judul, 160, { wajib: true }), uraian: teks(b.uraian, 4000, { baris: true, wajib: true }),
    maks_pilihan: bulat(b.maks_pilihan ?? 1, 1, 20), kuorum: b.kuorum == null ? null : bulat(b.kuorum, 1, 100), mulai: bulat(b.mulai, 1, 1e11), selesai: bulat(b.selesai, 1, 1e11),
  };
  if (!Array.isArray(b.calon) || b.calon.length < 2 || b.calon.length > 30) throw SALAH();
  d.calon = b.calon.map((c) => { if (!c || typeof c !== "object") throw SALAH(); hanyaKunci(c, ["nama", "uraian"]); return { nama: teks(c.nama, 160, { wajib: true }), uraian: teks(c.uraian, 1500, { baris: true }) }; });
  const nama = d.calon.map((c) => c.nama.toLowerCase());
  if (new Set(nama).size !== nama.length || d.maks_pilihan > d.calon.length || d.judul.length < 5 || d.uraian.length < 10) throw SALAH();
  if (d.jenis === "pemilu" && d.pemilih !== "anggota") throw SALAH();
  if (d.mulai < kini - 60 || d.selesai - d.mulai < MIN_MASA || d.selesai - d.mulai > MAKS_MASA) throw SALAH();
  return d;
}

export const rute = {
  "GET /api/suara": async (req, env, ctx, p) => {
    const r = await hak.suaraDaftar(env, perlu(p));
    return r ? json({ baris: r }, 200, PRIVAT) : NONAKTIF();
  },
  "GET /api/suara/:id": async (req, env, ctx, p) => {
    const r = await hak.suaraRinci(env, perlu(p), p.params.id);
    return r === null ? NONAKTIF() : r ? json(r, 200, PRIVAT) : gagal("tidak_ditemukan");
  },
  // { calon: [id, ...] }; larik kosong = abstain. Jawaban memuat kode kertas sekali ini saja.
  "POST /api/suara/:id/pilih": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
    const b = await bacaBody(req, 1024);
    hanyaKunci(b, ["calon"]);
    if (!Array.isArray(b.calon) || b.calon.length > 20 || b.calon.some((x) => !Number.isInteger(x) || x < 1) || new Set(b.calon).size !== b.calon.length) throw SALAH();
    if ((await hak.catatLaju(env, "koreksi:sv" + akun.id, 3600)) > 20) return gagal("laju_terlampaui");
    const r = await hak.suaraPilih(env, akun, p.params.id, b.calon.toSorted((x, y) => x - y), acak(12));
    if (!r) return NONAKTIF();
    return r.tanpaHak ? gagal("tidak_ditemukan") : r.sudah ? gagal("konflik") : json({ kode: r.kode }, 201, PRIVAT);
  },
  "GET /api/suara/:id/kertas/:kode": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!RE_ID.test(p.params.id) || !RE_KODE.test(p.params.kode)) return gagal("tidak_ditemukan");
    if ((await hak.catatLaju(env, "koreksi:sk" + akun.id, 3600)) > 30) return gagal("laju_terlampaui");
    const r = await hak.suaraCek(env, akun, p.params.id, p.params.kode);
    return !r ? NONAKTIF() : r.belum ? gagal("konflik") : json(r, 200, PRIVAT);
  },

  /* ---------- admin ---------- */
  "GET /api/admin/suara": async (req, env, ctx, p) => {
    const r = await hak.suaraAdminDaftar(env, perlu(p, ADM));
    return r ? json({ baris: r }, 200, PRIVAT) : NONAKTIF();
  },
  "GET /api/admin/suara/periksa": async (req, env, ctx, p) => {
    const r = await hak.suaraPeriksa(env, perlu(p, ADM));
    return r ? json(r, 200, PRIVAT) : NONAKTIF();
  },
  "GET /api/admin/suara/:id/pemilih": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    if (!RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
    const r = await hak.suaraDptDaftar(env, akun, p.params.id);
    return r ? json({ baris: r }, 200, PRIVAT) : NONAKTIF();
  },
  "POST /api/admin/suara": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    const r = await hak.suaraBuat(env, akun, periksaAcara(await bacaBody(req, 65536)));
    return r ? json(r, 201, PRIVAT) : NONAKTIF();
  },
  // aksi: dpt (susun daftar pemilih), sahkan (admin lain), batal (alasan wajib).
  "POST /api/admin/suara/:id/:aksi": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), { id, aksi } = p.params;
    if (!RE_ID.test(id) || !["dpt", "sahkan", "batal"].includes(aksi)) return gagal("tidak_ditemukan");
    const b = await bacaBody(req, 2048);
    if (aksi === "dpt") {
      const r = await hak.suaraDpt(env, akun, id);
      return !r ? NONAKTIF() : r.ada ? json({ dpt: r.dpt }, 200, PRIVAT) : gagal("konflik");
    }
    let r;
    if (aksi === "sahkan") r = await hak.suaraSahkan(env, akun, id);
    else {
      const alasan = teks(b.alasan, 500, { wajib: true });
      if (alasan.length < 5) throw SALAH();
      r = await hak.suaraBatal(env, akun, id, alasan);
    }
    return !r ? NONAKTIF() : r.ubah ? json({ ok: true }, 200, PRIVAT) : gagal("konflik");
  },
};
