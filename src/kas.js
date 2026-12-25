// kas.js (0071): buku kas organisasi, hanya admin dan super. D1 hanya lewat hak.js.
import * as hak from "./hak.js";
import { adaMetadata, disposisi, tipeGambar } from "./agenda.js";
import { hanyaKunci, pilih, teks } from "./portal.js";
import { acak, bacaBody, formTerbatas, Galat, gagal, json, perlu, PRIVAT } from "./util.js";

const ADM = ["admin", "super"], RE_ID = /^\d{1,12}$/;
export const MAKS_BUKTI_KAS = 5 * 1024 * 1024;
const CT = { pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", webp: "image/webp" };
const NONAKTIF = () => json({ galat: "Fitur belum aktif.", kode: "fitur_belum_aktif" }, 503, PRIVAT);
const SALAH = () => new Galat("masukan_salah", 422);
const hariWib = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const lajuLewat = async (env, akun) => (await hak.catatLaju(env, "koreksi:kb" + akun.id, 3600)) > 200;
const tipeBukti = (b) => tipeGambar(b)?.[1] ?? (String.fromCharCode(...b.subarray(0, 5)) === "%PDF-" ? "pdf" : null);

/** Murni. Isian formulir; melempar 422. */
export function periksaKas(f, hari = hariWib()) {
  hanyaKunci(f, ["tanggal", "arah", "kategori", "jumlah", "uraian", "berkas"]);
  const t = f.tanggal, jumlah = /^\d{1,13}$/.test(f.jumlah ?? "") ? Number(f.jumlah) : 0;
  if (typeof t !== "string" || !/^\d{4}-\d\d-\d\d$/.test(t) || Number.isNaN(Date.parse(t)) || new Date(t).toISOString().slice(0, 10) !== t || t > hari || t < "1999-01-01") throw SALAH();
  if (jumlah < 1 || jumlah > 1e12) throw SALAH();
  const uraian = teks(f.uraian, 300, { wajib: true });
  if (uraian.length < 3) throw SALAH();
  return { tanggal: t, arah: pilih(f.arah, hak.KAS_ARAH), kategori: pilih(f.kategori, hak.KAS_KATEGORI), jumlah, uraian };
}

export const rute = {
  "GET /api/admin/kas": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), r = await hak.kasBaca(env, akun, { hal: new URL(req.url).searchParams.get("hal") ?? 1, hari: hariWib() });
    return r ? json(r, 200, PRIVAT) : NONAKTIF();
  },
  // multipart: isian + bukti opsional (berkas)
  "POST /api/admin/kas": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    if (Number(req.headers.get("content-length")) > MAKS_BUKTI_KAS + 65536) throw new Galat("terlalu_besar");
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    if (!(await hak.kasBaca(env, akun, { hari: hariWib() }))) return NONAKTIF(); // tabel belum ada: jangan sentuh R2
    if (!/^multipart\/form-data/i.test(req.headers.get("content-type") || "")) return gagal("masukan_salah", 415);
    const f = Object.fromEntries(await formTerbatas(req, MAKS_BUKTI_KAS + 65536));
    const d = { ...periksaKas(f), kunci: null, tipe: null }, berkas = f.berkas;
    let badan = null;
    if (berkas && typeof berkas !== "string" && berkas.size) {
      if (!env.BERKAS) return gagal("layanan");
      if (berkas.size > MAKS_BUKTI_KAS) throw new Galat("terlalu_besar");
      badan = new Uint8Array(await berkas.arrayBuffer());
      d.tipe = tipeBukti(badan);
      if (!d.tipe) return gagal("masukan_salah", 415);
      if (d.tipe !== "pdf" && adaMetadata(badan, d.tipe)) throw SALAH();
      d.kunci = `kas/${acak(16)}.${d.tipe}`;
      await env.BERKAS.put(d.kunci, badan, { httpMetadata: { contentType: CT[d.tipe] } });
    }
    const buang = () => (d.kunci ? env.BERKAS.delete(d.kunci).catch(() => {}) : null);
    let r;
    try { r = await hak.kasCatat(env, akun, d); } catch (e) { await buang(); throw e; }
    if (!r) { await buang(); return NONAKTIF(); }
    return json(r, 201, PRIVAT);
  },
  "POST /api/admin/kas/:id/balik": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), b = await bacaBody(req, 2048);
    if (!RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
    hanyaKunci(b, ["alasan"]);
    const alasan = teks(b.alasan, 300, { wajib: true });
    if (alasan.length < 5) throw SALAH();
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const r = await hak.kasBalik(env, akun, p.params.id, alasan, hariWib());
    return !r ? NONAKTIF() : r.tidakAda ? gagal("tidak_ditemukan") : r.konflik ? gagal("konflik", 409) : json(r, 201, PRIVAT);
  },
  "GET /api/admin/kas/:id/bukti": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    const r = RE_ID.test(p.params.id) && (await hak.kasBukti(env, akun, p.params.id));
    const o = r && env.BERKAS && (await env.BERKAS.get(r.kunci));
    if (!o) return gagal("tidak_ditemukan");
    return new Response(o.body, { headers: { ...PRIVAT, "content-type": CT[r.tipe], "content-disposition": disposisi(`bukti-kas-${r.tanggal}.${r.tipe}`), "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; sandbox" } });
  },
};
