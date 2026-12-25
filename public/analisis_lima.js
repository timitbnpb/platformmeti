/* /analisis-lima (E-19): lima tab, ?a=proyeksi|finansial|macet|siap|dampak. Data: /data/analisis_*.json (scripts/pipa/analisis_lima.mjs);
   rumus: /inti/*_rumus.js, sama dengan pipa. INP: tab, angka, dan nomor halaman berubah seketika; grafik dan tabel menyusul lewat nanti(). */
import { t, angka, tanggal } from "/i18n.js";
import { esc, ikon, nanti, galatHtml } from "/inti/umum.js";
import "/inti/tip_grafik.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { khUbin } from "/inti/kh.js";
import { buktiHtml } from "/inti/bukti.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";
import { idModel } from "/inti/investasi_rumus.js";
import { proyeksi, pitaJumlah, tahunTercapai, pita } from "/inti/proyeksi_rumus.js";
import { hitung, sensitivitas, PENDANAAN } from "/inti/finansial_rumus.js";
import { peringkat } from "/inti/siap_rumus.js";

import { muatTm, tm, ketCapex } from "/investasi_umum.js";

await mulaiHalaman();
const TAB = [["proyeksi", "analisis"], ["finansial", "kalkulator"], ["macet", "peringatan"], ["siap", "medali"], ["dampak", "banding"]];
const akar = document.getElementById("isi"), tabEl = document.getElementById("alTab");
const DATA = {}, S = { a: "proyeksi", hal: 1, laju: null, lajuB: null, fin: null, v: null, ambang: 0.25, bobot: null, aturan: null };
let graf = {}, segar = () => {}, tabel = () => null, unduh = () => [];

const N = (x, d = 0) => (x == null ? "-" : angka(x, { desimal: d }));
const P = (x, d = 1) => (x == null ? "-" : angka(x * 100, { desimal: d }) + "%");

/* ---------- grafik SVG: lebar dan tinggi nyata wadah, teks tidak pernah diskalakan ---------- */
const jadiHtml = (s) => s; // potongan yang sudah dirakit aman
const svg = (w, h, isi, label) => `<svg width="${Number(w)}" height="${Number(h)}" viewBox="0 0 ${Number(w)} ${Number(h)}" role="img" aria-label="${esc(label)}">${jadiHtml(isi)}<title>${esc(label)}</title></svg>`;
const teks = (x, y, s, anchor = "start", kelas = "") => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${esc(anchor)}" class="${esc(kelas)}">${esc(s)}</text>`;
const bulatNaik = (v) => { if (!(v > 0)) return 1; const p = 10 ** Math.floor(Math.log10(v)); return Math.ceil(v / p) * p; };

/* seri: [{ nama, g: "al-g1", titik: [[x, y]] }] */
function garisSvg(w, h, { seri, pitaT = [], arsir = null, label, d = 0 }) {
  const xs = [...seri.flatMap((s) => s.titik.map((p) => p[0]))], x0 = Math.min(...xs), x1 = Math.max(...xs);
  const mx = bulatNaik(Math.max(0, ...seri.flatMap((s) => s.titik.map((p) => p[1])), ...pitaT.map((p) => p[2])));
  const mn = Math.min(0, ...seri.flatMap((s) => s.titik.map((p) => p[1])));
  const dy = d || (Number.isInteger((mx - mn) / 4) ? 0 : 1), L = 8 + Math.max(N(mx, dy).length, N(mn, dy).length) * 8, R = 14, T = 10, B = h - 24;   // selebar label sumbu yang benar-benar ditulis
  const X = (x) => L + ((x - x0) / (x1 - x0 || 1)) * (w - L - R), Y = (y) => B - ((y - mn) / (mx - mn || 1)) * (B - T);
  let g = "";
  for (let i = 0; i <= 4; i++) { const v = mn + ((mx - mn) * i) / 4; g += `<line class="al-kisi" x1="${L}" x2="${Number(w - R)}" y1="${Number(Y(v))}" y2="${Number(Y(v))}"/>` + teks(L - 6, Y(v) + 4, N(v, dy), "end"); }
  if (arsir) g += `<rect class="al-arsir" x="${Number(X(arsir[0]))}" y="${Number(T)}" width="${Math.max(0, X(arsir[1]) - X(arsir[0]))}" height="${Number(B - T)}"/>`;
  const langkah = Math.max(1, Math.ceil((x1 - x0) / Math.max(2, Math.floor((w - L) / 56))));
  for (let x = x1; x >= x0; x -= langkah) g += teks(X(x), h - 6, String(x), x === x1 ? "end" : "middle");
  if (pitaT.length) g += `<polygon class="al-pita" points="${jadiHtml([...pitaT.map((p) => `${X(p[0])},${Y(p[2])}`), ...pitaT.toReversed().map((p) => `${X(p[0])},${Y(Math.max(mn, p[1]))}`)].join(" "))}"/>`;
  for (const s of seri) {
    g += `<polyline class="${esc(s.g)}" points="${s.titik.map((p) => `${Number(X(p[0]))},${Number(Y(p[1]))}`).join(" ")}"/>`;
    g += s.titik.map((p) => `<circle cx="${Number(X(p[0]))}" cy="${Number(Y(p[1]))}" r="${s.titik.length > 12 ? 2 : 3}"><title>${esc(`${s.nama}, ${p[0]}: ${N(p[1], d)}`)}</title></circle>`).join("");
  }
  return svg(w, h, g, label);
}
/* baris: [{ label, bagian: [{ a, b, k }], titik?, teks }]; batang dari a ke b */
function batangSvg(w, h, { baris, dasar = 0, label, maks = dasar }) {
  const semua = baris.flatMap((r) => [...r.bagian.flatMap((s) => [s.a, s.b]), ...(r.titik != null ? [r.titik] : [])]).concat(dasar, maks);
  const lo = Math.min(...semua), hi = Math.max(...semua), L = Math.min(170, w * 0.42), R = 10 + Math.max(...baris.map((r) => r.teks.length)) * 7.4;
  const X = (v) => L + ((v - lo) / (hi - lo || 1)) * Math.max(20, w - L - R), rh = Math.min(96, h / baris.length), bt = Math.min(28, rh - 8);
  const huruf = Math.max(6, Math.floor((L - 8) / 7));
  let g = "";
  baris.forEach((r, i) => {
    const y = i * rh + (rh - bt) / 2, ym = y + bt / 2 + 4;
    g += `<text x="${Number(L - 8)}" y="${Number(ym)}" text-anchor="end">${esc(r.label.length > huruf ? r.label.slice(0, huruf - 1) + "…" : r.label)}<title>${esc(r.label)}</title></text>`;
    g += r.bagian.map((s) => `<rect class="${esc(s.k)}" x="${Number(X(Math.min(s.a, s.b)))}" y="${Number(y)}" width="${Math.max(2, Math.abs(X(s.b) - X(s.a)))}" height="${Number(bt)}" rx="2"><title>${esc(`${r.label}: ${r.teks}`)}</title></rect>`).join("");
    if (r.titik != null) g += `<circle cx="${Number(X(r.titik))}" cy="${Number(y + bt / 2)}" r="5"><title>${esc(`${r.label}: ${r.teks}`)}</title></circle>`;
    g += teks(w - 2, ym, r.teks, "end", "al-kuat");
  });
  g += `<line class="al-kisi" x1="${Number(X(dasar))}" x2="${Number(X(dasar))}" y1="0" y2="${rh * baris.length}"/>`;
  return svg(w, h, g, label);
}
function gambarGraf() {
  for (const [id, f] of Object.entries(graf)) {
    const el = document.getElementById(id);
    if (el && el.clientWidth) el.innerHTML = f(el.clientWidth, el.clientHeight);
  }
}
let antre = false;
const grafNanti = () => { if (antre) return; antre = true; nanti(() => { antre = false; gambarGraf(); }); };
const pengamat = new ResizeObserver(grafNanti);

/* ---------- potongan layar ---------- */
const grafKotakHtml = (id, judul, legenda = []) => `<section><h3>${esc(judul)}</h3>${legenda.length ? `<ul class="al-legenda">${legenda.map(([k, s]) => `<li><i class="${esc(k)}"></i>${esc(s)}</li>`).join("")}</ul>` : ""}<div class="al-graf" id="${esc(id)}"></div></section>`;
const angkaHtml = (items) => `<dl class="al-angka">${items.map(([id, label]) => `<div><dt>${esc(label)}</dt><dd id="${esc(id)}">-</dd></div>`).join("")}</dl>`;
const isi = (id, nilai, ket = "") => { const el = document.getElementById(id); if (el) el.innerHTML = `${esc(nilai)}${ket ? `<small>${esc(ket)}</small>` : ""}`; };
const geserHtml = (id, label, maks, step, nilai) => `<label class="al-geser"><span>${esc(label)}</span><output id="${esc(id)}-o"></output><input type="range" id="${esc(id)}" data-geser="${esc(id)}" min="0" max="${Number(maks)}" step="${Number(step)}" value="${Number(nilai)}"></label>`;

function kerangka({ a, lolos, catatLencana = "", cara, sumberT, tgl, kiri, kanan, bawah = "" }) {
  akar.innerHTML = `<div class="al-bar"><h2>${esc(t(`al.${a}.judul`))} ${lolos ? `<span class="jm-pil jm-pil-ok">${ikon("centang", 14)}${esc(t("al.lolos"))}${catatLencana ? " " + esc(catatLencana) : ""}</span>` : buktiHtml("hipotesis", { tag: "span" })}${catatLencana ? " " + buktiHtml("hipotesis", { tag: "span" }) : ""}</h2>
    <details><summary class="jm-tbl jm-tbl-kecil">${ikon("metode", 16)}<span>${esc(t("al.cara"))}</span></summary><div class="al-lipat"><ol>${cara.map((c) => `<li>${esc(c)}</li>`).join("")}</ol></div></details>
    <details><summary class="jm-tbl jm-tbl-kecil">${ikon("info", 16)}<span>${esc(t("jm.sumber"))}</span></summary><div class="al-lipat"><ul>${sumberT.map((s) => `<li><a href="${esc(s.url || "#")}"${/^https?:/.test(s.url || "") ? ' target="_blank" rel="noopener noreferrer"' : ""}>${esc(s.judul)}</a>${s.tanggal && s.tanggal.length > 4 ? `, ${esc(tanggal(s.tanggal))}` : s.tanggal ? `, ${esc(s.tanggal)}` : ""}</li>`).join("")}</ul></div></details>
    <button type="button" class="jm-tbl jm-tbl-kecil" data-aksi="csv">${ikon("unduh", 16)}<span>${esc(t("al.csv"))}</span></button></div>
    <p class="al-catat">${esc(t("al.tgl", { tgl: tanggal(tgl) }))}</p>
    <div class="al-dua"><div class="al-kotak al-kiri">${jadiHtml(kiri)}</div><div class="al-kotak al-kanan">${jadiHtml(kanan)}</div></div>
    ${jadiHtml(bawah)}
    <section class="al-kotak"><h3>${esc(t(`al.${a}.tabel`))}</h3><div id="alTabel"></div></section>`;
}
/* kolom: [[judul, angka?]]; baris: [{ sel: [html aman], aktif? }] */
function tabelGambar() {
  const el = document.getElementById("alTabel"), d = tabel();
  if (!el || !d) return;
  const per = 10, hal = Math.min(S.hal, Math.max(1, Math.ceil(d.baris.length / per)));
  el.innerHTML = `<div class="jm-gulir"><table class="jm-tabel" data-urut="tidak"><thead><tr>${d.kolom.map(([j, num]) => `<th scope="col"${num ? ' class="jm-num"' : ""}>${esc(j)}</th>`).join("")}</tr></thead><tbody>${d.baris.slice((hal - 1) * per, hal * per).map((r) => `<tr${r.aktif ? ' class="al-aktif"' : ""}>${r.sel.map((s, i) => `<td data-l="${esc(d.kolom[i][0])}"${d.kolom[i][1] ? ' class="jm-num"' : ""}>${jadiHtml(s)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>${paginasiHtml({ hal, total: d.baris.length, per })}`;
}
function unduhCsv() {
  const sel = (c) => `"${String(c ?? "").replace(/^[=+@]/, "'$&").replace(/"/g, '""')}"`;
  const u = URL.createObjectURL(new Blob(["﻿" + unduh().map((r) => r.map(sel).join(";")).join("\r\n") + "\r\n"], { type: "text/csv;charset=utf-8" }));
  Object.assign(document.createElement("a"), { href: u, download: `meti-analisis-${S.a}.csv` }).click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
}

/* ---------- 1. proyeksi ---------- */
const AKHIR = 2050;
/* sama dengan halaman Target: tahun sesudah 2070 tidak ditulis sebagai tahun */
const tahunTeks = (y) => (y == null ? t("al.proyeksi.tak") : y > 2070 ? t("st.lewat2070") : String(y));
function layarProyeksi(d) {
  const tek = Object.keys(d.tek), awal = d.total.at(-1), bAwal = d.bauran, eiAkhir = d.bauranEi.at(-1), r = d.target.ruptl;
  S.laju ??= { ...d.laju };
  S.lajuB ??= d.lajuBauran;
  const sudah = awal[1] - d.total.find((x) => x[0] === r.dari)[1], sisa = r.tambah_mw - sudah;
  const perluRuptl = sisa / (r.tahun - awal[0]), ken = d.target.ken;
  const jumlah = () => tek.reduce((s, k) => s + S.laju[k], 0);
  const jalurRuptl = () => [awal, [r.tahun, awal[1] + sisa]];
  const jalurKen = () => [bAwal, ...ken.map((k) => [k.tahun, k.persen])];
  const diKen = (y) => { const p = jalurKen(); const i = p.findIndex((x) => x[0] >= y); if (i <= 0) return i === 0 && p[0][0] === y ? p[0][1] : null;
    return p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * (y - p[i - 1][0])) / (p[i][0] - p[i - 1][0]); };
  const batas = (v) => Math.min(100, Math.max(0, v)); // bauran tidak bisa di atas 100%
  const u = d.uji, irena = d.irena.at(-1);
  kerangka({
    a: "proyeksi", lolos: u.total.lolos, catatLencana: t("al.proyeksi.kap"), sumberT: d.sumber, tgl: d.dibangun_pada,
    cara: [t("al.proyeksi.c1"), t("al.proyeksi.c2"), t("al.proyeksi.c3"),
      t("al.proyeksi.uji_mw", { n: N(u.total.n), g: N(u.total.galat), naif: N(u.total.galatNaif), c: P(u.total.cakupan, 0) }),
      t("al.proyeksi.uji_bauran", { n: N(u.bauran.n), g: N(u.bauran.galat, 2), naif: N(u.bauran.galatNaif, 2) })],
    kiri: `${angkaHtml([["alA1", t("al.proyeksi.a1", { tahun: r.tahun })], ["alA2", t("al.proyeksi.a2")], ["alA3", t("al.proyeksi.a3", { p: ken[0].persen, tahun: ken[0].tahun })], ["alA4", t("al.proyeksi.a4", { p: ken[1].persen, tahun: ken[1].tahun })]])}
      <p class="al-catat">${esc(t("al.proyeksi.banding", { mw: N(awal[1]), tm: awal[0], imw: N(irena[1]), ti: irena[0], p: N(bAwal[1], 2), tp: bAwal[0], e: N(eiAkhir[1], 2), te: eiAkhir[0] }))}</p>
      <p class="al-catat">${esc(t("al.proyeksi.beda_target", { e: N(eiAkhir[1], 2), a: tahunTeks(d.tahunEi[0]), b: tahunTeks(d.tahunEi[1]) }))}</p>
      <div class="al-kendali">${tek.map((k) => geserHtml("laju-" + k, t("al.tek." + k), 6000, 1, S.laju[k])).join("")}${geserHtml("lajuB", t("al.proyeksi.geser_bauran"), 5, 0.01, S.lajuB)}
      <button type="button" class="jm-tbl jm-tbl-kecil" data-aksi="reset">${esc(t("al.reset"))}</button></div>`,
    kanan: grafKotakHtml("alG1", t("al.proyeksi.g1"), [["al-b1", t("al.proyeksi.s_anda")], ["al-b2", "RUPTL"], ["al-b3", t("al.proyeksi.s_nyata")], ["al-b4", t("al.proyeksi.s_irena")]]) + grafKotakHtml("alG2", t("al.proyeksi.g2"), [["al-b1", t("al.proyeksi.s_anda")], ["al-b2", "KEN"], ["al-b3", t("al.proyeksi.s_nyata")], ["al-b4", t("al.proyeksi.s_ei")]]),
  });
  graf = {
    alG1: (w, h) => garisSvg(w, h, { label: t("al.proyeksi.g1"), pitaT: pitaJumlah(Object.values(d.tek), r.tahun), seri: [{ nama: t("al.proyeksi.s_irena"), g: "al-g4", titik: d.irena.filter((x) => x[0] >= 2015) }, { nama: t("al.proyeksi.s_nyata"), g: "al-g3", titik: d.total }, { nama: t("al.proyeksi.s_anda"), g: "al-g1", titik: proyeksi(d.total, jumlah(), r.tahun) }, { nama: "RUPTL", g: "al-g2", titik: jalurRuptl() }] }),
    alG2: (w, h) => garisSvg(w, h, { label: t("al.proyeksi.g2"), d: 0, pitaT: pita(d.bauranEi, AKHIR, 10, bAwal).map((p) => p.map((v, i) => (i ? batas(v) : v))), seri: [{ nama: t("al.proyeksi.s_ei"), g: "al-g4", titik: d.bauranEi }, { nama: t("al.proyeksi.s_nyata"), g: "al-g3", titik: [bAwal] }, { nama: t("al.proyeksi.s_anda"), g: "al-g1", titik: proyeksi([bAwal], S.lajuB, AKHIR).map(([y, v]) => [y, batas(v)]) }, { nama: "KEN", g: "al-g2", titik: jalurKen() }] }),
  };
  segar = () => {
    for (const k of tek) document.getElementById(`laju-${k}-o`).textContent = `${N(S.laju[k])} MW`;
    document.getElementById("lajuB-o").textContent = `${N(S.lajuB, 2)} ${t("al.proyeksi.poin")}`;
    isi("alA1", tahunTeks(tahunTercapai(sisa, jumlah(), awal[0])), t("al.proyeksi.a1k", { mw: N(r.tambah_mw), sisa: N(sisa), t: r.tahun, x: N(awal[1] + jumlah() * (r.tahun - awal[0])) }));
    isi("alA2", N(jumlah()), "MW, " + t("al.proyeksi.a2k", { mw: N(perluRuptl) }));
    ken.forEach((k, i) => isi("alA" + (i + 3), tahunTeks(tahunTercapai(k.persen - bAwal[1], S.lajuB, bAwal[0])), t("al.proyeksi.a3k", { x: N((k.persen - bAwal[1]) / (k.tahun - bAwal[0]), 2) })));
  };
  const tahun = Array.from({ length: AKHIR - awal[0] }, (_, i) => awal[0] + 1 + i);
  const barisData = () => tahun.map((y) => {
    const h = y - awal[0];
    return [y, awal[1] + tek.reduce((s, k) => s + d.laju[k], 0) * h, awal[1] + jumlah() * h, y <= r.tahun ? awal[1] + (sisa * h) / (r.tahun - awal[0]) : null, batas(bAwal[1] + S.lajuB * (y - bAwal[0])), diKen(y)];
  });
  const kepala = () => [t("al.k.tahun"), t("al.proyeksi.k1"), t("al.proyeksi.k2"), t("al.proyeksi.k3"), t("al.proyeksi.k4"), t("al.proyeksi.k5")];
  tabel = () => ({ kolom: kepala().map((k, i) => [k, i > 0]), baris: barisData().map((r2) => ({ sel: r2.map((x, i) => esc(i === 0 ? String(x) : N(x, i > 3 ? 1 : 0))) })) });
  unduh = () => [kepala(), ...barisData().map((r2) => r2.map((x, i) => (i === 0 ? x : N(x, i > 3 ? 1 : 0))))];
}

/* ---------- 2. finansial ---------- */
/* Seluruh proyek sekaligus: IRR per teknologi (pita biaya pasang) dan LCOE lawan BPP daerah. Warna per teknologi. */
const TEK_W = [["surya", "al-b4"], ["hidro", "al-b1"], ["panas-bumi", "al-b2"], ["bayu", "al-b3"]];
const nTek = (k) => t("pj.tek." + k);
const tengahNilai = (a) => { const s = a.toSorted((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const jari = (mw) => Math.min(10, 2.5 + Math.sqrt(mw) / 6);
const titikGraf = (x, y, r, kelas, tip) => `<circle class="${esc(kelas)} al-titik" cx="${Number(x.toFixed(1))}" cy="${Number(y.toFixed(1))}" r="${Number(r.toFixed(1))}"><title>${esc(tip)}</title></circle>`;
function stripSvg(w, h, baris, diskonto, label) {
  const ada = baris.filter((b) => b.hasil.irr != null), L = 92, R = 12, T = 8, B = h - 22, rh = (B - T) / TEK_W.length;
  const mx = Math.ceil(Math.max(...ada.map((b) => b.hasil.irr)) * 20) / 20, mn = Math.min(0, Math.floor(Math.min(...ada.map((b) => b.hasil.irr)) * 20) / 20);
  const X = (v) => L + ((Math.max(mn, Math.min(mx, v)) - mn) / (mx - mn)) * (w - L - R);
  let g = "", titik = "";
  for (let i = 0; i <= 4; i++) { const v = mn + ((mx - mn) * i) / 4; g += `<line class="al-kisi" x1="${Number(X(v))}" x2="${Number(X(v))}" y1="${T}" y2="${Number(B)}"/>` + teks(X(v), h - 6, P(v, 0), i === 4 ? "end" : "middle"); }
  TEK_W.forEach(([k, kelas], i) => {
    const y = T + i * rh + rh / 2, d = ada.filter((b) => b.tek === k), rg = d.filter((b) => b.hasil.irrRentang?.every((x) => x != null));
    g += teks(0, y + 4, nTek(k));
    if (rg.length) { const a = X(tengahNilai(rg.map((b) => b.hasil.irrRentang[0]))), z = X(tengahNilai(rg.map((b) => b.hasil.irrRentang[1]))); g += `<rect class="al-pita" x="${Number(a)}" y="${Number(y - rh * 0.42)}" width="${Math.max(0, z - a)}" height="${Number(rh * 0.84)}"/>`; }
    d.forEach((b, j) => { titik += titikGraf(X(b.hasil.irr), y + ((j % 7) - 3) * rh * 0.08, jari(b.v.mw), kelas, `${b.nama}: IRR ${P(b.hasil.irr)}, ${N(b.v.mw)} MW`); });
  });
  g += `<line class="al-acuan" x1="${Number(X(diskonto))}" x2="${Number(X(diskonto))}" y1="${T}" y2="${Number(B)}"/>`;
  return svg(w, h, `${jadiHtml(g)}<g class="jm-gx">${jadiHtml(titik)}</g>`, label);
}
function sebarSvg(w, h, baris, label, kepX, kepY) {
  const L = 48, R = 12, T = 20, B = h - 38, mx = bulatNaik(Math.max(...baris.map((b) => b.bpp))), my = bulatNaik(Math.max(...baris.map((b) => b.hasil.lcoe)));
  const X = (v) => L + (v / mx) * (w - L - R), Y = (v) => B - (v / my) * (B - T), ujung = Math.min(mx, my);
  let g = "";
  for (let i = 0; i <= 4; i++) g += `<line class="al-kisi" x1="${L}" x2="${Number(w - R)}" y1="${Number(Y((my * i) / 4))}" y2="${Number(Y((my * i) / 4))}"/>` + teks(L - 6, Y((my * i) / 4) + 4, N((my * i) / 4), "end") + teks(X((mx * i) / 4), B + 15, N((mx * i) / 4), i === 4 ? "end" : "middle");
  g += `<line class="al-acuan" x1="${Number(X(0))}" y1="${Number(Y(0))}" x2="${Number(X(ujung))}" y2="${Number(Y(ujung))}"/>` + teks(0, 12, kepY) + teks(w - R, h - 4, kepX, "end");
  const titik = baris.map((b) => titikGraf(X(b.bpp), Y(b.hasil.lcoe), jari(b.v.mw), TEK_W.find(([k]) => k === b.tek)?.[1] ?? "al-b3", `${b.nama}: LCOE ${N(b.hasil.lcoe)}, BPP ${N(b.bpp)} Rp/kWh, ${N(b.v.mw)} MW`)).join("");
  return svg(w, h, `${jadiHtml(g)}<g class="jm-gx">${jadiHtml(titik)}</g>`, label);
}
/* biaya pasang model proyek: hidro 10 MW ke atas = plta, surya terapung dikenali dari nama (sama dengan idModel) */
const capexProyek = (d, b) => d.capex?.find((c) => c.id === idModel(b.tek, b.v.mw, b.nama));
function gambarSemua(d) {
  const diskonto = tengahNilai(d.baris.map((b) => b.v.diskonto)), bpp = d.baris.filter((b) => b.bpp > 0 && b.hasil.lcoe > 0);
  const per = (rows, lolos) => TEK_W.map(([k]) => { const x = rows.filter((b) => b.tek === k); return tm("md.bagian", { tek: nTek(k), a: N(x.filter(lolos).length), n: N(x.length) }); }).join(", ");
  const murah = (b) => b.hasil.lcoe < b.bpp, tahun = [...new Set(bpp.map((b) => b.bppTahun))].join(", ");
  const jStrip = tm("md.strip_j", { d: N(diskonto), x: per(d.baris, (b) => b.hasil.irr * 100 > b.v.diskonto) });
  const jSebar = tm("md.sebar_j", { a: N(bpp.filter(murah).length), n: N(bpp.length), x: per(bpp, murah) });
  const kotak = (id, judul, ket, tambah = "") => `<section class="al-kotak"><h3>${esc(judul)}</h3>${jadiHtml(tambah)}<div class="al-graf al-tinggi" id="${esc(id)}"></div><p class="al-catat">${esc(ket)}</p></section>`;
  const legenda = `<ul class="al-legenda">${TEK_W.map(([k, c]) => `<li><i class="${esc(c)}"></i>${esc(nTek(k))}</li>`).join("")}</ul>`;
  return {
    html: kotak("alS1", jStrip, tm("md.strip_k", { tgl: tanggal(d.dibangun_pada) }))
      + kotak("alS2", jSebar, tm("md.sebar_k", { t: tahun }), legenda),
    graf: { alS1: (w, h) => stripSvg(w, h, d.baris, diskonto / 100, jStrip), alS2: (w, h) => sebarSvg(w, h, bpp, jSebar, tm("md.bpp", { t: tahun }), tm("md.lcoe")) },
  };
}
const MEDAN = [["capexUsdKw", 10], ["opexUsdKwThn", 1], ["fk", 0.1], ["degr", 0.1], ["tarif", 10], ["tarif11", 10], ["kurs", 100], ["umur", 1], ["utang", 5], ["bunga", 0.25], ["tenor", 1], ["diskonto", 0.25]];
const PEUBAH = ["tarif", "fk", "capexUsdKw", "opexUsdKwThn", "bunga", "diskonto"];
function layarFinansial(d) {
  const pilih = () => d.baris.find((b) => b.id === S.fin) || d.baris[0];
  if (!S.v) { S.fin = pilih().id; S.v = { ...pilih().v }; }
  const semua = gambarSemua(d);
  kerangka({
    a: "finansial", lolos: false, sumberT: d.sumber, tgl: d.dibangun_pada,
    cara: [t("al.finansial.c1"), t("al.finansial.c2", { u: N(PENDANAAN.utang), b: N(PENDANAAN.bunga), n: N(PENDANAAN.tenor) }), t("al.finansial.c3"),
      t("al.finansial.c4", { n: N(d.tanpaModel) }), t("al.finansial.c5", { x: d.banding.map((b) => `${b.teknologi} ${N(b.sen, 2)} (${b.tahun})`).join(", ") })],
    kiri: `<label class="al-pilih"><span>${esc(t("al.finansial.pilih"))}</span><select id="alProyek" data-ikon="kalkulator">${d.baris.toSorted((a, b) => a.nama.localeCompare(b.nama)).map((b) => `<option value="${esc(b.id)}"${b.id === S.fin ? " selected" : ""}>${esc(`${b.nama} (${N(b.v.mw)} MW)`)}</option>`).join("")}</select></label>
      ${angkaHtml([["alA1", t("al.finansial.irr")], ["alA2", t("al.finansial.irre")], ["alA3", t("al.finansial.npv")], ["alA4", t("al.finansial.dscr")], ["alA5", "LCOE"], ["alA6", t("al.finansial.tarif")]])}
      <div class="al-kendali"><div class="al-medan">${MEDAN.map(([k, s]) => `<label><span>${esc(t("al.finansial.m." + k))}</span><input type="number" min="0" step="${Number(s)}" inputmode="decimal" data-medan="${esc(k)}" value="${esc(S.v[k])}"></label>`).join("")}</div>
      <button type="button" class="jm-tbl jm-tbl-kecil" data-aksi="reset">${esc(t("al.reset"))}</button>
      <p class="al-catat" id="alDiisi"></p></div>`,
    kanan: grafKotakHtml("alG1", t("al.finansial.g1"), [["al-b4", t("al.finansial.turun")], ["al-b1", t("al.finansial.naik")]]) + grafKotakHtml("alG2", t("al.finansial.g2")),
    bawah: semua.html,
  });
  let R = null;
  graf = {
    ...semua.graf,
    alG1: (w, h) => {
      const s = sensitivitas(S.v), dasar = s.dasar / 1e9;
      return batangSvg(w, h, { label: t("al.finansial.g1"), dasar, baris: s.baris.map((b) => ({ label: t("al.finansial.p." + b.kunci), bagian: [{ a: dasar, b: b.rendah / 1e9, k: "al-b4" }, { a: dasar, b: b.tinggi / 1e9, k: "al-b1" }], teks: `${N(b.rendah / 1e9)} / ${N(b.tinggi / 1e9)}` })) });
    },
    alG2: (w, h) => batangSvg(w, h, { label: t("al.finansial.g2"), baris: [[t("al.finansial.lcoe"), R.lcoe, "al-b2"], [t("al.finansial.tarif1"), S.v.tarif, "al-b1"], [t("al.finansial.tarif11"), S.v.tarif11, "al-b1"], [t("al.finansial.bpp", { t: pilih().bppTahun ?? "" }).trim(), pilih().bpp, "al-b3"]].filter((x) => x[1] != null).map(([label, v, k]) => ({ label, bagian: [{ a: 0, b: v, k }], teks: N(v) })) }),
  };
  segar = () => {
    R = hitung(S.v);
    const p = pilih();
    const c = capexProyek(d, p), irr = (usd) => P(hitung({ ...S.v, capexUsdKw: usd }).irrProyek);
    isi("alA1", P(R.irrProyek), `${t("al.finansial.vs_diskonto", { x: N(S.v.diskonto, 2) })}${c ? `. ${tm("md.ket_rentang", { r: N(c.rendah), t: N(c.tinggi), a: irr(c.tinggi), b: irr(c.rendah) })}` : ""}`);
    isi("alA2", P(R.irrEkuitas), R.irrEkuitas == null ? t("al.finansial.tak_balik") : "");
    isi("alA3", N(R.npvProyek / 1e9), t("al.miliar"));
    isi("alA4", R.dscrMin == null ? "-" : N(R.dscrMin, 2), R.dscrMin == null ? t("al.finansial.tanpa_utang") : t(R.dscrMin >= 1.2 ? "al.finansial.dscr_cukup" : "al.finansial.dscr_kurang"));
    isi("alA5", N(R.lcoe), "Rp/kWh, " + (p.bpp ? t("al.finansial.vs_bpp", { x: N(p.bpp), t: p.bppTahun }) : t("al.finansial.tanpa_bpp")));
    isi("alA6", N(S.v.tarif), "Rp/kWh, " + t(S.v.tarif === pilih().v.tarif ? "al.finansial.sumber_tarif" : "al.finansial.tarif_anda"));
    document.getElementById("alDiisi").textContent = [p.diisi.length ? t("al.finansial.diisi", { x: p.diisi.join(", ") }) : "", ketCapex(c)].filter(Boolean).join(". ");
  };
  const kepala = () => [t("al.k.proyek"), t("al.k.provinsi"), "MW", "LCOE (Rp/kWh)", t("al.finansial.tarif"), t("al.finansial.k_bpp"), t("al.finansial.irr"), "DSCR"];
  const sel = (b) => [b.nama, b.prov, N(b.v.mw), N(b.hasil.lcoe), N(b.v.tarif), b.bpp == null ? "-" : `${N(b.bpp)} (${b.bppTahun})`, P(b.hasil.irr), N(b.hasil.dscr, 2)];
  tabel = () => ({ kolom: kepala().map((k, i) => [k, i > 1]), baris: d.baris.map((b) => ({ aktif: b.id === S.fin, sel: sel(b).map((x, i) => (i ? esc(x) : `<button type="button" class="al-nama" data-proyek="${esc(b.id)}">${esc(x)}</button>`)) })) });
  unduh = () => [kepala(), ...d.baris.map(sel)];
}
function gantiProyek(id) {
  const b = DATA.finansial.baris.find((x) => x.id === id);
  if (!b) return;
  S.fin = id; S.v = { ...b.v };
  document.getElementById("alProyek").value = id;
  for (const el of akar.querySelectorAll("[data-medan]")) el.value = S.v[el.dataset.medan];
  segar(); grafNanti(); nanti(tabelGambar);
}

/* ---------- 3. macet ---------- */
function layarMacet(d) {
  const u = d.uji;
  const pil = () => d.baris.filter((b) => b.skor >= S.ambang);
  kerangka({
    a: "macet", lolos: u.vonis === "lebih_baik", sumberT: d.sumber, tgl: d.dibangun_pada,
    cara: [t("al.macet.c1", { x: Object.entries(d.bobot).map(([k, v]) => `${t("al.macet.f." + k)} ${P(v, 0)}`).join(", ") }), t("al.macet.c2"), t("al.macet.c3", { n: N(d.luar.buruk), c: N(d.luar.adaCod) })],
    kiri: `${angkaHtml([["alA1", t("al.macet.a1")], ["alA2", t("al.macet.a2")]])}
      <div class="al-kendali">${geserHtml("ambang", t("al.macet.ambang"), 1, 0.05, S.ambang)}</div>
      <h3>${esc(t("al.macet.vonis"))}</h3><p class="al-lipat">${esc(t("al.macet.v." + u.vonis, { k: N(u.k), t: N(u.burukTernilai), n: N(u.n) }))}</p>`,
    kanan: grafKotakHtml("alG1", t("al.macet.g1", { k: N(u.k) })) + grafKotakHtml("alG2", t("al.macet.g2")),
  });
  graf = {
    alG1: (w, h) => batangSvg(w, h, { label: t("al.macet.g1", { k: N(u.k) }), maks: u.k, baris: [["skor", "al-b1"], ["aturan", "al-b2"], ["acak", "al-b3"]].map(([k, c]) => ({ label: t("al.macet.m." + k), bagian: [{ a: 0, b: u[k].kena, k: c }], teks: t("al.macet.kena", { x: N(u[k].kena, k === "acak" ? 1 : 0), n: N(u[k].ditandai) }) })) }),
    alG2: (w, h) => {
      const a = [0, 0.1, 0.2, 0.3, 0.4, 0.5];
      return batangSvg(w, h, { label: t("al.macet.g2"), baris: a.map((x, i) => { const n = d.baris.filter((b) => b.skor >= x && (i === a.length - 1 || b.skor < a[i + 1])).length; return { label: i === a.length - 1 ? `${N(x, 1)}+` : `${N(x, 1)} - ${N(a[i + 1], 1)}`, bagian: [{ a: 0, b: n, k: x >= S.ambang - 1e-9 ? "al-b4" : "al-b3" }], teks: N(n) }; }) });
    },
  };
  segar = () => {
    document.getElementById("ambang-o").textContent = N(S.ambang, 2);
    isi("alA1", N(pil().length), t("al.macet.a1k", { n: N(d.baris.length) }));
    isi("alA2", `${N(u.skor.kena)} / ${N(u.k)}`, t("al.macet.a2k"));
  };
  const faktor = (b) => Object.entries(b.komponen).filter(([, v]) => v > 0).sort((a, z) => z[1] * d.bobot[z[0]] - a[1] * d.bobot[a[0]]).map(([k, v]) => `${t("al.macet.f." + k)} ${N(v, 2)}`).join(", ") || "-";
  const kepala = () => [t("al.k.proyek"), t("al.k.provinsi"), t("al.macet.skor"), t("al.macet.faktor")];
  const sel = (b) => [b.nama, b.prov || "-", N(b.skor, 2), faktor(b)];
  tabel = () => ({ kolom: kepala().map((k, i) => [k, i === 2]), baris: pil().map((b) => ({ sel: sel(b).map(esc) })) });
  unduh = () => [kepala(), ...pil().map(sel)];
}

/* ---------- 4. siap ---------- */
function layarSiap(d) {
  const ids = d.komponen.map((k) => k.id), bawaan = Object.fromEntries(d.komponen.map((k) => [k.id, k.bobot]));
  S.bobot ??= { ...bawaan };
  let urut = peringkat(d.baris, S.bobot);
  const rentang = (k) => (d.kepekaan[k] ? t("al.siap.rentang_t", { a: N(d.kepekaan[k][0]), b: N(d.kepekaan[k][2]) }) : "-");
  kerangka({
    a: "siap", lolos: false, sumberT: d.sumber, tgl: d.dibangun_pada,
    cara: [t("al.siap.c1"), t("al.siap.c2"), t("al.siap.c3"), t("al.siap.c4"), ...d.komponen.map((k) => `${t("al.siap.k." + k.id)}: ${k.sumber.join(", ")}`)],
    kiri: `${angkaHtml([["alA1", t("al.siap.a1")], ["alA2", t("al.siap.a2")]])}
      <div class="al-kendali">${ids.map((k) => geserHtml("b-" + k, t("al.siap.k." + k), 30, 1, S.bobot[k])).join("")}<button type="button" class="jm-tbl jm-tbl-kecil" data-aksi="reset">${esc(t("al.reset"))}</button></div>`,
    kanan: grafKotakHtml("alG1", t("al.siap.g1"), [["al-b3", t("al.siap.leg_rentang")], ["al-b2", t("al.siap.leg_kini")]]),
  });
  graf = {
    alG1: (w, h) => {
      const bagian = urut.slice((S.hal - 1) * 10, S.hal * 10);
      return batangSvg(w, h, { label: t("al.siap.g1"), dasar: 1, baris: bagian.map((p) => { const k = d.kepekaan[p.kode]; return { label: p.nama, bagian: k ? [{ a: k[0], b: k[2], k: "al-b3" }] : [], titik: p.peringkat, teks: p.peringkat ? `#${p.peringkat} (${k ? `${k[0]}-${k[2]}` : "-"})` : "-" }; }) });
    },
  };
  segar = () => {
    urut = peringkat(d.baris, S.bobot);
    for (const k of ids) document.getElementById(`b-${k}-o`).textContent = N(S.bobot[k]);
    const a = urut[0];
    isi("alA1", a.peringkat ? a.nama : "-", a.peringkat ? t("al.siap.a1k", { s: N(a.skor, 1), y: P(a.yakin, 0) }) : "");
    isi("alA2", a.peringkat ? rentang(a.kode) : "-", t("al.siap.a2k"));
  };
  const kepala = () => [t("al.siap.peringkat"), t("al.k.provinsi"), t("al.siap.skor"), t("al.siap.yakin"), t("al.siap.rentang"), t("al.siap.median")];
  const sel = (p) => [p.peringkat ?? "-", p.nama, N(p.skor, 1), P(p.yakin, 0), rentang(p.kode), N(d.kepekaan[p.kode]?.[1])];
  tabel = () => ({ kolom: kepala().map((k, i) => [k, i !== 1]), baris: urut.map((p) => ({ sel: sel(p).map((x) => esc(String(x))) })) });
  unduh = () => [kepala(), ...urut.map(sel)];
}

/* ---------- 5. dampak ---------- */
function layarDampak(d) {
  const pilih = () => d.baris.find((b) => b.id === S.aturan) || d.baris.at(-1);
  S.aturan = pilih().id;
  const nama = (b) => `${b.jenis.toUpperCase().replace("PERPRES", "Perpres").replace("PERMEN", "Permen").replace("KEPPRES", "Keppres")} ${b.nomor}${b.tahun ? "/" + b.tahun : ""}`;
  const mencolok = (b) => Math.abs(b.selisih) > b.biasa;
  kerangka({
    a: "dampak", lolos: false, sumberT: d.sumber, tgl: d.dibangun_pada,
    cara: [t("al.dampak.c1"), t("al.dampak.c2"), t("al.dampak.c3"), t("al.dampak.c4"), t("al.dampak.c5", { x: d.kurang.map(nama).join(", ") })],
    kiri: `<label class="al-pilih"><span>${esc(t("al.dampak.pilih"))}</span><select id="alAturan" data-ikon="banding">${d.baris.map((b) => `<option value="${esc(b.id)}"${b.id === S.aturan ? " selected" : ""}>${esc(`${nama(b)}: ${b.judul}`.slice(0, 90))}</option>`).join("")}</select></label>
      <p class="al-catat" id="alJudul"></p>
      ${angkaHtml([["alA1", t("al.dampak.sebelum")], ["alA2", t("al.dampak.sesudah")], ["alA3", t("al.dampak.harapan")], ["alA4", t("al.dampak.selisih")], ["alA5", t("al.dampak.p_sebelum")], ["alA6", t("al.dampak.p_sesudah")]])}
      <p class="al-catat">${esc(t("al.dampak.bukan_sebab"))}</p>`,
    kanan: grafKotakHtml("alG1", t("al.dampak.g1"), [["al-b3", t("al.dampak.arsir")]]) + grafKotakHtml("alG2", t("al.dampak.g2")),
  });
  graf = {
    alG1: (w, h) => {
      const b = pilih(), k = d.deret[b.tek];
      return garisSvg(w, h, { label: t("al.dampak.g1"), arsir: [b.tahun - 2, b.tahun + 2], seri: [{ nama: t("al.dampak.g1"), g: "al-g1", titik: k.slice(1).map(([y, v], i) => [y, v - k[i][1]]).filter(([y]) => y >= b.tahun - 7 && y <= b.tahun + 5) }] });
    },
    alG2: (w, h) => { const b = pilih(); return batangSvg(w, h, { label: t("al.dampak.g2"), baris: [["sebelum", "al-b3"], ["harapan", "al-b2"], ["sesudah", "al-b1"]].map(([k, c]) => ({ label: t("al.dampak." + k), bagian: [{ a: 0, b: b[k], k: c }], teks: `${N(b[k])} MW` })) }); },
  };
  segar = () => {
    const b = pilih(), mw = (x) => N(x), ket = (s) => `MW, ${s}`;
    document.getElementById("alJudul").textContent = `${b.judul} (${t("al.tek." + b.tek.replace("_", "-"))})`;
    isi("alA1", mw(b.sebelum), ket(`${b.tahun - 2} - ${b.tahun - 1}`));
    isi("alA2", mw(b.sesudah), ket(`${b.tahun + 1} - ${b.tahun + 2}`));
    isi("alA3", mw(b.harapan), ket(t(b.median ? "al.dampak.harapan_m" : "al.dampak.harapan_k")));
    isi("alA4", mw(b.selisih), ket(t(mencolok(b) ? "al.dampak.di_luar" : "al.dampak.di_dalam", { x: N(b.biasa) })));
    isi("alA5", N(b.proyek.sebelum));
    isi("alA6", N(b.proyek.sesudah));
  };
  const kepala = () => [t("al.dampak.aturan"), t("al.dampak.sebelum"), t("al.dampak.sesudah"), t("al.dampak.harapan"), t("al.dampak.selisih"), t("al.dampak.p_sebelum"), t("al.dampak.p_sesudah")];
  const sel = (b) => [nama(b), N(b.sebelum), N(b.sesudah), N(b.harapan), N(b.selisih), N(b.proyek.sebelum), N(b.proyek.sesudah)];
  tabel = () => ({ kolom: kepala().map((k, i) => [k, i > 0]), baris: d.baris.map((b) => ({ aktif: b.id === S.aturan, sel: sel(b).map((x, i) => (i ? esc(x) : `<button type="button" class="al-nama" data-aturan="${esc(b.id)}">${esc(x)}</button>`)) })) });
  unduh = () => [kepala(), ...d.baris.map(sel)];
}
function gantiAturan(id) {
  S.aturan = id;
  document.getElementById("alAturan").value = id;
  segar(); grafNanti(); nanti(tabelGambar);
}

/* ---------- rangka halaman ---------- */
const LAYAR = { proyeksi: layarProyeksi, finansial: layarFinansial, macet: layarMacet, siap: layarSiap, dampak: layarDampak };
async function muat(a) {
  if (a === "finansial") await muatTm();
  if (DATA[a]) return DATA[a];
  const r = await fetch(`/data/analisis_${a}.json`);
  if (!r.ok) throw new Error(String(r.status));
  return (DATA[a] = await r.json());
}
function sorotTab() {
  for (const b of tabEl.children) { const on = b.dataset.a === S.a; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; }
}
function tabGambar() {
  tabEl.innerHTML = TAB.map(([a, ik]) => `<button type="button" role="tab" data-a="${esc(a)}" aria-controls="isi">${ikon(ik, 18)}<span>${esc(t(`al.${a}.tab`))}</span></button>`).join("");
  sorotTab();
}
async function buka() {
  const a = S.a;
  pengamat.disconnect();
  let d;
  try { d = await muat(a); } catch { if (a === S.a) akar.innerHTML = galatHtml("layanan"); return; }
  if (a !== S.a) return; // tab sudah pindah
  LAYAR[a](d);
  segar(); tabelGambar(); gambarGraf();
  for (const el of akar.querySelectorAll(".al-graf")) pengamat.observe(el);
}
function pindah(a) {
  S.a = a; S.hal = 1;
  sorotTab();
  history.replaceState(null, "", "?a=" + a);
  nanti(buka);
}
tabEl.addEventListener("click", (e) => { const b = e.target.closest("[data-a]"); if (b && b.dataset.a !== S.a) pindah(b.dataset.a); });
tabEl.addEventListener("keydown", (e) => {
  const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
  if (!d) return;
  const i = TAB.findIndex((x) => x[0] === S.a), a = TAB[(i + d + TAB.length) % TAB.length][0];
  pindah(a); tabEl.querySelector(`[data-a="${a}"]`).focus();
});
akar.addEventListener("click", (e) => {
  const hal = e.target.closest("[data-hal]");
  if (hal && !hal.disabled) { S.hal = +hal.dataset.hal; sorotHalaman(hal, S.hal); nanti(() => { tabelGambar(); if (S.a === "siap") gambarGraf(); }); return; }
  const p = e.target.closest("[data-proyek]"); if (p) { gantiProyek(p.dataset.proyek); document.getElementById("alProyek").scrollIntoView({ block: "center" }); return; }
  const r = e.target.closest("[data-aturan]"); if (r) { gantiAturan(r.dataset.aturan); document.getElementById("alAturan").scrollIntoView({ block: "center" }); return; }
  const x = e.target.closest("[data-aksi]"); if (!x) return;
  if (x.dataset.aksi === "csv") unduhCsv();
  else if (x.dataset.aksi === "ulang") buka();
  else if (x.dataset.aksi === "reset") {
    if (S.a === "proyeksi") S.laju = S.lajuB = null;
    else if (S.a === "finansial") return gantiProyek(S.fin);
    else if (S.a === "siap") S.bobot = null;
    nanti(buka);
  }
});
let tundaTabel = 0;
akar.addEventListener("input", (e) => {
  const g = e.target.dataset.geser, m = e.target.dataset.medan;
  if (g) {
    const v = Number(e.target.value);
    if (g === "lajuB") S.lajuB = v;
    else if (g === "ambang") S.ambang = v;
    else if (g.startsWith("laju-")) S.laju[g.slice(5)] = v;
    else S.bobot[g.slice(2)] = v;
  } else if (m) {
    const v = Number(e.target.value);
    if (e.target.value === "" || !(v >= 0) || (["umur", "fk", "capexUsdKw", "tarif", "tarif11", "kurs", "tenor"].includes(m) && !v) || (m === "utang" && v > 100)) return; // masukan belum sah: angka lama tetap
    S.v[m] = v;
  } else return;
  segar(); grafNanti();
  clearTimeout(tundaTabel); tundaTabel = setTimeout(tabelGambar, 200);
});
akar.addEventListener("change", (e) => {
  if (e.target.id === "alProyek") gantiProyek(e.target.value);
  else if (e.target.id === "alAturan") gantiAturan(e.target.value);
});

async function kepalaUbin() {
  const semua = await Promise.all(TAB.map(([a]) => muat(a).catch(() => null)));
  const [p, , m] = semua, lolos = Number(!!p?.uji.total.lolos) + Number(m?.uji.vonis === "lebih_baik");
  const tgl = semua.map((d) => d?.dibangun_pada).filter(Boolean).sort()[0]; // data tertua yang dipakai, bukan tanggal bangun terbaru
  khUbin("alUbin", [{ ikon: "analisis", nilai: N(TAB.length), label: t("al.u.analisis") }, { ikon: "centang", nilai: N(lolos), label: t("al.u.lolos") }, { ikon: "info", nilai: tanggal(tgl), label: t("al.u.tgl") }]);
}
const minta = new URLSearchParams(location.search).get("a");
if (LAYAR[minta]) S.a = minta;
tabGambar();
document.addEventListener("jm:bahasa", () => { tabGambar(); kepalaUbin(); buka(); });
await buka();
kepalaUbin();
