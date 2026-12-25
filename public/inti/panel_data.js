/* Panel rincian satu titik/batang grafik (T2). Dimuat baru saat diklik oleh inti/tip_grafik.js; dialog asli, Esc menutup.
   Isi diambil dari yang sudah ada di halaman: label dan nilai dari data-tip, keterangan dan sumber dari bagian (section) tempat grafik berada. */
import { t } from "/i18n.js";
import { esc, nanti } from "/inti/umum.js";

let dlg;
const teks = (e) => (e?.textContent || "").replace(/\s+/g, " ").trim();
export const tahunDari = (s) => [...new Set(String(s).match(/(?<![\d.,])(?:19|20)\d\d(?![\d]|[.,]\d)(?!\s*(?:MW|GW|TWh|GWh|ton))/g) || [])].join(", ");
/** Satuan yang menempel di belakang angka nilai ("1.234 MW" menjadi "MW"); kosong bila nilainya angka polos. */
export const satuanDari = (s) => /\d\s?(%|[A-Za-z][A-Za-z0-9/ .$-]{0,18})$/.exec(String(s).trim())?.[1]?.trim() ?? "";

/** Tiap sumber satu baris, tanpa ulangan. Judul grafik (figcaption) dan kaki tanpa kata "Sumber" bukan sumber. */
function sumberDari(bagian) {
  const isi = bagian?.querySelector(".jm-sumber-isi") ?? bagian?.querySelector("[class*=sumber]:not(figcaption)")
    ?? [bagian?.querySelector(".jm-ex-ft")].find((f) => /^(sumber|source|来源)/i.test(teks(f)));
  if (!isi) return [];
  const butir = isi.querySelector(".jm-an-srcl")?.children, sudah = new Set();
  return [...(butir?.length ? butir : [isi])].filter((x) => teks(x) && !sudah.has(teks(x)) && sudah.add(teks(x))).map((x) => {
    const d = document.createElement("div");
    d.append(...x.cloneNode(true).childNodes);
    return d;
  });
}
async function profilDari(e, label) {
  const a = e.querySelector("a[href^='/']");
  if (a) return a.getAttribute("href");
  const { namaOrganisasi } = await import("/inti/tautan_org.js");
  const baris = await namaOrganisasi().catch(() => []), n = label.toLowerCase();
  const o = baris.find((r) => r.slice(1).some((x) => x && x.toLowerCase() === n));
  if (o) return "/o/" + o[0];
  const { kodeProvinsi } = await import("/inti/tautan.js");
  const k = kodeProvinsi(label);
  return k ? "/wilayah/" + k : "";
}

export function bukaPanel(e, banding = "") {
  if (!dlg) {
    if (!document.querySelector('link[href="/grafik.css"]')) document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href: "/grafik.css" }));
    dlg = document.createElement("dialog");
    dlg.className = "jm-dlg jm-pd";
    dlg.setAttribute("aria-labelledby", "jmPdJ");
    dlg.addEventListener("click", (ev) => { if (ev.target === dlg || ev.target.closest("[data-tutup]")) dlg.close(); });
  }
  (e.closest("dialog") || document.body).append(dlg);
  const tip = e.dataset.tip || teks(e), m = /^(.*?):\s(.+)$/s.exec(tip), label = m ? m[1] : tip, nilai = m ? m[2] : "";
  const bagian = e.closest(".jm-ex, section, figure, details, article"), judul = teks(bagian?.querySelector(".jm-ex-j, h2, h3, figcaption")), sub = teks(bagian?.querySelector(".jm-ex-sub"));
  const kosongHtml = () => `<span class="jm-bantu">${esc(t("gf.pn.kosong"))}</span>`;
  const barisHtml = (k, v) => `<dt>${esc(t("gf.pn." + k))}</dt><dd data-pn="${esc(k)}">${v ? esc(v) : kosongHtml()}</dd>`;
  const s = sumberDari(bagian);
  dlg.innerHTML = `<h3 id="jmPdJ">${esc(label)}</h3><dl>${barisHtml("nilai", nilai)}${barisHtml("satuan", e.dataset.satuan || satuanDari(nilai))}${barisHtml("tahun", e.dataset.tahun || tahunDari(tip))}${barisHtml("banding", banding)}${barisHtml("grafik", [judul, sub].filter(Boolean).join(". "))}<dt>${esc(t("gf.pn." + (s.length > 1 ? "sumber_grafik" : "sumber")))}</dt><dd data-pn="sumber">${kosongHtml()}</dd></dl><p data-pn="profil" hidden></p><button type="button" class="jm-tbl" data-tutup>${esc(t("jm.tutup"))}</button>`;
  if (s.length) dlg.querySelector("[data-pn=sumber]").replaceChildren(...s);
  if (!dlg.open) dlg.showModal();
  nanti(async () => {
    const href = await profilDari(e, label);
    if (!href) return;
    const p = dlg.querySelector("[data-pn=profil]"), a = document.createElement("a");
    a.href = href; a.textContent = t("gf.pn.profil"); p.append(a); p.hidden = false;
  });
}
