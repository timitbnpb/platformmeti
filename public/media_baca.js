/* /media/<slug>: baca tulisan terbit. Isi dirender isiHtml (daftar putih); istilah ditaut otomatis oleh inti/istilah.js di dalam <main>. */
import { mulaiHalaman } from "/inti/kepala.js";
import { t, angka } from "/i18n.js";
import { api, esc, ikon, galatHtml } from "/inti/umum.js";
import { bagikanHtml } from "/inti/komponen.js";
import { isiHtml } from "/tulisan_isi.js";
import { kartuHtml, gambarHtml, namaProv, rubrikHtml, tekHtml, lembagaHtml, tgl } from "/media_umum.js";

await mulaiHalaman();
const el = document.getElementById("isi");
let data = null;

function gambar() {
  const { tulisan: x, sumber, koreksi, terkait } = data;
  document.title = `${x.judul} | ${t("med.nav")}`;
  const utama = x.isi.findIndex((b) => b.t === "gambar"), g = x.isi[utama];
  el.innerHTML = `<article class="med-artikel" aria-labelledby="judul">
    <p class="med-meta"><a href="/media">${esc(t("med.nav"))}</a>${rubrikHtml(x.rubrik)}${tekHtml(x.topik)}${x.prov ? `<span>${esc(namaProv(x.prov))}</span>` : ""}</p>
    <h1 id="judul">${esc(x.judul)}</h1>
    <p class="med-ringkasan">${esc(x.ringkasan)}</p>
    <p class="med-meta"><a href="/media?penulis=${esc(x.penulis_id)}">${esc(x.penulis)}</a>${x.lembaga ? `<span>${esc(x.lembaga)}</span>` : ""}<span>${esc(t("med.terbit_pada", { t: tgl(x.terbit_pada) }))}</span>${koreksi.length ? `<span>${esc(t("med.diubah_pada", { t: tgl(koreksi.at(-1).waktu) }))}</span>` : ""}<span>${esc(t("med.menit", { n: angka(x.menit) }))}</span></p>
    ${x.rubrik === "opini" ? `<p class="med-kotak">${esc(t("med.opini"))}</p>` : ""}
    ${g ? `<figure>${gambarHtml(g, false)}<figcaption>${esc(g.kredit)}. ${esc(g.hak)}</figcaption></figure>` : ""}
    <div class="med-isi">${isiHtml(x.isi.filter((_, i) => i !== utama))}</div>
    ${koreksi.length ? `<section class="med-kotak"><h2>${esc(t("med.koreksi"))}</h2><ul>${koreksi.map((k) => `<li><b>${esc(tgl(k.waktu))}</b> ${esc(k.isi)}</li>`).join("")}</ul></section>` : ""}
    <section class="med-kotak"><h2>${esc(t("med.sumber_daftar"))}</h2>${sumber.length ? `<ol>${sumber.map((s) => `<li><a href="${esc(s.url)}" rel="noopener nofollow">${esc(s.judul)}</a>, ${esc(s.penerbit)}${s.tanggal ? `, ${esc(s.tanggal)}` : ""}</li>`).join("")}</ol>` : `<p>${esc(t("med.sumber_tak_ada"))}</p>`}</section>
    <section class="med-kotak"><h2>${esc(t("med.kepentingan"))}</h2><p>${esc(x.penulis)}${lembagaHtml(x)}: ${esc(x.kepentingan)}</p>${x.bantuan_ai ? `<p>${esc(t("med.ai_dipakai"))}</p>` : ""}</section>
    <div class="med-aksi">${bagikanHtml({ url: location.pathname, judul: x.judul })}</div>
  </article>${terkait.length ? `<section class="med-bagian"><h2>${esc(t("med.terkait"))}</h2><div class="med-kisi">${terkait.map((b) => kartuHtml(b)).join("")}</div></section>` : ""}`;
  if (x.isi.some((b) => b.t === "grafik")) import("/media_grafik.js").then((m) => m.gambarGrafik(el));
}
async function muat() {
  try { data = await api("/api/tulisan/" + encodeURIComponent(location.pathname.split("/").pop())); gambar(); }
  catch (e) {
    el.innerHTML = e.status === 404 ? `<div class="jm-kosong">${ikon("info", 32)}<p>${esc(t("med.tak_ada"))}</p><a class="jm-tbl" href="/media">${esc(t("med.ke_media"))}</a></div>` : galatHtml(e.kode || "umum");
  }
}
el.addEventListener("click", (e) => { if (e.target.closest("[data-aksi=ulang]")) muat(); });
document.addEventListener("jm:bahasa", () => data && gambar());
muat();
