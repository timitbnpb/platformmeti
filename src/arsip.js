// arsip.js: arsip dokumen internal dan berkas resmi (docs/perencanaan/ARSIP-GALERI.md). D1 hanya lewat hak.js.
import * as hak from "./hak.js";
import { adaMetadata, disposisi, tipeGambar } from "./agenda.js";
import { CT_SETORAN, tipeSetoran } from "./setoran.js";
import { kelompokMirip, kunciMirip } from "../public/inti/arsip_pilah.js";
import { acak, bacaBody, formTerbatas, Galat, gagal, json, perlu, PRIVAT } from "./util.js";

const ADM = ["admin", "super"];
export const MAKS_ARSIP = 20 * 1024 * 1024;
const CT = { ...CT_SETORAN, svg: "image/svg+xml" };
const PRATINJAU = ["pdf", "png", "jpg", "webp"];
const RE_ID = /^\d{1,12}$/, RE_SHA = /^[0-9a-f]{64}$/, RE_KODE = /^[a-z0-9-]{2,60}$/;
// G-9: dokumen identitas dan rekening tidak masuk arsip (dikenali dari judul dan nama berkas; isi berkas tetap tugas admin).
const RE_IDENTITAS = /(?<![a-z])(ktp|npwp|paspor|passport|rekening|mutasi)(?![a-z])/i;
const SALAH = () => new Galat("masukan_salah", 422);
// util.sha menyandi teks; berkas harus disidik dari byte aslinya.
export const shaBiner = async (b) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", b))].map((x) => x.toString(16).padStart(2, "0")).join("");
const identitas = () => json({ galat: "KTP, NPWP, paspor, rekening, dan mutasi bank tidak disimpan di arsip.", kode: "arsip_identitas" }, 422, PRIVAT);

function bersih(v, maks, min = 1) {
  if (v == null || v === "") return null;
  if (typeof v !== "string" || /[\u0000-\u0008\u000b-\u001f\u007f]/.test(v)) throw SALAH();
  const s = v.trim();
  if (!s) return null;
  if (s.length < min || s.length > maks) throw SALAH();
  return s;
}
const tanggal = (v) => { const s = bersih(v, 10); if (s && (!/^\d{4}-\d\d-\d\d$/.test(s) || new Date(s + "T00:00:00Z").toJSON()?.slice(0, 10) !== s)) throw SALAH(); return s; };
const dari = (v, daftar) => { if (!daftar.includes(v)) throw SALAH(); return v; };
const angka = (v, min, maks) => { if (v == null || v === "") return null; const n = Number(v); if (!Number.isInteger(n) || n < min || n > maks) throw SALAH(); return n; };

const ISIAN = {
  judul: (v) => { const s = bersih(v, 200, 3); if (!s) throw SALAH(); return s; },
  jenis: (v) => dari(v, hak.ARSIP_JENIS),
  ringkas: (v) => bersih(v, 1000),
  tanggal, ditandatangani: tanggal,
  tahun: (v) => angka(v, 1990, 2100),
  acara: (v) => bersih(v, 160),
  unit: (v) => bersih(v, 80),
  kode_prov: (v) => { const s = bersih(v, 2); if (s && !/^\d\d$/.test(s)) throw SALAH(); return s; },
  akses: (v) => dari(v, hak.ARSIP_AKSES),
  resmi: (v) => ([true, 1, "1"].includes(v) ? 1 : [false, 0, "0", ""].includes(v) ? 0 : dari(v, [])),
  kode_resmi: (v) => { const s = bersih(v, 60, 2); if (s && !RE_KODE.test(s)) throw SALAH(); return s; },
  nomor: (v) => bersih(v, 120),
  sumber: (v) => bersih(v, 200),
  status: (v) => dari(v, ["aktif", "ditarik"]),
};

/** Murni. Hanya kunci yang dikenal dan dikirim; kunci lain atau nilai salah = 422. */
export function periksaArsip(f, lain = []) {
  const d = {};
  for (const [k, v] of Object.entries(f)) {
    if (lain.includes(k)) continue;
    if (!Object.hasOwn(ISIAN, k)) throw SALAH();
    d[k] = ISIAN[k](v);
  }
  if (d.tanggal && d.tahun == null) d.tahun = Number(d.tanggal.slice(0, 4));
  return d;
}

function daftarSurel(v) {
  if (v == null) return null;
  const a = typeof v === "string" ? v.split(/[\s,;]+/) : v;
  if (!Array.isArray(a) || a.length > 100 || a.some((x) => typeof x !== "string")) throw SALAH();
  return [...new Set(a.map((x) => x.trim().toLowerCase()).filter(Boolean))];
}

/** Jenis berkas dari isinya, ekstensi wajib cocok. null = tidak diterima. */
export function tipeArsip(b, nama) {
  if (!/\.svg$/i.test(nama)) return tipeSetoran(b, nama);
  try { return /^\s*(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*|<!DOCTYPE[^>]*>\s*)*<svg[\s>]/i.test(new TextDecoder("utf-8", { fatal: true }).decode(b)) ? "svg" : null; } catch { return null; }
}

/** Pencocokan daftar label (G-8), murni. berkas [{nama, sha256}], daftar [{sha256, ...label, muat?, alasan?}], ada = baris arsipSidik. */
export function cocokkanLabel(berkas, daftar, ada = []) {
  const label = new Map(daftar.map((l) => [String(l.sha256 ?? "").toLowerCase(), l]));
  const tersimpan = new Map(ada.map((a) => [a.sha256, a.arsip_id]));
  const dilihat = new Set();
  const hasil = berkas.map(({ nama, sha256 }) => {
    const l = label.get(sha256), r = { nama, sha256 };
    const ganda = dilihat.has(sha256);
    dilihat.add(sha256);
    if (l?.muat === false || l?.muat === "jangan") return { ...r, status: "jangan_dimuat", alasan: String(l.alasan ?? "").slice(0, 300) };
    if (RE_IDENTITAS.test(nama) || RE_IDENTITAS.test(l?.judul ?? "")) return { ...r, status: "jangan_dimuat", alasan: "identitas_atau_rekening" };
    if (tersimpan.has(sha256)) return { ...r, status: "sudah_ada", arsip_id: tersimpan.get(sha256) };
    if (ganda) return { ...r, status: "ganda" };
    if (!l) return { ...r, status: "tanpa_label" };
    const { sha256: _s, muat: _m, alasan: _a, ...isi } = l;
    try { return { ...r, status: "siap", label: periksaArsip(isi) }; } catch { return { ...r, status: "label_salah" }; }
  });
  return { hasil, tanpa_berkas: [...label.keys()].filter((k) => !dilihat.has(k)) };
}

async function sajikan(env, akun, cari, pratinjau) {
  const r = env.BERKAS && (await hak.arsipBerkas(env, akun, cari));
  if (!r || (pratinjau && !PRATINJAU.includes(r.tipe))) return gagal("tidak_ditemukan");
  const o = await env.BERKAS.get(r.kunci);
  if (!o) return gagal("berkas_belum_ada");
  const cd = disposisi(r.nama);
  return new Response(o.body, { headers: {
    ...PRIVAT, "content-type": CT[r.tipe], "x-content-type-options": "nosniff",
    "content-disposition": pratinjau ? cd.replace(/^attachment/, "inline") : cd,
    // penampil PDF peramban tidak jalan di dalam sandbox
    "content-security-policy": pratinjau && r.tipe === "pdf" ? "frame-ancestors 'self'" : "default-src 'none'; sandbox",
  } });
}

const idSah = (p) => { if (!RE_ID.test(p.params.id)) throw new Galat("tidak_ditemukan"); return Number(p.params.id); };
const lajuLewat = async (env, akun, batas) => (await hak.catatLaju(env, "koreksi:ar" + akun.id, 3600)) > batas;

async function bacaUnggahan(req, env) {
  if (!env.BERKAS) throw new Galat("layanan");
  if (!/^multipart\/form-data/i.test(req.headers.get("content-type") || "")) throw new Galat("masukan_salah", 415);
  const { berkas, ...f } = Object.fromEntries(await formTerbatas(req, MAKS_ARSIP + 65536));
  if (!berkas || typeof berkas === "string" || !berkas.size) throw SALAH();
  if (berkas.size > MAKS_ARSIP) throw new Galat("terlalu_besar");
  return { f, berkas };
}

// Cek isi, tolak ganda sebelum menulis ke R2, lalu simpan; objek dibuang bila D1 menolak.
async function simpan(env, akun, berkas, catatan, tulis) {
  const badan = new Uint8Array(await berkas.arrayBuffer()), nama = bersih(berkas.name, 200);
  const tipe = nama && tipeArsip(badan, nama);
  if (!tipe) return gagal("masukan_salah", 415);
  if (tipe === tipeGambar(badan)?.[1] && adaMetadata(badan, tipe)) throw SALAH(); // EXIF dan lokasi tidak disimpan
  const sidik = await shaBiner(badan);
  const [ada] = await hak.arsipSidik(env, akun, [sidik]);
  if (ada) return json({ galat: "Berkas yang sama persis sudah ada di arsip.", kode: "arsip_ganda", id: ada.arsip_id, judul: ada.judul }, 409, PRIVAT);
  const kunci = `arsip/${acak(16)}.${tipe}`;
  await env.BERKAS.put(kunci, badan, { httpMetadata: { contentType: CT[tipe] } });
  try {
    const r = await tulis({ kunci, nama, tipe, ukuran: badan.length, sha256: sidik, catatan });
    if (r) return json(r, 201, PRIVAT);
    await env.BERKAS.delete(kunci).catch(() => {});
    return gagal("tidak_ditemukan");
  } catch (e) { await env.BERKAS.delete(kunci).catch(() => {}); throw e; }
}

export const rute = {
  "GET /api/arsip": async (req, env, ctx, p) => {
    const akun = perlu(p), s = new URL(req.url).searchParams;
    const f = { q: (s.get("q") || "").trim().slice(0, 80), hal: angka(s.get("hal"), 1, 10000) || 1 };
    for (const [k, isian] of [["jenis", "jenis"], ["tahun", "tahun"], ["acara", "acara"], ["unit", "unit"], ["prov", "kode_prov"], ["akses", "akses"], ["resmi", "resmi"], ["status", "status"]])
      if (s.get(k)) f[k] = ISIAN[isian](s.get(k));
    return json(await hak.arsipDaftar(env, akun, f), 200, PRIVAT);
  },
  "GET /api/arsip/:id": async (req, env, ctx, p) => {
    const r = await hak.arsipRinci(env, perlu(p), idSah(p));
    return r ? json(r, 200, PRIVAT) : gagal("tidak_ditemukan");
  },
  "GET /api/arsip/:id/unduh": async (req, env, ctx, p) =>
    sajikan(env, perlu(p), { id: idSah(p), versi: angka(new URL(req.url).searchParams.get("versi"), 1, 9999) }, false),
  "GET /api/arsip/:id/pratinjau": async (req, env, ctx, p) => sajikan(env, perlu(p), { id: idSah(p) }, true),

  "GET /api/berkas-resmi": async (req, env, ctx, p) => json(await hak.arsipResmi(env, perlu(p)), 200, PRIVAT),
  // Tautan tetap: selalu versi berlaku.
  "GET /api/berkas-resmi/:kode": async (req, env, ctx, p) => {
    const akun = perlu(p);
    return RE_KODE.test(p.params.kode) ? sajikan(env, akun, { kode: p.params.kode }, false) : gagal("tidak_ditemukan");
  },
  "POST /api/berkas-resmi/minta": async (req, env, ctx, p) => {
    const akun = perlu(p), b = await bacaBody(req, 2048);
    const jenis = dari(b.jenis, hak.ARSIP_JENIS_RESMI), pesan = bersih(b.pesan, 500);
    if (await lajuLewat(env, akun, 20)) return gagal("laju_terlampaui");
    return json(await hak.arsipMinta(env, akun, jenis, pesan), 201, PRIVAT);
  },

  "GET /api/admin/arsip/minta": async (req, env, ctx, p) => json({ baris: await hak.arsipMintaDaftar(env, perlu(p, ADM)) }, 200, PRIVAT),
  "POST /api/admin/arsip/minta/:id": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), b = await bacaBody(req, 1024);
    return (await hak.arsipMintaPutus(env, akun, idSah(p), dari(b.status, ["dipenuhi", "ditolak"]))) ? json({ ok: true }, 200, PRIVAT) : gagal("tidak_ditemukan");
  },

  // { berkas: [{nama, sha256}], daftar?: [label] }: ganda (G-5) dan pencocokan daftar label (G-8) sebelum mengunggah. Tidak menulis apa pun.
  "POST /api/admin/arsip/cocok": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), b = await bacaBody(req, 1024 * 1024);
    const daftar = b.daftar ?? [];
    if (!Array.isArray(b.berkas) || !Array.isArray(daftar) || b.berkas.length > 1000 || daftar.length > 5000) throw SALAH();
    if (b.berkas.some((x) => typeof x?.nama !== "string" || !RE_SHA.test(x.sha256)) || daftar.some((x) => !x || typeof x !== "object")) throw SALAH();
    const r = cocokkanLabel(b.berkas, daftar, await hak.arsipSidik(env, akun, b.berkas.map((x) => x.sha256)));
    // butir 86: isi berbeda tetapi nama hampir sama dengan yang tersimpan atau sesama unggahan; hanya ditandai
    const nama = new Map((await hak.arsipNama(env, akun)).flatMap((a) => [a.judul, a.nama].map((x) => [kunciMirip(x), { arsip_id: a.id, judul: a.judul }])));
    nama.delete("");
    const batch = kelompokMirip(r.hasil.filter((x) => x.status !== "ganda").map((x, i) => ({ id: i, nama: x.nama, sha256: x.sha256 })));
    for (const x of r.hasil) {
      if (x.status !== "siap" && x.status !== "tanpa_label") continue;
      const ada = nama.get(kunciMirip(x.nama)) ?? nama.get(kunciMirip(x.label?.judul));
      if (ada) x.mirip = ada;
      const sesama = batch.find((g) => g.some((y) => y.sha256 === x.sha256));
      if (sesama) x.mirip_unggahan = sesama.filter((y) => y.sha256 !== x.sha256).map((y) => y.nama);
    }
    return json(r, 200, PRIVAT);
  },

  // butir 86: kelompok dokumen tersimpan yang nama atau judulnya hampir sama; admin memutuskan yang ditarik
  "GET /api/admin/arsip/mirip": async (req, env, ctx, p) => json({ kelompok: kelompokMirip(await hak.arsipNama(env, perlu(p, ADM))) }, 200, PRIVAT),

  // multipart: isian + berkas + akun (surel, dipisah koma, untuk akses terbatas)
  "POST /api/admin/arsip": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    const { f, berkas } = await bacaUnggahan(req, env);
    const d = periksaArsip(f, ["akun", "catatan"]);
    if (!d.judul || !d.jenis) throw SALAH();
    if (RE_IDENTITAS.test(d.judul) || RE_IDENTITAS.test(berkas.name || "")) return identitas();
    const surel = daftarSurel(f.akun) ?? [];
    return simpan(env, akun, berkas, bersih(f.catatan, 500), (v) => hak.arsipBuat(env, akun, d, v, surel));
  },
  "POST /api/admin/arsip/:id/versi": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), id = idSah(p);
    const { f, berkas } = await bacaUnggahan(req, env);
    if (Object.keys(f).some((k) => k !== "catatan")) throw SALAH();
    if (RE_IDENTITAS.test(berkas.name || "")) return identitas();
    return simpan(env, akun, berkas, bersih(f.catatan, 500), (v) => hak.arsipVersiBaru(env, akun, id, v));
  },
  // { ...isian, akun?: [surel], berlaku?: nomor versi }
  "PATCH /api/admin/arsip/:id": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), id = idSah(p), b = await bacaBody(req, 16384);
    const d = periksaArsip(b, ["akun", "berlaku"]);
    if (d.judul && RE_IDENTITAS.test(d.judul)) return identitas();
    return json(await hak.arsipUbah(env, akun, [id], d, { surel: daftarSurel(b.akun), berlaku: angka(b.berlaku, 1, 9999) }), 200, PRIVAT);
  },
  // Label massal: { ids: [..], acara?, unit?, kode_prov?, tahun?, akses?, jenis?, akun? }
  "POST /api/admin/arsip/label": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM), b = await bacaBody(req, 16384);
    const { ids, akun: surel, ...isi } = b;
    if (!Array.isArray(ids) || !ids.length || ids.length > 100 || ids.some((x) => !Number.isInteger(x) || x < 1) || new Set(ids).size !== ids.length) throw SALAH();
    if (Object.keys(isi).some((k) => !["jenis", "acara", "unit", "kode_prov", "tahun", "akses", "status"].includes(k))) throw SALAH();
    return json(await hak.arsipUbah(env, akun, ids, periksaArsip(isi), { surel: daftarSurel(surel) }), 200, PRIVAT);
  },
};
