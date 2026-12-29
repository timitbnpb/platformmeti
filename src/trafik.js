// trafik.js (0069): beacon kunjungan per sesi dan ringkasannya untuk admin. Orang, agen otomatis, dan bot dihitung terpisah.
// "Agen" hanya dari tanda yang bisa diperiksa: peramban mengaku dikendalikan alat (navigator.webdriver), nama di User-Agent, atau klik buatan skrip. Tidak ada tebakan nama produk.
import * as hak from "./hak.js";
import { klasifikasi } from "./lalin.js";
import { normalisasiHalaman } from "./admin.js";
import { bacaBiner, Galat, gagal, ipHash, json, perlu, PRIVAT, sha } from "./util.js";

const NONAKTIF = () => json({ galat: "Fitur belum aktif.", kode: "fitur_belum_aktif" }, 503, PRIVAT);
const ALAT = [["Playwright", /playwright/i], ["Puppeteer", /puppeteer/i], ["Selenium", /selenium/i], ["Chrome tanpa layar", /headless/i], ["ChatGPT", /ChatGPT-User|OAI-/i], ["Claude", /Claude-User/i], ["Perplexity", /Perplexity-User/i]];
/** tanda dari peramban: w = navigator.webdriver, k = ada klik buatan skrip. Murni. */
export function jenisSesi(ua, cf, bahasa, { w, k }) {
  const alat = ALAT.find(([, re]) => re.test(ua))?.[0];
  if (alat || w) return { jenis: "agen", nama: alat ?? "Alat otomatis peramban" };
  const c = klasifikasi(ua, cf, { bahasa });
  if (c.jenis === "ai_jawab") return { jenis: "agen", nama: c.nama };
  if (c.jenis !== "manusia") return { jenis: "bot", nama: c.nama ?? c.alasan };
  return k ? { jenis: "agen", nama: "Klik buatan skrip" } : { jenis: "orang", nama: null };
}
const bulat = (v, maks) => { if (!Number.isInteger(v) || v < 0 || v > maks) throw new Galat("masukan_salah", 422); return v; };
export function periksaBeacon(b) {
  if (!b || typeof b !== "object" || !/^[0-9a-f]{16}$/.test(b.s ?? "") || typeof b.r !== "string" || !/^([had]\d{1,4}){0,24}$/.test(b.r)) throw new Galat("masukan_salah", 422);
  if (b.p !== undefined && (typeof b.p !== "string" || b.p.length > 120)) throw new Galat("masukan_salah", 422);
  const total = bulat(b.t, 7200);
  return { s: b.s, ruas: b.r, tampilan: bulat(b.v, 1), aktif: Math.min(bulat(b.a, 7200), total), total, w: b.w === 1, k: b.k === 1, hal: normalisasiHalaman(b.p) };
}

export const rute = {
  // sendBeacon, sama seperti /api/statistik: asal diperiksa router. Selalu 204 supaya tidak membuka apa pun.
  "POST /api/trafik": async (req, env) => {
    let b; try { b = JSON.parse(new TextDecoder().decode(await bacaBiner(req, 512))); } catch (e) { if (e?.kode) throw e; return gagal("masukan_salah", 422); }
    const d = periksaBeacon(b), ip = await ipHash(env, req);
    if ((await hak.sistem.catatLaju(env, "cari:tf" + ip, 60)) > 60) return gagal("laju_terlampaui");
    const ua = req.headers.get("user-agent") || "", h = (await sha((await hak.trafikGaram(env)) + "|" + (req.headers.get("cf-connecting-ip") || "") + "|" + ua)).slice(0, 16);
    await hak.trafikCatat(env, { ...d, h, ...jenisSesi(ua, req.cf, req.headers.get("accept-language"), d) });
    if (d.hal) await hak.statistikHit(env, "halaman", d.hal);   // beacon pertama membawa halaman yang dibuka (pengganti POST /api/statistik terpisah)
    return new Response(null, { status: 204 });
  },
  "GET /api/admin/trafik": async (req, env, ctx, p) => {
    const akun = perlu(p, ["admin", "super"]), n = Number(new URL(req.url).searchParams.get("hari") ?? 7);
    if (![1, 7, 30, 90].includes(n)) return gagal("masukan_salah", 422);
    const r = await hak.trafikAdmin(env, akun, n);
    return r ? json(r, 200, PRIVAT) : NONAKTIF();
  },
};
