/* Bentuk grafik Ruang analisis. Digambar selebar wadahnya (viewBox = piksel nyata) supaya teks tidak pernah di bawah 12px;
   grafik.js berlebar tetap 680/420 sehingga mengecil di kartu sempit. Tanpa gaya inline (CSP): intensitas lewat kelas an-h1..an-h5.
   Semua teks dari data di-esc di sini. Tooltip: <title> + /inti/tip_grafik.js. */
import { angka, bahasa, t } from "/i18n.js";
import { esc } from "/inti/umum.js";
import { geoProvinsi, jalurPerProvinsi, BATAS_ID } from "/inti/peta_indonesia.js";
import "/inti/tip_grafik.js";
import { jarangkanLabel, delapan, dasarPanas } from "./analisis_sumbu.js";

export const L = (x) => (x && typeof x === "object" ? (x.k ? t(x.k) : x[bahasa()] ?? x.en ?? x.id) : String(x ?? ""));
export const nf = (v, d = 0) => (v === null || v === undefined ? t("ra.belum") : angka(v, { desimal: d }));
export const pxHtml = (v) => +v.toFixed(1);
export const W1 = 6.6; // perkiraan lebar satu huruf 12px
export const huruf = (s, lebar) => { const n = Math.max(4, Math.floor(lebar / W1)); return s.length > n ? s.slice(0, n - 1) + "…" : s; };
/* pecah label panjang jadi paling banyak `maks` baris; baru dipotong bila tetap tidak muat */
export function lipat(s, lebar, maks = 2) {
  const n = Math.max(4, Math.floor(lebar / W1)), out = [""];
  for (const k of String(s).split(" ")) { const b = out.at(-1); if (!b) out[out.length - 1] = k; else if (b.length + 1 + k.length <= n) out[out.length - 1] = `${b} ${k}`; else out.push(k); }
  return (out.length > maks ? [...out.slice(0, maks - 1), out.slice(maks - 1).join(" ")] : out).map((x) => huruf(x, lebar));
}
/* warna tiap seri: yang diminta (w) dihormati, sisanya mengambil nomor yang belum terpakai supaya tidak ada warna kembar */
export function warnaSeri(seri) {
  const pakai = new Set(seri.filter((s) => s.w != null).map((s) => s.w)), sisa = [0, 1, 2, 3, 4, 5, 6].filter((i) => !pakai.has(i));
  return seri.map((s) => s.w ?? sisa.shift() ?? 6);
}
export const teksHtml = (x, y, s, kelas = "jm-gf-t2", anchor = "start") => `<text x="${pxHtml(x)}" y="${pxHtml(y)}" class="${esc(kelas)}" text-anchor="${esc(anchor)}" font-size="12">${esc(s)}</text>`;
export const kotakHtml = (x, y, w, h, kelas, tip) => `<path class="${esc(kelas)}" d="M${pxHtml(x)} ${pxHtml(y)}h${pxHtml(Math.max(w, 0.5))}v${pxHtml(Math.max(h, 0.5))}h-${pxHtml(Math.max(w, 0.5))}Z"><title>${esc(tip)}</title></path>`;
export const titikHtml = (x, y, r, kelas, tip) => `<circle cx="${pxHtml(x)}" cy="${pxHtml(y)}" r="${Number(r)}" class="${esc(kelas)}"><title>${esc(tip)}</title></circle>`;
export const labelHtml = (x, y, baris, kelas, anchor) => baris.map((b, i) => teksHtml(x, y + (i - (baris.length - 1) / 2) * 14, b, kelas, anchor)).join("");
export const garisHtml = (x1, y1, x2, y2, kelas) => `<line x1="${pxHtml(x1)}" y1="${pxHtml(y1)}" x2="${pxHtml(x2)}" y2="${pxHtml(y2)}" class="${esc(kelas)}"/>`;
export const svgHtml = (W, H, isiHtml, label) => `<svg class="jm-gf an-gf" viewBox="0 0 ${Number(W)} ${Number(H)}" width="${Number(W)}" height="${Number(H)}" role="img" aria-label="${esc(label)}">${isiHtml()}</svg>`;
export const legendaHtml = (seri) => `<ul class="an-legenda">${seri.map((s, i) => `<li><svg width="12" height="12" aria-hidden="true"><rect class="an-s${Number(warnaSeri(seri)[i] % 7)}" width="12" height="12" rx="3"/></svg>${esc(L(s.nama))}</li>`).join("")}</ul>`;
const sumbuXHtml = (label, y, W) => jarangkanLabel(label, W).map(([x, s]) => teksHtml(x, y, s, "jm-gf-t2", "middle")).join("");
/* Skala "bulat" untuk sumbu. */
export const atap = (v) => { if (!(v > 0)) return 1; const p = 10 ** Math.floor(Math.log10(v)); return +([1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((k) => k * p >= v * 0.985) * p).toPrecision(3); }; /* toleransi 1,5%: jumlah persen yang dibulatkan jadi 101 tetap memakai sumbu 100 */
/* jumlah ruas sumbu supaya angkanya bulat: 25 dibagi lima, bukan empat (6,3 lalu 13) */
export const bagi = (maks) => ({ 5: 5, 25: 5, 15: 3, 3: 3, 6: 3 })[Number(maks).toExponential().replace(/e.*|[.]/g, "")] ?? 4;
export const ringkasAngka = (v) => angka(v, { desimal: v && Math.abs(v) < 0.1 ? 3 : v && Math.abs(v) < 1 ? 2 : Math.abs(v) < 10 && v % 1 ? 1 : 0 });
const kiriSumbu = (maks) => Math.max(40, Array.from({ length: bagi(maks) + 1 }, (_, i) => ringkasAngka((maks * i) / bagi(maks)).length).reduce((a, b) => Math.max(a, b)) * W1 + 12);
function sumbuY(W, kiri, atas, tinggi, maks) {
  let s = "";
  for (let i = 0, m = bagi(maks); i <= m; i++) { const y = atas + tinggi - (tinggi * i) / m; s += garisHtml(kiri, y, W, y, "jm-gf-grid") + teksHtml(kiri - 6, y + 4, ringkasAngka((maks * i) / m), "jm-gf-t2", "end"); }
  return s;
}

function batang(h, o) {
  const dicari = (a) => Math.max(0, h.ringkas?.nama ? a.findIndex((r) => L(r.label) === L(h.ringkas.nama)) : -1, a.findIndex((r) => r.v === h.ringkas?.nilai)); /* yang disorot: baris yang dibicarakan angka besarnya */
  const rows = o.ringkas ? delapan(h.baris, dicari(h.baris)) : h.baris.slice(0, 60), W = o.lebar, sempit = W < (o.ringkas ? 460 : 760); // versi penuh: label utuh
  const lk = sempit ? 0 : Math.min(240, W * 0.36), rh = sempit || rows.some((r) => L(r.label).length * W1 > lk - 14) ? 40 : 28, lv = 70;
  const turun = rows.every((r) => r.v <= 0), ukur = (v) => (turun ? -v : Math.max(v, 0)); /* semua nilai minus: panjang batang menurut besarnya penurunan */
  const maks = Math.max(...rows.map((r) => ukur(r.v)), h.ref ?? 0) || 1, lb = W - lk - lv;
  const utama = dicari(rows);
  let s = "";
  rows.forEach((r, i) => {
    const y = i * rh + (sempit ? 0 : (rh - 28) / 2), nama = L(r.label), w = (ukur(r.v) / maks) * lb, by = sempit ? y + 20 : y + 6;
    s += sempit ? teksHtml(0, y + 13, huruf(nama, W), "jm-gf-t1") : labelHtml(lk - 10, y + 18, lipat(nama, lk - 14), "jm-gf-t1", "end");
    s += kotakHtml(lk, by, w, 16, i !== utama ? "an-b" : "an-b an-b1", `${nama}: ${nf(r.v, o.d)} ${o.satuan}`);
    s += teksHtml(lk + w + 6, by + 13, nf(r.v, o.d), "jm-gf-tb");
  });
  let H = rows.length * rh + 4;
  if (h.ref != null) { const x = lk + (h.ref / maks) * lb; /* di layar sempit garis acuan hanya melintasi batang, bukan label */
    s += sempit ? rows.map((_, i) => garisHtml(x, i * rh + 18, x, i * rh + 38, "jm-gf-ref")).join("") : garisHtml(x, 0, x, H, "jm-gf-ref"); s += teksHtml(x, H + 13, `${t("ra.acuan")} ${nf(h.ref, o.d)}`, "jm-gf-t2", x > W / 2 ? "end" : "start"); H += 18; }
  return svgHtml(W, H, () => s, o.judul);
}

function kolom(h, o, tumpuk) {
  const rows = h.baris, seri = tumpuk ? h.seri : [{ k: "v", nama: o.satuan }], W = o.lebar, atas = h.kurung ? 36 : 20, tinggi = o.ringkas ? 180 : 280;
  const total = (r) => seri.reduce((a, x) => a + (r[x.k] || 0), 0), maks = atap(Math.max(...rows.map((r) => Math.max(total(r), r.tanda ?? 0)))), kiri = kiriSumbu(maks), wrn = warnaSeri(seri);
  const slot = (W - kiri) / rows.length, bw = Math.min(46, slot * 0.68), lbl = rows.map((r) => lipat(L(r.label), slot - 6, 3)), muat = rows.every((r, i) => lbl[i].join(" ") === L(r.label) && lbl[i].every((b) => b.length * W1 + 8 <= slot)), nama = rows.map((r) => L(r.label)), miring = !muat && nama.some((x) => !/\d{4}/.test(x)); /* kategori tidak boleh hilang: labelnya dimiringkan; deret tahun boleh berselang */
  /* angka di atas batang bila muat; tumpukan yang selalu 100 tidak perlu */
  const jml = rows.map((r) => nf(total(r), o.d)), tulis = !h.kurung && jml.every((x) => x.length * W1 + 6 <= slot) && !(tumpuk && rows.every((r) => Math.abs(total(r) - 100) < 1.6));
  let s = sumbuY(W, kiri, atas, tinggi, maks);
  rows.forEach((r, i) => {
    const cx = kiri + slot * i + slot / 2; let y = atas + tinggi;
    seri.forEach((x, k) => {
      const v = r[x.k] || 0; if (!v) return;
      const hh = (v / maks) * tinggi; y -= hh;
      s += kotakHtml(cx - bw / 2, y, bw, hh, tumpuk ? `an-s${wrn[k] % 7}` : h.kurung && i === rows.length - 1 ? "an-b an-b1" : "an-b", `${L(r.label)}: ${tumpuk ? L(x.nama) + " " : ""}${nf(v, o.d)} ${o.satuan}`);
    });
    if (tulis) s += teksHtml(cx, y - 5, jml[i], "jm-gf-tb", "middle");
    if (r.tanda != null) { const yt = pxHtml(atas + tinggi - (r.tanda / maks) * tinggi); s += `<line x1="${pxHtml(cx - bw / 2 - 4)}" y1="${Number(yt)}" x2="${pxHtml(cx + bw / 2 + 4)}" y2="${Number(yt)}" class="jm-gf-ref"><title>${esc(`${L(r.label)}: ${L(r.tandaNama)} ${nf(r.tanda, o.d)}`)}</title></line>`; } /* penanda per kategori, mis. target */
    if (muat) lbl[i].forEach((b, j) => { s += teksHtml(cx, atas + tinggi + 18 + j * 14, b, "jm-gf-t2", "middle"); }); else if (miring) s += `<g transform="translate(${pxHtml(cx + 4)} ${pxHtml(atas + tinggi + 16)}) rotate(-38)">${teksHtml(0, 0, huruf(nama[i], 130), "jm-gf-t2", "end")}</g>`;
  });
  if (!muat && !miring) s += sumbuXHtml(rows.map((r, i) => [kiri + slot * i + slot / 2, nama[i]]), atas + tinggi + 18, W);
  if (h.kurung && total(rows[0]) > 0) { /* kurung pengali: batang pertama lawan terakhir */
    const x1 = kiri + slot / 2, x2 = kiri + slot * (rows.length - 0.5), y1 = atas + tinggi - (total(rows[0]) / maks) * tinggi, y2 = atas + tinggi - (total(rows.at(-1)) / maks) * tinggi, k = `${angka(total(rows.at(-1)) / total(rows[0]), { desimal: 1 })}x`, yk = atas - 20;
    s += `<path class="an-kurung" d="M${pxHtml(x1)} ${pxHtml(y1 - 6)}V${pxHtml(yk)}H${pxHtml(x2)}V${pxHtml(y2 - 4)}"/>` + `<rect class="an-pil" x="${pxHtml((x1 + x2) / 2 - 24)}" y="${pxHtml(yk - 11)}" width="48" height="22" rx="11"/>` + teksHtml((x1 + x2) / 2, yk + 4, k, "an-i0", "middle");
  }
  return svgHtml(W, atas + tinggi + 26 + (muat ? (Math.max(...lbl.map((b) => b.length)) - 1) * 14 : miring ? Math.min(130, Math.max(...nama.map((x) => x.length)) * W1) * 0.62 : 0), () => s, o.judul) + (tumpuk ? legendaHtml(seri) : "");
}

function garis(h, o) {
  const rows = h.baris, W = o.lebar, atas = 10, tinggi = o.ringkas ? 180 : 280, wrn = warnaSeri(h.seri);
  const maks = atap(Math.max(...rows.flatMap((r) => h.seri.map((x) => r[x.k] || 0)))), kiri = kiriSumbu(maks);
  const x = (i) => kiri + 16 + (i * (W - kiri - 32)) / Math.max(1, rows.length - 1), y = (v) => atas + tinggi - (v / maks) * tinggi;
  let s = sumbuY(W, kiri, atas, tinggi, maks);
  h.seri.forEach((sr, k) => {
    s += `<path class="an-gar an-g${Number(wrn[k] % 7)}" d="${rows.map((r, i) => (r[sr.k] == null ? "" : `${i && rows[i - 1][sr.k] != null ? "L" : "M"}${pxHtml(x(i))} ${pxHtml(y(r[sr.k]))}`)).join("")}"/>`;
    rows.forEach((r, i) => { if (r[sr.k] != null) s += titikHtml(x(i), y(r[sr.k]), 4, `an-s${wrn[k] % 7}`, `${L(r.label)}: ${L(sr.nama)} ${nf(r[sr.k], o.d)} ${o.satuan}`); });
  });
  s += sumbuXHtml(rows.map((r, i) => [x(i), L(r.label)]), atas + tinggi + 18, W);
  return svgHtml(W, atas + tinggi + 26, () => s, o.judul) + legendaHtml(h.seri);
}

function sebar(h, o) {
  const rows = h.baris, W = o.lebar, kiri = 52, atas = 22, tinggi = o.ringkas ? 210 : 340;
  const mx = atap(Math.max(...rows.map((r) => r.x))), my = atap(Math.max(...rows.map((r) => r.y)));
  const x = (v) => kiri + (v / mx) * (W - kiri - 10), y = (v) => atas + tinggi - (v / my) * tinggi;
  let s = sumbuY(W, kiri, atas, tinggi, my) + teksHtml(0, 12, huruf(L(h.sumbu.y), W), "jm-gf-tb");
  s += sumbuXHtml(Array.from({ length: bagi(mx) + 1 }, (_, i) => [x((mx * i) / bagi(mx)), ringkasAngka((mx * i) / bagi(mx))]), atas + tinggi + 18, W);
  s += teksHtml(W, atas + tinggi + 36, huruf(L(h.sumbu.x), W), "jm-gf-tb", "end");
  if (h.median) {
    const tengah = (k) => { const a = rows.map((r) => r[k]).toSorted((p, q) => p - q), m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
    s += garisHtml(x(tengah("x")), atas, x(tengah("x")), atas + tinggi, "jm-gf-ref") + garisHtml(kiri, y(tengah("y")), W, y(tengah("y")), "jm-gf-ref");
  }
  const sorot = new Set((h.sorot || []).map(L)), label = [], maksLabel = o.ringkas ? 3 : 8;
  for (const r of rows.toSorted((a, z) => sorot.has(L(a.label)) - sorot.has(L(z.label)))) {
    const nama = L(r.label), kena = sorot.has(nama);
    s += titikHtml(x(r.x), y(r.y), kena ? 6 : 4.5, kena ? "an-t an-t1" : "an-t", `${nama}: ${L(h.sumbu.x)} ${nf(r.x, r.x % 1 ? 2 : 0)}, ${L(h.sumbu.y)} ${nf(r.y, o.d)}`);
  }
  /* label hanya untuk titik tersorot yang tidak bertabrakan */
  for (const r of rows.filter((q) => sorot.has(L(q.label)))) {
    if (label.length >= maksLabel) break;
    const nama = huruf(L(r.label), 150), w = nama.length * W1, kanan = x(r.x) + 9 + w < W, lx = kanan ? x(r.x) + 9 : x(r.x) - 9 - w, ly = y(r.y) + 4;
    if (label.some((b) => lx < b.x + b.w && lx + w > b.x && Math.abs(ly - b.y) < 14)) continue;
    label.push({ x: lx, y: ly, w });
    s += teksHtml(lx, ly, nama, "jm-gf-tb");
  }
  return svgHtml(W, atas + tinggi + 44, () => s, o.judul);
}

function dumbbell(h, o) {
  const rows = o.ringkas ? delapan(h.baris, h.ringkas?.nama ? h.baris.findIndex((r) => L(r.label) === L(h.ringkas.nama)) : 0) : h.baris.slice(0, 60), W = o.lebar, sempit = W < 460, lk = sempit ? 8 : Math.min(220, W * 0.32), rh = sempit || rows.some((r) => L(r.label).length * W1 > lk - 16) ? 40 : 28;
  const semua = rows.flatMap((r) => [r.a, r.b]), maks = atap(Math.max(...semua, 0)), min = Math.min(...semua) < 0 ? -atap(-Math.min(...semua)) : 0, x = (v) => lk + ((v - min) / (maks - min)) * (W - lk - 12), H = rows.length * rh;
  let s = min ? garisHtml(x(0), 0, x(0), H, "jm-gf-ref") + teksHtml(x(min), H + 16, ringkasAngka(min), "jm-gf-t2", "start") : "";
  for (let i = 0, m = bagi(maks); i <= m; i++) { const v = (maks * i) / m; s += garisHtml(x(v), 0, x(v), H, "jm-gf-grid") + teksHtml(x(v), H + 16, ringkasAngka(v), "jm-gf-t2", i === m ? "end" : "middle"); }
  rows.forEach((r, i) => {
    const y = i * rh + (sempit ? 28 : rh / 2), nama = L(r.label), tip = `${nama}: ${L(h.kepA)} ${nf(r.a, o.d)}, ${L(h.kepB)} ${nf(r.b, o.d)} ${o.satuan}`;
    s += sempit ? teksHtml(0, y - 14, huruf(nama, W), "jm-gf-t1") : labelHtml(lk - 12, y + 4, lipat(nama, lk - 16), "jm-gf-t1", "end");
    s += garisHtml(x(r.a), y, x(r.b), y, "jm-gf-hub") + titikHtml(x(r.a), y, 6, "jm-gf-da", tip) + titikHtml(x(r.b), y, 6, "jm-gf-db", tip);
  });
  return `<ul class="an-legenda"><li><svg width="12" height="12" aria-hidden="true"><circle class="jm-gf-da" cx="6" cy="6" r="5"/></svg>${esc(L(h.kepA))}</li><li><svg width="12" height="12" aria-hidden="true"><circle class="jm-gf-db" cx="6" cy="6" r="5"/></svg>${esc(L(h.kepB))}</li></ul>${svgHtml(W, H + 22, () => s, o.judul)}`;
}

/* Tingkat warna 1..5 berbasis akar supaya nilai kecil tetap terlihat di samping pencilan. */
const tingkat = (v, maks) => (v > 0 ? Math.max(1, Math.ceil(Math.sqrt(v / maks) * 5)) : 0);
const unik = (a) => [...new Map(a.map((x) => [L(x), x])).values()];
const skalaHtml = (kelas) => [1, 2, 3, 4, 5].map((i) => `<rect class="${esc(kelas)} an-h${Number(i)}" x="${Number((i - 1) * 18)}" width="16" height="10" rx="2"/>`).join("");

function matriks(h, o) {
  const baris = unik(h.baris.map((r) => r.label)).slice(0, o.ringkas ? 8 : 40), kol = unik(h.baris.map((r) => r.kolom));
  const nilai = new Map(h.baris.map((r) => [L(r.label) + "|" + L(r.kolom), r.v])), maks = Math.max(...h.baris.map((r) => r.v)) || 1;
  return { baris, kol, nilai, maks };
}
function panas(h, o) {
  const m = matriks(h, o), dasar = dasarPanas(h.baris.map((r) => r.v));
  const selHtml = (b) => m.kol.map((k) => { const v = m.nilai.get(L(b) + "|" + L(k)); if (v == null) return `<td class="jm-num"></td>`; return `<td class="jm-num an-h an-h${Number(dasar ? Math.max(1, tingkat(v - dasar, m.maks - dasar)) : tingkat(v, m.maks))}">${esc(nf(v, o.d && v % 1 ? o.d : 0))}</td>`; }).join("");
  const skalaPanasHtml = () => (dasar ? `<p class="an-skala"><span>${esc(L({ id: "Warna mulai dari", en: "Colour scale starts at", zh: "色阶起点" }))} ${esc(nf(dasar, o.d))}</span><svg width="88" height="10" aria-hidden="true">${skalaHtml("an-sel")}</svg><span>${esc(nf(m.maks, o.d))} ${esc(o.satuan)}</span></p>` : "");
  return `${skalaPanasHtml()}<div class="jm-gulir" tabindex="0" role="region" aria-label="${esc(o.judul)}"><table class="jm-tabel an-panas" data-urut-terpasang="1"><thead><tr><th scope="col"><span class="sr">${esc(t("ra.nama"))}</span></th>${m.kol.map((k) => `<th scope="col" class="jm-num">${esc(L(k))}</th>`).join("")}</tr></thead><tbody>${m.baris.map((b) => `<tr><td class="an-nama">${esc(L(b))}</td>${selHtml(b)}</tr>`).join("")}</tbody></table></div>`;
}

function tabel(h, o) {
  const rows = h.baris.slice(0, o.ringkas ? 6 : 60), k = h.kolom, maks = Math.max(...h.baris.map((r) => r[k[0].k] || 0)) || 1;
  const selHtml = (r) => k.map((c) => `<td class="jm-num" data-label="${esc(L(c.judul))}">${esc(nf(r[c.k], c.d ?? 0))}</td>`).join("");
  return `<div class="jm-gulir" tabindex="0" role="region" aria-label="${esc(o.judul)}"><table class="jm-tabel an-tabel"><thead><tr><th scope="col">${esc(t("ra.nama"))}</th>${k.map((c) => `<th scope="col" class="jm-num">${esc(L(c.judul))}</th>`).join("")}</tr></thead><tbody>${rows.map((r, i) =>
    `<tr><td class="an-nama"><span class="an-no">${Number(i + 1)}</span>${esc(L(r.label))}${k[0].mini === false ? "" : `<svg class="an-mini" viewBox="0 0 100 4" preserveAspectRatio="none" aria-hidden="true"><rect class="an-mini-b" width="${pxHtml(((r[k[0].k] || 0) / maks) * 100)}" height="4"/></svg>`}</td>${selHtml(r)}</tr>`).join("")}</tbody></table></div>`;
}

function petaDaftarHtml(h, o) {
  return `<ol class="an-atas">${h.baris.slice(0, o.ringkas ? 3 : 10).map((r) => `<li><span>${esc(L(r.label))}</span><b>${esc(nf(r.v, o.d))}</b></li>`).join("")}</ol>`;
}
async function peta(h, o) {
  const g = await geoProvinsi();
  if (!g) return petaDaftarHtml(h, o);
  const W = o.lebar, H = Math.round(W * 0.4), v = new Map(h.baris.map((r) => [r.kode, r]));
  /* skala dari terkecil ke terbesar: angka yang berdekatan tetap terbedakan */
  const maks = Math.max(...h.baris.map((r) => r.v)), min = Math.min(...h.baris.map((r) => r.v));
  const s = jalurPerProvinsi(g, W, H, BATAS_ID, 0.6).map((p) => { const r = v.get(p.kode), tip = r ? `${L(r.label)}: ${nf(r.v, o.d)} ${o.satuan}` : t("ra.belum"); return `<path class="an-prov an-h${Number(r ? Math.max(1, tingkat(r.v - min, maks - min || 1)) : 0)}" d="${esc(p.d)}"><title>${esc(tip)}</title></path>`; }).join("");
  return `${svgHtml(W, H, () => s, o.judul)}<p class="an-skala"><span>${esc(nf(min, o.d))}</span><svg width="88" height="10" aria-hidden="true">${skalaHtml("an-prov")}</svg><span>${esc(nf(maks, o.d))} ${esc(o.satuan)}</span></p>${petaDaftarHtml(h, o)}`;
}

const BENTUK = { batang, kolom: (h, o) => kolom(h, o, false), tumpuk: (h, o) => kolom(h, o, true), garis, sebar, panas, dumbbell, tabel, peta };
/* bentuk gaya kajian strategi: berkasnya dimuat saat pertama dipakai */
const KONSULTAN = ["mekko", "jembatan", "biaya", "gelembung", "rentang", "harvey", "tornado", "aliran", "panel", "susut", "kipas", "peringkat", "linimasa", "wafel"];
export const BENTUK_ADA = [...Object.keys(BENTUK), ...KONSULTAN];
/** HTML grafik (janji: peta memuat geometri). o = { lebar, judul, d, satuan, ringkas } */
export const grafikHtml = async (bentuk, h, o) => (BENTUK[bentuk] ?? (await import("/inti/analisis_konsultan.js"))[bentuk])(h, { ...o, lebar: Math.max(260, Math.round(o.lebar)) });

/** Baris data mentah untuk CSV dan salinan laporan: [kepala, ...baris]. */
export const tabelData = (bentuk, h, satuan) => susun(bentuk, h, satuan).map((r) => r.map((v) => (typeof v === "number" ? +v.toFixed(2) : v)));
function susun(bentuk, h, satuan) {
  const N = t("ra.nama"), a = h.baris;
  if (bentuk === "tabel") return [[N, ...h.kolom.map((c) => L(c.judul))], ...a.map((r) => [L(r.label), ...h.kolom.map((c) => r[c.k] ?? "")])];
  if (bentuk === "sebar") return [[N, L(h.sumbu.x), L(h.sumbu.y)], ...a.map((r) => [L(r.label), r.x, r.y])];
  if (bentuk === "dumbbell") return [[N, L(h.kepA), L(h.kepB)], ...a.map((r) => [L(r.label), r.a, r.b])];
  if (bentuk === "tumpuk" || bentuk === "garis") return [[N, ...h.seri.map((s) => L(s.nama))], ...a.map((r) => [L(r.label), ...h.seri.map((s) => r[s.k] ?? "")])];
  if (bentuk === "panas") { const m = matriks(h, { ringkas: false }); return [[N, ...m.kol.map(L)], ...unik(a.map((r) => r.label)).map((b) => [L(b), ...m.kol.map((k) => m.nilai.get(L(b) + "|" + L(k)) ?? null)])]; }
  if (["mekko", "panel", "peringkat"].includes(bentuk)) return [[N, ...h.seri.map((s) => L(s.nama))], ...a.map((r) => [L(r.label), ...h.seri.map((s) => r[s.k] ?? "")])];
  if (bentuk === "biaya") return [[N, L(h.sumbu.x), L(h.sumbu.y)], ...a.map((r) => [L(r.label), r.lebar, r.v])];
  if (bentuk === "gelembung") return [[N, L(h.sumbu.x), L(h.sumbu.y), L(h.sumbu.r)], ...a.map((r) => [L(r.label), r.x, r.y, r.r])];
  if (bentuk === "rentang") return [[N, t("ra.kg.terendah"), t("ra.kg.tertinggi")], ...a.map((r) => [L(r.label), r.a, r.b])];
  if (bentuk === "tornado") return [[N, t("ra.kg.terendah"), t("ra.kg.tertinggi")], ...a.map((r) => [L(r.label), Math.min(r.a, r.b), Math.max(r.a, r.b)])];
  if (bentuk === "susut") return [[N, L(h.kepA), L(h.kepB)], ...a.map((r) => [L(r.label), r.a, r.b])];
  if (bentuk === "kipas") return [[N, t("ra.kg.nyata"), t("ra.kg.terendah"), t("ra.kg.tengah"), t("ra.kg.tertinggi")], ...a.map((r) => [L(r.label), r.v ?? "", r.bawah ?? "", r.tengah ?? "", r.atas ?? ""])];
  if (bentuk === "harvey") return [[N, t("ra.kg.kriteria"), "0-4"], ...a.map((r) => [L(r.label), L(r.kolom), r.v])];
  if (bentuk === "aliran") return [[t("ra.kg.dari"), t("ra.kg.ke"), satuan], ...a.map((r) => [L(r.dari), L(r.ke), r.v])];
  if (bentuk === "linimasa") return [[N, satuan, t("ra.kg.kejadian")], ...a.map((r) => [L(r.label), r.v, r.titik.map((q) => `${q.x} ${L(q.nama)}`).join("; ")])];
  return [[N, satuan], ...a.map((r) => [L(r.label), r.v])];
}
