/* /admin tab Lapis akses: tiap halaman dan jenis data, siapa yang boleh melihat sekarang, dan mana yang diusulkan dibuka untuk umum. */
import { t } from "/i18n.js";
import { esc, ikon } from "/inti/umum.js";
import { kodeHal } from "/inti/peta_situs.js";
import { DATA, halaman, LAPIS } from "/inti/lapis.js";
import { kepalaTab } from "/admin_umum.js";
import { pasangTabel } from "/admin_tabel.js";

const PIL = { publik: "ok", akun: "", anggota: "", pengelola: "warn", admin: "bad", pemilik: "bad", rahasia: "bad" };
const pilHtml = (k) => `<span class="jm-pil${PIL[k] ? " jm-pil-" + esc(PIL[k]) : ""}">${esc(t("lap.l." + k))}</span>`;

export function panelLapis(panel) {
  const H = halaman();
  panel.innerHTML = `${kepalaTab("perisai", "lap.ey", "lap.j", "lap.d")}
    <dl class="tr-kisi">${LAPIS.map((k) => `<div class="tr-kotak"><dt>${ikon(k === "publik" ? "globe" : "kunci", 18)}<span>${esc(t("lap.l." + k))}</span></dt><dd>${H.filter((x) => x.lapis === k).length}</dd><small>${esc(t("lap.k." + k))}</small></div>`).join("")}</dl>
    <section class="tr-blok"><h3>${esc(t("lap.hal"))}</h3><p class="jm-bantu">${esc(t("lap.usul_d"))}</p><div id="lapHal"></div></section>
    <section class="tr-blok"><h3>${esc(t("lap.data"))}</h3><div id="lapData"></div></section>`;
  pasangTabel(panel.querySelector("#lapHal"), { kolom: [
    { k: "nama", judul: t("lap.c.hal"), nilai: (r) => t("ps.h." + kodeHal(r.jalur)), tampil: (r) => `<a href="${esc(r.jalur)}">${esc(t("ps.h." + kodeHal(r.jalur)))}</a>` },
    { k: "lapis", judul: t("lap.c.kini"), nilai: (r) => LAPIS.indexOf(r.lapis), tampil: (r) => pilHtml(r.lapis) },
    { k: "usulan", judul: t("lap.c.usul"), nilai: (r) => (r.usulan === r.lapis ? 1 : 0), tampil: (r) => (r.usulan === r.lapis ? esc(t("lap.tetap")) : pilHtml(r.usulan)) },
  ], baris: H });
  pasangTabel(panel.querySelector("#lapData"), { kolom: [
    { k: "nama", judul: t("lap.c.data"), nilai: (r) => t("lap.d." + r.k), tampil: (r) => esc(t("lap.d." + r.k)) },
    { k: "lapis", judul: t("lap.c.kini"), nilai: (r) => r.lapis, tampil: (r) => pilHtml(r.lapis) },
    { k: "pribadi", judul: t("lap.c.pribadi"), nilai: (r) => r.pribadi || 0, tampil: (r) => esc(t(r.pribadi ? "lap.ya" : "lap.tidak")) },
  ], baris: DATA });
}
