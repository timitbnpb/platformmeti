// unit.js: unit organisasi (0082, SURAT-ANGGOTA-UNIT.md): profil, foto, pimpinan. Juga pemeriksa medan yang dipakai proker.js dan adart.js. D1 hanya lewat hak.js.
import * as hak from "./hak.js";
import { adaMetadata, tglSah, tipeGambar } from "./agenda.js";
import { tautanSah } from "../public/inti/isian/spek.js";
import { UNIT, UNIT_KODE } from "../public/inti/unit.js";
import { acak, bacaBiner, bacaBody, gagal, json, KATALOG, perlu, PRIVAT, RE_EMAIL } from "./util.js";

export const MASUK = ["anggota", "pengurus", "kurator", "wilayah", "admin", "super"];
export const ADM = ["admin", "super"];
export const RE_ID = /^\d{1,12}$/;
const MAKS_FOTO = 2 * 1024 * 1024;
const CT = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };
const KONTROL = /[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/;

export const salahMedan = (medan, tambah = {}) => json({ galat: KATALOG.masukan_salah[1], kode: "masukan_salah", medan, ...tambah }, 422, PRIVAT);
export const lajuLewat = async (env, akun) => (await hak.catatLaju(env, "koreksi:un" + akun.id, 3600)) > 240;

// Pemeriksa medan: nilai bersih, null = dikosongkan, undefined = tidak sah.
export const teks = (min, maks, baris = false) => (v) => {
  if (v == null) return null;
  if (typeof v !== "string") return undefined;
  const s = v.replace(/\r\n?/g, "\n").trim();
  if (!s) return null;
  return s.length < min || s.length > maks || KONTROL.test(s) || (!baris && s.includes("\n")) ? undefined : s;
};
export const angka = (min, maks) => (v) => (v == null || v === "" ? null : Number.isInteger(v) && v >= min && v <= maks ? v : undefined);
export const pilih = (opsi) => (v) => (opsi.includes(v) ? v : undefined);
export const tanggal = (v) => (v == null || v === "" ? null : tglSah(v) ? v : undefined);
export const tautan = (v) => { if (v == null || v === "") return null; const u = tautanSah(v); return u && u.startsWith("https://") && u.length <= 600 && !/\s/.test(u) ? u : undefined; };
/** { d, medan }: d = medan yang dikirim atau wajib; medan = yang tidak sah, asing, atau wajib tetapi kosong. takKosong tidak boleh dikosongkan. */
export function periksa(spek, b, { wajib = [], takKosong = [] } = {}) {
  const d = {}, medan = Object.keys(b ?? {}).filter((k) => !Object.hasOwn(spek, k)).map((k) => k.slice(0, 40));
  for (const [k, f] of Object.entries(spek)) {
    if (!Object.hasOwn(b ?? {}, k) && !wajib.includes(k)) continue;
    d[k] = f(b?.[k]);
    if (d[k] === undefined || (d[k] === null && (wajib.includes(k) || takKosong.includes(k)))) medan.push(k);
  }
  return { d, medan };
}
/* Muat massal: badan { nama_berkas, sha256, pratinjau?, baris: [...] }. null = badan tidak sah. */
export async function bacaMuatan(req, tambahan = []) {
  const b = await bacaBody(req, 1 << 20);
  const m = { nama_berkas: teks(1, 160)(b.nama_berkas), sha256: typeof b.sha256 === "string" && /^[0-9a-f]{64}$/.test(b.sha256) ? b.sha256 : undefined };
  const asing = Object.keys(b).filter((k) => !["nama_berkas", "sha256", "pratinjau", "baris", ...tambahan].includes(k));
  if (!m.nama_berkas || !m.sha256 || !Array.isArray(b.baris) || !b.baris.length || b.baris.length > 1000 || asing.length) return null;
  return { b, m };
}
/** Periksa tiap baris lalu pisahkan yang ganda menurut kunci(d). */
export function periksaBaris(baris, spek, opsi, kunci, sudahAda = [], lebih) {
  const galat = [], ganda = [], sah = [], ada = new Set(sudahAda);
  baris.forEach((x, i) => {
    const { d, medan } = periksa(spek, x && typeof x === "object" && !Array.isArray(x) ? x : {}, opsi);
    if (!medan.length && lebih) medan.push(...lebih(d));
    if (medan.length) return galat.push({ baris: i + 1, medan });
    const k = kunci(d);
    if (ada.has(k)) return ganda.push(i + 1);
    ada.add(k);
    sah.push(d);
  });
  return { galat, ganda, sah };
}
/** Balasan bersama pratinjau dan simpan. simpan(sah) -> id muatan. */
export async function balasMuatan(b, hasil, simpan) {
  const ringkas = { jumlah: b.baris.length, baru: hasil.sah.length, ganda: hasil.ganda, galat: hasil.galat };
  if (b.pratinjau !== false) return json({ pratinjau: true, ...ringkas }, 200, PRIVAT);
  if (hasil.galat.length || !hasil.sah.length) return salahMedan(["baris"], ringkas);
  return json({ muatan_id: await simpan(hasil.sah), ...ringkas }, 201, PRIVAT);
}

const daftar = (maks, panjang) => (v) => {
  if (!Array.isArray(v) || v.length > maks) return undefined;
  const d = v.map(teks(1, panjang));
  return d.includes(undefined) || d.includes(null) ? undefined : d;
};
const PROFIL = { ringkas: teks(1, 1500, true), tugas: daftar(20, 300), fokus: daftar(20, 300), kontak_url: (v) => { const u = tautan(v); return u && u.length > 300 ? undefined : u; }, status: pilih(["draf", "terbit"]) };
const unitSah = (p) => UNIT_KODE.includes(p.params.kode);
const susun = (r, pimpin, akun) => UNIT.map((u) => {
  const p = r.profil.find((x) => x.kode === u.kode);
  return { ...u, profil: p ? { ringkas: p.ringkas, tugas: p.tugas, fokus: p.fokus, kontak_url: p.kontak_url, status: p.status, foto_url: p.ada_foto ? `/api/unit/${u.kode}/foto` : null, diubah: p.diubah } : null,
    pimpinan: r.pimpinan.filter((x) => x.unit === u.kode).map(({ unit, ...x }) => x), jumlah_proker: r.jumlah.find((x) => x.unit === u.kode)?.n ?? 0,
    boleh: { profil: ADM.includes(akun.peran), proker: ADM.includes(akun.peran) || pimpin.has(u.kode) } };
});

export const rute = {
  "GET /api/unit": async (req, env, ctx, p) => {
    const akun = perlu(p, MASUK), [r, pimpin] = await Promise.all([hak.unitProfil(env, akun), hak.unitPimpin(env, akun)]);
    return json({ unit: susun(r, pimpin, akun) }, 200, PRIVAT);
  },
  "GET /api/unit/:kode": async (req, env, ctx, p) => {
    const akun = perlu(p, MASUK);
    if (!unitSah(p)) return gagal("tidak_ditemukan");
    const [r, pimpin] = await Promise.all([hak.unitProfil(env, akun), hak.unitPimpin(env, akun)]);
    const unit = susun(r, pimpin, akun).find((u) => u.kode === p.params.kode);
    return json({ unit, proker: await hak.prokerDaftar(env, akun, pimpin, { unit: unit.kode }) }, 200, PRIVAT);
  },
  // Medan yang tidak dikirim tidak berubah.
  "PUT /api/unit/:kode": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    if (!unitSah(p)) return gagal("tidak_ditemukan");
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const { d, medan } = periksa(PROFIL, await bacaBody(req, 32768), { takKosong: ["tugas", "fokus", "status"] });
    if (medan.length || !Object.keys(d).length) return salahMedan(medan);
    await hak.unitSimpan(env, akun, p.params.kode, d);
    return json({ ok: true }, 200, PRIVAT);
  },
  "GET /api/unit/:kode/foto": async (req, env, ctx, p) => {
    const akun = perlu(p, MASUK);
    const k = unitSah(p) && env.BERKAS && (await hak.unitFotoKunci(env, akun, p.params.kode)), o = k && (await env.BERKAS.get(k));
    return o ? new Response(o.body, { headers: { ...PRIVAT, "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; sandbox", "content-type": CT[k.split(".").pop()] } }) : gagal("tidak_ditemukan");
  },
  // Badan mentah: JPEG, PNG, atau WebP paling besar 2 MB, tanpa EXIF atau GPS. Foto lama digantikan.
  "POST /api/unit/:kode/foto": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    if (!unitSah(p)) return gagal("tidak_ditemukan");
    if (!env.BERKAS) return gagal("layanan");
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const badan = await bacaBiner(req, MAKS_FOTO), tipe = tipeGambar(badan)?.[1];
    if (!tipe) return gagal("masukan_salah", 415);
    if (adaMetadata(badan, tipe)) return gagal("masukan_salah");
    const kunci = `unit/${acak(16)}.${tipe}`;
    await env.BERKAS.put(kunci, badan, { httpMetadata: { contentType: CT[tipe] } });
    let r;
    try { r = await hak.unitFotoPasang(env, akun, p.params.kode, kunci); }
    catch (e) { await env.BERKAS.delete(kunci).catch(() => {}); throw e; }
    if (r.lama) await env.BERKAS.delete(r.lama).catch(() => {});
    return json({ ok: true }, 201, PRIVAT);
  },
  // { akun_id | surel, jabatan: "ketua" | "wakil" }
  "PUT /api/unit/:kode/pimpinan": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    if (!unitSah(p)) return gagal("tidak_ditemukan");
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    const { d, medan } = periksa({ akun_id: angka(1, 999999999999), surel: (v) => (typeof v === "string" && v.length <= 160 && RE_EMAIL.test(v.trim()) ? v.trim().toLowerCase() : undefined), jabatan: pilih(["ketua", "wakil"]) }, await bacaBody(req, 2048), { wajib: ["jabatan"] });
    if (!d.akun_id && !d.surel) medan.push("surel");
    if (medan.length) return salahMedan(medan);
    return json(await hak.unitTunjuk(env, akun, p.params.kode, d.jabatan, d), 200, PRIVAT);
  },
  "DELETE /api/unit/:kode/pimpinan/:akun": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    if (!unitSah(p) || !RE_ID.test(p.params.akun)) return gagal("tidak_ditemukan");
    if (await lajuLewat(env, akun)) return gagal("laju_terlampaui");
    return (await hak.unitLepas(env, akun, p.params.kode, Number(p.params.akun))) ? json({ ok: true }, 200, PRIVAT) : gagal("tidak_ditemukan");
  },
};
