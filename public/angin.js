/* /angin: angin (PLTB darat dan lepas pantai). Kerangka: kepala + ubin angka, sembilan tab (?tab=...), tiap tab dimuat malas (ang_<nama>.js).
   Data baru: angin.json (rujukan id + butir bersumber); data lama dirujuk saat runtime (ang_umum.js). INP: tab berganti seketika (aria-selected + panel), isi berat lewat nanti(). */
import { halamanModul } from "/inti/modul.js";
import { B, muat, t, num, bukti, buktiS, proyekBayu, jumlahMw } from "/ang_umum.js";

const TAB = [
  { k: "ringkasan", ikon: "analisis", g: "ringkas" }, { k: "dasar", ikon: "buku", g: "ringkas" },
  { k: "potensi", ikon: "peta", g: "sumber" },
  { k: "proyek", ikon: "proyek", g: "proyek" },
  { k: "rantai", ikon: "pabrik", g: "rantai" }, { k: "logistik", ikon: "kapal", g: "rantai" },
  { k: "biaya", ikon: "kalkulator", g: "aturan" }, { k: "lelang", ikon: "lelang", g: "aturan" }, { k: "kebijakan", ikon: "palu", g: "aturan" },
  { k: "pemain", ikon: "gedung", g: "pelaku" }, { k: "isu", ikon: "peringatan", g: "pelaku" },
].map((d) => ({ ...d, mod: d.k === "ringkasan" || d.k === "dasar" ? "/tek_" + d.k + ".js?k=" + ({ ringkasan: "bayu", dasar: "bayu" })[d.k] : "/ang_" + d.k + ".js" }));
function kepala() {
  const A = B.ang, P = proyekBayu(), op = P.filter((x) => x.status === "beroperasi"), pot = A ? A.potensi.darat_gw.nilai + A.potensi.lepas_gw.nilai : 0, terp = A?.potensi.terpasang_mw[0], rup = A?.potensi.target.find((x) => x.k === "ruptl");
  const lead = A ? t("ang.lead", { p: num(A.potensi.darat_gw.nilai, 1), l: num(A.potensi.lepas_gw.nilai, 1), t: num(terp.nilai, 0), r: num(rup.nilai_mw / 1000, 1) }) : t("ang.lead_kosong");
  const ubin = [
    { ikon: "angin", nilai: A ? num(pot, 0) : "-", satuan: "GW", label: t("ang.u.potensi") },
    { ikon: "petir", nilai: terp ? num(terp.nilai, 0) : "-", satuan: "MW", label: t("ang.u.terpasang", { th: terp?.tahun || "" }) },
    { ikon: "tabel", nilai: P.length ? num(P.length, 0) : "-", satuan: t("ang.u.proyek_k"), label: t("ang.u.proyek_l", { mw: num(jumlahMw(op), 0), td: num(P.filter((x) => x.status === "ditunda").length, 0), bt: num(P.filter((x) => x.status === "dibatalkan").length, 0) }) },
    { ikon: "bendera", nilai: rup ? num(rup.nilai_mw / 1000, 1) : "-", satuan: "GW", label: t("ang.u.ruptl", { th: rup?.tahun || "" }) },
  ];
  const lencana = [bukti("resmi", { sumber: "RUEN, ETP", tanggal: "2026-11-08" }), A ? buktiS(terp.sumber_id, terp.tingkat_bukti) : bukti(""), bukti("via-pihak-ketiga", { sumber: "GEM, RUPTL, proyek.json", tanggal: "2026-11-08" }), A ? buktiS(rup.sumber_id, rup.tingkat_bukti) : bukti("")];
  return { lead, ubin: ubin.map((u, i) => ({ ...u, bukti: lencana[i] })) };
}
halamanModul({ kode: "ang", tab: TAB, kosong: "ang.kosong", kepala, muat: async () => { await muat(["ang", "pt"]); return !!B.ang; } });
