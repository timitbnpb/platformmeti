/* /data?tab=lembar&j=<ref> (G45-1202; ALUR gelombang 4 §11): lembar fakta nasional, provinsi, dan teknologi dari /data/lembar_fakta.json.
   Tanggal beku, tanda EST, blok "Kutip sebagai" (Indonesia atau Inggris), Salin teks, Cetak satu halaman. Tanpa unduhan (Q-09).
   Teks yang disalin = isi blok kutipan yang tampil (textContent), dan blok itu dibangun dari butir yang sama dengan kartu (inti/lembar_teks.js).
   INP: pilihan lembar dan bahasa kutipan berubah seketika; kartu digambar lewat nanti(). */
import { t, ada, angka, tanggal, bahasaData } from "/i18n.js";
import { esc, ikon, nanti, hantuHtml, galatHtml, kosongHtml } from "/inti/umum.js";
import { exHtml, pilihHtml, pasangAngkaLain } from "/inti/komponen.js";
import { buktiHtml, estPil } from "/inti/bukti.js";
import { butirLembar, teksSalin } from "/inti/lembar_teks.js";
import { tombolPosterHtml } from "/inti/poster_hitung.js";
import { REF as REF_RESMI, gambarResmi, salinResmi } from "/lembar_resmi.js";

const akar = document.getElementById("lbIsi");
const S = { d: null, ref: new URLSearchParams(location.search).get("j") || "indonesia", kutip: bahasaData() };
const URUT = ["nasional", "teknologi", "provinsi"];
const namaL = (l, b = bahasaData()) => l.nama?.[b] ?? l.nama?.id ?? l.ref;
const amanUrl = (u) => (/^https:\/\//.test(u || "") || /^\/[^/]/.test(u || "") ? u : "");
/* f untuk lembar_teks: kata kutipan memakai kunci berbahasa tetap (lb.kutip.<id|en>.*), tidak ikut bahasa antarmuka */
const fUntuk = (b) => ({ angka, tanggal, satuan: (s, bh) => (ada(`lb.sat.${bh}.${s}`) ? t(`lb.sat.${bh}.${s}`) : s), kata: (k, p) => t(`lb.kutip.${b}.${k}`, p) });
const lembar = () => S.d.lembar.find((l) => l.ref === S.ref);
const alamat = (l) => `${location.origin}/data?tab=lembar&j=${encodeURIComponent(l.ref)}`;

const estHtml = (x) => estPil({ cara: x.cara, sumber: x.sumber, tanggal: x.tanggal });
function kartuHtml(x) {
  const u = amanUrl(x.url);
  return `<article class="lb-kartu"${x.rekon ? ` data-besaran="${esc(x.rekon)}"` : ""}>
    <h3 class="lb-label">${esc(x.label)}</h3>
    <p class="lb-nilai"><b>${esc(x.nilai)}</b>${x.est ? estHtml(x) : ""}</p>
    ${x.est && x.cara ? `<p class="lb-cara">${esc(x.cara)}</p>` : ""}
    <p class="lb-sumber">${x.est ? "" : buktiHtml(x.bukti, { sumber: x.sumber, tanggal: x.tanggal })}<span>${esc(t("lb.sumber"))} ${u ? `<a href="${esc(u)}"${u.startsWith("/") ? "" : ' target="_blank" rel="noopener noreferrer"'}>${esc(x.sumber)}</a>` : esc(x.sumber)}, ${esc(t("lb.diperiksa", { tgl: x.tanggal }))}</span></p></article>`;
}

function rangka() {
  const opsi = S.d.lembar.toSorted((a, z) => URUT.indexOf(a.jenis) - URUT.indexOf(z.jenis) || namaL(a).localeCompare(namaL(z), "id")).map((l) => [l.ref, namaL(l), "", undefined, t("lb.jenis." + l.jenis)]);
  opsi.unshift([REF_RESMI, t("lbr.pilih"), "", undefined, t("lb.jenis.nasional")]); // lembar angka resmi (K-8): angka yang paling sering diminta
  akar.innerHTML = `<div class="lb-bar"><div class="jm-medan"><span class="lb-bar-l" id="lbPilihL">${esc(t("lb.pilih"))}</span>${pilihHtml({ id: "lbPilih", ikon: "ringkasan", label: t("lb.pilih"), opsi, nilai: S.ref })}</div>
      <button type="button" class="jm-tbl" id="lbCetak">${ikon("pdf", 16)}<span>${esc(t("lb.cetak"))}</span></button></div>
    <div id="lbLembar"></div>`;
  gambar();
}

function gambar() {
  const el = akar.querySelector("#lbLembar"), l = lembar();
  if (!el) return;
  if (S.ref === REF_RESMI) { gambarResmi(el); return; }
  if (!l) { el.innerHTML = kosongHtml("lb.tak_ada"); return; }
  const b = bahasaData(), f = fUntuk(b), butir = butirLembar(l, b, f);
  document.title = t("lb.title_n", { nama: namaL(l) });
  el.innerHTML = exHtml({ id: "lbAngka", ikon: "ringkasan", topik: t("lb.jenis." + l.jenis), judulHtml: esc(t("lb.j", { nama: namaL(l) })), aksiHtml: tombolPosterHtml(l.ref),
    subHtml: `<span class="lb-beku">${ikon("kalender", 14)}<span>${esc(t("lb.per", { tgl: tanggal(l.tanggal_beku) }))}</span></span>`,
    isiHtml: `<div class="lb-kisi">${butir.map((x) => kartuHtml(x)).join("")}</div>${l.kurang ? `<p class="lb-catat">${ikon("info", 16)}<span>${esc(t("lb.kurang"))}</span></p>` : ""}<p class="lb-catat">${ikon("info", 16)}<span>${esc(t("lb.est_d"))}</span></p>` })
    + exHtml({ id: "lbKutip", ikon: "kutip", topik: t("lb.kutip.ey"), judulHtml: esc(t("lb.kutip.j")), subHtml: esc(t("lb.kutip.d")),
      isiHtml: `<div class="lb-kutip-bar"><div class="sy-seg lb-seg" role="group" aria-label="${esc(t("lb.kutip.bahasa"))}">${["id", "en"].map((k) => `<button type="button" data-kutip="${esc(k)}" aria-pressed="${esc(k === S.kutip)}">${esc(t("lb.kutip.b." + k))}</button>`).join("")}</div>
        <span class="lb-salin"><button type="button" class="jm-tbl jm-tbl-utama" id="lbSalin">${ikon("salin", 16)}<span>${esc(t("lb.salin"))}</span></button><span class="lb-tip" id="lbTip" role="status"></span></span></div>
        <pre class="lb-teks" id="lbTeks" tabindex="0" aria-label="${esc(t("lb.kutip.j"))}"></pre>` });
  isiKutip();
  pasangAngkaLain(el);
}
/* teks masuk lewat textContent; yang disalin adalah textContent yang sama */
function isiKutip() {
  const pre = akar.querySelector("#lbTeks"), l = lembar();
  if (pre && l) { pre.lang = S.kutip; pre.textContent = teksSalin(l, S.kutip, fUntuk(S.kutip), alamat(l)); }
}

let jedaTip = 0, pesanAkhir = "";
async function salin(tbl) {
  const tip = akar.querySelector("#lbTip");
  let ok = false;
  try { await navigator.clipboard.writeText(akar.querySelector("#lbTeks").textContent); ok = true; } catch { /* izin ditolak atau bukan konteks aman: pesan gagal di bawah */ }
  let pesan = t(ok ? "lb.tersalin" : "lb.gagal_salin");
  if (pesan === pesanAkhir) pesan += " "; // VoiceOver melewati pesan yang sama persis
  pesanAkhir = pesan;
  clearTimeout(jedaTip);
  tbl.toggleAttribute("data-tersalin", ok); tbl.toggleAttribute("data-gagal", !ok);
  tip.textContent = "";
  requestAnimationFrame(() => { tip.textContent = pesan; });
  jedaTip = setTimeout(() => { tbl.removeAttribute("data-tersalin"); tbl.removeAttribute("data-gagal"); tip.textContent = ""; }, 2500);
}

akar.addEventListener("change", (e) => {
  if (e.target.id !== "lbPilih") return;
  S.ref = e.target.value;
  history.replaceState(null, "", "/data?tab=lembar&j=" + encodeURIComponent(S.ref));
  nanti(gambar);
});
akar.addEventListener("click", (e) => {
  const k = e.target.closest("[data-kutip]");
  if (k) { S.kutip = k.dataset.kutip; for (const b of k.parentElement.children) b.setAttribute("aria-pressed", String(b === k)); isiKutip(); return; }
  const sr = e.target.closest("[data-salin]");
  if (sr) { salinResmi(sr); return; }
  const s = e.target.closest("#lbSalin");
  if (s) { salin(s); return; }
  if (e.target.closest("#lbCetak")) print();
  else if (e.target.closest("[data-aksi=ulang]")) muat();
});

async function muat() {
  akar.innerHTML = hantuHtml(4);
  try { const r = await fetch("/data/lembar_fakta.json"); if (!r.ok) throw new Error("lembar"); S.d = await r.json(); } catch { akar.innerHTML = galatHtml("umum"); return; }
  nanti(rangka);
}
export function pasang() {
  document.addEventListener("jm:bahasa", () => { if (S.d) nanti(rangka); });
  return muat();
}
