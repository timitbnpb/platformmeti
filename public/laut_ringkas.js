/* /energi-laut, bagian Ringkasan: kematangan apa adanya (potensi besar, belum ada yang beroperasi), penilaian kapan ombak masuk akal,
   hal penting dari naskah topik, dan pintu ke bagian lain. Tanpa data gabungan, hanya naskah topik yang tampil. */
import { D, t, ex, esc, ikon, L, nf, rent, ada, larik, hitung, pilStatusHtml, buktiPilHtml, rujukHtml, kosongHtml, angkaKepala } from "/laut_umum.js";

const kecilHtml = (h) => (h ? "<small>" + h + "</small>" : "");
const ubinHtml = (baris) => `<dl class="pnr-angka">${baris.map(([nilai, satuan, label, kecil]) => `<div><dd><b>${esc(nilai)}</b> ${esc(satuan)}</dd><dt>${esc(label)}</dt>${kecilHtml(kecil)}</div>`).join("")}</dl>`;
const statusHtml = (arr) => [...hitung(arr, (p) => p.status)].sort((a, b) => b[1] - a[1]).map(([k, n]) => `<span class="elt-hit">${pilStatusHtml(k)}<b>${esc(nf(n, 0))}</b></span>`).join("");
const PINTU = [["ombak", "kapal"], ["teknologi", "labu"], ["indonesia", "wilayah"], ["biaya", "tag"], ["unit", "kalkulator"], ["kebijakan", "regulasi"]];
const LUAR = [["/potensi", "elt.r.ke_potensi", "sasaran"], ["/penerapan?s=perikanan-kelautan", "elt.r.ke_penerapan", "colokan"], ["/kalkulator-dampak", "elt.r.ke_kalkulator", "berlian"], ["/peta", "elt.r.ke_peta", "peta"]];

export function mulai(el) {
  const { pot, id, jalan, praktis, lcoe } = angkaKepala(), dunia = larik("dunia"), tp = D.topik, bag = [];
  if (!D.l && !tp) { el.innerHTML = kosongHtml(); return; }
  const angka = [];
  if (pot) angka.push([nf(pot.nilai, pot.d), L(pot.satuan), t("elt.u.potensi"), buktiPilHtml(D.topik.sumber?.[pot.sumber]?.bukti)]);
  if (praktis) angka.push([nf(praktis.gw), "GW", t("elt.u.ombak"), `${buktiPilHtml(praktis.tingkat_bukti)} ${rujukHtml(praktis.sumber_ids)}`]);
  if (id.length) angka.push([nf(jalan, 0), t("elt.u.dari", { n: nf(id.length, 0) }), t("elt.u.jalan"), buktiPilHtml("hitungan")]);
  if (lcoe && ada(lcoe.lcoe_usd_kwh?.[0])) angka.push([rent(lcoe.lcoe_usd_kwh, 2), "USD/kWh", t("elt.u.lcoe"), `${buktiPilHtml(lcoe.tingkat_bukti)} ${rujukHtml(lcoe.sumber_ids)}`]);
  bag.push(ex({ id: "elt-r-matang", ikon: "analisis", topik: t("elt.r.ey.matang"), judulHtml: esc(D.l && id.length ? t("elt.r.j.matang", { n: nf(id.length, 0), j: nf(jalan, 0) }) : t("elt.r.j.matang_topik")), subHtml: esc(t("elt.r.s.matang")),
    isiHtml: `${ubinHtml(angka)}${D.l ? `<div class="elt-status"><p><b>${esc(t("elt.r.di_indonesia", { n: nf(id.length, 0) }))}</b> ${statusHtml(id)}</p><p><b>${esc(t("elt.r.di_dunia", { n: nf(dunia.length, 0) }))}</b> ${statusHtml(dunia)}</p></div><div class="rg3-info">${ikon("info", 18)}<p>${esc(t("elt.r.tanpa_statistik"))}</p></div>` : `<div class="rg3-info">${ikon("info", 18)}<p>${esc(t("elt.r.menyusul"))}</p></div>`}` }));
  if (L(D.l?.penilaian_jujur)) bag.push(ex({ id: "elt-r-jujur", ikon: "banding", topik: t("elt.r.ey.jujur"), judulHtml: esc(t("elt.r.j.jujur")), isiHtml: `<p class="elt-prosa">${esc(L(D.l.penilaian_jujur))}</p><p class="pnr-taut"><a class="jm-tbl jm-tbl-kecil" href="?tab=biaya" data-pindah="biaya">${ikon("tag", 16)}<span>${esc(t("elt.tab.biaya"))}</span></a><a class="jm-tbl jm-tbl-kecil" href="?tab=unit" data-pindah="unit">${ikon("kalkulator", 16)}<span>${esc(t("elt.tab.unit"))}</span></a></p>` }));
  if (tp?.penting?.length) bag.push(ex({ id: "elt-r-penting", ikon: "daftar2", topik: t("elt.r.ey.penting"), judulHtml: esc(L(tp.posisi) || t("elt.r.j.penting")), isiHtml: `<ul class="jm-md-daftar">${tp.penting.map((p) => `<li>${ikon("centang", 18)}<span>${esc(L(p))}</span></li>`).join("")}</ul><p class="pnr-taut elt-atas"><a class="jm-tbl jm-tbl-kecil" href="?tab=dasar" data-pindah="dasar">${ikon("buku", 16)}<span>${esc(t("elt.tab.dasar"))}</span></a></p>` }));
  bag.push(ex({ id: "elt-r-pintu", ikon: "kompas", topik: t("elt.r.ey.pintu"), judulHtml: esc(t("elt.r.j.pintu")), aksi: false,
    isiHtml: `<p class="pnr-taut">${PINTU.map(([k, ik]) => `<a class="jm-tbl jm-tbl-kecil" href="?tab=${esc(k)}" data-pindah="${esc(k)}">${ikon(ik, 16)}<span>${esc(t("elt.tab." + k))}</span></a>`).join("")}</p><p class="pnr-taut">${LUAR.map(([h, k, ik]) => `<a class="jm-tbl jm-tbl-kecil" href="${esc(h)}">${ikon(ik, 16)}<span>${esc(t(k))}</span></a>`).join("")}</p>` }));
  el.innerHTML = bag.join("");
}
