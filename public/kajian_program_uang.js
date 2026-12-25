/* Kelayakan proyek dan SROI: dipakai tab Keuangan dan SROI di /kajian-program dan oleh /kalkulator-dampak.
   Rumus dari inti/laba_sosial.js (kelayakan, sroi); berkas ini hanya menampilkan. Uang dihitung dalam USD dan ditampilkan dalam USD atau rupiah (inti/kurs.js). */
import { t, angka } from "/i18n.js";
import { esc, ikon } from "/inti/umum.js";
import { exHtml } from "/inti/komponen.js";
import { hipPil } from "/inti/bukti.js";
import { KURS_USD_IDR, KURS_TANGGAL } from "/inti/kurs.js";
import { nilaiParam } from "/inti/kajian_rumus.js";
import { kelayakan, sroi } from "/inti/laba_sosial.js";
import { L, ada, nf, persen, uang, rujukHtml, buktiPilHtml, lukis } from "/kajian_program_alat.js";

/** Skala sumbu uang: pembagi dan nama satuan menurut nilai terbesar dan mata uang. */
export function skalaUang(maksUsd, mata) {
  const v = Math.abs(maksUsd) * (mata === "idr" ? KURS_USD_IDR : 1), s = [[1e12, "triliun"], [1e9, "miliar"], [1e6, "juta"], [1e3, "ribu"]].find(([n]) => v >= n) ?? [1, ""];
  return { ke: (usd) => (usd * (mata === "idr" ? KURS_USD_IDR : 1)) / s[0], satuan: `${mata === "idr" ? "Rp" : "USD"}${s[1] ? " " + t("kjp.skala." + s[1]) : ""}` };
}
const kpiHtml = (baris) => `<dl class="pnr-angka kjp-hasil">${baris.map(([k, v, ket]) => `<div><dd><b>${esc(v)}</b></dd><dt>${esc(t(k))}</dt>${ket ? `<small>${esc(ket)}</small>` : ""}</div>`).join("")}</dl>`;
export const kelayakanKpiHtml = (f, mata, satuanProd) => kpiHtml([["kjp.k.npv", uang(f.npv, mata), t("kjp.pada_wacc", { v: persen(f.wacc) })], ["kjp.k.irr", persen(f.irr)], ["kjp.k.irr_e", persen(f.irr_ekuitas)], ["kjp.k.dscr", ada(f.dscr_min) ? `${nf(f.dscr_min, 2)}x` : t("kjp.tanpa_utang")], ["kjp.k.balik", ada(f.balik) ? t("kjp.n_tahun", { n: nf(f.balik, 1) }) : t("kjp.tak_balik")], ["kjp.k.unit", ada(f.biaya_unit) ? `${uang(f.biaya_unit, mata)}${satuanProd ? ` ${t("kjp.per")} ${satuanProd}` : ""}` : t("kjp.belum")]]);
/** Jembatan dari investasi ke NPV: semua dalam nilai kini pada biaya modal rata-rata. */
export function grafikNpv(el, f, mata) {
  const dis = (g) => f.rinci.reduce((s, r, i) => s + g(r) / (1 + f.wacc) ** i, 0), pend = dis((r) => r.pendapatan), biaya = f.pv_biaya, pajak = pend - biaya - f.pv_modal - f.npv, sk = skalaUang(Math.max(pend, f.pv_modal), mata);
  return lukis(el, "jembatan", { baris: [{ label: t("kjp.jb.pendapatan"), v: sk.ke(pend), total: true }, { label: t("kjp.jb.biaya"), v: -sk.ke(biaya) }, { label: t("kjp.jb.pajak"), v: -sk.ke(pajak) }, { label: t("kjp.jb.modal"), v: -sk.ke(f.pv_modal) }, { label: t("kjp.k.npv"), v: sk.ke(f.npv), total: true }] }, { judul: t("kjp.j.npv"), satuan: sk.satuan, d: 2 });
}
export function grafikPos(el, pos, total, mata, judul) {
  const sk = skalaUang(total, mata), baris = pos.map((x) => ({ label: L(x.nama), v: sk.ke(x.porsi * total) })).sort((a, b) => b.v - a.v);
  return lukis(el, "batang", { baris, ringkas: { nilai: baris[0]?.v } }, { judul, satuan: sk.satuan, d: 2, ringkas: true });
}
export const arusTabelHtml = (f, mata) => { const sk = skalaUang(Math.max(...f.proyek.map(Math.abs)), mata), selHtml = (k, v) => `<td class="jm-num" data-label="${esc(t(k))}">${esc(nf(sk.ke(v), 2))}</td>`;
  return `<p class="jm-bantu">${esc(t("kjp.dalam", { satuan: sk.satuan }))}</p><div class="jm-gulir"><table class="jm-tabel kjp-tabel"><thead><tr>${["kjp.k.tahun", "kjp.jb.pendapatan", "kjp.jb.biaya", "kjp.jb.pajak", "kjp.k.utang", "kjp.k.arus", "kjp.k.arus_e"].map((k) => `<th scope="col">${esc(t(k))}</th>`).join("")}</tr></thead><tbody>${f.tahun.map((y, i) => `<tr><td class="jm-num" data-label="${esc(t("kjp.k.tahun"))}">${angka(y)}</td>${selHtml("kjp.jb.pendapatan", f.rinci[i].pendapatan)}${selHtml("kjp.jb.biaya", f.rinci[i].biaya)}${selHtml("kjp.jb.pajak", f.rinci[i].pajak)}${selHtml("kjp.k.utang", f.rinci[i].utang)}${selHtml("kjp.k.arus", f.proyek[i])}${selHtml("kjp.k.arus_e", f.ekuitas[i])}</tr>`).join("")}</tbody></table></div>`; };

export const sroiKpiHtml = (s, masukan, mata) => kpiHtml([["kjp.k.sroi", ada(s.rasio) ? nf(s.rasio, 2) : t("kjp.belum"), ada(s.rasio) ? t("kjp.rentang", { a: nf(s.rasio_bawah, 2), b: nf(s.rasio_atas, 2) }) : ""], ["kjp.k.nilai_bersih", uang(s.nilai, mata)], ["kjp.k.masukan", uang(masukan.investasi_usd, mata)], ["kjp.k.npv_sosial", uang(s.npv_sosial, mata)]]);
/** Jembatan dari nilai kotor ke nilai bersih: tiap pengurang terlihat. */
export function grafikSroi(el, s, mata) {
  const j = Object.fromEntries(s.jenjang.map((x) => [x.k, x.v])), sk = skalaUang(Math.max(...s.jenjang.map((x) => Math.abs(x.v)), 1), mata);
  return lukis(el, "jembatan", { baris: [{ label: t("kjp.sr.kotor"), v: sk.ke(j.kotor), total: true }, { label: t("kjp.sr.tanpa_program"), v: sk.ke(j.tanpa_program - j.kotor) }, { label: t("kjp.sr.tergeser"), v: sk.ke(j.tergeser - j.tanpa_program) }, { label: t("kjp.sr.kontribusi"), v: sk.ke(j.kontribusi - j.tergeser) }, { label: t("kjp.sr.susut"), v: sk.ke(j.susut - j.kontribusi) }, { label: t("kjp.sr.bersih"), v: sk.ke(s.nilai), total: true }] }, { judul: t("kjp.j.sroi_jb"), satuan: sk.satuan, d: 2 });
}
export const sroiTabelHtml = (s, mata, sumber) => `<div class="jm-gulir"><table class="jm-tabel kjp-tabel"><thead><tr>${["hasil", "jumlah", "proksi", "cara", "kurang", "nilai_kini", "bukti"].map((k) => `<th scope="col">${esc(t("kjp.k." + k))}</th>`).join("")}</tr></thead><tbody>${s.baris.map((h) => `<tr>
  <td data-label="${esc(t("kjp.k.hasil"))}"><b>${esc(L(h.hasil))}</b> ${rujukHtml(h.sumber, sumber)}<br><small>${esc(L(h.penerima))}</small></td><td data-label="${esc(t("kjp.k.jumlah"))}">${esc(nf(h.jumlah_tahun))} ${esc(L(h.satuan))}</td>
  <td data-label="${esc(t("kjp.k.proksi"))}">${esc(uang(h.nilai_satuan_usd, mata))}${ada(h.min_usd) && ada(h.maks_usd) ? `<br><small>${esc(t("kjp.rentang", { a: uang(h.min_usd, mata), b: uang(h.maks_usd, mata) }))}</small>` : ""}${L(h.dasar) ? `<br><small>${esc(L(h.dasar))}</small>` : ""}</td>
  <td data-label="${esc(t("kjp.k.cara"))}">${esc(h.cara_nilai ? t("kjp.cara." + h.cara_nilai) : "-")}</td><td data-label="${esc(t("kjp.k.kurang"))}"><small>${esc(t("kjp.kurang_rinci", { a: persen(h.tanpa_program, 0), b: persen(h.tergeser, 0), c: persen(h.kontribusi, 0), d: persen(h.susut, 0) }))}</small></td>
  <td class="jm-num" data-label="${esc(t("kjp.k.nilai_kini"))}">${esc(uang(h.pv, mata))}</td><td data-label="${esc(t("kjp.k.bukti"))}">${h.bukti ? buktiPilHtml(h.bukti) : "-"}</td></tr>`).join("")}</tbody></table></div>`;

/* ---------- tab Keuangan dan SROI di /kajian-program ---------- */
export async function pasang(el, { kode, D, mata }) {
  const K = D.keuangan, p = nilaiParam(K.param), f = kelayakan(p), s = sroi(D.sroi), satuan = L(K.satuan_produksi), opex = p.opex_usd_tahun + p.bahan_baku_usd_tahun;
  const layak = f.npv >= 0; const tak = D.sroi.tidak_dinilai || [];
  el.innerHTML = exHtml({ id: "kjp-layak", ikon: "koper", topik: t("kjp.ey.layak"), judulHtml: `${esc(t(layak ? "kjp.j.layak" : "kjp.j.rugi", { npv: uang(f.npv, mata), irr: persen(f.irr) }))} ${hipPil()}`, subHtml: esc(L(K.unit)),
    aksiHtml: `<a class="jm-tbl jm-tbl-kecil" href="/kalkulator-dampak?contoh=${encodeURIComponent(kode)}">${ikon("berlian", 16)}<span>${esc(t("kjp.ke_kalkulator"))}</span></a>`,
    isiHtml: `${kelayakanKpiHtml(f, mata, satuan)}<div id="kjuNpv"></div><div class="kjp-dua"><div><h3>${esc(t("kjp.j.capex", { v: uang(p.capex_usd, mata) }))}</h3><div id="kjuCapex"></div></div><div><h3>${esc(t("kjp.j.opex", { v: uang(opex, mata) }))}</h3><div id="kjuOpex"></div></div></div>
      ${L(K.catatan) ? `<p class="kjp-catatan"><span>${esc(L(K.catatan))}</span></p>` : ""}<details class="an-cara"><summary>${ikon("tabel", 16)}${esc(t("kjp.arus_kas", { n: angka(f.tahun.length) }))}</summary>${arusTabelHtml(f, mata)}</details>`,
    kakiHtml: mata === "idr" ? `<small class="jm-bantu">${esc(t("kjp.kurs", { kurs: angka(KURS_USD_IDR), tgl: KURS_TANGGAL }))}</small>` : "" })
    + exHtml({ id: "kjp-sroi", ikon: "berlian", topik: t("kjp.ey.sroi"), judulHtml: `${esc(t(s.rasio < 1 ? "kjp.j.sroi_kurang" : "kjp.j.sroi", { r: nf(s.rasio, 2), a: nf(s.rasio_bawah, 2), b: nf(s.rasio_atas, 2) }))} ${hipPil()}`, subHtml: esc(t("kjp.s.sroi", { tahun: angka(D.sroi.tahun_analisis), d: persen(D.sroi.diskonto_sosial) })),
      isiHtml: `${sroiKpiHtml(s, D.sroi, mata)}${L(D.sroi.catatan) ? `<p class="kjp-catatan"><span>${esc(L(D.sroi.catatan))}</span></p>` : ""}<div class="${s.rasio < 1 && tak.length ? "kjp-dua" : ""}"><div id="kjuSroi"></div>${s.rasio < 1 && tak.length ? `<div><h3>${esc(t("kjp.tidak_dinilai", { n: angka(tak.length) }))}</h3><ul class="kjp-daftar">${tak.map((x) => `<li>${esc(L(x))}</li>`).join("")}</ul></div>` : ""}</div><h3>${esc(t("kjp.j.sroi_tabel", { n: angka(s.baris.length) }))}</h3>${sroiTabelHtml(s, mata, D.sumber)}
        ${s.rasio >= 1 && tak.length ? `<details class="an-cara"><summary>${ikon("info", 16)}${esc(t("kjp.tidak_dinilai", { n: angka(tak.length) }))}</summary><ul class="kjp-daftar">${tak.map((x) => `<li>${esc(L(x))}</li>`).join("")}</ul></details>` : ""}`,
      kakiHtml: `<a class="an-taut" href="/kalkulator-dampak#cara">${ikon("metode", 14)}${esc(t("kjp.cara_sroi"))}</a>` });
  await Promise.all([grafikNpv(el.querySelector("#kjuNpv"), f, mata), grafikPos(el.querySelector("#kjuCapex"), K.pos_capex, p.capex_usd, mata, t("kjp.k.capex")), grafikPos(el.querySelector("#kjuOpex"), K.pos_opex, opex, mata, t("kjp.k.opex")), grafikSroi(el.querySelector("#kjuSroi"), s, mata)]);
}
