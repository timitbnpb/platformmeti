/* Satu tombol menu aksi per kartu (popover). Dipakai: aksiHtml({ csv, png, pdf, bagi }) di dalam aksiHtml milik exHtml(); seksi = .jm-ex terdekat (id = jangkar tautan).
   Isi menu dan kerjanya di inti/aksi_menu.js (dimuat saat menu pertama dibuka). Tabel .jm-tabel tanpa menu mendapat tombol yang sama otomatis.
   PNG: salinan seksi dibungkus SVG foreignObject lalu digambar ke kanvas (dari insight_bagi.js). PDF: window.print() dengan seluruh sisa halaman disembunyikan. */
import { t, tanggal } from "/i18n.js";
import { esc, ikon } from "/inti/umum.js";
import { sitasiTeks } from "/inti/bagi.js";

/* ?tv= (tautan berisi saringan) dibaca saat modul dimuat, sebelum halaman menulis ulang alamatnya */
export const TV = typeof location === "undefined" ? null : new URLSearchParams(location.search).get("tv");
let nMenu = 0;
export const diurut = new Set(); // nomor tabel yang diurutkan pengguna; urutan bawaan tidak ikut tautan
export const aksiHtml = ({ csv = false, png = true, pdf = true, bagi = true, sajian = true, kutip = true, kelas = "" } = {}) => {
  const id = "jm-menu-" + ++nMenu, opsi = Object.entries({ csv, png, pdf, bagi, sajian, kutip }).filter((x) => x[1]).map((x) => x[0]).join(" ");
  return `<span class="jm-aksi${kelas ? " " + esc(kelas) : ""}"><button type="button" class="jm-aksi-b" popovertarget="${esc(id)}" aria-haspopup="dialog" aria-label="${esc(t("aksi.grup"))}" title="${esc(t("aksi.grup"))}">${ikon("unduh", 24)}</button><div class="jm-menu" id="${esc(id)}" popover role="dialog" aria-label="${esc(t("aksi.grup"))}" data-opsi="${esc(opsi)}"></div></span>`;
};
export const kartuDari = (el) => el.closest(".jm-ex") || el.closest(".jm-kartu") || el.closest(".jm-gulir")?.parentElement || null;

/** Judul satu kalimat: kunci kamus memakai {hl} untuk angka/nama kunci, dibungkus <span class="jm-hl">. */
export const hlHtml = (kunci, hl, param = {}) => esc(t(kunci, { ...param, hl: "\u0001" })).replace("\u0001", `<span class="jm-hl">${esc(hl)}</span>`);

/* id dari urutan kartu di halaman (bukan urutan klik), supaya tautan bagikan menunjuk kartu yang sama saat dibuka lagi */
export const idSeksi = (ex) => ex.id || (ex.id = "ex-" + ([...document.querySelectorAll(".jm-ex, .jm-kartu")].indexOf(ex) + 1));
export const judul = (ex) => ex.querySelector(".jm-ex-j")?.textContent.trim() ?? document.title;
const tautan = (ex) => `${location.origin}${location.pathname}#${idSeksi(ex)}`;
const hariIni = () => { const d = new Date(); return tanggal([d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-")); }; // waktu lokal, bukan UTC
/* Sumber seksi: milik kartu (bukan rujukan per baris tabel); bila kartu tak punya, sumber kepala halaman yang hanya satu. */
/* <br> di catatan sumber jadi koma supaya teks tidak menempel. */
const teksCatatan = (el) => { const k = el.cloneNode(true); k.querySelectorAll?.("br").forEach((b) => b.replaceWith(", ")); return k.textContent.replace(/\s+/g, " ").replace(/(\S)(Sumber:)/g, "$1 | $2").trim(); };
export const sumberTeks = (ex) => {
  const milik = (akar, pilih) => [...akar.querySelectorAll(pilih)].filter((x) => !x.closest("table, ol, ul, .jm-menu"));
  let el = milik(ex, ".jm-sumber-isi");
  if (!el.length) { const hal = milik(document, ".jm-ex-hd .jm-sumber-isi, .jm-kh .jm-sumber-isi"); if (new Set(hal.map((x) => x.textContent)).size === 1) el = [hal[0]]; }
  return [...new Set(el.map(teksCatatan))].filter(Boolean).join(" | ");
};

/* Tanggal data seksi: data-per di .jm-ex (diisi pemanggil) atau <time datetime> di catatan sumber; kosong bila tak ada (tidak dikarang). */
export const perData = (ex) => { const v = ex.dataset.per || ex.querySelector(".jm-sumber-isi time[datetime], .jm-ex-ft time[datetime]")?.getAttribute("datetime") || ""; const tg = v ? tanggal(String(v).slice(0, 10)) : ""; return tg === "-" ? v : tg; };
/** Sitasi satu seksi (butir 56): judul, sumber, tanggal data, tautan permanen ber-hash, tanggal akses. */
export const sitasi = (ex) => sitasiTeks({ judul: judul(ex), sumber: sumberTeks(ex), per: perData(ex), merek: t("jm.merek"), url: tautan(ex), diakses: hariIni() }, { sumber: t("aksi.kutip.sumber"), per: t("aksi.kutip.per"), diakses: t("aksi.kutip.akses") });

export function kabar(teks) {
  let el = document.getElementById("jm-aksi-kabar");
  if (!el) { el = document.createElement("p"); el.id = "jm-aksi-kabar"; el.className = "jm-aksi-kabar"; el.setAttribute("role", "status"); document.body.append(el); }
  el.textContent = teks; el.classList.add("tampil");
  clearTimeout(kabar.w); kabar.w = setTimeout(() => el.classList.remove("tampil"), 2600);
}
export const unduhBlob = (blob, nama) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = nama; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
};

/* Halaman entitas yang punya kartu sematan publik (cermin RE di src/sematan.js): jenis + id dari jalur, atau null. */
const JALUR_SEMATAN = [[/^\/o\/([^/]+)$/, "organisasi"], [/^\/p\/([^/]+)$/, "proyek"], [/^\/(?:wilayah|meti-wilayah)\/(\d{2})$/, "provinsi"], [/^\/teknologi\/([^/]+)$/, "topik"], [/^\/program\/([^/]+)$/, "program"]];
export const jenisSematan = () => { for (const [re, j] of JALUR_SEMATAN) { const m = location.pathname.match(re); if (m) return { jenis: j, id: m[1] }; } return null; };

/* ---- PNG ---- */
export async function dataUrl(jalur) {
  const b = await (await fetch(jalur, { credentials: "same-origin" })).blob();
  return new Promise((ok, gagal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = gagal; r.readAsDataURL(b); });
}
function cssTeks() {
  let s = "";
  for (const sh of document.styleSheets) { try { for (const r of sh.cssRules) s += r.cssText + "\n"; } catch (e) { /* lembar luar */ } }
  // gambar diam dipotret di detik nol: animasi masuk (gk-pudar, dll.) membuat grafik dan peta kosong
  return s.replace(/:root/g, ".jm-snap").replace(/]]>/g, "") + ".jm-snap *{animation:none!important;transition:none!important}";
}
/** Gambar seksi: { blob, canvas, w, h }. isi: tanpa kepala/kaki seksi (judul dipasang pemanggil). tema "light" memaksa terang (PPT). */
export async function renderPng(ex, { isi = false, lebar = 1080, tema = "", maksTinggi = 0 } = {}) {
  tema ||= document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  const logo = await dataUrl("/img/logo-meti-tanda.png");
  const w = document.createElement("div");
  w.className = "jm-snap"; w.dataset.theme = tema; w.style.width = lebar + "px";
  const k = ex.cloneNode(true);
  k.querySelectorAll(".jm-ex-aksi, .jm-aksi, .jm-sumber, details, script").forEach((x) => x.remove());
  if (isi) k.querySelectorAll(".jm-ex-hd, .jm-ex-ft").forEach((x) => x.remove());
  k.removeAttribute("id");
  // kanvas tidak ikut cloneNode: tukar dengan gambar; gambar sesitus disematkan sebagai data URI (gambar luar tak dimuat dalam foreignObject)
  const kv = ex.querySelectorAll("canvas");
  k.querySelectorAll("canvas").forEach((c, i) => { try { const im = new Image(); im.src = kv[i].toDataURL(); im.width = kv[i].clientWidth; im.height = kv[i].clientHeight; c.replaceWith(im); } catch (e) { /* kanvas tercemar */ } });
  await Promise.all([...k.querySelectorAll("img")].map(async (im) => {
    try { im.removeAttribute("srcset"); if (!im.src.startsWith("data:") && new URL(im.src, location.href).origin === location.origin) im.src = await dataUrl(im.getAttribute("src")); } catch (e) { im.remove(); }
  }));
  const kaki = document.createElement("div");
  kaki.className = "jm-snap-kaki";
  kaki.innerHTML = `<img src="${logo}" width="40" height="40" alt=""><p><b>${esc(t("jm.merek"))}</b> ${esc(location.host + location.pathname)}<br>${esc(sumberTeks(ex))} ${esc(t("aksi.diunduh", { tanggal: hariIni() }))}</p>`;
  w.append(k);
  if (!isi) w.append(kaki);
  document.body.append(w);
  let h = Math.ceil(w.getBoundingClientRect().height) + 4;
  if (maksTinggi && h > maksTinggi) { h = maksTinggi; w.style.height = h + "px"; w.style.overflow = "hidden"; } // slide: tabel panjang dipotong, bukan dikecilkan
  const xml = new XMLSerializer().serializeToString(w);
  w.remove();
  const css = `<style><![CDATA[${cssTeks()}]]></style>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${lebar}" height="${h}"><foreignObject width="100%" height="100%">${xml.replace(/^(<div[^>]*>)/, `$1${css}`)}</foreignObject></svg>`;
  const img = new Image();
  await new Promise((ok, gagal) => { img.onload = ok; img.onerror = gagal; img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); });
  const canvas = document.createElement("canvas");
  canvas.width = lebar * 2; canvas.height = h * 2;
  const g = canvas.getContext("2d"); g.scale(2, 2); g.drawImage(img, 0, 0);
  const blob = await new Promise((ok) => canvas.toBlob(ok, "image/png"));
  if (!blob) throw new Error("png");
  return { blob, canvas, svg, w: lebar, h };
}
export const unduhPng = async (ex) => unduhBlob((await renderPng(ex)).blob, `meti-${idSeksi(ex)}.png`);

/* ---- data (CSV/XLSX): nilai mentah, semua baris, sumber dan tanggal data; kerjanya di aksi_menu.js ---- */
const menuAksi = () => import("/inti/aksi_menu.js");
export const unduhCsv = (ex) => menuAksi().then((m) => m.unduhData(ex, "csv")).catch(() => kabar(t("aksi.csv.kosong")));

/* ---- PDF: sisa halaman disembunyikan lewat kelas (CSS @media print di jm.css), tema dipaksa terang selama cetak ---- */
export function cetak(ex) {
  const sembunyi = [];
  for (let n = ex; n && n !== document.body; n = n.parentElement) for (const s of n.parentElement.children) if (s !== n && !s.matches("script,style,link")) { s.classList.add("jm-cetak-sembunyi"); sembunyi.push(s); }
  const kop = document.createElement("div"), kaki = document.createElement("div");
  kop.className = "jm-cetak-kop"; kaki.className = "jm-cetak-kaki";
  kop.innerHTML = `<img src="/img/logo-meti-tanda.png" width="36" height="36" alt=""><b>${esc(t("jm.merek"))}</b>`;
  kaki.textContent = `${location.host}${location.pathname}#${idSeksi(ex)} | ${sumberTeks(ex)} ${t("aksi.diunduh", { tanggal: hariIni() })}`.trim();
  ex.prepend(kop); ex.append(kaki); ex.classList.add("jm-cetak-aktif");
  const tema = document.documentElement.dataset.theme;
  document.documentElement.dataset.theme = "light";
  const beres = () => {
    removeEventListener("afterprint", beres);
    sembunyi.forEach((s) => s.classList.remove("jm-cetak-sembunyi")); kop.remove(); kaki.remove(); ex.classList.remove("jm-cetak-aktif");
    tema === undefined ? delete document.documentElement.dataset.theme : (document.documentElement.dataset.theme = tema);
  };
  addEventListener("afterprint", beres);
  requestAnimationFrame(() => requestAnimationFrame(() => window.print()));
}

/* Tombol menu untuk kartu bertabel yang belum punya: di kepala seksi, atau di atas tabel bila kartunya bukan seksi. */
function pasangAlatTabel() {
  for (const tb of document.querySelectorAll("table.jm-tabel")) {
    const ex = kartuDari(tb) || tb.parentElement;
    if (tb.closest(".jm-menu") || ex.querySelector(".jm-aksi, [data-dpx]")) continue;
    const opsi = { csv: true, png: ex.matches(".jm-ex"), pdf: ex.matches(".jm-ex"), sajian: false, kutip: ex.matches(".jm-ex"), kelas: "jm-aksi-auto" };
    const hd = ex.querySelector(":scope > .jm-ex-hd");
    if (hd) {
      const w = hd.querySelector(".jm-ex-aksi") || hd.appendChild(Object.assign(document.createElement("div"), { className: "jm-ex-aksi" }));
      w.insertAdjacentHTML("afterbegin", aksiHtml(opsi));
    } else (tb.closest(".jm-gulir") || tb).insertAdjacentHTML("beforebegin", `<div class="jm-tabel-alat">${aksiHtml(opsi)}</div>`);
  }
}

if (typeof document !== "undefined" && !window.__jmAksi) {
  window.__jmAksi = true;
  document.addEventListener("click", (e) => {
    const tb = e.target.closest("th button")?.closest("table.jm-tabel");
    if (tb) diurut.add([...document.querySelectorAll("table.jm-tabel")].indexOf(tb));
  }, true);
  /* isi dibangun tiap dibuka supaya ikut keadaan tabel terkini */
  document.addEventListener("beforetoggle", (e) => {
    const m = e.target;
    if (e.newState !== "open" || !m.classList?.contains("jm-menu")) return;
    const b = document.querySelector(`[popovertarget="${m.id}"]`);
    menuAksi().then((x) => {
      x.isiMenu(m);
      const r = b.getBoundingClientRect();
      if (innerWidth >= 640) {
        m.style.top = Math.max(8, Math.min(r.bottom + 6, innerHeight - m.offsetHeight - 8)) + "px";
        m.style.left = Math.max(8, Math.min(innerWidth - m.offsetWidth - 8, r.right - m.offsetWidth)) + "px";
      }
      m.querySelector("button, summary")?.focus();
    }).catch(() => kabar(t("aksi.gagal")));
  }, true);
  document.addEventListener("click", async (e) => {
    const m = e.target.closest(".jm-menu");
    if (!m) return;
    const x = await menuAksi(), a = e.target.closest("[data-jm-aksi]"), tp = e.target.closest("[data-jm-tp]"), hapus = e.target.closest("[data-jm-tpx]");
    if (tp) return x.pakaiTampilan(m, tp.dataset.jmTp);
    if (hapus) return x.pakaiTampilan(m, hapus.dataset.jmTpx, true);
    if (!a) return;
    m.hidePopover();
    x.jalankan(a.dataset.jmAksi, kartuDari(m));
  });
  document.addEventListener("change", (e) => { if (e.target.dataset?.jmKol) menuAksi().then((x) => x.ubahKolom(e.target.closest(".jm-menu"), e.target)); });
  document.addEventListener("submit", (e) => {
    if (!e.target.classList.contains("jm-menu-form")) return;
    e.preventDefault();
    menuAksi().then((x) => x.simpanTampilan(e.target.closest(".jm-menu"), e.target.elements.n.value.trim()));
  });
  document.addEventListener("keydown", (e) => {
    const m = e.target.closest?.(".jm-menu");
    if (!m || !["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key) || (e.target.matches("input:not([type=checkbox])") && e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
    const d = [...m.querySelectorAll("button, summary, input")].filter((x) => x.offsetParent !== null && !x.closest("details:not([open]) > :not(summary)")), i = d.indexOf(e.target);
    e.preventDefault();
    d[e.key === "Home" ? 0 : e.key === "End" ? d.length - 1 : (i + (e.key === "ArrowDown" ? 1 : -1) + d.length) % d.length]?.focus();
  });
  /* cetak halaman: isi kartu yang dimuat malas ikut dirender, tema terang */
  let tema;
  addEventListener("beforeprint", () => {
    document.querySelectorAll("[data-belum]").forEach((x) => x._isi?.());
    tema = document.documentElement.dataset.theme;
    document.documentElement.dataset.theme = "light";
  });
  addEventListener("afterprint", () => { tema === undefined ? delete document.documentElement.dataset.theme : (document.documentElement.dataset.theme = tema); });
  let w;
  const segar = () => {
    pasangAlatTabel();
    let perlu = !!TV;
    try { perlu ||= !!localStorage.getItem("jm-kol"); } catch { /* penyimpanan diblokir */ }
    if (perlu) menuAksi().then((x) => x.pulihkan());
  };
  new MutationObserver(() => { clearTimeout(w); w = setTimeout(segar, 150); }).observe(document.documentElement, { childList: true, subtree: true });
}

/* Kepala halaman: tombol Presentasikan + Unduh PPT untuk SEMUA exhibit halaman (dipasang sekali setelah exhibit muncul). */
// Halaman kerja, formulir, dan halaman pribadi bukan bahan paparan: tanpa tombol presentasi.
const TANPA_SAJIAN = new Set(["pemungutan-suara", "saran", "ruang-kerja", "kotak-masuk", "setor-dokumen", "kelola-halaman", "pokja", "direktori-anggota", "buat-event", "admin", "saya", "kta", "profil-saya"]);
if (typeof document !== "undefined" && !window.__jmPresKh && !TANPA_SAJIAN.has(document.body?.dataset.halaman)) {
  window.__jmPresKh = true;
  let n = 0;
  const pasang = () => {
    const kh = document.querySelector(".jm-kh-teks") || document.querySelector(".jm-kh");
    if (!kh || !document.querySelector(".jm-ex .jm-aksi")) return ++n < 40 && setTimeout(pasang, 500);
    if (kh.querySelector(".jm-pres-kh")) return;
    const d = document.createElement("div");
    d.className = "jm-pres-kh";
    d.innerHTML = `<button type="button" class="jm-pres-tb" data-jm-pres="sajian">${ikon("presentasi", 18)}<span>${esc(t("pres.mulai"))}</span></button><button type="button" class="jm-pres-tb" data-jm-pres="ppt">${ikon("unduh", 18)}<span>${esc(t("pres.ppt"))}</span></button>`;
    kh.append(d);
  };
  addEventListener("load", pasang);
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-jm-pres]");
    if (!b) return;
    import("/inti/aksi_presentasi.js").then((p) => (b.dataset.jmPres === "ppt" ? p.unduhPpt(p.semua()) : p.presentasi(0))).catch(() => kabar(t("aksi.gagal")));
  });
}
