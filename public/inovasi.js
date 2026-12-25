/* /inovasi: inovasi perusahaan besar per bidang, dengan tahap (riset, uji, dijual). Data: /data/inovasi_perusahaan.json (tiap inovasi satu sumber).
   Inovasi buatan Indonesia ada di /direktori, tidak diulang di sini. */
import { mulaiHalaman } from "/inti/kepala.js";
import { t, bahasaData, tanggal } from "/i18n.js";
import { esc, ikon, hantuHtml, galatHtml, nanti } from "/inti/umum.js";

const isi = document.getElementById("isi");
const TAHAP = ["riset", "uji", "dijual"], PIL = { riset: "", uji: " jm-pil-warn", dijual: " jm-pil-ok" };
const tx = (o) => (typeof o === "string" ? o : o?.[bahasaData()] ?? o?.id ?? "");
const negara = (k) => { try { return new Intl.DisplayNames([document.documentElement.lang || "id"], { type: "region" }).of(k); } catch (e) { return k; } };
const nilai = (a) => (bahasaData() === "en" ? a.nilai_en ?? a.nilai : a.nilai);
let data = null, tahap = "semua";

const cocok = (p) => p.inovasi.filter((x) => tahap === "semua" || x.tahap === tahap);
const sumberHtml = (s) => `<a class="inp-sumber" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.penerbit)}${s.tanggal ? ", " + esc(s.tanggal.length === 10 ? tanggal(s.tanggal) : s.tanggal) : ""}</a>`;
const angkaHtml = (a) => (a ? `<p class="inp-angka"><b>${esc(nilai(a))}</b> <span>${esc(tx(a.label))}</span></p>` : "");
const inovasiHtml = (x) => `<li><h4>${esc(tx(x.judul))}</h4><p class="inp-tahap"><span class="jm-pil${PIL[x.tahap]}">${esc(t("inp.t." + x.tahap))}</span> <span>${esc(x.tahun)}</span></p>${angkaHtml(x.angka)}<p>${esc(tx(x.isi))}</p>${sumberHtml(x.sumber)}</li>`;
const diIndonesiaHtml = (i) => (i ? `<div class="inp-ri"><h4>${esc(t("inp.ri"))}</h4><p>${esc(tx(i.isi))}</p>${sumberHtml(i.sumber)}</div>` : "");
const kartuHtml = (p) => `<article class="jm-petak inp-pelaku" id="p-${esc(p.id)}"><header><h3><a href="${esc(p.situs)}" target="_blank" rel="noopener noreferrer">${esc(p.nama)}</a></h3><p>${esc(negara(p.negara))}</p></header><p>${esc(tx(p.ringkas))}</p><ul class="inp-daftar">${cocok(p).map((x) => inovasiHtml(x)).join("")}</ul>${diIndonesiaHtml(p.indonesia)}</article>`;
/* satu batang per bidang, dibagi menurut tahap: terlihat bidang mana yang sudah dijual dan mana yang masih riset */
function grafikHtml() {
  const baris = data.kelompok.map((k) => { const semua = k.perusahaan.flatMap((p) => p.inovasi); return { k, n: TAHAP.map((s) => semua.filter((x) => x.tahap === s).length), jumlah: semua.length }; });
  const maks = Math.max(...baris.map((b) => b.jumlah)), L = 640, kiri = 190, T = 34;
  const batangHtml = (b, i) => { let x = kiri; return b.n.map((n, s) => { const w = (n / maks) * (L - kiri - 40), r = n ? `<rect class="inp-b inp-b-${esc(TAHAP[s])}" x="${esc(x)}" y="${esc(i * T + 6)}" width="${esc(Math.max(0, w - 2))}" height="20" rx="3"><title>${esc(`${tx(b.k.nama)}, ${t("inp.t." + TAHAP[s])}: ${n}`)}</title></rect>` : ""; x += w; return r; }).join("") + `<text class="inp-n" x="${esc(x + 6)}" y="${esc(i * T + 21)}">${esc(b.jumlah)}</text>`; };
  const legendaHtml = () => `<ul class="inp-legenda">${TAHAP.map((s) => `<li><i class="inp-k-${esc(s)}"></i>${esc(t("inp.t." + s))}</li>`).join("")}</ul>`;
  return `<figure class="jm-petak inp-grafik"><figcaption><h2>${esc(t("inp.g.judul"))}</h2><p>${esc(t("inp.g.ket", { n: baris.reduce((a, b) => a + b.jumlah, 0), p: data.kelompok.reduce((a, k) => a + k.perusahaan.length, 0) }))}</p></figcaption>${legendaHtml()}<div class="jm-gulir"><svg viewBox="0 0 ${esc(L)} ${esc(baris.length * T)}" role="img" aria-label="${esc(baris.map((b) => `${tx(b.k.nama)}: ${b.n.map((n, s) => `${t("inp.t." + TAHAP[s])} ${n}`).join(", ")}`).join("; "))}">${baris.map((b, i) => `<text x="0" y="${esc(i * T + 21)}">${esc(tx(b.k.nama))}</text>${batangHtml(b, i)}`).join("")}</svg></div></figure>`;
}
function gambar() {
  const isianHtml = () => `<div class="inp-alat"><div class="jm-seg" role="group" aria-label="${esc(t("inp.tahap"))}">${["semua", ...TAHAP].map((s) => `<button type="button" data-tahap="${esc(s)}" aria-pressed="${esc(s === tahap)}">${esc(t("inp.t." + s))}</button>`).join("")}</div><div class="inp-loncat" role="group" aria-label="${esc(t("inp.bidang"))}">${data.kelompok.map((k) => `<button type="button" class="jm-tbl jm-tbl-kecil" data-loncat="${esc(k.id)}">${esc(tx(k.nama))}</button>`).join("")}</div></div>`;
  const bidangHtml = (k) => { const ada = k.perusahaan.filter((p) => cocok(p).length); return `<section class="inp-bidang" id="b-${esc(k.id)}" aria-labelledby="h-${esc(k.id)}"><h2 id="h-${esc(k.id)}" tabindex="-1">${esc(tx(k.nama))}</h2><p>${esc(tx(k.lead))}</p>${ada.length ? `<div class="inp-petak">${ada.map((p) => kartuHtml(p)).join("")}</div>` : `<p>${esc(t("inp.kosong"))}</p>`}</section>`; };
  const semuaHtml = grafikHtml() + isianHtml() + data.kelompok.map((k) => bidangHtml(k)).join("") + `<p><a class="jm-tbl" href="/direktori?tampil=inovasi">${ikon("mahkota", 18)}<span>${esc(t("inp.dalam"))}</span></a></p>`;
  isi.innerHTML = semuaHtml;
}
isi.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.aksi === "ulang") muat();
  else if (b.dataset.loncat) { document.getElementById("b-" + b.dataset.loncat)?.scrollIntoView(); document.getElementById("h-" + b.dataset.loncat)?.focus({ preventScroll: true }); }
  else if (b.dataset.tahap) { tahap = b.dataset.tahap; for (const x of isi.querySelectorAll("[data-tahap]")) x.setAttribute("aria-pressed", String(x === b)); nanti(() => { gambar(); isi.querySelector(`[data-tahap="${tahap}"]`)?.focus({ preventScroll: true }); }); }
});
async function muat() {
  isi.innerHTML = hantuHtml(5);
  try {
    const r = await fetch("/data/inovasi_perusahaan.json", { credentials: "same-origin" });
    if (!r.ok) throw new Error("inovasi_perusahaan " + r.status);
    data = await r.json(); nanti(() => { gambar(); if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView(); });
  } catch (e) { console.error(e); isi.innerHTML = galatHtml("umum"); }
}
await mulaiHalaman();
document.addEventListener("jm:bahasa", () => { if (data) gambar(); });
muat();
