/* Halaman panjang di ponsel: kartu lanjutan dilipat (kepalanya tetap tampak), daftar panjang berhalaman bernomor.
   ringkasPonsel({ buka, per, daftar }) sekali per halaman. buka = jumlah kartu pertama yang tetap terbuka per panel, atau pemilih kartu yang terbuka;
   per = baris per halaman; daftar = pemilih wadah tambahan (selain tbody) yang anaknya dihalamankan. Layar lebar tidak disentuh. */
import { t } from "/i18n.js";
import { ikon } from "/inti/umum.js";
import { paginasiHtml, sorotHalaman } from "/inti/paginasi.js";

let terpasang = false;
export function ringkasPonsel({ buka = 1, per = 6, daftar = "" } = {}) {
  const utama = document.querySelector("main");
  if (terpasang || !utama || !matchMedia("(max-width:767px)").matches) return;
  terpasang = true;
  document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href: "/inti/ringkas_ponsel.css" }));
  const dibuka = new Set(), halaman = new WeakMap(); // dibuka bertahan saat kartu dirender ulang

  const setel = (ex, terbuka) => {
    ex.classList.toggle("rk-lipat", !terbuka);
    const b = ex.querySelector(":scope>.jm-ex-hd>.rk-tbl");
    if (!b) return;
    b.setAttribute("aria-expanded", String(terbuka));
    b.lastElementChild.textContent = t(terbuka ? "rk.tutup" : "rk.buka");
  };
  const kunci = (ex) => ex.id || ex.querySelector(".jm-ex-j")?.textContent || "";

  function lipat() {
    const urut = new Map();
    for (const ex of utama.querySelectorAll("section.jm-ex")) {
      const kepala = ex.querySelector(":scope>.jm-ex-hd");
      if (!kepala || ex.parentElement.closest(".jm-ex") || !ex.querySelector(":scope>.jm-ex-bd")) continue;
      const panel = ex.closest('[role="tabpanel"]') || utama, n = urut.get(panel) || 0;
      urut.set(panel, n + 1);
      if (kepala.querySelector(":scope>.rk-tbl")) continue;
      const b = document.createElement("button");
      b.type = "button"; b.className = "jm-tbl jm-tbl-kecil rk-tbl";
      b.innerHTML = `${ikon("daftar", 16)}<span></span>`;
      b.addEventListener("click", () => {
        const terbuka = ex.classList.contains("rk-lipat");
        dibuka[terbuka ? "add" : "delete"](kunci(ex));
        setel(ex, terbuka);
      });
      kepala.append(b);
      setel(ex, (typeof buka === "string" ? ex.matches(buka) : n < buka) || dibuka.has(kunci(ex)) || "terbuka" in ex.dataset);
    }
  }

  function halamankan(wadah) {
    if (wadah.closest("[data-tanpa-pag]")) return; // tabel silang: barisnya bukan daftar
    const baris = [...wadah.children].filter((x) => !x.hidden);
    const tempat = wadah.closest("table") ? wadah.closest(".jm-gulir") || wadah.closest("table") : wadah;
    let nav = halaman.get(wadah);
    // daftar yang sudah punya paginasi sendiri dibiarkan, juga bila tabelnya dibungkus satu wadah dan paginasinya di sebelah wadah itu
    const wadahLuar = tempat.parentElement?.children.length === 1 ? tempat.parentElement : tempat;
    const punya = [tempat, wadahLuar].some((e) => [...(e.parentElement?.children || [])].some((x) => !x.classList.contains("rk-pag") && (x.matches(".jm-pag") || x.querySelector(":scope>.jm-pag"))));
    const total = baris.length;
    if (total <= per || punya) {
      for (const r of baris) r.classList.remove("rk-luar");
      nav?.remove();
      return;
    }
    if (!nav) {
      nav = document.createElement("div"); nav.className = "rk-pag"; nav.dataset.hal = "1";
      nav.addEventListener("click", (e) => {
        const b = e.target.closest("button[data-hal]");
        e.stopPropagation(); // jangan tertangkap pendengar paginasi milik halaman
        if (!b || b.disabled) return;
        nav.dataset.hal = b.dataset.hal;
        sorotHalaman(b, +b.dataset.hal);
        setTimeout(() => halamankan(wadah), 0);
      });
      halaman.set(wadah, nav);
    }
    if (nav.previousElementSibling !== tempat) tempat.after(nav);
    const hal = Math.min(+nav.dataset.hal || 1, Math.ceil(total / per));
    baris.forEach((r, i) => r.classList.toggle("rk-luar", i < (hal - 1) * per || i >= hal * per));
    const html = paginasiHtml({ hal, total, per });
    if (nav.dataset.isi !== html) { nav.dataset.isi = html; nav.innerHTML = html; }
  }

  let dibukaHash = "";
  function keHash() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (!h || h === dibukaHash) return;
    const el = document.getElementById(h), ex = el?.closest(".jm-ex") || el?.querySelector(".jm-ex");
    if (!ex) return;
    dibukaHash = h;
    dibuka.add(kunci(ex)); setel(ex, true); el.scrollIntoView();
  }

  let antre = 0;
  const jalan = () => {
    antre = 0;
    lipat();
    for (const w of utama.querySelectorAll(daftar ? `tbody,${daftar}` : "tbody")) halamankan(w);
    keHash();
  };
  new MutationObserver(() => { antre ||= setTimeout(jalan, 0); }).observe(utama, { childList: true, subtree: true });
  addEventListener("hashchange", () => { dibukaHash = ""; keHash(); });
  jalan();
}
