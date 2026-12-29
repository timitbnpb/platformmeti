/* /admin tab Trafik (0069): orang, alat otomatis, dan bot dihitung terpisah; sesi terbaru sebagai garis waktu. Tanpa rekaman layar dan tanpa nama akun. */
import { t, ada, angka, tanggal } from "/i18n.js";
import { api, esc, ikon, nanti, hantuHtml, kosongHtml } from "/inti/umum.js";
import { pilihHtml } from "/inti/komponen.js";
import { kepalaTab, keadaan } from "/admin_umum.js";
import { pasangTabel } from "/admin_tabel.js";

const JENIS = ["orang", "agen", "bot"], IK = { semua: "orang", orang: "orang", agen: "laptop", bot: "globe" };
const keadaanHtml = (k) => keadaan(k, true);
const nol = { sesi: 0, pengunjung: 0, tampilan: 0, aktif: 0, total: 0 };
const menit = (s) => t("atr.menit", { n: angka(s / 60, { desimal: 1 }) });
const bagi = (a, b) => (b ? a / b : null);
const jamHtml = (u) => esc(new Date(u * 1000).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).replace(".", ":"));
const namaAlat = (n) => (ada("atr.a." + n) ? t("atr.a." + n) : n);

/* Garis waktu satu sesi: h orang aktif, a alat otomatis, d diam. */
function garisHtml(x) {
  const r = [...x.ruas.matchAll(/([had])(\d+)/g)].map((m) => [m[1], Number(m[2])]), jml = r.reduce((s, [, n]) => s + n, 0) || 1;
  let px = 0;
  return `<svg class="tr-garis" viewBox="0 0 100 10" preserveAspectRatio="none" role="img" aria-label="${esc(t("atr.garis", { a: menit(x.aktif), b: menit(x.total) }))}">${r.map(([k, n]) => { const w = (n / jml) * 100, s = `<rect class="tr-${esc(k)}" x="${px.toFixed(2)}" width="${w.toFixed(2)}" height="10"/>`; px += w; return s; }).join("")}</svg>`;
}
const sesiHtml = (x) => `<li class="tr-sesi" data-jenis="${esc(x.jenis)}"><p class="bo-meta"><span class="jm-pil ${x.jenis === "agen" ? "jm-pil-warn" : x.jenis === "bot" ? "" : "jm-pil-ok"}">${esc(t("atr.j." + x.jenis))}</span>${x.nama ? `<span>${esc(namaAlat(x.nama))}</span>` : ""}<span>${jamHtml(x.akhir)}</span><span>${esc(t("atr.n_hal", { n: angka(x.tampilan) }))}</span><span>${esc(menit(x.total))}</span></p>${x.ruas ? garisHtml(x) : ""}</li>`;
function selisihHtml(kini, lalu) {
  const d = kini - lalu;
  return `<span class="jm-pil">${esc(d === 0 ? t("atr.tetap") : t(d > 0 ? "atr.naik" : "atr.turun", { n: angka(Math.abs(d)) }))}</span>`;
}
const kartuHtml = (jenis, label, nilai, sub) => `<div class="tr-kotak" data-jenis="${esc(jenis)}"><dt>${ikon(IK[jenis], 18)}<span>${esc(label)}</span></dt><dd>${esc(nilai)}</dd>${sub ? `<small>${esc(sub)}</small>` : ""}</div>`;
/* Diagram kolom bertumpuk per hari. */
function harianHtml(d) {
  const tgl = [...new Set(d.harian.map((x) => x.tgl))], jml = tgl.map((g) => JENIS.map((j) => d.harian.find((x) => x.tgl === g && x.jenis === j)?.sesi || 0)), maks = Math.max(1, ...jml.map((x) => x[0] + x[1] + x[2])), l = 100 / tgl.length;
  if (tgl.length < 2) return "";
  return `<section class="tr-blok"><h3>${esc(t("atr.harian"))}</h3><svg class="tr-harian" viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label="${esc(t("atr.harian"))}">${jml.map((x, i) => { let y = 40; return x.map((n, k) => { const h = (n / maks) * 38; y -= h; return `<rect class="tr-w-${esc(JENIS[k])}" x="${esc((i * l + l * 0.12).toFixed(2))}" y="${y.toFixed(2)}" width="${esc((l * 0.76).toFixed(2))}" height="${h.toFixed(2)}"><title>${esc(tanggal(tgl[i]))}: ${esc(t("atr.j." + JENIS[k]))} ${angka(n)}</title></rect>`; }).join(""); }).join("")}</svg><p class="tr-sumbu"><span>${esc(tanggal(tgl[0]))}</span><span>${esc(tanggal(tgl.at(-1)))}</span></p></section>`;
}
function isiHtml(d) {
  const K = Object.fromEntries(JENIS.map((j) => [j, d.kini.find((x) => x.jenis === j) || nol])), L = Object.fromEntries(JENIS.map((j) => [j, d.lalu.find((x) => x.jenis === j) || nol]));
  const S = JENIS.reduce((s, j) => Object.fromEntries(Object.keys(nol).map((k) => [k, s[k] + K[j][k]])), nol), semua = { semua: S, ...K };
  if (!S.sesi) return kosongHtml("atr.kosong");
  const barisHtml = (kunci, nilai, sub) => ["semua", ...JENIS].map((j) => kartuHtml(j, t("atr.k." + kunci, { j: t("atr.p." + j) }), nilai(semua[j]), sub?.(semua[j]))).join("");
  const per = (x, a, b, fmt) => (bagi(x[a], x[b]) === null ? "-" : fmt(x[a] / x[b]));
  return `<section class="tr-utama"><div class="tr-kiri"><p class="tr-ey">${ikon("laptop", 18)}<span>${esc(t("atr.k.sesi", { j: t("atr.p.agen") }))}</span></p><p class="tr-besar"><b>${angka(K.agen.sesi)}</b>${selisihHtml(K.agen.sesi, L.agen.sesi)}</p><p>${esc(t("atr.agen_d"))}</p>${d.alat.length ? `<ul class="tr-alat">${d.alat.map((x) => `<li><b>${angka(x.n)}</b> ${esc(namaAlat(x.nama))}</li>`).join("")}</ul>` : ""}<p class="jm-bantu">${esc(t("atr.porsi", { n: angka((K.agen.sesi / S.sesi) * 100, { desimal: 0 }) }))}</p></div>
    <div class="tr-kanan"><header><h3>${esc(t("atr.terbaru"))}</h3><p class="tr-legenda"><span data-l="h">${esc(t("atr.l.h"))}</span><span data-l="a">${esc(t("atr.l.a"))}</span><span data-l="d">${esc(t("atr.l.d"))}</span></p></header><ul>${d.terbaru.slice(0, 5).map((x) => sesiHtml(x)).join("")}</ul></div></section>
    <dl class="tr-kisi">${barisHtml("sesi", (x) => angka(x.sesi))}${barisHtml("pengunjung", (x) => angka(x.pengunjung))}${barisHtml("tampilan", (x) => angka(x.tampilan))}${barisHtml("aktif", (x) => per(x, "aktif", "sesi", menit), (x) => (x.sesi ? t("atr.dari_total", { n: menit(x.total / x.sesi) }) : ""))}${barisHtml("per_sesi", (x) => per(x, "tampilan", "sesi", (n) => angka(n, { desimal: 1 })))}</dl>
    ${harianHtml(d)}
    <div class="tr-dua"><section class="tr-blok"><h3>${esc(t("atr.halaman"))}</h3><div id="trHal"></div></section><section class="tr-blok"><h3>${esc(t("atr.perayap"))}</h3><p class="jm-bantu">${esc(t("atr.perayap_d"))}</p><div id="trBot"></div></section></div>
    <p class="jm-bantu">${esc(t("atr.cara"))}</p>`;
}
export function panelTrafik(panel) {
  const S = { hari: 7 };
  panel.innerHTML = `${kepalaTab("jejak", "atr.ey", "atr.j", "atr.d")}<div class="bo-saring">${pilihHtml({ id: "trHari", ikon: "tahun", label: t("sta.rentang"), nilai: S.hari, opsi: [1, 7, 30, 90].map((n) => [n, t("atr.h." + n)]) })}</div><div id="trIsi" class="bo-susun" aria-live="polite">${hantuHtml(6)}</div>`;
  const el = panel.querySelector("#trIsi");
  const muat = async () => {
    let d;
    try { d = await api("/api/admin/trafik?hari=" + Number(S.hari)); } catch (e) { el.innerHTML = keadaanHtml(e.kode); return; }
    nanti(() => {
      el.innerHTML = isiHtml(d);
      const kol = (k, tampil) => [{ k: "kunci", judul: t(k), tampil: (r) => esc(tampil(r.kunci)) }, { k: "n", judul: t("atr.k.tampilan", { j: "" }).trim(), num: true, tampil: (r) => angka(r.n) }];
      if (el.querySelector("#trHal")) pasangTabel(el.querySelector("#trHal"), { kolom: kol("atr.halaman", (k) => k), baris: d.halaman });
      if (el.querySelector("#trBot")) pasangTabel(el.querySelector("#trBot"), { kolom: kol("atr.jenis_bot", (k) => t("atr.b." + k)), baris: d.perayap });
    });
  };
  panel.onclick = null;
  panel.onchange = (e) => { if (e.target.id === "trHari") { S.hari = Number(e.target.value); muat(); } };
  muat();
}
