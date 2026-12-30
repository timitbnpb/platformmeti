// isian_saji.js: menggabungkan isian terbit (0092) ke JSON /data saat disajikan (docs/perencanaan/SISTEM-ISIAN.md §5). Berkas public/data tidak pernah ditulis.
// Gangguan D1, tabel belum ada, atau isian rusak: berkas asli apa adanya.
import * as hak from "./hak.js";
import { bacaPotret, sha } from "./util.js";
import { BERKAS_ISIAN, gabungIsian } from "../public/inti/isian/spek.js";
import { bacaKabar, LANGSUNG } from "./kabar_langsung.js";

/** Berkas yang isinya bisa lebih baru dari yang terbit: dari isian D1, atau berita yang diambil Worker tiap jam. */
export const BERKAS_SAJI = new Set([...BERKAS_ISIAN.keys(), ...Object.keys(LANGSUNG)]);
const INGAT = 30_000; // ms per isolat
const CC = "private, max-age=300, must-revalidate";
const ingatan = new WeakMap(); // kunci ASSETS (satu per isolat) -> { sampai, versi: Promise<{jenis: penanda}>, daftar: Map nama -> { versi, isi } }
/** Dipanggil rute sesudah menerbitkan atau menarik, supaya isolat ini langsung menyajikan yang baru. */
export const lupaVersi = (env) => env.ASSETS && ingatan.delete(env.ASSETS);

function ingat(env) {
  let m = ingatan.get(env.ASSETS);
  if (!m || m.sampai < Date.now()) {
    m = { sampai: Date.now() + INGAT, versi: hak.isianVersi(env).catch(() => ({})), daftar: m?.daftar ?? new Map() };
    ingatan.set(env.ASSETS, m);
  }
  return m;
}
/** Penanda versi isian untuk satu berkas; "" = tidak ada yang digabung. */
export async function versiBerkas(env, nama) {
  if (LANGSUNG[nama]) return (await bacaKabar(env))?.[LANGSUNG[nama][0]] ?? "";
  const jenis = BERKAS_ISIAN.get(nama);
  if (!jenis || !env.ASSETS) return "";
  const v = await ingat(env).versi;
  return jenis.filter((j) => v[j]).map((j) => `${j}-${v[j]}`).join("_");
}
async function gabung(env, nama, data, versi) {
  if (LANGSUNG[nama]) return LANGSUNG[nama][1](data, await bacaKabar(env));
  const { daftar } = ingat(env);
  if (daftar.get(nama)?.versi !== versi) daftar.set(nama, { versi, isi: await hak.isianTerbit(env, BERKAS_ISIAN.get(nama)) });
  return gabungIsian(nama, data, daftar.get(nama).isi);
}
/** Seperti bacaPotret, dengan isian terbit. dasar = Request atau URL. */
export async function bacaGabung(env, dasar, nama) {
  const [data, versi] = await Promise.all([bacaPotret(env, dasar, nama), versiBerkas(env, nama)]);
  if (!data || !versi) return data;
  try { return await gabung(env, nama, data, versi); } catch (e) { console.error("isian-saji", nama, e?.message); return data; }
}

/** GET atau HEAD /data/<nama>.json untuk berkas terdaftar. */
export async function sajiData(req, env, ctx, url, nama) {
  const asli = async () => {
    const r = await env.ASSETS.fetch(req);
    if (!r.ok && r.status !== 304) return r;
    const h = new Response(r.body, r);
    h.headers.set("cache-control", CC);
    return h;
  };
  const versi = await versiBerkas(env, nama);
  if (!versi) return asli();
  const alamat = new URL(url.pathname, url), kepala = await env.ASSETS.fetch(new Request(alamat, { method: "HEAD" }));
  if (!kepala.ok) return asli();
  // ETag memuat versi isian dan sidik berkas asli, jadi berubah saat isian terbit maupun saat data dibangun ulang
  const tag = (await sha(`${nama}|${versi}|${kepala.headers.get("etag") ?? ""}`)).slice(0, 20), etag = `W/"${tag}"`;
  const h = new Headers(kepala.headers);
  for (const k of ["content-length", "content-encoding", "last-modified"]) h.delete(k);
  h.set("content-type", "application/json; charset=utf-8"); h.set("cache-control", CC); h.set("etag", etag);
  if ((req.headers.get("if-none-match") || "").includes(tag)) return new Response(null, { status: 304, headers: h });
  if (req.method === "HEAD") return new Response(null, { headers: h });
  const c = globalThis.caches?.default, kunci = new Request(`${url.origin}/_isian/${nama}/${tag}`);
  const kena = c && (await c.match(kunci));
  if (kena) return new Response(kena.body, { headers: h });
  let teks;
  try { teks = JSON.stringify(await gabung(env, nama, await bacaPotret(env, alamat, nama), versi)); } // gagal: berkas asli, dan tidak ikut tersimpan di cache
  catch (e) { console.error("isian-saji", nama, e?.message); return asli(); }
  if (c) ctx?.waitUntil?.(c.put(kunci, new Response(teks, { headers: { "content-type": "application/json", "cache-control": "max-age=86400" } })));
  return new Response(teks, { headers: h });
}
