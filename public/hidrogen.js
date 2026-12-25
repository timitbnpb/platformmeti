/* /hidrogen: hidrogen dan amonia hijau. Kerangka: kepala + ubin angka, sepuluh tab (?tab=...), tiap tab dimuat malas (h2_<nama>.js).
   Data baru: hidrogen.json; data lama dirujuk saat runtime (h2_umum.js). INP: tab berganti seketika (aria-selected + panel), isi berat lewat nanti(). */
import { halamanModul } from "/inti/modul.js";
import { H, muat, t, num, bukti, rentang, buktiS } from "/h2_umum.js";

const TAB = [
  { k: "ringkasan", ikon: "analisis", g: "ringkas" }, { k: "dasar", ikon: "buku", g: "ringkas" },
  { k: "sumber", ikon: "tek-surya", g: "sumber" }, { k: "elektroliser", ikon: "labu", g: "sumber" },
  { k: "produksi", ikon: "pabrik", g: "proyek" }, { k: "dunia", ikon: "globe", g: "proyek" },
  { k: "turunan", ikon: "industri", g: "pakai" }, { k: "pemakaian", ikon: "mobil", g: "pakai" }, { k: "ekspor", ikon: "kapal", g: "pakai" },
  { k: "biaya", ikon: "tag", g: "aturan" }, { k: "kebijakan", ikon: "regulasi", g: "aturan" },
  { k: "isu", ikon: "peringatan", g: "pelaku" },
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
