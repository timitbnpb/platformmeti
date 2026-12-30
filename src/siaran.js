// siaran.js: /siaran-pers/<id>. Cangkang statis (public/siaran-pers-rinci.html) + judul, deskripsi, og:* per artikel disuntik di server
// supaya pratinjau tautan terbaca. Bacaan atas JSON statis, tanpa D1. Semua nilai di-escape. Id tak dikenal = null (404).
import { halamanHtml } from "./util.js";
import { bacaGabung, versiBerkas } from "./isian_saji.js";
const RE_ID = /^[A-Za-z0-9_-]{2,60}$/;
const SITUS = "Direktori METI";
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
let indeks = null; // per isolat; dibaca ulang bila artikel baru masuk dari situs METI (versi berganti)

async function muatIndeks(env, url) {
  const versi = await versiBerkas(env, "siaran_pers");
  if (indeks?.versi !== versi) {
    const d = await bacaGabung(env, url, "siaran_pers");
    if (!d) throw new Error("data-siaran_pers");
    indeks = { versi, peta: new Map(d.baris.map((x) => [x.id, x])) };
  }
  return indeks.peta;
}

/** Benar bila id adalah artikel di siaran_pers.json, termasuk yang baru diambil dari situs METI. */
export const adaSiaran = (env, url, id) => muatIndeks(env, url).then((m) => m.has(id), () => false);

export const judulSiaran = (x) => (x.jenis === "liputan_media" ? `${x.media} | ${x.judul}` : x.judul);

export async function halamanSiaran(req, env, url, id) {
  if (!RE_ID.test(id)) return null;
  const x = (await muatIndeks(env, url)).get(id);
  if (!x) return null;
  const cangkang = await env.ASSETS.fetch(new Request(new URL("/siaran-pers-rinci", url)));
  if (!cangkang.ok) return cangkang;
  const j = judulSiaran(x), judul = `${j} | ${SITUS}`, kanon = `${url.origin}/siaran-pers/${id}`;
  const deskripsi = (x.ringkasan || (x.isi || []).find((p) => p.p)?.p || j).slice(0, 300);
  const foto = x.foto ? `${url.origin}${x.foto}` : "";
  const tag = [
    `<meta name="description" content="${esc(deskripsi)}">`,
    `<link rel="canonical" href="${esc(kanon)}">`,
    `<meta property="og:type" content="article">`, `<meta property="og:site_name" content="${SITUS}">`,
    `<meta property="og:title" content="${esc(judul)}">`, `<meta property="og:description" content="${esc(deskripsi)}">`,
    `<meta property="og:url" content="${esc(kanon)}">`,
    foto ? `<meta property="og:image" content="${esc(foto)}">` : "",
    `<meta name="twitter:card" content="${foto ? "summary_large_image" : "summary"}">`,
  ].filter(Boolean).join("\n");
  // fungsi pengganti: tanda $ dalam judul tidak ditafsirkan sebagai pola
  const html = (await cangkang.text()).replace(/<title>[^<]*<\/title>/, () => `<title>${esc(judul)}</title>`).replace(/<meta name="description"[^>]*>/, () => "").replace("<!--meta-->", () => tag);
  return halamanHtml(html, cangkang);
}
