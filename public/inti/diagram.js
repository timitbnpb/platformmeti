/* Diagram buku pengetahuan: langkah, linimasa, siklus, banding. Data: /data/pengetahuan/figur/<buku>.json. Teks tetap teks HTML supaya bisa dicari, dibaca pembaca layar, dan diterjemahkan. */
import { t, tanggal, namaBulan, bahasa } from "/i18n.js";
import { esc, ikon } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";

const L = (o) => o?.[bahasa()] || o?.id || "", pxHtml = (v) => +v.toFixed(1);
const IKON = { langkah: "linimasa", linimasa: "kalender", siklus: "daur", banding: "banding" };
const waktu = (w) => (w.length === 10 ? tanggal(w) : w.length === 7 ? `${namaBulan(w + "-01", "panjang")} ${w.slice(0, 4)}` : w);

/** Cincin siklus: simpul berikon searah jarum jam dengan panah di antaranya; keterangannya ada di daftar di sampingnya. */
function cincinHtml(isi) {
  const n = isi.length, R = 100, P = 140, titik = (s, r = R) => [P + r * Math.sin(s), P - r * Math.cos(s)], jarak = (2 * Math.PI) / n;
  const panahHtml = (i) => {
    const a = i * jarak + 0.32, b = (i + 1) * jarak - 0.36, [x1, y1] = titik(a), [x2, y2] = titik(b), [u1, v1] = titik(b - 0.1, R - 7), [u2, v2] = titik(b - 0.1, R + 7);
    return `<path class="pg-cin-g" d="M${pxHtml(x1)} ${pxHtml(y1)}A${Number(R)} ${Number(R)} 0 ${Number(b - a > Math.PI ? 1 : 0)} 1 ${pxHtml(x2)} ${pxHtml(y2)}M${pxHtml(u1)} ${pxHtml(v1)}L${pxHtml(x2)} ${pxHtml(y2)}L${pxHtml(u2)} ${pxHtml(v2)}"/>`;
  };
  const simpulHtml = (x, i) => { const [cx, cy] = titik(i * jarak); return `<g><circle class="pg-cin-s" cx="${pxHtml(cx)}" cy="${pxHtml(cy)}" r="26"/><use href="/img/ikon.svg#i-${esc(x.ikon)}" x="${pxHtml(cx - 11)}" y="${pxHtml(cy - 17)}" width="22" height="22"/><text x="${pxHtml(cx)}" y="${pxHtml(cy + 19)}" text-anchor="middle">${Number(i + 1)}</text></g>`; };
  return `<svg class="pg-cin" viewBox="0 0 280 280" width="280" height="280" aria-hidden="true">${isi.map((_, i) => panahHtml(i)).join("")}${isi.map((x, i) => simpulHtml(x, i)).join("")}</svg>`;
}
const butirHtml = (x, i, jenis) => `<li><span class="pg-dg-ik">${ikon(x.ikon, 20)}</span><div>${jenis === "banding" ? "" : `<small>${esc(jenis === "linimasa" ? waktu(x.waktu) : t("pgt.dg.ke", { n: i + 1 }))}</small>`}<h4>${esc(L(x.judul))}</h4><p>${esc(L(x.ket))}</p></div></li>`;

export function diagramHtml(g) {
  const daftarHtml = () => `<ol class="pg-dg pg-dg-${esc(g.jenis)}">${g.isi.map((x, i) => butirHtml(x, i, g.jenis)).join("")}</ol>`;
  const sumber = g.sumber.map((s) => `<a href="${esc(/^(https:\/\/|\/(?!\/))/.test(s.url) ? s.url : "")}"${s.url.startsWith("/") ? "" : ' target="_blank" rel="noopener noreferrer"'}>${esc(s.nama)}</a>`);
  return exHtml({ id: "dg-" + g.id, ikon: IKON[g.jenis], tingkat: "h3", judulHtml: esc(L(g.judul)), subHtml: esc(L(g.ringkas)),
    isiHtml: `${g.jenis === "siklus" ? `<div class="pg-siklus">${cincinHtml(g.isi)}${daftarHtml()}</div>` : daftarHtml()}<p class="pg-dg-kaki">${sumber.length ? `${esc(t("jm.sumber"))}: ${sumber.join(", ")}.` : ""} ${g.catatan ? esc(L(g.catatan)) : ""}</p>` });
}
