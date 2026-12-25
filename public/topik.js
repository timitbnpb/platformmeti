/* /topik (hub) dan /topik?id=<id> (laporan topik). Satu cetakan untuk semua topik; skema data: docs/perencanaan/TOPIK-SKEMA.md, kerangka bab: TOPIK-MENDALAM.md.
   Data: data/topik/indeks.json (hub), dasar-<id>.json (irisan otomatis), <id>.json (naskah terkurasi, opsional), luar_karbon.json (benchmark).
   INP: kontrol (tabel, daftar periksa, daftar isi) mengubah chrome seketika; isi berat disusun lewat nanti(). Bab tanpa data bersumber tidak dirender. */
import { fotoAttrHtml } from "/inti/foto.js";
import { mulaiHalaman } from "/inti/kepala.js";
import { t, bahasa } from "/i18n.js";
import { nanti, hantuHtml } from "/inti/umum.js";
import { khSisi } from "/inti/kh.js";
import { kartuHtml, tampilGalat, saatBahasa } from "/analisis.js";
import { ikonTek } from "/inti/ikon_tek.js";
import { S, L, u, num, tok, esc, ikon, tanggal, muat, eksibit, sumberHtml, pilu, pasangTabel, kosong } from "/topik_umum.js";
import { halaman } from "/topik_halaman.js";
import { rumahTopik } from "/inti/rumah_tek.js";
import { ENERGI } from "/inti/lembar.js";

const $ = (id) => document.getElementById(id);

/* ---------- hub ---------- */
const isiHtml = (x) => x; // isinya sudah di-escape di tempat dibuat
function hubHtml(ind) {
  const n = ind.topik;
  const kartu = n.map((x) => {
    const nama = L(S.ui.topik[x.id].nama), ket = L(S.ui.topik[x.id].ket);
    const angka = (x.angka || []).slice(0, 3).map((a) => `<li><b>${esc(a.nilai == null ? "-" : typeof a.nilai === "number" ? num(a.nilai, a.d || 0) : tok(a.nilai))}${a.satuan && typeof a.nilai !== "string" ? `<small>${esc(L(a.satuan))}</small>` : ""}</b><span>${esc(a.label ? L(a.label) : u(a.k))}</span></li>`).join("");
    const gambar = x.foto ? `<img ${fotoAttrHtml(x.foto, "(min-width:1000px) 380px, (min-width:660px) 50vw, 100vw")} alt="" width="640" height="360" loading="lazy" decoding="async" data-galat="hapus">` : "";
    return `<a class="jm-tp-kt" href="${esc(rumahTopik(x.id))}" data-st="${esc(x.status)}"><div class="jm-tp-kt-foto jm-batik">${gambar}<span class="jm-tp-kt-ik">${ikonTek(x.ikon)}</span>${pilu("st." + x.status, x.status === "lengkap" ? "ok" : x.status === "terisi" ? "info" : "warn").replace("jm-pil ", "jm-pil jm-tp-kt-st ")}</div>
      <div class="jm-tp-kt-isi"><h2>${esc(nama)}</h2><p>${esc(ket)}</p>${angka ? `<ul class="jm-tp-kt-angka">${angka}</ul>` : `<p class="jm-bantu">${esc(u("sedang"))}</p>`}${x.bab ? "" : `<small>${esc(u("kartu.sumber"))}</small>`}</div></a>`;
  }).join("");
  const lembarHtml = ENERGI.map((id) => `<li><a href="${esc(rumahTopik(id) + (rumahTopik(id).includes("?") ? "&" : "?") + "lembar=1")}">${esc(L(S.ui.topik[id].nama))}</a></li>`).join("");
  return `<div class="jm-tp-kisi-hub">${isiHtml(kartu)}</div><section class="jm-le-hub" aria-labelledby="leHub"><h2 id="leHub">${esc(t("le.hub.judul"))}</h2><p>${esc(t("le.hub.ket"))}</p><ul class="jm-tp-etiket jm-tp-etiket-tautan">${isiHtml(lembarHtml)}</ul></section><section id="potensi" class="jm-pb-seksi"></section>`;
}
async function hub() {
  const ind = await muat("/data/topik/indeks.json");
  if (!ind) throw new Error("data");
  const lengkap = ind.topik.filter((x) => x.status === "lengkap").length, disusun = ind.topik.filter((x) => x.status === "disusun").length;
  $("judul").textContent = u("hub.judul"); $("jawab").textContent = u("hub.lead");
  // hitungan lengkap dan sedang disusun hanya berarti bila ada topik yang belum lengkap
  khSisi("#kh", { ubin: [{ ikon: "topik", nilai: num(ind.topik.length), label: u("hub.u.topik") }, ...(lengkap < ind.topik.length ? [{ ikon: "centang", nilai: num(lengkap), label: u("hub.u.lengkap") }, { ikon: "peringatan", nilai: num(disusun), label: u("hub.u.disusun") }] : [])] });
  document.title = u("hub.eyebrow") + " | " + t("jm.merek");
  $("isi").innerHTML = hubHtml(ind);
  // potensi belum digarap: modul dan datanya baru diambil saat seksinya didekati atau ditunjuk alamat
  const el = $("potensi"), pasang = () => import("/topik_potensi.js").then((m) => m.seksiPotensi(el)).catch((e) => console.error(e));
  if (location.hash.startsWith("#potensi")) pasang();
  else new IntersectionObserver((a, io) => { if (a.some((x) => x.isIntersecting)) { io.disconnect(); pasang(); } }, { rootMargin: "400px" }).observe(el);
}

/* ---------- laporan topik ---------- */
async function render(saya) {
  const id = new URLSearchParams(location.search).get("id");
  $("isi").innerHTML = hantuHtml(6);
  try { await (id ? halaman(id) : hub()); } catch (e) { console.error(e); tampilGalat($("isi"), () => render(saya)); }
}

const saya = await mulaiHalaman();
S.ui = await muat("/data/topik/ui.json");
if (!S.ui) tampilGalat($("isi"), () => location.reload());
else {
  pasangTabel();
  await render(saya);
  saatBahasa(() => nanti(() => render(saya)));
}
