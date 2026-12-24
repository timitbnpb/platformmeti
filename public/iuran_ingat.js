/* Spanduk pengingat iuran: tampil bila KTA sendiri habis dalam 60 hari atau sudah lewat. */
import { t, tanggal } from "/i18n.js";
import { api, esc, ikon } from "/inti/umum.js";

export async function pasangIngatIuran(el) {
  const d = (await api("/api/iuran-ingat/saya").catch(() => null))?.ingat;
  el.innerHTML = d ? `<div class="pn-spanduk" data-tingkat="${d.tahap === "lewat" || d.tahap === "h7" ? "mendesak" : "penting"}" role="status">${ikon("kalender", 20)}<div><p><b>${esc(t(d.hari < 0 ? "ii.lewat" : "ii.akan", { n: Math.abs(d.hari) }))}</b></p><p>${esc(t("ii.sampai", { tanggal: tanggal(d.berlaku_sampai), nomor: d.nomor_kta }))}</p></div><a class="jm-tbl" href="/kta">${esc(t("ii.perpanjang"))}</a></div>` : "";
}
