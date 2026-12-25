/* /jaringan, tab Keandalan: ringkasan susut dan margin cadangan per sistem untuk kebutuhan penyimpanan (keandalan.json, scripts/panen/keandalan_ruptl.mjs).
   Grafik susut, SAIDI, dan SAIFI hanya ada di /keandalan. INP: tabel lewat nanti(). */
import { D, ex, t, esc, ikon, num, chip, catatan, kosongTab } from "/jr_umum.js";
import { butuhPenyimpanan } from "/jaringan_hitung.js";
import { nanti } from "/inti/umum.js";
import { tabel } from "/info_hijau.js";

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
    ex({ id: "jr-k-rm", ikon: "peringatan", topik: t("jr.k.ey_rm"), judulHtml: esc(t("jr.k.j_rm")), subHtml: esc(t("jr.k.s_rm", { rm: D.ke.ambang_penyimpanan.rm_persen_maks })), isiHtml: `<div id="jr-k-tb"></div><p class="jm-bantu ih-catatan"><a class="rg3-tautan" href="/keandalan">${esc(t("jr.s.ke_keandalan"))}</a></p>` }),
  ].join("");
  nanti(tabelRm);
}
