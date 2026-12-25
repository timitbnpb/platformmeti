// setoran.js: dokumen milik pengguna, ditinjau admin sebelum tampil di Pustaka (0061). D1 hanya lewat hak.js.
import * as hak from "./hak.js";
import { adaMetadata, CT_DOK, disposisi, tipeDokumen, tipeGambar } from "./agenda.js";
import { bukti, hanyaKunci, pilih, tahun, teks, TEKNOLOGI } from "./portal.js";
import { PROV } from "../public/inti/prov_singkat.js";
import { acak, bacaBody, formTerbatas, Galat, gagal, json, perlu, PRIVAT } from "./util.js";

const ADM = ["admin", "super"];
export const MAKS_BERKAS = 20 * 1024 * 1024;
export const CT_SETORAN = { ...CT_DOK, csv: "text/csv; charset=utf-8", png: "image/png", jpg: "image/jpeg", webp: "image/webp" };
const CT = CT_SETORAN;
const RE_ID = /^\d{1,12}$/;
const SALAH = () => new Galat("masukan_salah", 422);
const ISIAN = ["judul", "jenis", "topik", "prov", "tahun", "penerbit", "tautan", "uraian", "berbagi", "hak", "tampil_nama", "berkas"];
const lajuLewat = async (env, akun) => (await hak.catatLaju(env, "koreksi:sd" + akun.id, 3600)) > 30;
const halaman = (v) => Math.min(10000, Math.max(1, parseInt(v, 10) || 1));
const judulSah = (v) => { const s = teks(v, 200, { wajib: true }); if (s.length < 3) throw SALAH(); return s; };

/** Jenis berkas dari isinya (ekstensi wajib cocok). null = tidak diterima. */
export function tipeSetoran(b, nama) {
  const ext = (nama.match(/\.([a-z0-9]+)$/i)?.[1] ?? "").toLowerCase();
  const gambar = tipeGambar(b);
  if (gambar) return ext === gambar[1] || (gambar[1] === "jpg" && ext === "jpeg") ? gambar[1] : null;
  if (ext !== "csv") return tipeDokumen(b, nama);
  if (b.includes(0)) return null;
  try { new TextDecoder("utf-8", { fatal: true }).decode(b); } catch { return null; }
  return "csv";
}

/** Murni. Isian teks formulir; melempar 422. */
export function periksaSetoran(f) {
  hanyaKunci(f, ISIAN);
  if (f.hak !== "1") throw SALAH(); // pernyataan hak menyebarkan wajib
  const prov = f.prov ? String(f.prov) : null;
  if (prov && !PROV[prov]) throw SALAH();
  const uraian = teks(f.uraian, 3000, { baris: true, wajib: true }), penerbit = teks(f.penerbit, 160, { wajib: true });
  if (uraian.length < 10 || penerbit.length < 2) throw SALAH();
  return {
    judul: judulSah(f.judul), jenis: pilih(f.jenis, hak.SETORAN_JENIS), topik: pilih(f.topik, TEKNOLOGI), prov, tahun: tahun(f.tahun, true),
    penerbit, tautan: bukti(f.tautan, false), uraian, berbagi: pilih(f.berbagi, ["semua", "meti"]), hak: 1, tampil_nama: f.tampil_nama === "1" ? 1 : 0,
  };
}

// Dipakai rute pusat (prov null) dan admin wilayah (src/wilayah_admin.js, prov dari hak.lingkupWilayah).
export async function setoranBerkasRute(env, akun, p, prov = null) {
  if (!RE_ID.test(p.params.id) || !env.BERKAS) return gagal("tidak_ditemukan");
  const r = await hak.setoranBerkas(env, akun, Number(p.params.id), prov);
  const o = r && (await env.BERKAS.get(r.kunci));
  if (!o) return gagal("tidak_ditemukan");
  return new Response(o.body, { headers: { ...PRIVAT, "content-type": CT[r.tipe], "content-disposition": disposisi(`${r.judul}.${r.tipe}`), "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; sandbox" } });
}
export async function setoranAntreanRute(req, env, akun, prov = null) {
  const s = new URL(req.url).searchParams;
  return json(await hak.setoranAntrean(env, akun, s.get("status") || "menunggu", halaman(s.get("hal")), prov), 200, PRIVAT);
}
// { aksi: "setuju", judul?, jenis?, topik? } | { aksi: "tolak", alasan } | { aksi: "cabut", alasan } (sudah disetujui)
export async function setoranPutusRute(req, env, akun, p, prov = null) {
  if (!RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
  const b = await bacaBody(req, 4096);
  hanyaKunci(b, ["aksi", "alasan", "judul", "jenis", "topik"]);
  const aksi = pilih(b.aksi, ["setuju", "tolak", "cabut"]);
  const d = aksi === "setuju"
    ? { status: "disetujui", judul: b.judul == null ? null : judulSah(b.judul), jenis: pilih(b.jenis, hak.SETORAN_JENIS, false), topik: pilih(b.topik, TEKNOLOGI, false) }
    : { status: "ditolak", alasan: teks(b.alasan, 500, { wajib: true }), cabut: aksi === "cabut" };
  const r = await hak.setoranPutus(env, akun, Number(p.params.id), d, prov);
  if (r.ada === false) return gagal("tidak_ditemukan");
  return r.sudah ? gagal("konflik") : json({ ok: true }, 200, PRIVAT);
}

export const rute = {
  "GET /api/setoran": async (req, env, ctx, p) => {
    const akun = perlu(p), s = new URL(req.url).searchParams;
    const jenis = s.get("jenis") || "", topik = s.get("topik") || "", q = (s.get("q") || "").trim().slice(0, 80);
    if ((jenis && !hak.SETORAN_JENIS.includes(jenis)) || (topik && !TEKNOLOGI.includes(topik))) throw SALAH();
    return json(await hak.setoranTerbit(env, akun, { q, jenis, topik, hal: halaman(s.get("hal")) }), 200, PRIVAT);
  },

  "GET /api/setoran/saya": async (req, env, ctx, p) => json({ baris: await hak.setoranSaya(env, perlu(p)) }, 200, PRIVAT),

  // multipart: isian + berkas
  "POST /api/setoran": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!env.BERKAS) return gagal("layanan");
    if (Number(req.headers.get("content-length")) > MAKS_BERKAS + 65536) throw new Galat("terlalu_besar");
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    await hak.setoranSaya(env, akun); // tabel belum ada: 503 sebelum apa pun dibaca atau ditulis ke R2
    if (!/^multipart\/form-data/i.test(req.headers.get("content-type") || "")) return gagal("masukan_salah", 415);
    const form = await formTerbatas(req, MAKS_BERKAS + 65536);
    const f = Object.fromEntries(form), berkas = f.berkas;
    const d = periksaSetoran(f);
    if (!berkas || typeof berkas === "string" || !berkas.size) throw SALAH();
    if (berkas.size > MAKS_BERKAS) throw new Galat("terlalu_besar");
    const badan = new Uint8Array(await berkas.arrayBuffer()), tipe = tipeSetoran(badan, berkas.name || "");
    if (!tipe) return gagal("masukan_salah", 415);
    if (["png", "jpg", "webp"].includes(tipe) && adaMetadata(badan, tipe)) throw SALAH(); // EXIF/GPS tidak boleh tersimpan
    const kunci = `setoran/${acak(16)}.${tipe}`;
    await env.BERKAS.put(kunci, badan, { httpMetadata: { contentType: CT[tipe] } });
    let r;
    try { r = await hak.setoranBuat(env, akun, { ...d, kunci, tipe, ukuran: badan.length }); }
    catch (e) { await env.BERKAS.delete(kunci).catch(() => {}); throw e; }
    if (r.penuh) { await env.BERKAS.delete(kunci).catch(() => {}); return json({ galat: "Sudah ada 10 setoran menunggu.", kode: "sd_penuh" }, 409, PRIVAT); }
    return json({ id: r.id }, 201, PRIVAT);
  },

  "GET /api/setoran/:id/berkas": async (req, env, ctx, p) => {
    return setoranBerkasRute(env, perlu(p), p);
  },

  "DELETE /api/setoran/:id": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!RE_ID.test(p.params.id)) return gagal("tidak_ditemukan");
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const r = await hak.setoranTarik(env, akun, Number(p.params.id));
    if (!r) return gagal("tidak_ditemukan");
    if (env.BERKAS) await env.BERKAS.delete(r.kunci).catch(() => {});
    return json({ ok: true }, 200, PRIVAT);
  },

  "GET /api/admin/setoran": async (req, env, ctx, p) => setoranAntreanRute(req, env, perlu(p, ADM)),
  "POST /api/admin/setoran/:id": async (req, env, ctx, p) => setoranPutusRute(req, env, perlu(p, ADM), p),
};
