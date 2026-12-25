// naskah_kebijakan.js: pustaka naskah kebijakan dan kliping media (0090, docs/perencanaan/PENGETAHUAN-MITRA.md K-1, K-2). D1 hanya lewat hak.js.
// Naskah dan ringkasannya baru keluar ke selain admin sesudah izin penulis tercatat; nomor seri diberi server saat itu.
import * as hak from "./hak.js";
import { disposisi } from "./agenda.js";
import { acak, bacaBiner, bacaBody, gagal, json, perlu, PRIVAT, tipeBerkas } from "./util.js";
import { ADM, bacaMuatan, balasMuatan, lajuLewat, periksa, periksaBaris, pilih, RE_ID, salahMedan, tanggal, tautan, teks } from "./unit.js";

const MAKS_BERKAS = 20 * 1024 * 1024;
const AMAN = { "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; sandbox" };
const prov = (v) => (v == null || v === "" ? null : typeof v === "string" && /^\d\d$/.test(v) ? v : undefined);
// K-2 dan aturan sumber: tautan https, bukan antaranews.
export const tautanBerita = (v) => { const u = tautan(v); return u && /antaranews/i.test(u) ? undefined : u; };
const acara = (v) => (v == null || v === "" ? null : typeof v === "string" && /^[a-z0-9_.-]{1,120}$/.test(v) ? v : undefined);

const NASKAH = {
  judul: teks(5, 300), jenis: pilih(hak.NK_JENIS), asal: pilih(hak.NK_ASAL), asal_rinci: teks(1, 120), kode_prov: prov, penulis: teks(2, 300),
  kedudukan: pilih(hak.NK_KEDUDUKAN), ringkas: teks(1, 2000, true), tema: teks(1, 80), bahasa: pilih(["id", "en"]), tanggal, berkas_jalur: teks(1, 300),
  status: pilih(["aktif", "ditarik"]),
};
const NASKAH_TAK_KOSONG = ["judul", "jenis", "asal", "penulis", "kedudukan", "bahasa", "status"];
const KLIPING = { judul: teks(5, 300), media: teks(2, 80), url: tautanBerita, tanggal, kegiatan: teks(3, 160), acara, status: pilih(["tayang", "sembunyi"]) };
const KLIPING_TAK_KOSONG = ["judul", "media", "url", "kegiatan", "status"];
const tanpa = (spek, k) => Object.fromEntries(Object.entries(spek).filter(([x]) => x !== k));
const rata = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
// Muat massal: kunci ganda dan nilai bawaan kolom wajib (json_extract memberi NULL untuk kunci yang tidak dikirim).
const MUAT = {
  "naskah-kebijakan": { spek: tanpa(NASKAH, "status"), opsi: { wajib: ["judul", "jenis", "asal", "penulis"], takKosong: NASKAH_TAK_KOSONG },
    kunci: (x) => rata(x.judul) + "|" + rata(x.penulis), bawaan: { kedudukan: "pandangan_penulis", bahasa: "id" } },
  kliping: { spek: tanpa(KLIPING, "status"), opsi: { wajib: ["judul", "media", "url", "kegiatan"], takKosong: KLIPING_TAK_KOSONG }, kunci: (x) => x.url, bawaan: {} },
};
const nomor = (s) => (RE_ID.test(s) ? Number(s) : null);
const saring = (s, daftar) => Object.fromEntries(daftar.map((k) => [k, (s.get(k) || "").trim().slice(0, 160)]).filter(([, v]) => v));

async function simpan(req, env, p, spek, takKosong, wajib, tulis) {
  const akun = perlu(p, ADM), baru = p.params.id === undefined, id = baru ? null : nomor(p.params.id);
  if (!baru && !id) return gagal("tidak_ditemukan");
  if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
  const { d, medan } = periksa(spek, await bacaBody(req, 16384), { wajib: baru ? wajib : [], takKosong });
  if (medan.length || !Object.keys(d).length) return salahMedan(medan);
  const r = await tulis(env, akun, id, d);
  return r ? json(r, baru ? 201 : 200, PRIVAT) : gagal("tidak_ditemukan");
}

const muat = (jenis) => ({
  [`GET /api/admin/muat/${jenis}`]: async (req, env, ctx, p) => json({ baris: await hak.muatanDaftar(env, perlu(p, ADM), jenis) }, 200, PRIVAT),
  [`POST /api/admin/muat/${jenis}`]: async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), isi = await bacaMuatan(req), m = MUAT[jenis];
    if (!isi) return salahMedan(["baris"]);
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const ada = (await hak.pengetahuanKunci(env, akun, jenis)).map(m.kunci);
    const hasil = periksaBaris(isi.b.baris, m.spek, m.opsi, m.kunci, ada);
    return balasMuatan(isi.b, hasil, (sah) => hak.pengetahuanMuat(env, akun, jenis, isi.m, sah.map((x) => ({ ...m.bawaan, ...Object.fromEntries(Object.entries(x).filter(([, v]) => v != null)) }))));
  },
  [`POST /api/admin/muat/${jenis}/:id/batal`]: async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), id = nomor(p.params.id);
    if (!id) return gagal("tidak_ditemukan");
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    return json(await hak.muatanUnitBatal(env, akun, jenis, id, hak.PENGETAHUAN_BATAL[jenis]), 200, PRIVAT);
  },
});

export const rute = {
  /* naskah kebijakan */
  "GET /api/naskah-kebijakan": async (req, env, ctx, p) => {
    const akun = perlu(p), s = new URL(req.url).searchParams;
    const f = saring(s, ["jenis", "asal", "kode_prov", "kedudukan", "izin", "q"]);
    return json(await hak.naskahKebijakanDaftar(env, akun, { ...f, q: f.q?.slice(0, 80), hal: Math.min(10000, Math.max(1, parseInt(s.get("hal"), 10) || 1)) }), 200, PRIVAT);
  },
  "GET /api/naskah-kebijakan/:id": async (req, env, ctx, p) => {
    const akun = perlu(p), id = nomor(p.params.id), r = id && (await hak.naskahKebijakanRinci(env, akun, id));
    return r ? json(r, 200, PRIVAT) : gagal("tidak_ditemukan");
  },
  "GET /api/naskah-kebijakan/:id/berkas": async (req, env, ctx, p) => {
    const akun = perlu(p), id = nomor(p.params.id), r = id && env.BERKAS && (await hak.naskahKebijakanBerkas(env, akun, id));
    const o = r && (await env.BERKAS.get(r.kunci));
    return o ? new Response(o.body, { headers: { ...PRIVAT, ...AMAN, "content-type": "application/pdf", "content-disposition": disposisi(r.nama) } }) : gagal("tidak_ditemukan");
  },
  "POST /api/admin/naskah-kebijakan": (req, env, ctx, p) => simpan(req, env, p, NASKAH, NASKAH_TAK_KOSONG, ["judul", "jenis", "asal", "penulis"], hak.naskahKebijakanSimpan),
  "PATCH /api/admin/naskah-kebijakan/:id": (req, env, ctx, p) => simpan(req, env, p, NASKAH, NASKAH_TAK_KOSONG, [], hak.naskahKebijakanSimpan),
  // Badan mentah PDF paling besar 20 MB (?nama=<nama berkas>). Berkas lama digantikan.
  "POST /api/admin/naskah-kebijakan/:id/berkas": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), id = nomor(p.params.id);
    if (!id) return gagal("tidak_ditemukan");
    if (!env.BERKAS) return gagal("layanan");
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const badan = await bacaBiner(req, MAKS_BERKAS);
    if (tipeBerkas(badan)?.[1] !== "pdf") return gagal("masukan_salah", 415);
    const nama = ((new URL(req.url).searchParams.get("nama") || "").replace(/[\u0000-\u001f\u007f/\\]/g, " ").replace(/\.[a-z0-9]{1,5}$/i, "").trim().slice(0, 190) || "naskah") + ".pdf";
    const kunci = `naskah-kebijakan/${acak(16)}.pdf`;
    await env.BERKAS.put(kunci, badan, { httpMetadata: { contentType: "application/pdf" } });
    let r;
    try { r = await hak.naskahKebijakanBerkasPasang(env, akun, id, { kunci, nama, ukuran: badan.length }); }
    catch (e) { await env.BERKAS.delete(kunci).catch(() => {}); throw e; }
    if (!r) { await env.BERKAS.delete(kunci).catch(() => {}); return gagal("tidak_ditemukan"); }
    if (r.lama) await env.BERKAS.delete(r.lama).catch(() => {});
    return json({ ok: true }, 201, PRIVAT);
  },
  // { status: diberikan | ditolak | dicabut, bukti, tanggal }: catatan izin penulis, hanya bertambah.
  "POST /api/admin/naskah-kebijakan/:id/izin": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), id = nomor(p.params.id);
    if (!id) return gagal("tidak_ditemukan");
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const { d, medan } = periksa({ status: pilih(hak.NK_IZIN), bukti: teks(5, 500, true), tanggal }, await bacaBody(req, 4096), { wajib: ["status", "bukti", "tanggal"] });
    if (medan.length) return salahMedan(medan);
    const r = await hak.naskahIzinCatat(env, akun, id, d);
    return r ? json(r, 201, PRIVAT) : gagal("tidak_ditemukan");
  },

  /* kliping: tautan saja */
  "GET /api/kliping": async (req, env, ctx, p) => {
    const akun = perlu(p), s = new URL(req.url).searchParams;
    const f = saring(s, ["kegiatan", "acara", "q"]);
    return json(await hak.klipingDaftar(env, akun, { ...f, q: f.q?.slice(0, 80), hal: Math.min(10000, Math.max(1, parseInt(s.get("hal"), 10) || 1)) }), 200, PRIVAT);
  },
  "POST /api/admin/kliping": (req, env, ctx, p) => simpan(req, env, p, KLIPING, KLIPING_TAK_KOSONG, ["judul", "media", "url", "kegiatan"], hak.klipingSimpan),
  "PATCH /api/admin/kliping/:id": (req, env, ctx, p) => simpan(req, env, p, KLIPING, KLIPING_TAK_KOSONG, [], hak.klipingSimpan),

  ...muat("naskah-kebijakan"),
  ...muat("kliping"),
};
