/* /surya: surya untuk program PLTS 100 GW. Kerangka: kepala + ubin angka, delapan tab hulu ke hilir (?tab=...), tiap tab dimuat malas (sy_tab.js).
   Data baru: surya_modul.json; berkas lain dirujuk saat runtime (sy_umum.js). INP: tab berganti seketika (aria-selected + panel), isi berat lewat nanti(). */
import { halamanModul } from "/inti/modul.js";
import { X, muat, t, num, bukti, buktiSy, bulanTeks } from "/sy_umum.js";

const TAB = [
  { k: "ringkasan", ikon: "analisis", g: "ringkas" }, { k: "dasar", ikon: "buku", g: "ringkas" },
  { k: "potensi", ikon: "peta", g: "sumber" },
  { k: "bahan", ikon: "beliung", g: "rantai" }, { k: "rantai", ikon: "pabrik", g: "rantai" }, { k: "daur", ikon: "daur", g: "rantai" },
  { k: "proyek", ikon: "proyek", g: "proyek" },
  { k: "biaya", ikon: "kartu", g: "aturan" }, { k: "kebijakan", ikon: "palu", g: "aturan" },
  { k: "isu", ikon: "peringatan", g: "pelaku" },
].map((d) => ({ ...d, mod: "/sy_tab.js" }));
function kepala() {
  const A = X.sy?.atap, rl = A?.realisasi?.at(-1), kuota = A?.jumlah?.[A.tahun.indexOf(2026)], rp = X.rantaiPlts?.ringkas, P = X.sy?.program, klaim = A?.klaim_belum_rekonsiliasi?.[0];
  const lead = X.sy ? t("sur.lead", { n: num(TAB.length), a: rl ? num(rl.mw, 0) : "-", g: rp ? num(rp.total_mwp / 1000, 1) : "-", t: P ? num(P.target.gw) : "-" }) : t("sur.lead_kosong");
  const ubin = [
    { ikon: "panel-surya", nilai: rl ? num(rl.mw, 0) : "-", satuan: rl ? "MWp" : "", label: t("sur.u.atap", { bln: rl ? bulanTeks(rl.tanggal) : "", k: klaim ? num(klaim.mw / 1000, 1) : "-" }) },
    { ikon: "kalender", nilai: kuota ? num(kuota) : "-", satuan: kuota ? "MW" : "", label: t("sur.u.kuota", { b: A?.kuota_2026_januari ? num(A.kuota_2026_januari.dibuka_mw) : "-" }) },
    { ikon: "pabrik", nilai: rp ? num(rp.total_mwp / 1000, 1) : "-", satuan: rp ? "GWp/th" : "", label: t("sur.u.modul", { n: rp ? num(rp.pabrikan) : "-" }) },
    { ikon: "bendera", nilai: P ? num(P.target.gw) : "-", satuan: P ? "GWp" : "", label: t("sur.u.target", { th: P?.target.tahun_selesai || "" }) },
  ];
  const lencana = [rl ? buktiSy(rl) : bukti(""), kuota ? buktiSy(A) : bukti(""), bukti(rp ? "resmi" : "", { sumber: "DJEBTKE ESDM", tanggal: X.rantaiPlts?.sumber?.tanggal }), P ? buktiSy(P.target) : bukti("")];
  return { lead, ubin: ubin.map((u, i) => ({ ...u, bukti: lencana[i] })) };
}
halamanModul({ kode: "sur", tab: TAB, kosong: "sur.kosong_data", kepala, muat: async () => { await muat(["sy", "rantaiPlts"]); return !!X.sy; } });
