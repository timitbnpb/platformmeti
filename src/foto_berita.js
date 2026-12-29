// GET /api/foto-berita/:id (publik): thumbnail berita dari host asal. Hanya url yang tercatat di berita_foto.json (bukan open proxy).
import * as hak from "./hak.js";
import { gagal, ipHash } from "./util.js";

const MAKS = 2 * 1024 * 1024, TTL = 30 * 86400, LEBAR = 800;
// Daftar putih host gambar (turunan berita_foto.json). Host baru di data wajib ditambah di sini; tests/foto-berita-host.test.mjs menagihnya.
export const HOST_FOTO = new Set([
  "akcdn.detik.net.id",
  "analisadaily.com",
  "apicms.thestar.com.my",
  "asset.kompas.com",
  "assets.investegate.co.uk",
  "assets.newsweek.com",
  "awsimages.detik.net.id",
  "bali.tribunnews.com",
  "bandung.bisnis.com",
  "belitung.tribunnews.com",
  "bisnis.tempo.co",
  "bl-i.thgim.com",
  "cassette.sphdigital.com.sg",
  "cdn-assets.jawapos.com",
  "cdn.alanbatnews.net",
  "cdn0-production-images-kly.akamaized.net",
  "cdn1-production-images-kly.akamaized.net",
  "cdn1.miragenews.com",
  "cdnmedia.beritajatim.com",
  "cloud.jpnn.com",
  "d32r1sh890xpii.cloudfront.net",
  "en.tempo.co",
  "english.news.cn",
  "foto.kontan.co.id",
  "g.foolcdn.com",
  "greentechlead.com",
  "hijau.bisnis.com",
  "i0.wp.com",
  "image.vietnamnews.vn",
  "img.etimg.com",
  "img.idxchannel.com",
  "img.okezone.com",
  "img.tradearabia.com",
  "img2.beritasatu.com",
  "imgcdn.harianjogja.com",
  "jateng.tribunnews.com",
  "kupang.tribunnews.com",
  "market.bisnis.com",
  "media.koran-jakarta.com",
  "media.suara.com",
  "pict.sindonews.com",
  "pontianak.tribunnews.com",
  "rri-portal-app-assets.obs.ap-southeast-4.myhuaweicloud.com",
  "s.yimg.com",
  "static.republika.co.id",
  "sumatra.bisnis.com",
  "thumb.viva.co.id",
  "thumb.viva.id",
  "wartakota.tribunnews.com",
  "www.business-standard.com",
  "www.fastmarkets.com",
  "www.forbes.com",
  "www.freemalaysiatoday.com",
  "www.mpoc.org.my",
  "www.ruangenergi.com",
  "www.tribunnews.com",
]);
let PETA = null; // ponytail: cache per isolat; data baru terbaca setelah isolat daur ulang.

async function peta(env, url) {
  if (PETA) return PETA;
  const r = await env.ASSETS.fetch(new Request(new URL("/data/berita_foto.json", url)));
  PETA = r.ok ? await r.json() : {};
  return PETA;
}

const tak = () => gagal("tidak_ditemukan");

/** Kecilkan ke satu ukuran (lebar 800, webp) lewat Cloudflare Images: satu ukuran = satu hitungan kuota per foto per bulan (gratis 5.000).
    Kuota habis, format tak didukung, atau binding tak ada: byte asli tetap disajikan. */
async function kecilkan(env, buf, tipe) {
  if (!env.IMAGES || buf.length < 40 * 1024) return [buf, tipe];
  try {
    const r = (await env.IMAGES.input(new Response(buf).body).transform({ width: LEBAR, fit: "scale-down" }).output({ format: "image/webp", quality: 75 })).response();
    const kecil = new Uint8Array(await r.arrayBuffer());
    return r.ok && kecil.length && kecil.length < buf.length ? [kecil, "image/webp"] : [buf, tipe];
  } catch { return [buf, tipe]; }
}
const NEG = { "cache-control": "public, max-age=3600" }; // cache negatif 1 jam: id sah yang gagal diambil tak memukul host asal berulang
const HDR = { "cache-control": `public, max-age=${TTL}, immutable`, "x-content-type-options": "nosniff" };

async function foto(req, env, ctx, { params }) {
  if (!/^[a-z0-9]{6,20}$/.test(params.id) || new URL(req.url).search) return tak();
  const u = (await peta(env, req.url))[params.id];
  if (typeof u !== "string" || !/^https:\/\//.test(u)) return tak();
  let host; try { host = new URL(u).hostname; } catch { return tak(); }
  if (!HOST_FOTO.has(host)) return tak();
  const kunci = new Request(new URL(req.url).origin + "/api/foto-berita/" + params.id + "?l=" + LEBAR);
  const c = globalThis.caches?.default, kena = c && (await c.match(kunci));
  if (kena) return kena;
  // Hanya cache-miss yang menyentuh host asal: batas 30/menit per koneksi.
  const ip = await ipHash(env, req).catch(() => null);
  if (ip && (await hak.sistem.catatLaju(env, "cari:ft" + ip, 60)) > 30) return gagal("laju_terlampaui");
  const gagalCache = () => { const r = gagal("tidak_ditemukan", 404, NEG); if (c) ctx?.waitUntil?.(c.put(kunci, r.clone())); return r; };
  try {
    const o = await fetch(u, { redirect: "manual", headers: { accept: "image/*" }, signal: AbortSignal.timeout(8000) });
    const tipe = (o.headers.get("content-type") || "").toLowerCase();
    if (o.status !== 200 || !/^image\/(?!svg)/.test(tipe) || Number(o.headers.get("content-length") || 0) > MAKS) return gagalCache();
    const rd = o.body.getReader(), bagian = [];
    let n = 0;
    for (;;) { // batalkan begitu kumulatif melewati MAKS (Content-Length bisa bohong/tak ada)
      const { value, done } = await rd.read();
      if (done) break;
      n += value.length;
      if (n > MAKS) { rd.cancel().catch(() => {}); return gagalCache(); }
      bagian.push(value);
    }
    if (!n) return gagalCache();
    const buf = new Uint8Array(n);
    for (let i = 0, p = 0; i < bagian.length; p += bagian[i++].length) buf.set(bagian[i], p);
    const [isi, jenis] = await kecilkan(env, buf, tipe.split(";")[0]);
    const res = new Response(isi, { status: 200, headers: { ...HDR, "content-type": jenis } });
    if (c) ctx?.waitUntil?.(c.put(kunci, res.clone()));
    return res;
  } catch { return gagalCache(); }
}

export const rute = { "GET /api/foto-berita/:id": foto };
