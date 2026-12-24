/* /baterai-ev: ekosistem baterai dan kendaraan listrik ujung ke ujung. Delapan tab hulu ke hilir (?tab=...), tiap tab dimuat malas lewat be_tab.js.
   Pola sama dengan /rantai-global (tab ujung ke ujung, data dibaca runtime, tahan kosong). INP: tab berganti seketika (aria-selected + panel), isi berat lewat nanti(). */
import { halamanModul } from "/inti/modul.js";
import { X, muat, t, num, bukti, tahapData, buktiBe } from "/be_umum.js";

const TAB = [
  { k: "tambang", ikon: "beliung" }, { k: "olah", ikon: "pabrik" }, { k: "prekursor", ikon: "labu" }, { k: "sel", ikon: "baterai" },
  { k: "kendaraan", ikon: "mobil" }, { k: "pengisian", ikon: "colokan" }, { k: "bess", ikon: "sistem-listrik" }, { k: "daur", ikon: "daur" },
  { k: "ringkasan", ikon: "analisis" }, { k: "dasar", ikon: "buku" },
].map((d) => ({ ...d, mod: "/be_tab.js" }));
function kepala() {
  const P = X.be?.penjualan, kap = tahapData("tambang")?.kapasitas?.[0], sel = (X.hili?.baris || []).filter((b) => b.rantai === "sel" && b.status === "operasi" && b.kapasitas?.nilai).reduce((a, b) => a + b.kapasitas.nilai, 0);
  const bev = P?.bev?.at(-1), spklu = X.be?.pengisian?.spklu_titik?.at(-1), n = TAB.length;
  const lead = bev ? t("bev.lead", { n: num(n), b: num(bev.unit), th: bev.periode || bev.tahun, s: num(spklu?.jumlah || 0), g: num(sel, sel % 1 ? 1 : 0) }) : t("bev.lead_kosong");
  const ubin = [
    { ikon: "beliung", nilai: kap ? num(kap.nilai, 1) : "-", satuan: kap ? "Mt Ni" : "", label: t("bev.u.nikel") },
    { ikon: "baterai", nilai: sel ? num(sel, sel % 1 ? 1 : 0) : "-", satuan: sel ? "GWh" : "", label: t("bev.u.sel") },
    { ikon: "mobil", nilai: bev ? num(bev.unit) : "-", label: t("bev.u.bev", { th: bev?.periode || bev?.tahun || "" }) },
    { ikon: "colokan", nilai: spklu ? num(spklu.jumlah) : "-", label: t("bev.u.spklu") },
  ];
  const lencana = [kap ? buktiBe(kap) : bukti(""), bukti(sel ? "media" : "", { sumber: "Investortrust, ESDM" }), bev ? buktiBe(bev) : bukti(""), spklu ? buktiBe(spklu) : bukti("")];
  return { lead, ubin: ubin.map((u, i) => ({ ...u, bukti: lencana[i] })) };
}
halamanModul({ kode: "bev", tab: TAB, kosong: "bev.kosong_data", kepala, muat: async () => { await muat(); return !!X.be; } });
