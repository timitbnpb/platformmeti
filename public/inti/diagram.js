/* Diagram buku pengetahuan: langkah, linimasa, siklus, banding, lapis, matriks, rumus, batang. Data: /data/pengetahuan/figur/<buku>.json. Teks tetap teks HTML supaya bisa dicari, dibaca pembaca layar, dan diterjemahkan. */
import { t, angka, tanggal, namaBulan, bahasa } from "/i18n.js";
import { esc, ikon } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";

const L = (o) => o?.[bahasa()] || o?.id || "", satuan = (s) => (typeof s === "string" ? s : L(s)), pxHtml = (v) => +v.toFixed(1);
const IKON = { langkah: "linimasa", linimasa: "kalender", siklus: "daur", banding: "banding", lapis: "daftar2", matriks: "sasaran", rumus: "kalkulator", batang: "grafik" };
const nilaiHtml = (v) => esc(angka(v, { desimal: Number.isInteger(v) ? 0 : Math.abs(v) < 1 ? 3 : 2 }));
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
const butirHtml = (x, i, jenis) => `<li><span class="pg-dg-ik">${ikon(x.ikon, 20)}</span><div>${jenis === "banding" || jenis === "lapis" ? "" : `<small>${esc(jenis === "linimasa" ? waktu(x.waktu) : t("pgt.dg.ke", { n: i + 1 }))}</small>`}<h4>${esc(L(x.judul))}</h4><p>${esc(L(x.ket))}</p></div></li>`;

/** Matriks dua sumbu: titik bernomor di bidang, arti nomornya di daftar di sampingnya. */
function matriksHtml(g) {
  const { x: X, y: Y } = g.sumbu, px = (v) => 20 + v * 2.6;
  return `<div class="pg-siklus"><div class="pg-mx"><p><b>${esc(L(Y.nama))}</b>: ${esc(L(Y.atas))}</p><svg viewBox="0 0 300 300" width="300" height="300" aria-hidden="true"><path class="pg-mx-g" d="M1 1H299V299H1ZM150 1V299M1 150H299"/>${g.isi.map((b, i) => `<circle class="pg-cin-s" cx="${pxHtml(px(b.x))}" cy="${pxHtml(px(100 - b.y))}" r="13"/><text x="${pxHtml(px(b.x))}" y="${pxHtml(px(100 - b.y) + 5)}" text-anchor="middle">${Number(i + 1)}</text>`).join("")}</svg><p>${esc(L(Y.bawah))}</p><p class="pg-mx-x"><span>${esc(L(X.kiri))}</span><b>${esc(L(X.nama))}</b><span>${esc(L(X.kanan))}</span></p></div>
    <ol class="pg-dg">${g.isi.map((b, i) => `<li><span class="pg-dg-ik">${Number(i + 1)}</span><div><h4>${esc(L(b.judul))}</h4><p>${esc(L(b.ket))}</p></div></li>`).join("")}</ol></div>`;
}
/** Rumus dengan arti tiap simbol dan satu contoh hitung; hasilnya sudah dicek uji. */
const rumusHtml = (g) => `<p class="pg-rumus">${esc(L(g.rumus))}</p><div class="jm-gulir"><table class="jm-tabel"><thead><tr><th scope="col">${esc(t("pgt.dg.simbol"))}</th><th scope="col">${esc(t("pgt.dg.arti"))}</th><th scope="col">${esc(t("pgt.dg.contoh"))}</th></tr></thead><tbody>${g.isi.map((x) => `<tr><td data-label="${esc(t("pgt.dg.simbol"))}"><b>${esc(x.simbol)}</b></td><td data-label="${esc(t("pgt.dg.arti"))}">${esc(L(x.judul))}</td><td data-label="${esc(t("pgt.dg.contoh"))}">${nilaiHtml(x.nilai)} ${esc(satuan(x.satuan))}</td></tr>`).join("")}</tbody></table></div><p class="pg-hasil">${esc(g.hasil.simbol)} = <b>${nilaiHtml(g.hasil.nilai)}</b> ${esc(satuan(g.hasil.satuan))}</p>`;
/** Batang mendatar satu seri, mulai dari nol, nilai ditulis langsung di tiap baris. */
function batangHtml(g) {
  const maks = Math.max(...g.isi.map((x) => x.nilai));
  return `<p class="pg-dg-kaki">${esc(L(g.satuan))}</p><ol class="pg-bt">${g.isi.map((x) => `<li><span>${esc(L(x.judul))}</span><b>${nilaiHtml(x.nilai)}</b><svg viewBox="0 0 100 10" preserveAspectRatio="none" height="10" aria-hidden="true"><rect width="${Number(((x.nilai / maks) * 100).toFixed(2))}" height="10"/></svg>${x.ket ? `<small>${esc(L(x.ket))}</small>` : ""}</li>`).join("")}</ol>`;
}
const KHUSUS = { matriks: matriksHtml, rumus: rumusHtml, batang: batangHtml };

export function diagramHtml(g) {
  const daftarHtml = () => `<ol class="pg-dg pg-dg-${esc(g.jenis)}">${g.isi.map((x, i) => butirHtml(x, i, g.jenis)).join("")}</ol>`;
  const sumber = g.sumber.map((s) => `<a href="${esc(/^(https:\/\/|\/(?!\/))/.test(s.url) ? s.url : "")}"${s.url.startsWith("/") ? "" : ' target="_blank" rel="noopener noreferrer"'}>${esc(s.nama)}</a>`);
  return exHtml({ id: "dg-" + g.id, ikon: IKON[g.jenis], tingkat: "h3", judulHtml: esc(L(g.judul)), subHtml: esc(L(g.ringkas)),
    isiHtml: (KHUSUS[g.jenis]?.(g) ?? (g.jenis === "siklus" ? `<div class="pg-siklus">${cincinHtml(g.isi)}${daftarHtml()}</div>` : daftarHtml())) + `<p class="pg-dg-kaki">${sumber.length ? `${esc(t("jm.sumber"))}: ${sumber.join(", ")}.` : ""} ${g.catatan ? esc(L(g.catatan)) : ""}</p>` });
}
