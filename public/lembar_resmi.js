/* /data?tab=lembar&j=angka-resmi (K-8 PENGETAHUAN-MITRA): lembar angka resmi, satu halaman angka yang paling sering diminta.
   Tiap angka: nilai, tahun, sumber, tanggal periksa, status (cocok dengan sumber, berbeda antarsumber, perlu diperiksa), sumber lain
   berdampingan beserta sebab bedanya, dan tombol Salin yang menyalin angka beserta kutipannya. Data: /data/angka_kunci.json.
   Teks kutipan dibangun dari butir yang sama dengan kartu (inti/angka_resmi.js). Cetak memakai gaya cetak lembar fakta. */
import { t, ada, angka, tanggal, bahasaData } from "/i18n.js";
import { esc, ikon, galatHtml, hantuHtml } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { buktiHtml } from "/inti/bukti.js";
import { butirAngka, kutipanAngka, dariSumberLuar } from "/inti/angka_resmi.js";

export const REF = "angka-resmi";
let D = null;
const IK = { cocok: "centang", berbeda: "banding", periksa: "peringatan" }, PIL = { cocok: "jm-pil-ok", berbeda: "jm-pil-warn", periksa: "" };
const amanUrl = (u) => (/^https:\/\//.test(u || "") ? u : "");
const fUntuk = (b) => ({ angka, tanggal, satuan: (s, bh) => (ada(`lb.sat.${bh}.${s}`) ? t(`lb.sat.${bh}.${s}`) : s), kata: (k, p) => t(`lbr.kutip.${b}.${k}`, p) });
const kini = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const alamat = (id) => `${location.origin}/data?tab=lembar&j=${REF}#a-${id}`;
const luarHtml = (u, teks) => (amanUrl(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(teks)}</a>` : esc(teks));

function bandingHtml(x) {
  const beda = x.banding.filter((p) => p.beda), lain = x.banding.filter((p) => !p.beda);
  const liHtml = (p) => `<li><b>${esc(p.nilai)}</b> <span>${luarHtml(p.url, p.nama)}, ${esc(String(p.tahun))}</span>${p.catatan ? `<small>${esc(p.catatan)}</small>` : ""}</li>`;
  return (beda.length ? `<div class="lbr-beda"><h4>${esc(t("lbr.beda"))}</h4><ul>${beda.map((p) => liHtml(p)).join("")}</ul></div>` : "")
    + (lain.length ? `<details class="lbr-lain"><summary>${esc(t("lbr.lain", { n: angka(lain.length) }))}</summary><ul>${lain.map((p) => liHtml(p)).join("")}</ul></details>` : "");
}
function kartuHtml(x) {
  return `<article class="lb-kartu lbr-kartu" id="a-${esc(x.id)}">
    <h3 class="lb-label">${esc(x.nama)}, ${esc(String(x.tahun))}</h3>
    <p class="lb-nilai"><b>${esc(x.nilai)}</b><span class="jm-pil ${PIL[x.status]} lbr-st">${ikon(IK[x.status], 14)}<span>${esc(t("lbr.st." + x.status))}</span></span></p>
    ${x.definisi ? `<p class="lb-cara">${esc(x.definisi)}</p>` : ""}
    <p class="lb-sumber">${buktiHtml(x.bukti, { sumber: x.sumber, tanggal: x.tanggal })}<span>${esc(t("lb.sumber"))} ${luarHtml(x.url, x.sumber)}, ${esc(t("lb.diperiksa", { tgl: x.tanggal }))}</span></p>
    ${bandingHtml(x)}
    <span class="lb-salin lbr-salin"><button type="button" class="jm-tbl" data-salin="${esc(x.id)}">${ikon("salin", 16)}<span>${esc(t("lbr.salin"))}</span></button><span class="lb-tip" role="status"></span></span></article>`;
}

/** Gambar lembar ke dalam el. Dipanggil ulang saat bahasa berganti. */
export async function gambarResmi(el) {
  if (!D) {
    el.innerHTML = hantuHtml(4);
    try { const r = await fetch("/data/angka_kunci.json"); if (!r.ok) throw new Error("angka"); D = await r.json(); } catch { el.innerHTML = galatHtml("umum", true); return; }
  }
  const b = bahasaData(), f = fUntuk(b), hari = kini(), butir = D.angka.filter(dariSumberLuar).map((a) => butirAngka(a, b, f, hari));
  const n = (s) => butir.filter((x) => x.status === s).length;
  document.title = t("lbr.title");
  el.innerHTML = exHtml({ id: "lbResmi", ikon: "ringkasan", topik: t("lb.jenis.nasional"), judulHtml: esc(t("lbr.j")),
    subHtml: `<span class="lb-beku">${ikon("kalender", 14)}<span>${esc(t("lb.per", { tgl: tanggal(D.dibangun_pada) }))}</span></span>`,
    isiHtml: `<p class="lbr-ringkas">${esc(t("lbr.ringkas", { n: angka(butir.length), cocok: angka(n("cocok")), beda: angka(n("berbeda")), periksa: angka(n("periksa")) }))}</p>
      <div class="lb-kisi lbr-kisi">${butir.map((x) => kartuHtml(x)).join("")}</div>
      <p class="lb-catat">${ikon("info", 16)}<span>${esc(t("lbr.catat"))} <a href="/data?tab=rekonsiliasi">${esc(t("gab.rekon"))}</a></span></p>` });
  if (location.hash.startsWith("#a-")) document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: "start" });
}

const jeda = new WeakMap();
let pesanAkhir = "";
/** Salin angka beserta kutipannya; hasilnya (berhasil atau gagal) ditulis di samping tombol dan diumumkan. */
export async function salinResmi(tbl) {
  const a = D?.angka.find((x) => x.id === tbl.dataset.salin), tip = tbl.nextElementSibling;
  if (!a) return;
  const b = bahasaData();
  let ok = false;
  try { await navigator.clipboard.writeText(kutipanAngka(a, b, fUntuk(b), kini(), alamat(a.id))); ok = true; } catch { /* izin ditolak atau bukan konteks aman: pesan gagal di bawah */ }
  let pesan = t(ok ? "lbr.tersalin" : "lb.gagal_salin");
  if (pesan === pesanAkhir) pesan += " "; // VoiceOver melewati pesan yang sama persis
  pesanAkhir = pesan;
  clearTimeout(jeda.get(tbl));
  tbl.toggleAttribute("data-tersalin", ok); tbl.toggleAttribute("data-gagal", !ok);
  tip.textContent = "";
  requestAnimationFrame(() => { tip.textContent = pesan; });
  jeda.set(tbl, setTimeout(() => { tbl.removeAttribute("data-tersalin"); tbl.removeAttribute("data-gagal"); tip.textContent = ""; }, 2500));
}
