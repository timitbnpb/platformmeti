/* /panduan#langkah: 300 poin bank konten (P13). Data /data/poin300.json: tiap poin dijawab halaman (h), catatan bersumber (r + c), atau masih terbuka (belum terverifikasi).
   Dimuat malas oleh tab; isi tiap kelompok baru digambar saat dibuka. Centang disimpan lewat inti/centang.js. */
import { t, angka, tanggal, bahasaData } from "/i18n.js";
import { esc, ikon, nanti, hantuHtml, galatHtml } from "/inti/umum.js";
import { muatData, ubinHtml } from "/analisis.js";
import { muatCentang, simpanCentang, hitungCentang } from "/inti/centang.js";

const el = document.getElementById("pnLangkah");
const centang = muatCentang("poin300");
let d = null, kat = 0, st = "", buka = new Set(), simpanGagal = false;

const L = (o) => o[bahasaData()] ?? o.id;
export const statusPoin = (p) => (p.h ? "halaman" : p.r ? "sumber" : "terbuka");
const kunci = (p) => `${d.seksi[p.s].k + 1}-${p.n}`;
const PIL = { halaman: "ok", sumber: "info", terbuka: "warn" };
const IKON = { halaman: "tautan", sumber: "kajian", terbuka: "tanya" };

function catatanHtml(p) {
  const s = d.sumber[p.r];
  return `<p>${esc(L(p.c))}</p><p class="jm-bantu"><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.judul)}</a>, ${esc(s.penerbit)}. ${esc(t("l3.diperiksa", { tanggal: tanggal(d.diperiksa) }))}</p>`;
}
const halamanHtml = (p) => `<p><a class="pd-taut" href="${esc(p.h)}">${ikon("tautan", 16)}<span>${esc(t("l3.buka_halaman", { jalur: p.h }))}</span></a></p>`;
function jawabHtml(p) {
  const x = statusPoin(p);
  return `<span class="jm-pil jm-pil-${esc(PIL[x])}">${esc(t("l3.st." + x))}</span>${p.c ? catatanHtml(p) : ""}${p.h ? halamanHtml(p) : ""}`;
}
const butirHtml = (p) => `<li><label class="pd-cek"><input type="checkbox" data-cek="${esc(kunci(p))}"${centang.has(kunci(p)) ? " checked" : ""}><span><b>${esc(p.n)}. ${esc(L(p.j))}</b></span></label><p>${esc(L(p.a))}</p>${jawabHtml(p)}</li>`;
const poinSeksi = (i) => d.poin.filter((p) => p.s === i && (!st || statusPoin(p) === st));

function hitungTeks() {
  const semua = d.poin.filter((p) => d.seksi[p.s].k === kat).map(kunci), h = hitungCentang(centang, semua);
  return t(simpanGagal ? "l3.hitung_gagal" : "l3.hitung", { n: angka(h.n), m: angka(h.total) });
}
function isiSeksi(x) {
  const ul = x.querySelector("ul");
  if (!ul.childElementCount) ul.innerHTML = poinSeksi(+x.dataset.s).map(butirHtml).join("");
}
function daftar() {
  const bag = d.seksi.map((s, i) => [s, i]).filter(([s, i]) => s.k === kat && poinSeksi(i).length);
  el.querySelector("#l3Isi").innerHTML = bag.map(([s, i]) => `<details class="pd-templat" data-s="${Number(i)}"${buka.has(i) ? " open" : ""}><summary>${ikon("daftar2", 20)}<span><b>${esc(L(s.j))}</b><small>${esc(t("l3.n_poin", { n: angka(poinSeksi(i).length) }))}</small></span></summary><ul class="l3-poin"></ul></details>`).join("") || `<p>${esc(t("l3.kosong"))}</p>`;
  el.querySelectorAll("#l3Isi details[open]").forEach(isiSeksi);
  el.querySelector("#l3Hitung").textContent = hitungTeks();
}
function gambar() {
  const n = { halaman: 0, sumber: 0, terbuka: 0 };
  for (const p of d.poin) n[statusPoin(p)]++;
  const chipHtml = (attr, v, label, on) => `<button type="button" class="pd-chip" data-${esc(attr)}="${esc(v)}" aria-pressed="${esc(on)}">${esc(label)}</button>`;
  el.innerHTML = `<section class="jm-kh" aria-labelledby="l3J"><div class="jm-kh-teks"><h2 id="l3J">${esc(t("l3.judul", { n: angka(d.poin.length) }))}</h2><p class="jm-kh-lead">${esc(t("l3.lead"))}</p><p><a class="pd-tombol" href="/hitung">${ikon("kalkulator", 18)}<span>${esc(t("l3.kalkulator"))}</span></a></p></div><div class="jm-kh-ubin">${ubinHtml(["halaman", "sumber", "terbuka"].map((v) => ({ ikon: IKON[v], nilai: angka(n[v]), label: t("l3.st." + v) })))}</div></section>
<div class="pd-chips" role="group" aria-label="${esc(t("l3.kategori"))}">${d.kat.map((k, i) => chipHtml("k", i, L(k), i === kat)).join("")}</div>
<div class="pd-chips" role="group" aria-label="${esc(t("l3.status"))}">${["", "halaman", "sumber", "terbuka"].map((v) => chipHtml("st", v, t(v ? "l3.st." + v : "l3.semua"), v === st)).join("")}</div>
<p id="l3Hitung" role="status"></p><div id="l3Isi"></div>`;
  daftar();
}
el.addEventListener("click", (e) => {
  if (e.target.closest("[data-aksi=ulang]")) return void location.reload();
  const b = e.target.closest(".pd-chip"); if (!b) return;
  if (b.dataset.k !== undefined) { kat = +b.dataset.k; buka = new Set(); } else st = b.dataset.st;
  for (const x of b.parentElement.children) x.setAttribute("aria-pressed", x === b);
  nanti(daftar);
});
el.addEventListener("change", (e) => {
  const i = e.target.closest("[data-cek]"); if (!i) return;
  if (i.checked) centang.add(i.dataset.cek); else centang.delete(i.dataset.cek);
  simpanGagal = !simpanCentang("poin300", centang);
  el.querySelector("#l3Hitung").textContent = hitungTeks();
});
el.addEventListener("toggle", (e) => {
  const x = e.target.closest("details[data-s]"); if (!x) return;
  if (x.open) { buka.add(+x.dataset.s); isiSeksi(x); } else buka.delete(+x.dataset.s);
}, true);
document.addEventListener("jm:bahasa", () => { if (d) gambar(); });

el.innerHTML = hantuHtml(4);
try { d = await muatData("poin300.json"); gambar(); } catch (e) { el.innerHTML = galatHtml("layanan"); }
