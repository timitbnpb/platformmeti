/* Jendela bersama: "Cara hitung" dan "Sumber dan catatan" tampil di satu <dialog> (lembar bawah di ponsel).
   Dimuat saat pertama dipakai oleh pemicu di inti/komponen.js. Pemicunya:
   - <details data-jendela>: isinya DIPINDAH ke jendela selama terbuka lalu dikembalikan (pendengar dan id tetap hidup).
     Judul = data-jendela bila diisi, atau anak .jm-jd-j, atau judul kartu yang memuatnya, atau judul halaman.
   - tombol .jm-sumber-b: isi .jm-sumber-isi DISALIN dan dirapikan; aslinya tetap di DOM untuk cetak, unduh, dan sitasi.
     Penanda rujukan terstruktur (opsional) di dalam .jm-sumber-isi:
     [data-rj-daftar] pembungkus (nilai atributnya = judul daftar), atau [data-rj-label] labelnya di dalam teks, [data-rj] satu butir, [data-rj-ket] keterangan kecil, [data-rj-lewat] teks yang hanya untuk sitasi (URL mentah, awalan "Sumber:") dan tidak tampil di jendela. */
import { t } from "/i18n.js";
import { esc, ikon } from "/inti/umum.js";

let dlg, pemicu, rumah, titipan = [];

const gaya = () => (gaya.janji ??= new Promise((ok) => {
  if (document.querySelector('link[href^="/inti/jendela.css"]')) return ok();
  document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href: "/inti/jendela.css", onload: ok, onerror: ok }));
}));

/* isi <details> pulang ke tempat asalnya; aman dipanggil dua kali */
function pulang() {
  if (rumah) rumah.append(...titipan);
  rumah = null; titipan = [];
  dlg?.querySelector(".jm-jd-bd").replaceChildren();
}

function wadah() {
  if (dlg) return dlg;
  dlg = document.createElement("dialog");
  dlg.className = "jm-jd";
  dlg.setAttribute("closedby", "any");
  dlg.setAttribute("aria-labelledby", "jmJdJ");
  dlg.innerHTML = `<header class="jm-jd-kp"><span class="jm-jd-ubin" aria-hidden="true"></span><div class="jm-jd-tk"><p class="jm-jd-lb"></p><h2 class="jm-jd-jd" id="jmJdJ"></h2></div><button type="button" class="jm-jd-x" aria-label="${esc(t("jm.tutup"))}" title="${esc(t("jm.tutup"))}">${ikon("tutup", 20)}</button></header><div class="jm-jd-bd"></div>`;
  dlg.addEventListener("click", (e) => {
    if (e.target.closest(".jm-jd-x, a[href^='#']")) return dlg.close(); // tautan jangkar: tutup dulu, lalu peramban atau pemicu yang melanjutkan
    // peramban tanpa closedby: klik latar (di luar kotak dialog) menutup
    if ("closedBy" in HTMLDialogElement.prototype || e.target !== dlg) return;
    const k = dlg.getBoundingClientRect();
    if (e.clientX < k.left || e.clientX > k.right || e.clientY < k.top || e.clientY > k.bottom) dlg.close();
  });
  dlg.addEventListener("close", () => {
    if (dlg.open) return; // sudah dibuka lagi untuk pemicu lain sebelum peristiwa ini tiba
    pulang();
    pemicu?.setAttribute("aria-expanded", "false");
    pemicu?.focus({ preventScroll: true });
    pemicu = null;
  });
  document.body.append(dlg);
  return dlg;
}

const bersih = (el) => { const k = el.cloneNode(true); k.querySelectorAll(".jm-sumber, button, [hidden], svg, .jm-pil, .jm-bukti").forEach((x) => x.remove()); return k.textContent.replace(/\s+/g, " ").trim(); };
/* judul kartu terdekat: leluhur pertama yang memuat judul di luar pemicu */
function judulDekat(asal) {
  for (let p = asal.parentElement; p && p !== document.body; p = p.parentElement) {
    const h = [...p.querySelectorAll(".jm-ex-j, h1, h2, h3, h4, figcaption")].find((x) => !asal.contains(x) && !x.closest("details[data-jendela]") && x.closest("section, article, li, .jm-ex, .al-bar")?.contains(asal)); // hanya judul kartu yang memuat pemicu; selain itu judul halaman
    if (h && bersih(h)) return bersih(h);
  }
  return judulHalaman();
}
const judulHalaman = () => bersih(document.querySelector("h1") || document.createElement("i")) || document.title;

const domain = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
const URL_MENTAH = /https?:\/\/[^\s<>"']+/g;
/** URL mentah di teks menjadi tautan bernama domain; tautan yang teksnya URL ikut diringkas. Tidak ada teks lain yang dibuang. */
export function ringkasUrl(akar) {
  for (const a of akar.querySelectorAll("a[href]")) if (/^https?:\/\//.test(a.textContent.trim()) && domain(a.textContent.trim())) a.textContent = domain(a.textContent.trim());
  const jalan = document.createTreeWalker(akar, NodeFilter.SHOW_TEXT), teks = [];
  while (jalan.nextNode()) if (!jalan.currentNode.parentElement.closest("a") && /https?:\/\//.test(jalan.currentNode.data)) teks.push(jalan.currentNode);
  for (const n of teks) {
    const potong = [];
    let akhir = 0;
    for (const m of n.data.matchAll(URL_MENTAH)) {
      const url = m[0].replace(/[.,;:)\]]+$/, ""), nama = domain(url);
      if (!nama) continue;
      const a = Object.assign(document.createElement("a"), { href: url, target: "_blank", rel: "noopener noreferrer", textContent: nama });
      potong.push(n.data.slice(akhir, m.index), a);
      akhir = m.index + url.length;
    }
    if (potong.length) n.replaceWith(...potong, n.data.slice(akhir));
  }
}

/* salinan .jm-sumber-isi: catatan dulu, lalu rujukan satu butir per sumber */
function isiSumber(asal, labelJendela) {
  const k = document.createElement("div");
  k.className = "jm-jd-cat";
  for (const n of asal.childNodes) k.append(n.cloneNode(true));
  k.querySelectorAll("[id]").forEach((x) => x.removeAttribute("id"));
  const keluar = [];
  for (const d of k.querySelectorAll("[data-rj-daftar]")) {
    const label = d.dataset.rjDaftar || d.querySelector("[data-rj-label]")?.textContent.replace(/[:\s]+$/, "").trim(), ul = document.createElement("ul");
    ul.className = "jm-jd-rj";
    for (const b of d.querySelectorAll("[data-rj]")) {
      const li = document.createElement("li"), ket = [...b.querySelectorAll("[data-rj-ket]")];
      b.querySelectorAll("[data-rj-lewat]").forEach((x) => x.remove());
      const kecil = ket.map((x) => { x.remove(); return x.textContent.replace(/^[\s(,;]+|[\s);]+$/g, ""); }).filter(Boolean).join(", ");
      li.append(...b.childNodes);
      b.remove();
      if (kecil) li.append(Object.assign(document.createElement("small"), { textContent: kecil }));
      ul.append(li);
    }
    if (label) keluar.push(Object.assign(document.createElement("h3"), { className: "jm-jd-rjl", textContent: label }));
    keluar.push(ul);
    d.querySelector("[data-rj-label]")?.remove();
    if (!/[\p{L}\p{N}]/u.test(d.textContent)) d.remove(); // sisa tanda baca dibuang; teks lain di dalam pembungkus tetap jadi catatan
  }
  // label yang sama dengan kepala jendela dan tanda baca yang tersisa di awal tidak diulang
  const awal = k.firstChild;
  if (awal?.nodeType === 3) awal.data = (awal.data.trimStart().startsWith(labelJendela + ":") ? awal.data.trimStart().slice(labelJendela.length + 1) : awal.data).replace(/^[\s.,;:]+/, "");
  // catatan yang barisnya dipisah <br> di tingkat atas: satu butir per baris
  if ([...k.children].some((x) => x.tagName === "BR")) {
    const ul = Object.assign(document.createElement("ul"), { className: "jm-jd-rj" });
    let li = document.createElement("li");
    for (const n of [...k.childNodes]) { if (n.nodeName === "BR") { ul.append(li); li = document.createElement("li"); n.remove(); } else li.append(n); }
    ul.append(li);
    for (const x of [...ul.children]) if (!x.textContent.trim()) x.remove();
    k.append(ul);
  }
  ringkasUrl(k);
  for (const a of k.querySelectorAll("a[href^='http']")) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
  return [...(/[\p{L}\p{N}]/u.test(k.textContent) ? [k] : []), ...keluar];
}

/** Buka jendela untuk satu pemicu: <details data-jendela> atau tombol .jm-sumber-b. */
export async function bukaJendela(asal) {
  await gaya();
  const d = wadah(), sumber = !asal.matches("details"), tombol = sumber ? asal : asal.querySelector(":scope > summary");
  pulang();
  pemicu?.setAttribute("aria-expanded", "false");
  const judulSendiri = sumber ? null : asal.querySelector(":scope > .jm-jd-j");
  d.querySelector(".jm-jd-ubin").innerHTML = ikon(sumber ? "info" : "metode", 20);
  d.querySelector(".jm-jd-lb").textContent = sumber ? asal.getAttribute("aria-label") || t("jm.sumber") : bersih(tombol);
  d.querySelector(".jm-jd-jd").textContent = (!sumber && asal.dataset.jendela) || (judulSendiri ? bersih(judulSendiri) : asal.classList.contains("jm-jd-p") ? judulHalaman() : judulDekat(asal)); // .jm-jd-p = cara hitung satu halaman
  const bd = d.querySelector(".jm-jd-bd");
  if (sumber) bd.append(...isiSumber(asal.nextElementSibling, d.querySelector(".jm-jd-lb").textContent));
  else {
    rumah = asal;
    titipan = [...asal.childNodes].filter((n) => n !== tombol && n !== judulSendiri);
    bd.append(...titipan);
  }
  pemicu = tombol;
  pemicu?.setAttribute("aria-expanded", "true");
  if (!d.open) d.showModal();
  bd.scrollTop = 0;
}
