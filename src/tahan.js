// tahan.js: situs tetap bisa dibaca saat D1 mati (pemilik 25 Des 2026: "tetap jalan dan tidak down"). Murni, tanpa D1.
// Seluruh situs di balik login dan sesi hidup di D1, jadi D1 mati dulu berarti semua orang terlempar ke /masuk.
// Sekarang: orang yang sesinya baru saja dibuktikan D1 memegang kuki "jaga" (HMAC atas sesinya, umur 2 jam). Saat D1 galat, dan HANYA saat itu,
// kuki ini membuka halaman dan data statis, baca saja, tanpa hak peran apa pun. Data orang, /direktori, /admin, dan semua rute /api lain tetap tertutup.
import { bacaCookie, PRIVAT } from "./util.js";

export const UMUR_JAGA = 7200, SEGAR_JAGA = 900;           // detik: berlaku 2 jam, diperbarui paling sering tiap 15 menit
const BATAS_MS = 4000, GAGAL_MAKS = 2, JEDA_MS = 10000;     // query sesi paling lama 4 detik; 2 gagal beruntun = D1 tidak dicoba selama 10 detik
const enc = new TextEncoder();
const kini = () => Math.floor(Date.now() / 1000);

export const AKUN_BACA = Object.freeze({ id: null, peran: "publik", nama: "", bahasa: null, cakupan_prov: null, wajib_ganti: false, baca_saja: true });
// Yang tidak dibuka dengan kuki jaga: layar kelola dan data orang (hak atasnya tidak bisa diperiksa tanpa D1).
export const TERTUTUP_DARURAT = /^\/(admin|direktori|otorisasi|anggota|kta|sertifikat|media|kalender\.ics)(\/|$|\.|-)|^\/(data|geo)\/(.*\/)?(orang|pengurus|pakar|kontak)[\w.-]*\.json$/;

const PUTUS = new WeakMap(); // kunci env.DB: isolat produksi punya satu, uji dengan env berbeda tidak saling bocor
/** Jalankan satu query sesi dengan batas waktu dan pemutus arus. Melempar bila D1 mati, supaya pemanggil masuk mode baca. */
export async function lewatPutus(db, fn, { batas = BATAS_MS, sekarang = Date.now } = {}) {
  let p = PUTUS.get(db);
  if (!p) PUTUS.set(db, (p = { gagal: 0, sampai: 0 }));
  if (sekarang() < p.sampai) throw new Error("D1 sedang diputus");
  let jam;
  try {
    const h = await Promise.race([fn(), new Promise((_, tolak) => { jam = setTimeout(() => tolak(new Error("D1 terlalu lama")), batas); })]);
    p.gagal = 0;
    return h;
  } catch (e) {
    if (++p.gagal >= GAGAL_MAKS) p.sampai = sekarang() + JEDA_MS;
    throw e;
  } finally { clearTimeout(jam); }
}

const kunci = (env) => crypto.subtle.importKey("raw", enc.encode("jaga|" + env.IP_SALT), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
const heksa = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const RE_JAGA = /^(\d{10})\.([0-9a-f]{64})$/;

/** Kuki jaga baru, atau null bila yang dipegang masih segar. Hanya dipanggil sesudah D1 membuktikan sesi dan akun aktif. */
export async function kukiJaga(env, req, sesi) {
  if (!env.IP_SALT || !sesi?.idHash) return null;
  const m = (bacaCookie(req, "jaga") || "").match(RE_JAGA);
  if (m && Number(m[1]) - kini() > UMUR_JAGA - SEGAR_JAGA && await jagaSah(env, req, sesi.idHash)) return null;
  const sampai = Math.min(kini() + UMUR_JAGA, Number(sesi.sampai));
  const mac = heksa(await crypto.subtle.sign("HMAC", await kunci(env), enc.encode(`${sesi.idHash}|${sampai}`)));
  return `jaga=${sampai}.${mac}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${UMUR_JAGA}`;
}

export async function jagaSah(env, req, idHash) {
  const m = (bacaCookie(req, "jaga") || "").match(RE_JAGA);
  if (!m || !env.IP_SALT || Number(m[1]) <= kini() || Number(m[1]) > kini() + UMUR_JAGA) return false;
  const mac = Uint8Array.from(m[2].match(/../g), (x) => parseInt(x, 16));
  return crypto.subtle.verify("HMAC", await kunci(env), mac, enc.encode(`${idHash}|${m[1]}`));
}

/** Galat D1 yang sementara (bukan salah SQL atau skema): dijawab 503 "gangguan", bukan 500. */
export const galatSementara = (e) => /D1 (sedang diputus|terlalu lama)|overloaded|Network connection lost|storage (operation|caused)|reset because|timed? ?out|too many requests|internal error|D1 DB.*(unavailable|exceeded)/i.test(String(e?.message ?? ""));

export const navigasi = (req) => req.method === "GET" && (req.headers.get("sec-fetch-mode") === "navigate" || /text\/html/.test(req.headers.get("accept") || ""));

/** Halaman gangguan situs (public/gangguan.html), memeriksa sendiri kapan layanan pulih. Tidak menghapus sesi atau salinan data di peramban. */
export async function halamanGangguan(env, url, status = 503) {
  const r = await env.ASSETS.fetch(new Request(new URL("/gangguan", url)));
  const h = new Headers({ "content-type": "text/html; charset=utf-8", ...PRIVAT, "retry-after": "30" });
  for (const k of ["content-security-policy", "x-frame-options", "referrer-policy"]) if (r.headers.has(k)) h.set(k, r.headers.get(k));
  return new Response(r.ok ? r.body : "Situs sedang terganggu. Coba lagi beberapa saat lagi.", { status, headers: h });
}
