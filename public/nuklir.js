/* /nuklir: nuklir ujung ke ujung. Kerangka: kepala + ubin angka, sepuluh tab (?tab=...), tiap tab dimuat malas (nkl_<nama>.js).
   Data baru: nuklir.json (rujukan id + butir bersumber); data lama dirujuk saat runtime (nkl_umum.js). INP: tab berganti seketika (aria-selected + panel), isi berat lewat nanti(). */
import { halamanModul } from "/inti/modul.js";
import { B, muat, t, num, bukti, bab } from "/nkl_umum.js";

const TAB = [
  { k: "rencana", ikon: "sasaran" }, { k: "lembaga", ikon: "palu" }, { k: "riset", ikon: "labu" }, { k: "teknologi", ikon: "pabrik" }, { k: "tapak", ikon: "peta" },
  { k: "bahan", ikon: "beliung" }, { k: "opini", ikon: "survei" }, { k: "asean", ikon: "asean" }, { k: "biaya", ikon: "tag" }, { k: "selamat", ikon: "perisai" },
  { k: "ringkasan", ikon: "analisis" }, { k: "dasar", ikon: "buku" },
].map((d) => ({ ...d, mod: d.k === "ringkasan" || d.k === "dasar" ? "/tek_" + d.k + ".js?k=nuklir" : "/nkl_" + d.k + ".js" }));
function kepala() {
  const A = B.nk?.rencana?.angka || [], ruptl = A.find((x) => x.k === "ruptl"), den = A.find((x) => x.k === "den44"), tapak = bab("tapak")?.baris || [], R = B.nk?.riset?.reaktor || [];
  const lead = B.nk ? t("nkl.lead", { mw: num(ruptl.nilai, 0), gw: num(den.nilai, 0), n: num(R.length, 0) }) : t("nkl.lead_kosong");
  const ubin = [
    { ikon: "nuklir", nilai: ruptl ? num(ruptl.nilai, 0) : "-", satuan: "MW", label: t("nkl.u.ruptl", { th: ruptl?.tahun || "" }) },
    { ikon: "sasaran", nilai: den ? num(den.nilai, 0) : "-", satuan: "GW", label: t("nkl.u.den", { th: den?.tahun || "" }) },
    { ikon: "peta", nilai: tapak.length ? num(tapak.length, 0) : "-", satuan: t("nkl.u.wilayah_k"), label: t("nkl.u.tapak") },
    { ikon: "labu", nilai: R.length ? num(R.length, 0) : "-", satuan: t("nkl.u.reaktor_k"), label: t("nkl.u.riset") },
  ];
  const lencana = [bukti("resmi", { sumber: "RUPTL PLN 2025-2034", tanggal: "2026-11-08" }), bukti("media", { sumber: "CNBC Indonesia, DEN", tanggal: "2026-03-03" }), bukti("media", { sumber: "topik nuklir METI", tanggal: B.tp?.diperbarui || "2026-11-08" }), bukti("media", { sumber: "BRIN, RRI", tanggal: "2026-09-18" })];
  return { lead, ubin: ubin.map((u, i) => ({ ...u, bukti: lencana[i] })) };
}
halamanModul({ kode: "nkl", tab: TAB, kosong: "nkl.kosong", kepala, muat: async () => { await muat(); return !!B.nk; } });
