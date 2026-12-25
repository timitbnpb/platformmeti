/* /hidro: hidro ujung ke ujung. Kerangka: kepala + ubin angka, sembilan tab (?tab=...), tiap tab dimuat malas (hdr_<nama>.js).
   Data baru: hidro.json (rujukan id + butir bersumber); data lama dirujuk saat runtime (hdr_umum.js). INP: tab berganti seketika (aria-selected + panel), isi berat lewat nanti(). */
import { halamanModul } from "/inti/modul.js";
import { B, muat, t, num, bukti, proyekHidro, jumlahMw } from "/hdr_umum.js";

const TAB = [
  { k: "potensi", ikon: "peta" }, { k: "pembangkit", ikon: "petir" }, { k: "pumped", ikon: "baterai" }, { k: "bendungan", ikon: "air-energi" }, { k: "ruptl", ikon: "palu" },
  { k: "biaya", ikon: "kalkulator" }, { k: "pemasok", ikon: "pabrik" }, { k: "pendanaan", ikon: "kartu" }, { k: "isu", ikon: "peringatan" },
  { k: "ringkasan", ikon: "analisis" }, { k: "dasar", ikon: "buku" },
].map((d) => ({ ...d, mod: d.k === "ringkasan" || d.k === "dasar" ? "/tek_" + d.k + ".js?k=" + ({ ringkasan: "hidro", dasar: "hidro" })[d.k] : "/hdr_" + d.k + ".js" }));
function kepala() {
  const S = B.hd?.sumber_daya, p = S?.potensi_mw?.[0], terp = S?.terpasang_mw?.[0], P = proyekHidro(), nPs = B.hd?.rujukan?.ps_ids?.length || 0;
  const lead = B.hd ? t("hdr.lead", { p: num(p.nilai / 1000, 0), t: num(terp.nilai / 1000, 1), pc: num((terp.nilai / p.nilai) * 100, 1) }) : t("hdr.lead_kosong");
  const ubin = [
    { ikon: "air-energi", nilai: p ? num(p.nilai / 1000, 0) : "-", satuan: "GW", label: t("hdr.u.potensi") },
    { ikon: "petir", nilai: terp ? num(terp.nilai / 1000, 2) : "-", satuan: "GW", label: t("hdr.u.terpasang", { th: terp?.tahun || "" }) },
    { ikon: "tabel", nilai: P.length ? num(P.length, 0) : "-", satuan: t("hdr.u.proyek_k"), label: t("hdr.u.proyek", { mw: num(jumlahMw(P.filter((x) => !["ditunda", "dibatalkan"].includes(x.status))), 0) }) },
    { ikon: "baterai", nilai: nPs ? num(nPs, 0) : "-", satuan: t("hdr.u.ps_k"), label: t("hdr.u.ps") },
  ];
  const lencana = [bukti(p?.tingkat_bukti, { sumber: "Kementerian ESDM", tanggal: "2023" }), bukti("resmi", { sumber: "IRENA", tanggal: "2026-11-08" }), bukti("resmi", { sumber: "RUPTL PLN 2025-2034, GEM", tanggal: "2026-11-07" }), bukti("resmi", { sumber: "RUPTL PLN 2025-2034", tanggal: "2026-11-08" })];
  return { lead, ubin: ubin.map((u, i) => ({ ...u, bukti: lencana[i] })) };
}
halamanModul({ kode: "hdr", tab: TAB, kosong: "hdr.kosong", kepala, muat: async () => { await muat(); return !!B.hd; } });
