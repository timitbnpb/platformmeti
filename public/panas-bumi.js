/* /panas-bumi: panas bumi. Kerangka: kepala + ubin angka, sembilan tab (?tab=...), tiap tab dimuat malas (pbm_<nama>.js).
   Data baru: panas_bumi.json (rujukan id + butir bersumber); data lama dirujuk saat runtime (pbm_umum.js). INP: tab berganti seketika (aria-selected + panel), isi berat lewat nanti(). */
import { halamanModul } from "/inti/modul.js";
import { B, muat, t, num, bukti, proyekPB, jumlahMw } from "/pbm_umum.js";

const TAB = [
  { k: "ringkasan", ikon: "analisis", g: "ringkas" }, { k: "dasar", ikon: "buku", g: "ringkas" },
  { k: "sumber", ikon: "peta", g: "sumber" }, { k: "eksplorasi", ikon: "sasaran", g: "sumber" },
  { k: "pembangkit", ikon: "petir", g: "proyek" }, { k: "langsung", ikon: "desa", g: "proyek" },
  { k: "teknologi", ikon: "pabrik", g: "teknologi" },
  { k: "ppa", ikon: "tag", g: "aturan" }, { k: "kebijakan", ikon: "palu", g: "aturan" },
  { k: "pemain", ikon: "gedung", g: "pelaku" }, { k: "isu", ikon: "peringatan", g: "pelaku" },
].map((d) => ({ ...d, mod: d.k === "ringkasan" || d.k === "dasar" ? "/tek_" + d.k + ".js?k=" + ({ ringkasan: "panas-bumi", dasar: "panas-bumi" })[d.k] : "/pbm_" + d.k + ".js" }));
function kepala() {
  const S = B.pb?.sumber_daya, p = S?.potensi_mw?.[0], terp = S?.terpasang_mw?.[0], P = proyekPB(), op = P.filter((x) => x.status === "beroperasi"), baru = P.filter((x) => ["konstruksi", "izin", "rencana"].includes(x.status));
  const lead = B.pb ? t("pbm.lead", { p: num(p.nilai, 0), t: num(terp.nilai, 0), pc: num((terp.nilai / p.nilai) * 100, 1) }) : t("pbm.lead_kosong");
  const ubin = [
    { ikon: "tek-panas", nilai: p ? num(p.nilai / 1000, 1) : "-", satuan: "GW", label: t("pbm.u.potensi") },
    { ikon: "petir", nilai: terp ? num(terp.nilai / 1000, 2) : "-", satuan: "GW", label: t("pbm.u.terpasang", { th: terp?.tahun || "" }) },
    { ikon: "tabel", nilai: P.length ? num(P.length, 0) : "-", satuan: t("pbm.u.proyek_k"), label: t("pbm.u.proyek", { mw: num(jumlahMw(P.filter((x) => !["ditunda", "dibatalkan"].includes(x.status))), 0) }) },
    { ikon: "kawasan", nilai: B.wkp ? num(B.wkp.baris.length, 0) : "-", satuan: "WKP", label: t("pbm.u.wkp_l") },
  ];
  const lencana = [bukti(p?.tingkat_bukti, { sumber: "Metro TV, Badan Geologi/ESDM", tanggal: "2025" }), bukti("resmi", { sumber: "IRENA", tanggal: "2026-11-08" }), bukti("resmi", { sumber: "RUPTL PLN 2025-2034, GEM", tanggal: "2026-11-07" }), bukti("media", { sumber: "wkp.json (kurasi METI)", tanggal: B.wkp?.meta?.diperbarui || "" })];
  return { lead, ubin: ubin.map((u, i) => ({ ...u, bukti: lencana[i] })) };
}
halamanModul({ kode: "pbm", tab: TAB, kosong: "pbm.kosong", kepala, muat: async () => { await muat(); return !!B.pb; } });
