/* Kerangka 13 halaman energi (E-10): kepala ringkas, satu baris tab yang bisa digeser, panel malas, ?tab=. Gaya di /inti/modul.css.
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

/** tab: [{k, ikon, mod? (modul ber-mulai(panel, k)), muat?: (panel) => Promise, teks? (kunci i18n), panel? (id yang sudah ada), hash?: [jangkar]}].
    Wadah tab = #jmdTab; panel tanpa `panel` dibuat di #isi. Mengembalikan { buka(k) }. */
export function tabModul({ kode, tab }) {
  const list = $("jmdTab"), teks = (d) => d.teks || `${kode}.tab.${d.k}`, idP = (d) => d.panel || "p-" + d.k, siap = new Set(), qs = {};
  let kini = "";
  list.className = "jm-tab jm-md-tab";
  list.setAttribute("role", "tablist");
  list.setAttribute("aria-label", t(kode + ".tab"));
  list.setAttribute("data-i18n-attr", `aria-label:${kode}.tab`);
  list.innerHTML = tab.map((d) => `<button type="button" role="tab" id="tab-${esc(d.k)}" data-tab="${esc(d.k)}" aria-selected="false" aria-controls="${esc(idP(d))}" tabindex="-1">${ikon(d.ikon, 18)}<span data-i18n="${esc(teks(d))}">${esc(t(teks(d)))}</span></button>`).join("");
  const baru = tab.filter((d) => !d.panel);
  if (baru.length) $("isi").innerHTML = baru.map((d) => `<section id="${esc(idP(d))}" class="rg3-panel jm-md-panel" role="tabpanel" aria-labelledby="tab-${esc(d.k)}" hidden></section>`).join("");

  const isiPanel = async (d, panel) => {
    if (!siap.has(d.k)) {
      siap.add(d.k);
      if (!panel.firstElementChild) panel.innerHTML = hantuHtml(3);
      try {
        if (d.muat) await d.muat(panel);
        else { const m = await import(d.mod); panel.replaceChildren(); await m.mulai(panel, d.k); }
      } catch (e) { console.error(e); panel.innerHTML = galatHtml("layanan"); siap.delete(d.k); }
    }
    dispatchEvent(new Event("resize")); // grafik dan peta yang dibuat saat tersembunyi menyesuaikan ukuran
  };
  function buka(k, { ubahUrl = true, jangkar = "" } = {}) {
    const d = tab.find((x) => x.k === k) || tab[0];
    let aktif;
    for (const b of list.children) { const on = b.dataset.tab === d.k; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; if (on) aktif = b; } // chrome urgent
    for (const x of tab) $(idP(x)).hidden = x !== d;
    list.scrollLeft += aktif.getBoundingClientRect().left - list.getBoundingClientRect().left - (list.clientWidth - aktif.offsetWidth) / 2;
    if (ubahUrl) {
      if (kini) { const p = new URLSearchParams(location.search); p.delete("tab"); qs[kini] = p.toString(); }
      history.replaceState(null, "", `${location.pathname}?tab=${d.k}${qs[d.k] ? "&" + qs[d.k] : ""}`);
    }
    kini = d.k;
    nanti(async () => { await isiPanel(d, $(idP(d))); if (jangkar) $(jangkar)?.scrollIntoView(); });
  }
  const dariHash = () => { const h = location.hash.slice(1); return h ? tab.find((d) => d.k === h || d.hash?.includes(h)) : null; };
  const lewatHash = (ubahUrl) => { const d = dariHash(); if (d) buka(d.k, { ubahUrl, jangkar: location.hash.slice(1) }); return !!d; };
  list.addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (b) buka(b.dataset.tab); });
  list.addEventListener("keydown", (e) => {
    const i = tab.findIndex((d) => d.k === document.activeElement?.dataset?.tab), n = tab.length;
    const j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: n - 1 }[e.key];
    if (i < 0 || j === undefined) return;
    e.preventDefault();
    const b = list.children[(j + n) % n]; b.focus(); b.click();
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
  $("isi").addEventListener("click", (e) => { const b = e.target.closest("[data-pindah]"); if (b) { e.preventDefault(); buka(b.dataset.pindah); scrollTo({ top: 0 }); } });
}
