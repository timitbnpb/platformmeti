/* Kerangka 13 halaman energi (E-10): kepala ringkas, paling banyak enam tab, bagian dilipat dan dimuat saat dibuka, ?tab=. Gaya di /inti/modul.css.
   halamanModul(def) = halaman utuh; tabModul(def) + kepalaModul(def) untuk halaman yang memuat datanya sendiri. */
import { mulaiHalaman } from "/inti/kepala.js";
import { khSisi } from "/inti/kh.js";
import { hantuHtml, nanti, galatHtml, ikon, esc } from "/inti/umum.js";
import { t } from "/i18n.js";
import { urlGet, kosongTab } from "/rg3_umum.js";
/* pembantu tunggal semua modul */
export { num, urlGet, kosongTab as kosong, bukti } from "/rg3_umum.js";

const $ = (id) => document.getElementById(id);

/** lead = satu kalimat; ubin = [{ikon, nilai, satuan?, label, bukti? (html lencana)}]. */
export function kepalaModul({ lead, ubin }) {
  $("jawab").textContent = lead;
  khSisi(".jm-kh", { ubin })?.querySelectorAll(".jm-kh-ub").forEach((u, i) => { const buktiHtml = ubin[i].bukti;
    if (buktiHtml) u.insertAdjacentHTML("beforeend", "<div class=\"rg3-ub-bukti\">" + buktiHtml + "</div>"); }); // lencana sudah di-escape oleh bukti()
}

/* Tab yang sama di semua teknologi. Label kelompok di kamus: md.g.<kelompok>. */
const IKON_GRUP = { ringkas: "analisis", sumber: "peta", rantai: "pabrik", teknologi: "labu", proyek: "proyek", pakai: "colokan", bbn: "air-energi", listrik: "petir", jalur: "linimasa", armada: "industri", neraca: "grafik", aturan: "palu", pelaku: "gedung", pemasok: "gedung", produk: "daftar2", logistik: "kapal", tkdn: "bendera" };
/** Bagian ber-`g` sama menjadi satu tab; bagian tanpa `g` menjadi tab sendiri. Urutannya urutan kemunculan pertama. */
export function kelompokTab(tab) {
  const per = new Map();
  for (const d of tab) { const g = d.g || "=" + d.k; per.set(g, [...(per.get(g) || []), d]); }
  return [...per].map(([g, isi]) => ({ g, isi, satu: isi.length === 1 }));
}

/** tab: [{k, ikon, g? (kelompok), mod? (modul ber-mulai(panel, k)), muat?: (panel) => Promise, teks? (kunci i18n), panel? (id yang sudah ada), hash?: [jangkar]}].
    Kelompok berisi lebih dari satu bagian tampil sebagai lipatan; bagian dimuat saat dibuka. Wadah tab = #jmdTab. Mengembalikan { buka(k) }. */
export function tabModul({ kode, tab }) {
  const list = $("jmdTab"), teks = (d) => d.teks || `${kode}.tab.${d.k}`, idP = (d) => d.panel || "p-" + d.k, siap = new Set(), qs = {}, grup = kelompokTab(tab);
  const idG = (g) => (g.satu ? idP(g.isi[0]) : "g-" + g.isi[0].k), kunciG = (g) => (g.satu ? teks(g.isi[0]) : "md.g." + g.g), ikonG = (g) => (g.satu ? g.isi[0].ikon : IKON_GRUP[g.g]);
  let kini = "";
  list.className = "jm-tab jm-md-tab";
  list.setAttribute("role", "tablist");
  list.setAttribute("aria-label", t(kode + ".tab"));
  list.setAttribute("data-i18n-attr", `aria-label:${kode}.tab`);
  list.innerHTML = grup.map((g) => `<button type="button" role="tab" id="tab-${esc(g.isi[0].k)}" data-tab="${esc(g.isi[0].k)}" aria-selected="false" aria-controls="${esc(idG(g))}" tabindex="-1">${ikon(ikonG(g), 18)}<span data-i18n="${esc(kunciG(g))}">${esc(t(kunciG(g)))}</span></button>`).join("");
  const baru = grup.filter((g) => !g.isi[0].panel), lipatHtml = (d) => `<details class="jm-md-lipat" id="l-${esc(d.k)}" data-bagian="${esc(d.k)}"><summary><h2>${ikon(d.ikon, 20)}<span data-i18n="${esc(teks(d))}">${esc(t(teks(d)))}</span></h2>${ikon("panah-kanan", 18)}</summary><div id="${esc(idP(d))}" class="rg3-panel jm-md-panel"></div></details>`;
  if (baru.length) $("isi").innerHTML = baru.map((g) => `<section id="${esc(idG(g))}" class="${g.satu ? "rg3-panel jm-md-panel" : "jm-md-grup"}" role="tabpanel" aria-labelledby="tab-${esc(g.isi[0].k)}" hidden>${g.satu ? "" : g.isi.map((d) => lipatHtml(d)).join("")}</section>`).join("");

  const isiPanel = async (d, panel) => {
    if (!siap.has(d.k)) {
      siap.add(d.k);
      if (!panel.firstElementChild) panel.innerHTML = hantuHtml(3);
      try {
        if (d.muat) await d.muat(panel);
        else { const m = await import(d.mod); panel.replaceChildren(); await m.mulai(panel, d.k); }
      } catch (e) { console.error(e); panel.innerHTML = galatHtml("layanan", true); siap.delete(d.k); }
    }
    dispatchEvent(new Event("resize")); // grafik dan peta yang dibuat saat tersembunyi menyesuaikan ukuran
  };
  function buka(k, { ubahUrl = true, jangkar = "" } = {}) {
    const d = tab.find((x) => x.k === k) || tab[0], g = grup.find((x) => x.isi.includes(d));
    let aktif;
    for (const b of list.children) { const on = b.dataset.tab === g.isi[0].k; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; if (on) aktif = b; } // chrome urgent
    for (const x of grup) $(idG(x)).hidden = x !== g;
    if (!g.satu) $("l-" + d.k).open = true;
    list.scrollLeft += aktif.getBoundingClientRect().left - list.getBoundingClientRect().left - (list.clientWidth - aktif.offsetWidth) / 2;
    if (ubahUrl) {
      if (kini) { const p = new URLSearchParams(location.search); p.delete("tab"); qs[kini] = p.toString(); }
      history.replaceState(null, "", `${location.pathname}?tab=${d.k}${qs[d.k] ? "&" + qs[d.k] : ""}`);
    }
    kini = d.k;
    nanti(async () => { await isiPanel(d, $(idP(d))); const s = jangkar ? $(jangkar) : d !== g.isi[0] ? $("l-" + d.k) : null; s?.scrollIntoView(); });
  }
  const dariHash = () => { const h = location.hash.slice(1); return h ? tab.find((d) => d.k === h || d.hash?.includes(h)) : null; };
  const lewatHash = (ubahUrl) => { const d = dariHash(); if (d) buka(d.k, { ubahUrl, jangkar: d.k === location.hash.slice(1) ? "" : location.hash.slice(1) }); return !!d; };
  list.addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (b) buka(b.dataset.tab); });
  for (const l of document.querySelectorAll(".jm-md-lipat")) l.addEventListener("toggle", () => { const d = l.open && tab.find((x) => x.k === l.dataset.bagian); if (d) nanti(() => isiPanel(d, $(idP(d)))); });
  list.addEventListener("keydown", (e) => {
    const anak = [...list.children], i = anak.indexOf(document.activeElement), n = anak.length;
    const j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: n - 1 }[e.key];
    if (i < 0 || j === undefined) return;
    e.preventDefault();
    const b = anak[(j + n) % n]; b.focus(); b.click();
  });
  addEventListener("hashchange", () => lewatHash(true));
  const q = urlGet("tab");
  if (tab.some((d) => d.k === q) || !lewatHash(false)) buka(q, { ubahUrl: false });
  return { buka };
}

/** def: {kode (awalan i18n), muat: () => Promise<boolean> (data ada?), kosong (kunci i18n), kepala: () => {lead, ubin}, tab}. */
export async function halamanModul({ kode, muat, kosong, kepala, tab }) {
  await mulaiHalaman();
  document.addEventListener("jm:bahasa", () => location.reload());
  $("isi").innerHTML = hantuHtml(3);
  const ada = await muat();
  kepalaModul(kepala());
  if (!ada) { $("isi").innerHTML = kosongTab(kosong); return; }
  const { buka } = tabModul({ kode, tab });
  $("isi").addEventListener("click", (e) => { const b = e.target.closest("[data-pindah]"); if (b) { e.preventDefault(); scrollTo({ top: 0 }); buka(b.dataset.pindah); } });
}
