// totp.js (sisa audit 29): masuk dua langkah TOTP, OPT-IN. RFC 6238: HMAC-SHA-1, langkah 30 detik, 6 digit, toleransi satu langkah, WebCrypto saja.
// Rahasia 20 byte dienkripsi AES-GCM (AAD = akun) dengan kunci turunan HMAC dari env.TOTP_RAHASIA; kosong = fitur mati (penyiapan 503, kode TOTP tak bisa
// diperiksa, kode pemulihan tetap jalan). Kode pakai ulang ditolak (langkah terakhir tersimpan). 10 kode pemulihan sekali pakai, hanya hash.
// Langkah kedua masuk: /api/masuk (sandi) atau Google membalas tiket 5 menit (hash di D1); POST /api/masuk/totp {tiket, kode|pemulihan} membuat sesi.
import * as hak from "./hak.js";
import { cocokSandi, hashPalsu } from "./sandi.js";
import { infoSesi } from "./ua.js";
import { acak, bacaBody, gagal, ipHash, json, perlu, PRIVAT, samaTetap, sha } from "./util.js";

const enc = new TextEncoder();
const LANGKAH = 30, UMUR_SESI = 14 * 86400, UMUR_TIKET = 300;
const BATAS_KODE = 5, JENDELA_KODE = 900;   // percobaan kode per akun per 15 menit (masuk, aktifkan, matikan)
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const RE_TIKET = /^[0-9a-f]{64}$/, RE_KODE = /^\d{6}$/;

/** Murni: Base32 RFC 4648 tanpa padding. */
export function base32(b) {
  let bit = 0, nilai = 0, s = "";
  for (const x of b) { nilai = (nilai << 8) | x; bit += 8; while (bit >= 5) { s += B32[(nilai >>> (bit - 5)) & 31]; bit -= 5; } }
  return bit > 0 ? s + B32[(nilai << (5 - bit)) & 31] : s;
}
/** HOTP (RFC 4226) 6 digit untuk satu langkah. */
export async function kodeTotp(rahasia, langkah) {
  const k = await crypto.subtle.importKey("raw", rahasia, { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const m = new ArrayBuffer(8); new DataView(m).setBigUint64(0, BigInt(langkah));
  const h = new Uint8Array(await crypto.subtle.sign("HMAC", k, m)), o = h[19] & 15;
  return String((((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 1e6).padStart(6, "0");
}
export const langkahPada = (ms = Date.now()) => Math.floor(ms / 1000 / LANGKAH);
/** Langkah yang cocok (t-1, t, t+1) dan lebih baru dari `terakhir`, atau null. */
export async function cocokKode(rahasia, kode, terakhir = 0, ms = Date.now()) {
  if (typeof kode !== "string" || !RE_KODE.test(kode)) return null;
  const t = langkahPada(ms);
  let hasil = null;
  for (const l of [t - 1, t, t + 1]) if (l > terakhir && samaTetap(await kodeTotp(rahasia, l), kode) && hasil === null) hasil = l;
  return hasil;
}
/** Kode pemulihan: 10 karakter Base32 berkelompok "XXXXX-XXXXX"; dinormalkan (huruf besar, tanpa spasi/strip) sebelum di-hash. */
export const normalPulih = (s) => (typeof s === "string" ? s.toUpperCase().replace(/[\s-]/g, "") : "");
const buatPulih = () => Array.from({ length: 10 }, () => { const s = base32(crypto.getRandomValues(new Uint8Array(7))).slice(0, 10); return s.slice(0, 5) + "-" + s.slice(5); });

let SUDAH_PERINGAT = false;
export const totpTersedia = (env) => {
  if (env.TOTP_RAHASIA) return true;
  if (!SUDAH_PERINGAT) { SUDAH_PERINGAT = true; console.warn("rahasia TOTP_RAHASIA kosong: masuk dua langkah (TOTP) mati"); }
  return false;
};
async function kunciAes(env) {
  if (!totpTersedia(env)) return null;
  const h = await crypto.subtle.importKey("raw", enc.encode(env.TOTP_RAHASIA), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return crypto.subtle.importKey("raw", await crypto.subtle.sign("HMAC", h, enc.encode("totp-aes-gcm|v1")), "AES-GCM", false, ["encrypt", "decrypt"]);
}
const aad = (akunId) => enc.encode("akun:" + akunId);
async function bungkus(env, akunId, rahasia) {
  const k = await kunciAes(env), iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: aad(akunId) }, k, rahasia));
  return "v1." + btoa(String.fromCharCode(...iv, ...ct));
}
// null = kunci kosong, format salah, atau autentikasi GCM gagal (kunci berganti / baris akun lain).
async function buka(env, akunId, s) {
  const k = await kunciAes(env);
  if (!k || typeof s !== "string" || !s.startsWith("v1.")) return null;
  try {
    const b = Uint8Array.from(atob(s.slice(3)), (c) => c.charCodeAt(0));
    return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(0, 12), additionalData: aad(akunId) }, k, b.slice(12)));
  } catch { return null; }
}

/** Admin/super tanpa TOTP aktif. TOTP_LONGGAR="1" mematikan paksaan; tanpa TOTP_RAHASIA tak bisa diaktifkan, jadi tidak dipaksa. */
export async function perluTotp(env, akun) {
  if (!["admin", "super"].includes(akun.peran) || env.TOTP_LONGGAR === "1" || !totpTersedia(env)) return false;
  return !(await hak.totpAktif(env, akun.id));
}

const lajuKode = async (env, akunId) => (await hak.catatLaju(env, `masuk-surel:totp${akunId}`, JENDELA_KODE)) > BATAS_KODE;
const terlalu = () => gagal("laju_terlampaui", 429, { "retry-after": String(JENDELA_KODE) });
const cookieSesi = (token) => `sesi=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${UMUR_SESI}`;

/** Dipanggil sesi.js dan google.js sesudah bukti pertama benar. null = akun tanpa TOTP (lanjut buat sesi); selain itu token tiket (hanya sekali tampil). */
// bukti = { sandi?, surel? } yang baru diverifikasi; false = berubah di tengah jalan (tolak masuk).
export async function mintaLangkahDua(env, akunId, lewat, ke = null, bukti = {}) {
  if (!(await hak.totpAktif(env, akunId))) return null;
  const tiket = acak(32);
  return (await hak.tiketBuat(env, { tiketHash: await sha(tiket), akunId, lewat, ke, umur: UMUR_TIKET, ...bukti })) ? tiket : false;
}

// POST /api/masuk/totp {tiket, kode} atau {tiket, pemulihan}: langkah kedua. Salah = 401 seragam; laju per IP dan per akun.
async function masukTotp(req, env) {
  const b = await bacaBody(req, 512);
  if (typeof b.tiket !== "string" || !RE_TIKET.test(b.tiket) || (b.kode === undefined) === (b.pemulihan === undefined)
    || (b.kode !== undefined && (typeof b.kode !== "string" || !RE_KODE.test(b.kode))) || (b.pemulihan !== undefined && (typeof b.pemulihan !== "string" || b.pemulihan.length > 20))) return gagal("masukan_salah", 422);
  const ip = await ipHash(env, req);
  if ((await hak.catatLaju(env, `masuk-ip:t${ip}`, JENDELA_KODE)) > 20) return terlalu();
  const th = await sha(b.tiket);
  const t = await hak.tiketLihat(env, th);
  if (!t) return gagal("masuk_gagal");
  if (await lajuKode(env, t.akun_id)) return terlalu();
  const akun = { id: t.akun_id, peran: t.peran };
  let ok = false;
  if (b.kode !== undefined) {
    const rahasia = await buka(env, t.akun_id, t.rahasia_enc);
    if (!rahasia) return gagal("layanan");               // kunci Worker kosong atau berganti: hanya kode pemulihan yang bisa dipakai
    const l = await cocokKode(rahasia, b.kode, t.langkah_terakhir);
    ok = l !== null && (await hak.totpPakaiLangkah(env, t.akun_id, l));
  } else {
    ok = await hak.totpPakaiPulih(env, akun, await sha(normalPulih(b.pemulihan)), ip);
  }
  if (!ok) {
    if ((await hak.catatLaju(env, `masuk-log:t${ip}`, 60)) === 1) await hak.jejakTulis(env, { aksi: "masuk-gagal", tabel: "akun_totp", ipHash: ip, ringkas: "kode dua langkah salah" });
    return gagal("masuk_gagal");
  }
  if (!(await hak.tiketPakai(env, th))) return gagal("masuk_gagal"); // tiket sudah dipakai permintaan lain
  const token = acak(32);
  const s = await hak.catatSesi(env, { idHash: await sha(token), akunId: t.akun_id, peran: t.peran, sampai: Math.floor(Date.now() / 1000) + UMUR_SESI, ipHash: ip, info: infoSesi(req), lewat: t.lewat, surel: t.surel, sandi: t.lewat === "sandi" ? t.sandi : null });
  if (!s.ok) return gagal("masuk_gagal");
  return json({ peran: t.peran, nama: t.nama, bahasa: t.bahasa, wajib_ganti: !!t.wajib_ganti, ke: t.ke ?? null }, 200, { "set-cookie": cookieSesi(token), ...PRIVAT });
}

export const rute = {
  "POST /api/masuk/totp": masukTotp,

  // Status: { tersedia (kunci Worker ada), aktif, sisa_pemulihan }.
  "GET /api/profil/saya/totp": async (req, env, ctx, p) => {
    const akun = perlu(p);
    const s = await hak.totpStatus(env, akun);
    return json({ tersedia: totpTersedia(env), ...s }, 200, PRIVAT);
  },

  // Mulai penyiapan: rahasia baru, tampil SEKALI di respons ini. TOTP aktif = 409 (matikan dulu).
  "POST /api/profil/saya/totp/mulai": async (req, env, ctx, p) => {
    const akun = perlu(p);
    if (!totpTersedia(env)) return gagal("layanan");
    if ((await hak.catatLaju(env, `koreksi:tm${akun.id}`, 3600)) > 20) return terlalu();
    const rahasia = crypto.getRandomValues(new Uint8Array(20));
    const r = await hak.totpSiapkan(env, akun, await bungkus(env, akun.id, rahasia));
    if (r.sudah) return gagal("konflik");
    const b32 = base32(rahasia);
    const label = encodeURIComponent("METI:" + akun.surel);
    return json({ otpauth_uri: `otpauth://totp/${label}?secret=${b32}&issuer=METI&algorithm=SHA1&digits=6&period=30`, rahasia_base32: b32 }, 200, PRIVAT);
  },

  // Aktifkan dengan kode pertama yang benar: { kode } -> { ok, pemulihan: [10 kode] } (tampil SEKALI). Penyiapan berumur maks 15 menit.
  "POST /api/profil/saya/totp/aktifkan": async (req, env, ctx, p) => {
    const akun = perlu(p);
    const b = await bacaBody(req, 256);
    if (typeof b.kode !== "string" || !RE_KODE.test(b.kode)) return gagal("masukan_salah", 422);
    if (!totpTersedia(env)) return gagal("layanan");
    if (await lajuKode(env, akun.id)) return terlalu();
    const t = await hak.totpRahasia(env, akun);
    if (!t) return gagal("tidak_ditemukan");
    if (t.aktif) return gagal("konflik");
    const rahasia = await buka(env, akun.id, t.rahasia_enc);
    if (!rahasia) return gagal("tidak_ditemukan");
    const l = await cocokKode(rahasia, b.kode, t.langkah_terakhir);
    if (l === null) return gagal("masukan_salah", 422);
    const pulih = buatPulih();
    if (!(await hak.totpAktifkan(env, akun, l, await Promise.all(pulih.map((x) => sha(normalPulih(x))))))) return gagal("konflik"); // kedaluwarsa atau balapan
    return json({ ok: true, pemulihan: pulih }, 200, PRIVAT);
  },

  // Matikan dengan bukti: { kode } (TOTP saat ini) atau { sandi }. Tanpa bukti sah = 422; laju per akun sama dengan kode masuk.
  "POST /api/profil/saya/totp/matikan": async (req, env, ctx, p) => {
    const akun = perlu(p);
    const b = await bacaBody(req, 512);
    if ((b.kode === undefined) === (b.sandi === undefined) || (b.kode !== undefined && (typeof b.kode !== "string" || !RE_KODE.test(b.kode)))
      || (b.sandi !== undefined && (typeof b.sandi !== "string" || !b.sandi.length || b.sandi.length > 128))) return gagal("masukan_salah", 422);
    if (await lajuKode(env, akun.id)) return terlalu();
    const t = await hak.totpRahasia(env, akun);
    if (!t?.aktif) { if (b.sandi !== undefined) await hashPalsu(b.sandi); return gagal("tidak_ditemukan"); }
    let ok = false;
    if (b.kode !== undefined) {
      const rahasia = await buka(env, akun.id, t.rahasia_enc);
      if (!rahasia) return gagal("layanan");
      const l = await cocokKode(rahasia, b.kode, t.langkah_terakhir);
      ok = l !== null && (await hak.totpPakaiLangkah(env, akun.id, l));
    } else {
      const a = await hak.cariAkunUntukMasuk(env, akun.surel);
      if (a?.sandi) ok = await cocokSandi(b.sandi, a.sandi, a.garam, a.iterasi); else await hashPalsu(b.sandi);
    }
    if (!ok) return gagal("masukan_salah", 422);
    await hak.totpMatikan(env, akun);
    return json({ ok: true }, 200, PRIVAT);
  },
};
