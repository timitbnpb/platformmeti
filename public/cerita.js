/* /cerita: galeri cerita data, tiap cerita satu gagasan per panel. Hanya membaca /data/cerita.json (angka beku,
   scripts/pipa/cerita_bangun.mjs) dan /data/teks_cerita.json. Deep link /cerita#<slug>; /cerita#<slug>/<idPanel> langsung ke panel;
   dialog bawaan memberi Escape dan fokus. */
import { mulaiHalaman } from "/inti/kepala.js";
import { esc, ikon, hantuHtml, nanti } from "/inti/umum.js";
import { tanggal } from "/i18n.js";
import { muatData, tampilGalat, ubinHtml, temuanHtml } from "/analisis.js";
import { muatTeks, tt, L, num, sumber as sumberHtml, saatBahasa } from "/info_kerangka.js";
import { kolom, batang, dumbbell } from "/grafik.js";
import { kodeProv, singkatProv } from "/inti/prov_singkat.js";
import { bagikanHtml } from "/inti/komponen.js";
import { uraiHash } from "/cerita_hitung.js";

const $ = (id) => document.getElementById(id);
const dlg = $("ce-baca");
let d = null, didorong = false; // didorong: cerita dibuka dari galeri, jadi menutup = kembali di riwayat peramban

const teks = (v) => (Array.isArray(v) ? num(v[0], v[1]) : v?.k ? tt(v.k, v) : v && typeof v === "object" ? L(v) : String(v));
const kalimat = (kunci, p) => tt(kunci, Object.fromEntries(Object.entries(p).map(([k, v]) => [k, teks(v)])));
// label sumbu grafik: di layar sempit nama provinsi panjang terpotong, pakai singkatan baku
const sumbu = (l) => { const s = teks(l); return innerWidth < 640 && s.length > 14 ? singkatProv(kodeProv(s)) || s : s; };
const terbuka = () => uraiHash(location.hash, d.cerita);

function grafikHtml(c, p) {
  const g = p.grafik, label = tt(`${c.slug}.${p.id}.g`), f = (v) => num(v, g.d);
  if (g.jenis === "waktu") return `<ol class="ce-waktu">${g.baris.map((b) => `<li><b>${esc(b.l)}</b><span>${esc(L(b.teks))}</span></li>`).join("")}</ol>`;
  if (g.jenis === "kolom") return kolom(g.baris.map((b) => ({ label: b.l, v: b.v })), { d: g.d, label, rata: g.rata ?? null, teksRata: g.rata == null ? "" : f(g.rata) });
  if (g.jenis === "dumbbell") return dumbbell(g.baris.map((b) => ({ label: sumbu(b.l), a: b.a, b: b.b })), { kepA: tt(g.kepA), kepB: tt(g.kepB), d: g.d, label });
  return batang(g.baris.map((b) => ({ label: sumbu(b.l), v: b.v, teks: f(b.v) })), { label });
}

const panel = (c, p, i) => `<section class="ce-panel" id="ce-p-${esc(p.id)}" aria-label="${esc(tt("panel.no", { i: i + 1, n: c.panel.length }))}"><div class="ce-wadah">
<p class="jm-bantu">${esc(tt("panel.no", { i: i + 1, n: c.panel.length }))}</p>
<h3 class="ce-temuan">${temuanHtml(kalimat(`${c.slug}.${p.id}`, p.p), !!p.est)}</h3>
<figure class="ce-grafik"><figcaption>${esc(tt(`${c.slug}.${p.id}.g`))}</figcaption>${grafikHtml(c, p)}</figure>
${sumberHtml(p.sumber)}${bagikanHtml({ url: `/cerita#${c.slug}/${p.id}`, judul: tt(c.slug + ".judul") })}</div></section>`;

function isiCerita(c) {
  $("ce-gulir").innerHTML = c.panel.map((p, i) => panel(c, p, i)).join("") + `<section class="ce-panel"><div class="ce-wadah">
<h3 class="ce-temuan">${esc(tt("cara"))}</h3><p>${esc(tt(c.slug + ".cara"))}</p><p class="jm-bantu">${esc(tt("beku", { tanggal: tanggal(d.dibangun_pada) }))}</p>
<p><a class="jm-tbl" href="${esc(c.rumah)}">${ikon(c.ikon, 18)}${esc(tt("rumah"))}</a></p></div></section>`;
}
const keP = (id) => id && $("ce-p-" + id)?.scrollIntoView({ block: "start" });
function buka(c, p) {
  if (dlg.open && dlg.dataset.slug === c.slug && !$("ce-gulir").querySelector(".jm-hantu")) return keP(p);
  dlg.dataset.slug = c.slug;
  // #jm-aksi-kabar di dalam dialog: kabar "tautan disalin" tidak tertutup lapisan modal
  dlg.innerHTML = `<header class="ce-kepala">${ikon(c.ikon, 20)}<h2 id="ce-judul">${esc(tt(c.slug + ".judul"))}</h2><button type="button" class="ce-tutup" aria-label="${esc(tt("tutup"))}">${ikon("tutup", 20)}</button></header>
<div class="ce-gulir" id="ce-gulir" tabindex="0" role="group" aria-label="${esc(tt("isi.label"))}">${hantuHtml(5)}</div><p id="jm-aksi-kabar" class="jm-aksi-kabar" role="status"></p>`;
  if (!dlg.open) dlg.showModal();
  $("ce-gulir").focus({ preventScroll: true });
  nanti(() => { if (dlg.open && dlg.dataset.slug === c.slug) { isiCerita(c); keP(p); } });
}
function ikutiHash() {
  const h = terbuka();
  if (h) buka(h.c, h.panel);
  else { didorong = false; if (dlg.open) dlg.close(); }
}

function galeri() {
  $("isi").innerHTML = `<ul class="ce-galeri" aria-label="${esc(tt("galeri"))}">${d.cerita.map((c) => `<li><a class="jm-petak ce-item" href="#${esc(c.slug)}"><span class="ce-ik">${ikon(c.ikon, 28)}</span><h2>${esc(tt(c.slug + ".judul"))}</h2><p>${esc(tt(c.slug + ".hook"))}</p><span class="jm-bantu">${esc(tt("kartu.panel", { n: c.panel.length }))}</span></a></li>`).join("")}</ul>
<p class="jm-bantu">${esc(tt("beku", { tanggal: tanggal(d.dibangun_pada) }))}</p>`;
}
function gambar() {
  galeri();
  $("ubin").innerHTML = ubinHtml([
    { ikon: "presentasi", nilai: num(d.cerita.length), label: tt("ubin.cerita"), href: "#isi" },
    { ikon: "grafik", nilai: num(d.cerita.reduce((t, c) => t + c.panel.length, 0)), label: tt("ubin.panel"), href: "#isi" },
    { ikon: "tahun", nilai: tanggal(d.dibangun_pada), label: tt("ubin.beku"), href: "#isi" },
  ]);
  document.querySelectorAll("[data-k]").forEach((e) => { e.textContent = tt(e.dataset.k); });
  document.title = tt("judul.halaman");
}

(async () => {
  await mulaiHalaman();
  $("isi").innerHTML = hantuHtml(5);
  try { [d] = await Promise.all([muatData("cerita.json"), muatTeks("cerita")]); } catch (e) { tampilGalat($("isi"), () => location.reload()); return; }
  gambar();
  $("isi").addEventListener("click", (e) => { if (e.target.closest(".ce-item")) didorong = true; });
  dlg.addEventListener("click", (e) => { if (e.target.closest(".ce-tutup")) dlg.close(); });
  dlg.addEventListener("close", () => {
    $("jm-aksi-kabar")?.remove();
    if (!terbuka()) return; // sudah ditutup oleh tombol kembali
    if (didorong) { didorong = false; history.back(); } else history.replaceState(null, "", location.pathname + location.search);
  });
  addEventListener("hashchange", ikutiHash);
  saatBahasa(() => { gambar(); if (dlg.open) { dlg.dataset.slug = ""; ikutiHash(); } });
  ikutiHash();
})();
