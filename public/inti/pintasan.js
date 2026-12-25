/* Lompat cepat papan ketik (B42): "g" lalu satu huruf membuka halaman, "?" membuka daftar bantuan. Tidak aktif saat mengetik di isian
   atau saat dialog terbuka. Bisa dimatikan di dialog bantuan (tersimpan per perangkat); dialog tetap bisa dibuka dari palet pencarian. */
import { t } from "/i18n.js";
import { esc, ikon } from "/inti/umum.js";

export const TUJUAN = [["b", "/", "ps.h.beranda"], ["c", "/cari", "cari.judul"], ["t", "/tanya", "ps.h.tanya"], ["p", "/proyek", "nav.proyek"], ["w", "/wilayah", "nav.wilayah"],
  ["r", "/regulasi", "nav.regulasi"], ["d", "/direktori", "nav.direktori"], ["n", "/berita", "nav.berita"], ["k", "/kalender", "nav.kalender"], ["i", "/insight", "nav.insight_ringkasan"],
  ["a", "/alat", "ps.h.alat"], ["u", "/pustaka", "nav.pustaka"]];
const KUNCI = "jm.pintasan";
export const aktif = () => { try { return localStorage.getItem(KUNCI) !== "0"; } catch { return true; } };
export const sedangKetik = (el) => !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

let dlg = null;
export function bukaBantuan() {
  if (!dlg) { dlg = document.createElement("dialog"); dlg.className = "jm-pintasan"; dlg.setAttribute("closedby", "any"); document.body.append(dlg);
    dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest("[data-tutup]")) dlg.close(); });
    dlg.addEventListener("change", (e) => { try { e.target.checked ? localStorage.removeItem(KUNCI) : localStorage.setItem(KUNCI, "0"); } catch { /* abaikan */ } }); }
  const barisHtml = (k, l) => `<div><dt>${k.map((x) => `<kbd>${esc(x)}</kbd>`).join("")}</dt><dd>${esc(t(l))}</dd></div>`;
  dlg.setAttribute("aria-label", t("cari.pintasan.judul"));
  dlg.innerHTML = `<div class="jm-pintasan-atas"><h2>${esc(t("cari.pintasan.judul"))}</h2><button type="button" class="iconbtn" data-tutup aria-label="${esc(t("jm.tutup"))}" title="${esc(t("jm.tutup"))}">${ikon("tutup", 20)}</button></div>
    <dl>${barisHtml(["Ctrl", "K"], "cari.judul")}${barisHtml(["/"], "cari.judul")}${barisHtml(["?"], "cari.pintasan.judul")}${TUJUAN.map(([h, , l]) => barisHtml(["g", h], l)).join("")}</dl>
    <label class="jm-pintasan-saklar"><input type="checkbox"${aktif() ? " checked" : ""}><span>${esc(t("cari.pintasan.aktif"))}</span></label>`;
  if (!dlg.open) dlg.showModal();
}

let awalan = 0;
document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing || e.defaultPrevented || sedangKetik(e.target) || document.querySelector("dialog[open]") || !aktif()) return;
  if (e.key === "?") { e.preventDefault(); bukaBantuan(); return; }
  if (awalan && Date.now() - awalan < 1500) {
    const x = TUJUAN.find(([h]) => h === e.key.toLowerCase()); awalan = 0;
    if (x) { e.preventDefault(); location.href = x[1]; }
    return;
  }
  awalan = e.key === "g" ? Date.now() : 0;
});
