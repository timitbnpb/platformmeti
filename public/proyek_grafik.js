/* Dua grafik di /proyek: status per teknologi (batang bertumpuk) dan MW target COD per tahun (kolom bertumpuk).
   Data dan label datang dari proyek.js lewat buatGrafik(). */
import { estPil } from "/inti/bukti.js";
import { t, tanggal, angka } from "/i18n.js";
import { esc } from "/inti/umum.js";
import { pilTek, pilStatus } from "/inti/ikon_tek.js";
import { statusPerTek, mwPerCod, TAHAP_TUMPUK } from "/inti/status_proyek.js";

const TOKEN_TEK = { surya: "--tp-surya", bayu: "--tp-bayu", hidro: "--tp-hidro", "panas-bumi": "--tp-panas", bioenergi: "--tp-bio", "biomassa-sampah": "--tp-sampah", penyimpanan: "--tp-simpan", nuklir: "--tp-nuklir" };
/* warna lewat CSSOM (tanpa style= di markup); var() mengikuti tema */
export const warnai = (el) => { for (const x of el.querySelectorAll("[data-isi]")) x.style.fill = `var(${x.dataset.isi})`; };
const ukuranGf = () => (innerWidth < 640 ? { M: true, W: 420, fs: 13 } : { M: false, W: 680, fs: 11.5 });
const svgGfHtml = (W, H, isi, label) => `<svg class="jm-gf" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}" focusable="false">` + isi + "</svg>";
const teksGfHtml = (x, y, isi, fs, jangkar = "middle", kls = "jm-gf-t2") => `<text class="${esc(kls)}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${esc(jangkar)}" font-size="${Number(fs)}">${esc(isi)}</text>`;
const kotakGfHtml = (x, y, w, h, token, tip) => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Number(Math.max(0, w).toFixed(1))}" height="${Number(Math.max(0, h).toFixed(1))}" data-isi="${esc(token)}"><title>${esc(tip)}</title></rect>`;
const legStHtml = (k) => pilStatus(k);
const legTekHtml = (k) => pilTek(k);

/** ambilTampil: baris yang lolos saringan; tgl: tanggal data; dok: nama dokumen sumber. */
export function buatGrafik({ $, num, labTek, labSt, TAHUN, WARNA_ST, ambilTampil, tgl, dok }) {
const sumberGfHtml = () => `<p class="jm-bantu">${esc(t("pj.sumber", { tgl: tanggal(tgl(), { gaya: "panjang" }), dok: dok() }))}</p>`;

function batangHtml() {
  const d = statusPerTek(ambilTampil());
  if (!d.baris.length) return "";
  const { M, W, fs } = ukuranGf(), L = M ? 112 : 150, R = 40, rh = M ? 32 : 28, B = d.baris.length * rh, H = B + 24, mx = d.baris[0].total, X = (v) => (v / mx) * (W - L - R);
  let g = [0, 0.5, 1].map((f) => `<line class="jm-gf-grid" x1="${Number((L + X(mx * f)).toFixed(1))}" x2="${Number((L + X(mx * f)).toFixed(1))}" y1="0" y2="${B}"/>` + teksGfHtml(L + X(mx * f), B + 16, num(Math.round(mx * f)), fs - 1)).join("") + teksGfHtml(L - 8, B + 16, t("ap.satuan_proyek"), fs - 1, "end");
  d.baris.forEach((b, i) => {
    const y = i * rh + (rh - 16) / 2;
    let x = L;
    g += teksGfHtml(L - 8, y + 12, labTek(b.tek), fs, "end", "jm-gf-t1");
    for (const k of TAHAP_TUMPUK) {
      if (!b[k]) continue;
      g += kotakGfHtml(x, y, X(b[k]), 16, WARNA_ST[k], `${labTek(b.tek)}, ${labSt(k)}: ${num(b[k])} ${t("ap.satuan_proyek")}`);
      x += X(b[k]);
    }
    g += teksGfHtml(x + 6, y + 12, num(b.total), fs - 0.5, "start", "jm-gf-t1 jm-gf-tb");
  });
  const a = d.baris[0], judul = t("ap.status.j", { tek: labTek(a.tek), n: num(a.total), k: num(a.konstruksi), o: num(a.beroperasi) });
  return `<h3>${esc(judul)}</h3><p>${TAHAP_TUMPUK.map((k) => legStHtml(k)).join(" ")}</p>${svgGfHtml(W, H, g, judul)}<p class="jm-bantu">${esc(t("ap.status.cakup", { n: num(d.baris.reduce((s, b) => s + b.total, 0)), m: num(ambilTampil().length), lain: num(d.lain), st: num(d.tanpaStatus), tek: num(d.tanpaTek) }))}</p>${sumberGfHtml()}`;
}

function gambarCod() {
  const el = $("pjCod"), d = mwPerCod(ambilTampil(), TAHUN);
  if (!d.tahun.length) { el.innerHTML = `<p class="jm-bantu">${esc(t("ap.cod.kosong"))} -</p>`; return; }
  const { M, W, fs } = ukuranGf(), H = M ? 260 : 240, L = 46, R = 8, T = 22, B = H - 28, n = d.tahun.length;
  const mx = Math.max(1, ...d.tahun.map((c) => c.total)), Y = (v) => B - (v / mx) * (B - T), gap = (W - L - R) / n, bw = Math.min(48, gap * 0.7), langkah = Math.max(1, Math.ceil(n / (M ? 6 : 12)));
  let g = [0, 0.5, 1].map((f) => `<line class="jm-gf-grid" x1="${L}" x2="${Number(W - R)}" y1="${Number(Y(mx * f).toFixed(1))}" y2="${Number(Y(mx * f).toFixed(1))}"/>` + teksGfHtml(L - 6, Y(mx * f) + 4, num(mx * f, 0), fs - 1, "end")).join("") + teksGfHtml(2, 11, "MW", fs - 1, "start");
  d.tahun.forEach((c, i) => {
    const x = L + i * gap + (gap - bw) / 2;
    let dasar = 0;
    for (const [k, v] of Object.entries(c.tek)) {
      g += kotakGfHtml(x, Y(dasar + v), bw, Y(dasar) - Y(dasar + v), TOKEN_TEK[k] || "--ink2", `${c.tahun}${c.lewat ? ", " + t("ap.cod.telat") : ""}, ${k === "lain" ? t("ap.cod.lain") : labTek(k)}: ${num(v, v % 1 ? 1 : 0)} MW`);
      dasar += v;
    }
    if (n <= (M ? 8 : 16) || c.total === mx) g += teksGfHtml(x + bw / 2, Y(c.total) - 5, num(c.total, 0), fs - 1, "middle", "jm-gf-t1");
    if (i % langkah === 0) g += teksGfHtml(x + bw / 2, B + 16, c.tahun + (c.lewat ? "*" : ""), fs - (M ? 2 : 0));
  });
  const puncak = d.tahun.reduce((a, c) => (c.total > a.total ? c : a)), judul = t("ap.cod.j", { tahun: puncak.tahun, mw: num(puncak.total, 0) });
  const tek = [...new Set(d.tahun.flatMap((c) => Object.keys(c.tek)))].filter((k) => k !== "lain");
  el.innerHTML = `<h3>${esc(judul)} ${estPil()}</h3><p>${tek.map((k) => legTekHtml(k)).join(" ")}</p>${svgGfHtml(W, H, g, judul)}<p class="jm-bantu">${esc(t("ap.cod.cakup", { n: num(d.n), m: num(d.m) }))}${d.tahun.some((c) => c.lewat) ? " " + esc(t("ap.cod.ket_telat", { tahun: TAHUN })) : ""}</p>${sumberGfHtml()}`;
  warnai(el);
}
return { batangHtml, gambarCod };
}

/* ---------- batang bertumpuk umum (dipakai juga /target dan /kuadran). bagian: [{ token, v, tip }]; panggil warnai() sesudah dipasang. ---------- */
export const legTumpukHtml = (butir) => `<p>${butir.map(([token, teks]) => `<span class="jm-nowrap"><svg class="jm-ik" width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><rect width="10" height="10" rx="2" data-isi="${esc(token)}"/></svg> ${esc(teks)}</span>`).join(" &nbsp; ")}</p>`;

/** Mendatar: baris [{ label, teks, bagian }]; panjang mengikuti jumlah bagian. */
export function tumpukMendatarHtml(baris, label) {
  const { M, W, fs } = ukuranGf(), L = M ? 128 : 200, R = 58, rh = M ? 30 : 26, H = baris.length * rh + 4;
  const jml = (b) => b.bagian.reduce((a, x) => a + x.v, 0), mx = Math.max(1, ...baris.map(jml)), X = (v) => (v / mx) * (W - L - R), huruf = Math.floor((L - 10) / (fs * 0.56));
  let g = "";
  baris.forEach((b, i) => {
    const y = i * rh + (rh - 14) / 2;
    let x = L;
    g += `<text class="jm-gf-t1" x="${Number(L - 8)}" y="${Number(y + 11)}" text-anchor="end" font-size="${Number(fs)}">${esc(b.label.length > huruf ? b.label.slice(0, huruf - 1) + "…" : b.label)}<title>${esc(b.label)}</title></text>`;
    for (const s of b.bagian) { if (!s.v) continue; g += kotakGfHtml(x, y, X(s.v), 14, s.token, s.tip); x += X(s.v); }
    g += teksGfHtml(x + 6, y + 11, b.teks, fs - 0.5, "start", "jm-gf-t1");
  });
  return svgGfHtml(W, H, g, label);
}

/** Tegak: kolom [{ label, total, teks, bagian, ref? }]; ref = nilai garis pembanding pada kolom itu (garis putus-putus). */
export function tumpukTegakHtml(kolom, label, satuan = "MW", teksRef = "") {
  const { M, W, fs } = ukuranGf(), H = M ? 280 : 260, L = 46, R = 8, T = 26, B = H - 28, n = kolom.length;
  const mx = Math.max(1, ...kolom.flatMap((c) => [c.total, c.ref || 0])), Y = (v) => B - (v / mx) * (B - T), gap = (W - L - R) / n, bw = Math.min(48, gap * 0.7), langkah = Math.max(1, Math.ceil(n / (M ? 6 : 12)));
  const angkaSumbu = (v) => angka(Math.round(v));
  let g = [0, 0.5, 1].map((f) => `<line class="jm-gf-grid" x1="${L}" x2="${Number(W - R)}" y1="${Number(Y(mx * f))}" y2="${Number(Y(mx * f))}"/>` + teksGfHtml(L - 6, Y(mx * f) + 4, angkaSumbu(mx * f), fs - 1, "end")).join("") + teksGfHtml(2, 11, satuan, fs - 1, "start");
  kolom.forEach((c, i) => {
    const x = L + i * gap + (gap - bw) / 2;
    let dasar = 0;
    for (const s of c.bagian) { if (!s.v) continue; g += kotakGfHtml(x, Y(dasar + s.v), bw, Y(dasar) - Y(dasar + s.v), s.token, s.tip); dasar += s.v; }
    if (c.teks && (n <= 8 || !M)) g += teksGfHtml(x + bw / 2, Y(c.total) - 5, c.teks, fs - 1.5, "middle", "jm-gf-t1");
    if (i % langkah === 0) g += teksGfHtml(x + bw / 2, B + 16, c.label, fs - (M ? 2 : 0));
  });
  const titik = kolom.map((c, i) => (c.ref == null ? null : `${(L + i * gap + gap / 2).toFixed(1)},${Y(c.ref).toFixed(1)}`)).filter(Boolean);
  if (titik.length) g += `<polyline class="jm-gf-ref" fill="none" points="${titik.join(" ")}"><title>${esc(teksRef)}</title></polyline>`;
  return svgGfHtml(W, H, g, label);
}
