// profil.js: /o/<id> dan /p/<id>, cangkang statis (public/o.html, p.html) + judul, deskripsi, og:* per entitas disuntik di server
// supaya pratinjau tautan terbaca. Bacaan publik atas JSON statis (lapis publik) beserta isian terbit (isian_saji.js). Semua nilai di-escape.
import { bacaPotret, halamanHtml } from "./util.js";
import { bacaGabung, versiBerkas } from "./isian_saji.js";
import { namaProyek } from "../public/inti/nama_proyek.js";

const RE_ID = /^[A-Za-z0-9_-]{2,60}$/;
const SITUS = "Direktori METI";
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const indeks = {}; // { o: { versi, peta }, p: ... }, hidup selama isolate dan diganti saat isian baru terbit

async function muatIndeks(env, url, jenis) {
  const berkas = jenis === "o" ? "organisasi" : "proyek", versi = await versiBerkas(env, berkas);
  if (indeks[jenis]?.versi === versi) return indeks[jenis].peta;
  const d = await bacaGabung(env, url, berkas);
  if (!d) throw new Error("data-" + berkas);
  const peta = new Map(d.baris.map((x) => [x.id, x]));
  if (jenis === "o") { // pemain dunia tanpa profil direktori (id dn_*)
    const l = await bacaPotret(env, url, "global/lanskap_dunia");
    for (const x of [...(l?.perusahaan || []), ...(l?.startup || []), ...(l?.organisasi || [])]) if (x.id) peta.set(x.id, { id: x.id, nama: x.nama, dunia: true });
  }
  for (const [lama, baru] of Object.entries(d.alias || {})) peta.set(lama, peta.get(baru)); // organisasi yang digabung: id lama tetap terbuka
  indeks[jenis] = { versi, peta };
  return peta;
}

const TEK = { surya: "PLTS", bayu: "PLTB", hidro: "PLTA", "panas-bumi": "PLTP", bioenergi: "Bioenergi", "biomassa-sampah": "Biomassa dan sampah", nuklir: "Nuklir", penyimpanan: "Penyimpanan energi" };

export function meta(jenis, x) {
  if (x.dunia) return { judul: x.nama, deskripsi: `${x.nama}: pemain energi bersih dunia, dengan sumber dan tanggal periksa.` };
  if (jenis === "o") {
    const lok = x.lokasi || {}, tempat = [lok.kota, lok.provinsi].filter(Boolean).join(", ");
    return { judul: x.nama, deskripsi: `${x.nama}${x.kategori?.label ? ", " + x.kategori.label : ""}${tempat ? " di " + tempat : ""}. Profil organisasi di jaringan METI: proyek, program, regulasi, dan berita terkait, dengan sumber dan tanggal.` };
  }
  const nama = namaProyek(x), k = (x.kapasitas || [])[0], st = (x.status || [])[0]?.nilai;
  const bagian = [TEK[x.teknologi], k && Number.isFinite(k.nilai) ? `${k.nilai} ${k.satuan || "MW"}` : "", st, x.lokasi?.provinsi].filter(Boolean).join(", ");
  return { judul: nama, deskripsi: `${nama}${bagian ? ": " + bagian : ""}. Profil proyek energi terbarukan di jaringan METI: lokasi, pihak, program, linimasa, regulasi, dan berita, dengan sumber dan tanggal.` };
}

/** Kembalikan Response HTML, atau null bila id tak sah/tak dikenal (pemanggil memberi 404). */
export async function halamanProfil(req, env, url, jenis, id) {
  if (!RE_ID.test(id)) return null;
  const x = (await muatIndeks(env, url, jenis)).get(id);
  if (!x) return null;
  const cangkang = await env.ASSETS.fetch(new Request(new URL("/" + jenis, url)));
  if (!cangkang.ok) return cangkang;
  const m = meta(jenis, x), judul = `${m.judul} | ${SITUS}`, kanon = `${url.origin}/${jenis}/${x.id}`;
  const tag = [
    `<meta name="description" content="${esc(m.deskripsi)}">`,
    `<link rel="canonical" href="${esc(kanon)}">`,
    `<meta property="og:type" content="website">`, `<meta property="og:site_name" content="${SITUS}">`,
    `<meta property="og:title" content="${esc(judul)}">`, `<meta property="og:description" content="${esc(m.deskripsi)}">`,
    `<meta property="og:url" content="${esc(kanon)}">`, `<meta name="twitter:card" content="summary">`,
  ].join("\n");
  // fungsi pengganti: tanda $ dalam nama tidak ditafsirkan sebagai pola
  const html = (await cangkang.text()).replace(/<title>[^<]*<\/title>/, () => `<title>${esc(judul)}</title>`).replace("<!--meta-->", () => tag);
  return halamanHtml(html, cangkang);
}
