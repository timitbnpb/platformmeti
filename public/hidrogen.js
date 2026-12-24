/* /hidrogen: hidrogen dan amonia hijau ujung ke ujung. Kerangka: kepala + ubin angka, sepuluh tab ujung ke ujung (?tab=...), tiap tab dimuat malas (h2_<nama>.js).
   Data baru: hidrogen.json; data lama dirujuk saat runtime (h2_umum.js). INP: tab berganti seketika (aria-selected + panel), isi berat lewat nanti(). */
import { halamanModul } from "/inti/modul.js";
import { H, muat, t, num, bukti, rentang, buktiS } from "/h2_umum.js";

const TAB = [
  { k: "sumber", ikon: "tek-surya" }, { k: "elektroliser", ikon: "labu" }, { k: "produksi", ikon: "pabrik" }, { k: "turunan", ikon: "industri" }, { k: "pemakaian", ikon: "mobil" },
  { k: "ekspor", ikon: "kapal" }, { k: "biaya", ikon: "tag" }, { k: "kebijakan", ikon: "regulasi" }, { k: "dunia", ikon: "globe" }, { k: "isu", ikon: "peringatan" },
  { k: "ringkasan", ikon: "analisis" }, { k: "dasar", ikon: "buku" },
].map((d) => ({ ...d, mod: d.k === "ringkasan" || d.k === "dasar" ? "/tek_" + d.k + ".js?k=" + ({ ringkasan: "hidrogen", dasar: "hidrogen" })[d.k] : "/h2_" + d.k + ".js" }));
function kepala() {
  const k = H.h2?.kunci;
  const lead = k ? t("h2.lead", { d: num(k.permintaan_mt_2024, 2), p: num(k.pln_ton_tahun), l: rentang(k.lcoh_usd_kg, 1), t: num(k.target_2060_mt, 1) }) : t("h2.lead_kosong");
  if (!k) return { lead, ubin: [] };
  const ubin = [
    { ikon: "industri", nilai: num(k.permintaan_mt_2024, 2), satuan: t("h2.u.juta_t"), label: t("h2.u.permintaan") },
    { ikon: "pabrik", nilai: num(k.pln_ton_tahun), satuan: t("h2.u.t_thn"), label: t("h2.u.pln") },
    { ikon: "tag", nilai: rentang(k.lcoh_usd_kg, 1), satuan: "USD/kg", label: t("h2.u.lcoh") },
    { ikon: "regulasi", nilai: num(k.target_2060_mt, 1), satuan: t("h2.u.juta_t"), label: t("h2.u.target") },
  ];
  const s = k.sumber_ids, lencana = [buktiS(s.permintaan, "media"), buktiS(s.pln, "media"), buktiS(s.lcoh, "resmi"), buktiS(s.target, "resmi")];
  return { lead, ubin: ubin.map((u, i) => ({ ...u, bukti: lencana[i] })) };
}
halamanModul({ kode: "h2", tab: TAB, kosong: "h2.kosong", kepala, muat: async () => { await muat(); return !!H.h2; } });
