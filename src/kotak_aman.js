// kotak_aman.js: berkas identitas terenkripsi (KEPUTUSAN-METI E-70, docs/perencanaan/ARSIP-GALERI.md G-10). D1 hanya lewat hak.js.
// Isi disandikan AES-GCM di Worker sebelum masuk R2, dengan kunci turunan env.KOTAK_RAHASIA dan AAD = berkas + pemilik; objek yang ditukar atau
// dipindah ke akun lain gagal dibuka. Kunci kosong = fitur mati (503). Unggah dan buka lewat POST supaya terlindung dari permintaan lintas situs.
import * as hak from "./hak.js";
import { acak, bacaBody, formTerbatas, gagal, json, perlu, PRIVAT, tipeBerkas } from "./util.js";
import { ADM, periksa, pilih, salahMedan, teks } from "./unit.js";

const MAKS = 5 * 1024 * 1024, RE = /^[0-9a-f]{32}$/, enc = new TextEncoder();
const MIME = { pdf: "application/pdf", jpg: "image/jpeg", png: "image/png", webp: "image/webp" };
const siap = (env) => !!(env.KOTAK_RAHASIA && env.KOTAK_RAHASIA.length >= 32 && env.BERKAS);
const mati = () => json({ galat: "Fitur belum aktif.", kode: "fitur_belum_aktif" }, 503, PRIVAT);
const objek = (id) => "kotak/" + id;
const aad = (id, akunId) => enc.encode(`kotak|${id}|${akunId}`);

async function kunci(env) {
  const h = await crypto.subtle.importKey("raw", enc.encode(env.KOTAK_RAHASIA), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return crypto.subtle.importKey("raw", await crypto.subtle.sign("HMAC", h, enc.encode("kotak-aman-aes-gcm|v1")), "AES-GCM", false, ["encrypt", "decrypt"]);
}
// Susunan objek: 1 bita versi, 12 bita iv, lalu isi bersandi.
async function sandikan(env, id, akunId, isi) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: aad(id, akunId) }, await kunci(env), isi));
  const b = new Uint8Array(13 + ct.length);
  b[0] = 1; b.set(iv, 1); b.set(ct, 13);
  return b;
}
async function uraikan(env, id, akunId, b) {
  if (b[0] !== 1) return null;
  try { return await crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(1, 13), additionalData: aad(id, akunId) }, await kunci(env), b.slice(13)); } catch { return null; }
}
const laju = async (env, akun) => (await hak.catatLaju(env, "koreksi:ka" + akun.id, 3600)) > 60;

async function buka(env, akun, id, alasan) {
  if (await laju(env, akun)) return gagal("laju_terlampaui");
  const r = await hak.kotakAmanBuka(env, akun, id, alasan);
  if (!r) return gagal("tidak_ditemukan");
  const o = await env.BERKAS.get(objek(id));
  if (!o) return gagal("tidak_ditemukan");
  const isi = await uraikan(env, id, r.akun_id, new Uint8Array(await new Response(o.body).arrayBuffer()));
  if (!isi) { console.error("kotak aman: isi tidak terbaca, kunci berganti atau objek rusak"); return gagal("layanan"); }
  return new Response(isi, { headers: { ...PRIVAT, "cache-control": "no-store", "content-type": MIME[r.tipe], "content-disposition": `attachment; filename="berkas.${r.tipe}"`,
    "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; sandbox" } });
}

export const rute = {
  "GET /api/kotak-aman": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!siap(env)) return mati();
    return json({ ...(await hak.kotakAmanSaya(env, akun)), jenis: hak.KA_JENIS, hari: hak.KA_HARI, maks: hak.KA_MAKS }, 200, PRIVAT);
  },
  // multipart: berkas (PDF, JPEG, PNG, WebP, paling besar 5 MB), jenis, keperluan, hari (7, 30, 90), setuju=1.
  "POST /api/kotak-aman": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!siap(env)) return mati();
    if (await laju(env, akun)) return gagal("laju_terlampaui");
    const f = await formTerbatas(req, MAKS + 8192), berkas = f.get("berkas");
    const { d, medan } = periksa({ jenis: pilih(hak.KA_JENIS), keperluan: teks(5, 200), hari: (v) => (hak.KA_HARI.includes(Number(v)) ? Number(v) : undefined) },
      Object.fromEntries([...f].filter(([k]) => !["berkas", "setuju"].includes(k))), { wajib: ["jenis", "keperluan", "hari"] });
    if (f.get("setuju") !== "1") medan.push("setuju");
    if (!berkas || typeof berkas === "string" || !berkas.size) medan.push("berkas");
    if (medan.length) return salahMedan(medan);
    if (berkas.size > MAKS) return gagal("terlalu_besar");
    const isi = new Uint8Array(await berkas.arrayBuffer()), tipe = tipeBerkas(isi)?.[1];
    if (!tipe) return gagal("masukan_salah", 415);
    const id = acak(16);
    await env.BERKAS.put(objek(id), await sandikan(env, id, akun.id, isi), { httpMetadata: { contentType: "application/octet-stream" } });
    let ok = false;
    try { ok = await hak.kotakAmanBaru(env, akun, id, { ...d, tipe, ukuran: isi.length }); }
    finally { if (!ok) await env.BERKAS.delete(objek(id)).catch(() => {}); }
    return ok ? json({ id }, 201, PRIVAT) : json({ galat: "Kotak sudah penuh. Hapus berkas lama lebih dulu.", kode: "kotak_penuh" }, 409, PRIVAT);
  },
  "POST /api/kotak-aman/:id/buka": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!siap(env)) return mati();
    return RE.test(p.params.id) ? buka(env, akun, p.params.id, null) : gagal("tidak_ditemukan");
  },
  // Pemilik, admin, atau super. Objek R2 dihapus dulu; bila gagal, catatannya tetap ada dan bisa diulang.
  "DELETE /api/kotak-aman/:id": async (req, env, ctx, p) => {
    const akun = perlu(p), { id } = p.params;
    if (!siap(env)) return mati();
    if (await laju(env, akun)) return gagal("laju_terlampaui");
    if (!RE.test(id) || !(await hak.kotakAmanBolehHapus(env, akun, id))) return gagal("tidak_ditemukan");
    await env.BERKAS.delete(objek(id));
    return (await hak.kotakAmanTandaiHapus(env, akun, id)) ? json({ ok: true }, 200, PRIVAT) : gagal("tidak_ditemukan");
  },
  "GET /api/admin/kotak-aman": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    if (!siap(env)) return mati();
    if (!(await hak.totpAktif(env, akun.id))) return gagal("totp_wajib"); // tanpa kecuali: TOTP_LONGGAR tidak berlaku di sini
    return json(await hak.kotakAmanAdmin(env, akun, Math.min(1000, Math.max(1, parseInt(new URL(req.url).searchParams.get("hal"), 10) || 1))), 200, PRIVAT);
  },
  // { alasan } wajib; pemilik berkas melihat siapa yang membuka, kapan, dan alasannya.
  "POST /api/admin/kotak-aman/:id/buka": async (req, env, ctx, p) => {
    const akun = perlu(p, ADM);
    if (!siap(env)) return mati();
    if (!(await hak.totpAktif(env, akun.id))) return gagal("totp_wajib"); // tanpa kecuali: TOTP_LONGGAR tidak berlaku di sini
    if (!RE.test(p.params.id)) return gagal("tidak_ditemukan");
    const { d, medan } = periksa({ alasan: teks(10, 300, true) }, await bacaBody(req, 2048), { wajib: ["alasan"] });
    return medan.length || !d.alasan ? salahMedan(["alasan"]) : buka(env, akun, p.params.id, d.alasan);
  },
};

// Dipanggil jadwal harian. Tetap jalan walau kuncinya kosong: menghapus tidak butuh kunci.
export async function sapuKotakAman(env) {
  if (!env.BERKAS) return 0;
  let n = 0;
  for (const id of await hak.kotakAmanLewat(env)) {
    await env.BERKAS.delete(objek(id));
    if (await hak.kotakAmanTandaiHapus(env, null, id)) n++;
  }
  return n;
}
