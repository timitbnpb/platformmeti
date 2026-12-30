/* Tab antarkonten satu halaman (Peluang, Acara, Galeri): .jm-tab berikon ujung ke ujung, tab aktif ada di hash (bisa dibagikan),
   isi tiap tab dimuat malas saat pertama dibuka. INP: aria-selected dan panel berganti seketika; muat() berat lewat nanti(). */
import { t } from "/i18n.js";
import { esc, ikon, nanti, galatHtml, hantuHtml } from "/inti/umum.js";

/** muat() untuk panel yang isinya modul bekas halaman sendiri: diimpor saat pertama dibuka, pasang(el, saya) sekali saja. */
export const pasangSekali = (jalur, id, saya) => {
  let janji;
  return () => (janji ??= import(jalur).then((m) => m.pasang(document.getElementById(id), saya)));
};

/** Hash menunjuk elemen di panel yang sedang tampil? Bila ya, tab tidak boleh berganti. */
export const jangkarDalam = (el, tab, hash) => {
  const d = tab.find((x) => x.k === el.querySelector('[aria-selected="true"]')?.dataset.tab), id = decodeURIComponent(hash.slice(1));
  const sasaran = id && document.getElementById(id), panel = d && document.getElementById(d.panel);
  return !!(sasaran && panel && panel !== sasaran && panel.contains(sasaran));
};

/** tab: [{ k, hash?, ikon, teks (kunci i18n), panel (id elemen), muat: () => Promise, cocok?: (hash) => boolean }]. Mengembalikan { buka(k) }. */
export function tabHalaman(wadah, { label, tab, judul: kunciJudul }) {
  const el = typeof wadah === "string" ? document.getElementById(wadah) : wadah;
  el.className = "jm-tab jm-tab-rata";
  el.setAttribute("role", "tablist");
  el.setAttribute("aria-label", t(label));
  el.setAttribute("data-i18n-attr", "aria-label:" + label);
  el.innerHTML = tab.map((d) => `<button type="button" role="tab" id="tab-${d.k}" data-tab="${d.k}" aria-controls="${esc(d.panel)}" aria-selected="false" tabindex="-1">${ikon(d.ikon, 18)}<span data-i18n="${d.teks}">${esc(t(d.teks))}</span></button>`).join("");
  const dariHash = () => {
    const h = location.hash;
    const q = new URLSearchParams(location.search).get("tab");
    return tab.find((d) => (d.cocok ? d.cocok(h) : h === "#" + (d.hash || d.k) || d.lama?.includes(h.slice(1)))) || tab.find((d) => d.k === q || d.lama?.includes(q)) || tab[0];
  };
  const gagal = new Set(); // tab yang muat()-nya ditolak; tetap galat sampai halaman dimuat ulang
  const tulisHash = (d) => {
    const q = new URLSearchParams(location.search);
    if (tab.some((x) => x.k === q.get("tab"))) q.delete("tab");
    history.replaceState(null, "", location.pathname + (q.size ? "?" + q : "") + (d.hash ? "#" + d.hash : d === tab[0] ? "" : "#" + d.k));
  };
  /* Galat disisipkan di atas isi panel (pembungkus kosong pun kena). Ulang memuat ulang halaman: penanda "sudah dimuat", promise,
     dan import() yang gagal di modul pemanggil ikut tersimpan, jadi memanggil muat() saja tidak memulihkan apa pun. */
  const galat = (panel, d) => {
    for (const h of panel.querySelectorAll(".jm-hantu")) h.remove();
    panel.insertAdjacentHTML("afterbegin", galatHtml("layanan"));
    panel.firstElementChild.classList.add("jm-galat-tab"); // galat milik modul sendiri tidak ikut dibuang
    panel.firstElementChild.querySelector("[data-aksi=ulang]").addEventListener("click", () => { if (dariHash() !== d) tulisHash(d); location.reload(); });
  };
  let hantu; // kerangka di atas panel yang masih kosong dan belum membawa kerangka sendiri; di luar panel supaya tidak mengganggu modul yang mengisinya
  const awal = document.title, dasar = () => (kunciJudul ? t(kunciJudul) : awal);
  const buka = (k) => {
    const d = tab.find((x) => x.k === k) || tab[0];
    document.title = d === tab[0] ? dasar() : `${t(d.teks)} | ${dasar()}`;
    for (const b of el.querySelectorAll("[role=tab]")) { const on = b.dataset.tab === d.k; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; } // chrome urgent
    for (const x of tab) { const p = document.getElementById(x.panel); if (p) p.hidden = x.panel !== d.panel; }
    const pn = document.getElementById(d.panel); if (pn) { pn.setAttribute("role", "tabpanel"); pn.setAttribute("aria-labelledby", "tab-" + d.k); }
    return new Promise((selesai) => nanti(async () => {
      const panel = document.getElementById(d.panel);
      panel?.querySelector(":scope > .jm-galat-tab")?.remove(); // panel bisa dipakai dua tab
      hantu?.remove(); hantu = null;
      if (panel && !panel.textContent.trim() && !panel.querySelector(".jm-hantu") && !gagal.has(d.k)) { panel.insertAdjacentHTML("beforebegin", hantuHtml(3)); hantu = panel.previousElementSibling; }
      const ini = hantu;
      try { if (!gagal.has(d.k)) await d.muat(); } catch (e) { console.error(e); gagal.add(d.k); }
      ini?.remove();
      if (panel && gagal.has(d.k)) galat(panel, d);
      dispatchEvent(new Event("resize")); // peta yang dibuat saat panel tersembunyi menyesuaikan ukuran
      selesai();
    }));
  };
  el.addEventListener("click", (e) => {
    const b = e.target.closest("[data-tab]"); if (!b) return;
    const d = tab.find((x) => x.k === b.dataset.tab);
    tulisHash(d);
    buka(b.dataset.tab);
  });
  el.addEventListener("keydown", (e) => {
    const i = tab.findIndex((d) => d.k === document.activeElement?.dataset?.tab), s = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (i < 0 || !s) return;
    const b = el.querySelectorAll("[role=tab]")[(i + s + tab.length) % tab.length];
    b.focus(); b.click();
  });
  addEventListener("hashchange", () => {
    if (jangkarDalam(el, tab, location.hash)) return; // jangkar di dalam panel yang sedang terbuka: peramban yang menggulir
    buka(dariHash().k);
  });
  buka(dariHash().k);
  return { buka };
}
