/* /energi-laut: energi ombak dan laut. Ombak pokoknya; arus, pasang surut, dan panas laut menyertai. Kerangka halamanModul: enam tab, tiap bagian dilipat
   dan dimuat saat dibuka (laut_<nama>.js). Bila data gabungan belum terbit, kepala dan bagian Dasar tetap tampil dari naskah topik; bagian lain menulis belum tersedia.
   INP: tab berganti seketika (aria-selected + panel), isi berat lewat nanti() di kerangka. */
import { halamanModul } from "/inti/modul.js";
import { D, muat, t, L, nf, rent, buktiPilHtml, ada, angkaKepala } from "/laut_umum.js";

const B = (k, ikon, g, mod) => ({ k, ikon, g, mod: mod || "/laut_" + g + ".js" });
const TAB = [
  B("ringkasan", "analisis", "ringkas"), B("dasar", "buku", "ringkas", "/tek_dasar.js?k=energi-laut"),
  B("ombak", "kapal", "sumber"), B("lain", "air-energi", "sumber"),
  B("teknologi", "labu", "teknologi"), B("pemasok", "pabrik", "teknologi"),
  B("indonesia", "wilayah", "proyek"), B("dunia", "globe", "proyek"), B("linimasa", "linimasa", "proyek"),
  B("biaya", "tag", "aturan"), B("pemakaian", "colokan", "aturan"), B("unit", "kalkulator", "aturan"), B("kebijakan", "regulasi", "aturan"),
  B("pelaku", "gedung", "pelaku"), B("riset", "kajian", "pelaku"), B("isu", "peringatan", "pelaku"),
];
function kepala() {
  const { pot, id, jalan, praktis, lcoe } = angkaKepala();
  if (!pot && !D.l) return { lead: t("elt.lead_kosong"), ubin: [] };
  const ubin = [];
  if (pot) ubin.push({ ikon: "air-energi", nilai: nf(pot.nilai, pot.d), satuan: L(pot.satuan), label: t("elt.u.potensi"), bukti: buktiPilHtml(D.topik.sumber?.[pot.sumber]?.bukti) });
  if (praktis) ubin.push({ ikon: "kapal", nilai: nf(praktis.gw), satuan: "GW", label: t("elt.u.ombak"), bukti: buktiPilHtml(praktis.tingkat_bukti) });
  if (id.length) ubin.push({ ikon: "petir", nilai: nf(jalan, 0), satuan: t("elt.u.dari", { n: nf(id.length, 0) }), label: t("elt.u.jalan"), bukti: buktiPilHtml("hitungan") });
  if (lcoe && ada(lcoe.lcoe_usd_kwh?.[0])) ubin.push({ ikon: "tag", nilai: rent(lcoe.lcoe_usd_kwh, 2), satuan: "USD/kWh", label: t("elt.u.lcoe"), bukti: buktiPilHtml(lcoe.tingkat_bukti) });
  const lead = D.l && pot && id.length ? t("elt.lead", { p: nf(pot.nilai, pot.d), n: nf(id.length, 0), j: nf(jalan, 0) }) : pot ? t("elt.lead_topik", { p: nf(pot.nilai, pot.d) }) : t("elt.lead_kosong");
  return { lead, ubin };
}
halamanModul({ kode: "elt", tab: TAB, kosong: "elt.kosong", kepala, muat: async () => { await muat(); return true; } });
