/* Bentuk grafik /hitung yang belum ada di /grafik.js: arus (boleh negatif), tumpuk, donat, air terjun.
   String SVG .jm-gf; <title> jadi tooltip lewat inti/tip_grafik.js. */
import { esc } from "/inti/umum.js";
import "/inti/tip_grafik.js";

const W = 640, H = 240, L = 8, R = 8, T = 12, B = 26;
const svg = (isiHtml, label) => `<svg class="jm-gf" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}" focusable="false">` + isiHtml + "</svg>";
const kotak = (x, y, w, h, kelas, tip) => `<rect class="${esc(kelas)}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${esc(Math.max(1, h).toFixed(1))}" rx="2"><title>${esc(tip)}</title></rect>`;
const teks = (x, y, s, anchor = "middle") => `<text class="jm-gf-t2 hit-sumbu" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${esc(anchor)}" font-size="12">${esc(s)}</text>`;
const skala = (min, mx) => (v) => T + ((mx - v) / (mx - min || 1)) * (H - T - B);

function sumbu(x, n, bw) {
  const langkah = Math.max(1, Math.ceil(n / 9));
  const maks = Math.max(3, Math.floor((bw * langkah) / 7)); // label panjang dipotong; nama lengkap ada di tooltip batang
  const pendek = (s) => (s.length > maks ? s.slice(0, maks - 1) + "\u2026" : s);
  return x.map((s, i) => (i % langkah === 0 || i === n - 1 ? teks(L + (i + 0.5) * bw, H - 8, pendek(String(s))) : "")).join("");
}

/** items [{label, v, tip}]; negatif di bawah garis nol. */
export function arus(items, label) {
  const n = items.length, bw = (W - L - R) / n, Y = skala(Math.min(0, ...items.map((i) => i.v)), Math.max(0, ...items.map((i) => i.v)));
  return svg(items.map((it, i) => kotak(L + i * bw + bw * 0.15, Math.min(Y(it.v), Y(0)), bw * 0.7, Math.abs(Y(it.v) - Y(0)), it.v < 0 ? "hit-negatif" : "jm-gf-sorot", it.tip)).join("") +
    `<line class="jm-gf-ref" x1="${L}" x2="${esc(W - R)}" y1="${esc(Y(0).toFixed(1))}" y2="${esc(Y(0).toFixed(1))}"/>` + sumbu(items.map((i) => i.label), n, bw), label);
}

/** x [label], seri [{nama, y}], fmt(v) */
export function tumpuk(x, seri, fmt, label) {
  const n = x.length, bw = (W - L - R) / n, total = x.map((_, i) => seri.reduce((s, r) => s + Math.max(0, r.y[i] || 0), 0)), Y = skala(0, Math.max(1e-9, ...total));
  const isi = x.map((l, i) => {
    let a = 0;
    return seri.map((s, k) => { const v = Math.max(0, s.y[i] || 0); a += v; return kotak(L + i * bw + bw * 0.15, Y(a), bw * 0.7, Y(a - v) - Y(a), "hit-k" + (k % 5), `${s.nama}, ${l}: ${fmt(v)}`); }).join("");
  }).join("");
  return svg(isi + sumbu(x, n, bw), label);
}

/** items [{label, v}]; keterangan sebagai daftar HTML supaya nama panjang membungkus, tidak terpotong viewBox. */
export function donat(items, fmt, label) {
  const total = items.reduce((s, i) => s + Math.max(0, i.v), 0) || 1;
  let sudut = -Math.PI / 2;
  const c = 110, r = 100, ri = 58, titik = (a, rr) => `${(c + rr * Math.cos(a)).toFixed(2)},${(c + rr * Math.sin(a)).toFixed(2)}`;
  const isi = items.map((it, k) => {
    const d = (Math.max(0, it.v) / total) * Math.PI * 2 * 0.9999, a = sudut, b = a + d, besar = d > Math.PI ? 1 : 0;
    sudut = b;
    return `<path class="hit-k${esc(k % 5)}" d="M${esc(titik(a, r))}A${esc(r)},${esc(r)} 0 ${esc(besar)} 1 ${esc(titik(b, r))}L${esc(titik(b, ri))}A${esc(ri)},${esc(ri)} 0 ${esc(besar)} 0 ${esc(titik(a, ri))}Z"><title>${esc(`${it.label}: ${fmt(it.v)}`)}</title></path>`;
  }).join("");
  const ket = items.map((it, k) => `<li><svg width="14" height="14" aria-hidden="true"><rect class="hit-k${esc(k % 5)}" width="14" height="14" rx="3"/></svg><span>${esc(`${it.label}: ${fmt(it.v)}`)}</span></li>`).join("");
  return `<div class="hit-donat"><svg class="jm-gf" viewBox="0 0 220 220" role="img" aria-label="${esc(label)}" focusable="false">` + isi + `</svg><ul>` + ket + "</ul></div>";
}

/** items [{label, v, total?}]: batang melayang; total = dari nol. */
export function airTerjun(items, fmt, label) {
  let k = 0;
  const seg = items.map((it) => { const a = it.total ? 0 : k, b = it.total ? it.v : k + it.v; k = b; return { ...it, a, b }; });
  const n = seg.length, bw = (W - L - R) / n, Y = skala(Math.min(0, ...seg.map((s) => Math.min(s.a, s.b))), Math.max(0, ...seg.map((s) => Math.max(s.a, s.b))));
  return svg(seg.map((s, i) => kotak(L + i * bw + bw * 0.15, Math.min(Y(s.a), Y(s.b)), bw * 0.7, Math.abs(Y(s.a) - Y(s.b)), s.total ? "jm-gf-abu" : s.v < 0 ? "hit-negatif" : "jm-gf-sorot", `${s.label}: ${fmt(s.v)}`)).join("") + sumbu(seg.map((s) => s.label), n, bw), label);
}
