// util.js (JM-A04): pembantu murni, tanpa D1. Dipakai router dan semua modul rute.

// Kode teknologi halaman /teknologi/<kode> dan jenis Ikuti 'teknologi' (satu daftar putih).
export const NAMA_TEKNOLOGI = { surya: "Energi surya", bayu: "Energi bayu", hidro: "Hidro", "panas-bumi": "Panas bumi", bioenergi: "Bioenergi", "biomassa-sampah": "Sampah menjadi energi", sampah: "Sampah menjadi energi", penyimpanan: "Penyimpanan energi", hidrogen: "Hidrogen", nuklir: "Nuklir" };

export const RE_EMAIL = /^[^\s@]{1,64}@[^\s@.]+(\.[^\s@.]+)+$/;

// Surel untuk catatan jejak: dua huruf awal nama dan satu huruf awal domain, sisanya bintang (mis. "ab***@d***.id").
export function samarSurel(surel) {
  const [l, d = ""] = String(surel).toLowerCase().split("@");
  const ujung = d.slice(d.lastIndexOf("."));
  return `${l.slice(0, 2)}***@${d.slice(0, 1)}***${d.includes(".") ? ujung : ""}`.slice(0, 80);
}

// Katalog kode galat (snake) -> [status baku, pesan Indonesia baku]. Klien menerjemahkan lewat kunci `galat.<kode>`.
export const KATALOG = {
  belum_masuk: [401, "Silakan masuk terlebih dahulu."],
  masuk_gagal: [401, "Surel atau sandi salah."],
  dilarang: [403, "Anda tidak berhak melakukan ini."],
  tidak_ditemukan: [404, "Tidak ditemukan."],
  metode: [405, "Metode tidak didukung."],
  konflik: [409, "Konflik data."],
  terlalu_besar: [413, "Badan permintaan terlalu besar."],
  masukan_salah: [422, "Masukan tidak sah."],
  persetujuan_wajib: [422, "Pilih tujuan penggunaan dan setujui ketentuan unduh."],
  berkas_belum_ada: [404, "Berkas belum tersedia."],
  sumber_wajib: [422, "Fakta dan ikatan wajib bersumber."],
  iuran_bukti_menunggu: [409, "Anggota ini punya bukti perpanjangan yang belum diputus. Putuskan bukti itu dulu."],
  kuota_penuh: [409, "Kuota acara sudah penuh."],
  jatah_penuh: [409, "Ruang dokumen kelompok kerja ini sudah penuh."],
  pendaftaran_tutup: [409, "Pendaftaran acara ini tidak dibuka."],
  sponsor_lunas_admin: [403, "Hanya admin yang boleh menandai sponsor lunas, mengubah nilai atau status sponsor lunas, atau menghapusnya."],
  totp_wajib: [403, "Aktifkan masuk dua langkah di halaman profil, lalu ulangi."],
  laju_terlampaui: [429, "Terlalu sering. Coba lagi nanti."],
  server: [500, "Terjadi kesalahan di server."],
  layanan: [503, "Layanan belum siap."],
  gangguan: [503, "Sebagian layanan sedang terganggu. Coba lagi beberapa saat lagi."],
};

export class Galat extends Error {
  constructor(kode, status) {
    super(kode);
    this.kode = kode;
    this.status = status ?? KATALOG[kode]?.[0] ?? 500;
  }
}

const NOSNIFF = { "x-content-type-options": "nosniff" };

export function json(data, status = 200, header = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...NOSNIFF, ...header },
  });
}

// Tanpa jejak tumpukan atau pesan internal ke klien.
export function gagal(kode, status, header = {}) {
  const [baku, pesan] = KATALOG[kode] ?? KATALOG.server;
  return json({ galat: pesan, kode: KATALOG[kode] ? kode : "server" }, status ?? baku, header);
}

// Respons berautentikasi: tidak pernah masuk cache bersama.
export const PRIVAT = { "cache-control": "private, no-store", vary: "Cookie" };

const dekode = new TextDecoder();

// Baca badan mentah maks `maks` BYTE, bertahap (juga chunked tanpa Content-Length): berhenti dan batalkan begitu lewat batas.
export async function bacaBiner(req, maks) {
  const cl = Number(req.headers.get("content-length"));
  if (cl > maks) throw new Galat("terlalu_besar");
  // Content-Length sah: isi satu buffer langsung (memori puncak ~1x ukuran, bukan 2x; tinjauan keamanan 8 Nov 2026)
  if (Number.isInteger(cl) && cl > 0 && req.body) {
    const b = new Uint8Array(cl), rd = req.body.getReader();
    let p = 0;
    for (;;) {
      const { value, done } = await rd.read();
      if (done) break;
      if (p + value.length > cl) { rd.cancel().catch(() => {}); throw new Galat("terlalu_besar"); }
      b.set(value, p); p += value.length;
    }
    return p === cl ? b : b.slice(0, p);
  }
  const bagian = [];
  let n = 0;
  if (req.body) {
    const rd = req.body.getReader();
    for (;;) {
      const { value, done } = await rd.read();
      if (done) break;
      n += value.length;
      if (n > maks) {
        rd.cancel().catch(() => {});
        throw new Galat("terlalu_besar");
      }
      bagian.push(value);
    }
  }
  const b = new Uint8Array(n);
  let p = 0;
  for (const x of bagian) { b.set(x, p); p += x.length; }
  return b;
}

// FormData dari badan multipart yang dibatasi `maks` BYTE sebelum diurai.
export async function formTerbatas(req, maks) {
  const b = await bacaBiner(req, maks);
  try { return await new Response(b, { headers: { "content-type": req.headers.get("content-type") || "" } }).formData(); } catch { throw new Galat("masukan_salah"); }
}

// Baca JSON objek, maks `maks` BYTE, dibaca bertahap (juga untuk chunked tanpa Content-Length).
export async function bacaBody(req, maks = 65536) {
  if (!/^application\/json(\s*;|$)/i.test(req.headers.get("content-type") || "")) throw new Galat("masukan_salah", 415);
  const b = await bacaBiner(req, maks);
  let o;
  try { o = JSON.parse(dekode.decode(b) || "{}"); } catch { throw new Galat("masukan_salah"); }
  if (!o || typeof o !== "object" || Array.isArray(o)) throw new Galat("masukan_salah");
  return o;
}

const hex = (buf) => [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, "0")).join("");

export const acak = (n = 32) => hex(crypto.getRandomValues(new Uint8Array(n)));

export const sha = async (teks) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(teks)));

// Perbandingan waktu tetap untuk dua string (panjang beda = false, tanpa keluar awal pada isi).
export function samaTetap(a, b) {
  const x = new TextEncoder().encode(String(a)), y = new TextEncoder().encode(String(b));
  let d = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) d |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return d === 0;
}

// IPv6 dipangkas ke /64 (satu pelanggan memegang satu /64), IPv4 apa adanya.
export function kunciIP(ip) {
  if (!ip.includes(":") || ip.includes(".")) return ip;
  const [a, b] = ip.split("::");
  const h = a ? a.split(":") : [], t = b ? b.split(":") : [];
  return [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill("0"), ...t]
    .slice(0, 4).map((x) => parseInt(x || "0", 16).toString(16)).join(":") + "::/64";
}

// 16 hex: SHA-256(IP_SALT | hari | ip/64). Garam harian: kunci tidak bisa dilacak lintas hari. Tanpa IP_SALT: galat layanan.
export async function ipHash(env, req, kini = Date.now()) {
  if (!env.IP_SALT) throw new Galat("layanan");
  const ip = req.headers.get("cf-connecting-ip") || "lokal";
  const hari = Math.floor(kini / 86400000);
  return (await sha(`${env.IP_SALT}|${hari}|${kunciIP(ip)}`)).slice(0, 16);
}

// Cache tepi HANYA untuk respons lapis publik; kunci tanpa cookie. Pemanggil wajib sudah memeriksa sesi.
export async function cacheTepi(req, ctx, bikin, detik = 300) {
  const u = new URL(req.url);
  const kunci = new Request(u.origin + u.pathname + (u.pathname === "/api/konten-beranda" ? "" : u.search)); // konten beranda tanpa query: cegah cache-busting
  const c = globalThis.caches?.default;
  const kena = c && (await c.match(kunci));
  if (kena) return kena;
  const res = await bikin();
  if (c && res.status === 200) {
    const salin = new Response(res.body, res);
    salin.headers.set("cache-control", `public, max-age=${detik}`);
    ctx?.waitUntil?.(c.put(kunci, salin.clone()));
    return salin;
  }
  return res;
}

// Cache API untuk respons berautentikasi yang SUDAH lolos gerbang sesi atau peran dan isinya sama bagi semua pemanggil dengan kunci itu (agregat, daftar putusan).
// Kunci = URL internal (bukan jalur publik), jadi tidak bisa diminta langsung; klien tetap menerima PRIVAT. Tanpa Cache API (uji Node) selalu menghitung.
export async function cachePrivat(ctx, kunciUrl, detik, bikin) {
  const c = globalThis.caches?.default;
  const k = new Request(kunciUrl);
  const kena = c && (await c.match(k));
  if (kena) return json(await kena.json(), 200, { ...PRIVAT, "x-cache": "hit" });
  const data = await bikin();
  if (c) ctx?.waitUntil?.(c.put(k, json(data, 200, { "cache-control": `max-age=${detik}` })));
  return json(data, 200, PRIVAT);
}
export const hapusCachePrivat = (kunciUrl) => globalThis.caches?.default?.delete(new Request(kunciUrl)) ?? Promise.resolve(false);

// `ke` pengalihan: hanya jalur relatif di situs sendiri.
export function jalurAman(ke, bawaan = "/") {
  return typeof ke === "string" && /^\/(?![/\\])[^\s\\]*$/.test(ke) && ke.length <= 200 ? ke : bawaan;
}

// Gerbang peran, BARIS PERTAMA handler: `perlu(p, ["admin", "super"])` (tanpa himpunan = cukup masuk).
// 401 untuk tamu, 403 untuk peran lain. Mengembalikan akun.
export function perlu(p, himpunan) {
  if (!p?.akun) throw new Galat("belum_masuk");
  if (himpunan && !himpunan.includes(p.akun.peran)) throw new Galat("dilarang");
  return p.akun;
}

// Header keamanan global; HARUS sama dengan blok "/*" di public/_headers (dijaga tests/gerbang-headers.test.mjs).
export const HEADER_KEAMANAN = {
  "strict-transport-security": "max-age=31536000; includeSubDomains",
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  "cross-origin-opener-policy": "same-origin",
  "speculation-rules": '"/spekulasi.json"',
  "content-security-policy": "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob: https://tiles.openfreemap.org https://i.ytimg.com; font-src 'self'; connect-src 'self' https://tiles.openfreemap.org; worker-src 'self' blob:; manifest-src 'self'; frame-src https://www.youtube-nocookie.com https://www.instagram.com https://www.linkedin.com; child-src blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'; upgrade-insecure-requests",
};

// Halaman HTML rakitan Worker: salin header aset asal (bila ada), pastikan header keamanan terpasang, dan jangan di-cache bersama (situs di balik login).
export function halamanHtml(html, cangkang, status = 200) {
  const h = new Headers(cangkang?.headers);
  for (const k of ["content-length", "content-encoding", "etag", "last-modified"]) h.delete(k);
  for (const [k, v] of Object.entries(HEADER_KEAMANAN)) if (!h.has(k)) h.set(k, v);
  h.set("content-type", "text/html; charset=utf-8");
  h.set("cache-control", "private, no-store");
  h.set("vary", "Cookie");
  return new Response(html, { status, headers: h });
}

// Potret statis /data/<nama>.json lewat ASSETS. `dasar` = Request atau URL (atau string URL). Objek terurai, atau null bila fetch/parse gagal atau !ok.
export async function bacaPotret(env, dasar, nama) {
  try {
    const r = await env.ASSETS.fetch(new Request(new URL(`/data/${nama}.json`, dasar.url ?? dasar)));
    return r.ok ? await r.json() : null;
  } catch { return null; }
}

// Tipe dari magic byte (bukan dari Content-Type klien): JPEG, PNG, WEBP, PDF. Dipakai daftar.js dan iuran.js.
export function tipeBerkas(b) {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return ["image/jpeg", "jpg"];
  if (b.length >= 4 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return ["image/png", "png"];
  if (b.length >= 12 && String.fromCharCode(...b.subarray(0, 4)) === "RIFF" && String.fromCharCode(...b.subarray(8, 12)) === "WEBP") return ["image/webp", "webp"];
  if (b.length >= 5 && String.fromCharCode(...b.subarray(0, 5)) === "%PDF-") return ["application/pdf", "pdf"];
  return null;
}

// Rahasia khusus kosong lalu jatuh ke IP_SALT: kunci tetap sama (token beredar tetap sah), hanya diperingatkan sekali per isolat per nama.
const SUDAH_PERINGATAN = new Set();
export function peringatSalt(nama, env, rahasia) {
  if (rahasia && rahasia !== env.IP_SALT) return;
  if (SUDAH_PERINGATAN.has(nama)) return;
  SUDAH_PERINGATAN.add(nama);
  console.warn(`rahasia ${nama} kosong: memakai IP_SALT`);
}

// Ganti <title> pada HTML cangkang; teks di-escape (bukan dibuang).
export const escHtml = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const gantiJudul = (html, judul) => html.replace(/<title[^>]*>[^<]*<\/title>/, () => `<title>${escHtml(judul)}</title>`);

export function bacaCookie(req, nama = "sesi") {
  for (const c of (req.headers.get("cookie") || "").split(";")) {
    const [k, ...v] = c.trim().split("=");
    if (k === nama) return v.join("=");
  }
  return null;
}
