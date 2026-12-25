/* /jaringan, tab Keandalan: susut jaringan dan margin cadangan per sistem (keandalan.json, scripts/panen/keandalan_ruptl.mjs).
   SAIDI dan SAIFI hanya ada di /keandalan. INP: grafik lewat nanti(). */
import { D, ex, t, esc, ikon, num, chip, catatan, kosongTab } from "/jr_umum.js";
import { butuhPenyimpanan } from "/jaringan_hitung.js";
import { nanti } from "/inti/umum.js";
import { kolomSvg, legendaHtml, tabel, tipHtml } from "/info_hijau.js";

function susut() {
  const el = document.getElementById("jr-k-susut"), S = D.ke.susut_nasional;
  document.getElementById("jr-k-susutl").innerHTML = legendaHtml([{ kelas: "jr-s-p0", label: t("jr.k.transmisi") }, { kelas: "jr-s-p1", label: t("jr.k.distribusi") }]);
  el.innerHTML = kolomSvg({ el, satuan: "%", label: t("jr.k.susut"), seri: [{ k: "transmisi", kelas: "jr-s-p0" }, { k: "distribusi", kelas: "jr-s-p1" }],
    kategori: S.map((r) => ({ label: String(r.tahun), nilai: { transmisi: r.transmisi, distribusi: r.distribusi }, tip: String(r.tahun), th: tipHtml(String(r.tahun), [[t("jr.k.transmisi"), `${num(r.transmisi, 2)}%`], [t("jr.k.distribusi"), `${num(r.distribusi, 2)}%`], [t("jr.k.jumlah"), `${num(r.jumlah, 2)}%`]]) })) });
}
function tabelRm() {
  const S = butuhPenyimpanan(D.ke), amb = D.ke.ambang_penyimpanan.rm_persen_maks;
  tabel(document.getElementById("jr-k-tb"), { satuan: "jr.k.u", per: 8, urutAwal: 1, menurun: false, kolom: [
    { label: t("jr.s.sistem"), v: (s) => s.nama, f: (s) => `<b>${esc(s.nama)}</b>` },
    { label: t("jr.s.rm_min"), num: true, v: (s) => s.rmMin, f: (s) => `<b>${esc(num(s.rmMin, 1))}%</b>` },
    { label: t("jr.s.ebt"), num: true, v: (s) => s.ebt, f: (s) => esc(num(s.ebt, 1)) + "%" },
    { label: t("jr.status"), v: (s) => (s.rmMin <= amb ? 0 : 1), f: (s) => (s.rmMin <= amb ? chip("jr-k-warn", ikon("peringatan", 14), t("jr.k.tipis")) : chip("jr-k-ok", ikon("centang", 14), t("jr.k.aman"))) },
  ], baris: S });
}

export function mulai(el) {
  if (!D.ke?.susut_nasional?.length) { el.innerHTML = kosongTab("jr.kosong_data"); return; }
  const s = D.ke.susut_nasional.at(-1);
  el.innerHTML = [
    `<ul class="rg3-ubin"><li class="rg3-ub"><b>${esc(num(s.jumlah, 2))}%</b><small>${esc(t("jr.k.u_susut", { y: s.tahun }))}</small></li></ul>`,
    `<p class="jm-bantu ih-catatan">${esc(t("jr.k.pindah"))} <a class="rg3-tautan" href="/keandalan">${esc(t("jr.s.ke_keandalan"))}</a></p>`,
    ex({ id: "jr-k-susutx", ikon: "grafik", topik: t("jr.k.ey_susut"), judulHtml: esc(t("jr.k.j_susut", { v: num(s.jumlah, 2) })), subHtml: esc(t("jr.k.s_susut")), isiHtml: `<div id="jr-k-susutl"></div><div id="jr-k-susut" class="ih-bagan"></div>${catatan("jr.k.n_susut")}` }),
    ex({ id: "jr-k-rm", ikon: "peringatan", topik: t("jr.k.ey_rm"), judulHtml: esc(t("jr.k.j_rm")), subHtml: esc(t("jr.k.s_rm", { rm: D.ke.ambang_penyimpanan.rm_persen_maks })), isiHtml: `<div id="jr-k-tb"></div><p class="jm-bantu ih-catatan"><a class="rg3-tautan" href="/keandalan">${esc(t("jr.s.ke_keandalan"))}</a></p>` }),
  ].join("");
  nanti(susut); nanti(tabelRm);
}
