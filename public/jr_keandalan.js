/* /jaringan, tab Keandalan: tiga angka nasional dan tautan. Grafik, susut per tahun, dan margin cadangan per sistem hanya di /keandalan. */
import { D, t, esc, num, kosongTab, sumberBerkas } from "/jr_umum.js";

export function mulai(el) {
  const a = D.ke?.tren_nasional?.at(-1), s = D.ke?.susut_nasional?.at(-1);
  if (!a || !s) { el.innerHTML = kosongTab("jr.kosong_data"); return; }
  const ub = [[t("jr.k.u_saidi", { y: a.tahun }), `${num(a.saidi_jam, 2)} ${t("jr.k.jam")}`], [t("jr.k.u_saifi", { y: a.tahun }), `${num(a.saifi_kali, 2)} ${t("jr.k.kali")}`], [t("jr.k.u_susut", { y: s.tahun }), `${num(s.jumlah, 2)}%`]];
  el.innerHTML = `<ul class="rg3-ubin">${ub.map(([l, v]) => `<li class="rg3-ub"><b>${esc(v)}</b><small>${esc(l)}</small></li>`).join("")}</ul><p class="jm-bantu ih-catatan"><a class="rg3-tautan" href="/keandalan">${esc(t("jr.s.ke_keandalan"))}</a></p>${sumberBerkas(D.ke)}`;
}
