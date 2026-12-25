/* /sampah-energi: sampah jadi energi ujung ke ujung. Kerangka: kepala + ubin angka, delapan tab (?tab=...), tiap tab dimuat malas (swe_<nama>.js).
   Data baru: sampah_energi.json (rujukan id + butir bersumber); data lama dirujuk saat runtime (swe_umum.js). INP: tab berganti seketika (aria-selected + panel), isi berat lewat nanti(). */
import { halamanModul } from "/inti/modul.js";
import { B, muat, t, num, bukti, pselRows, pertama, statusDari } from "/swe_umum.js";

const TAB = [
  { k: "sumber", ikon: "tabel" }, { k: "jalur", ikon: "pabrik" }, { k: "kota", ikon: "peta" }, { k: "konsorsium", ikon: "gedung" },
  { k: "aturan", ikon: "palu" }, { k: "tarif", ikon: "tag" }, { k: "pemasok", ikon: "globe" }, { k: "isu", ikon: "peringatan" },
  { k: "ringkasan", ikon: "analisis" }, { k: "dasar", ikon: "buku" },
].map((d) => ({ ...d, mod: d.k === "ringkasan" || d.k === "dasar" ? "/tek_" + d.k + ".js?k=" + ({ ringkasan: "biomassa-sampah", dasar: "sampah-energi" })[d.k] : "/swe_" + d.k + ".js" }));
function kepala() {
  const P = pselRows(), tm = B.sw?.timbulan, ton = P.reduce((s, r) => s + (pertama(r.kapasitas_ton_hari) || 0), 0), op = P.filter((r) => statusDari(r) === "beroperasi"), bangun = P.filter((r) => statusDari(r) === "konstruksi");
  const lead = B.sw ? t("swe.lead", { n: num(P.length, 0), op: num(op.length, 0), k: num(bangun.length, 0), kota: num(B.sw.program.ringkas.kota, 0) }) : t("swe.lead_kosong");
  const ubin = [
    { ikon: "tabel", nilai: tm ? num(tm.timbulan.nilai, 1) : "-", satuan: t("swe.u.juta_th"), label: t("swe.u.timbulan", { th: tm?.timbulan.tahun || "" }) },
    { ikon: "tek-bio", nilai: tm ? num(tm.tpa.open_dumping, 0) : "-", satuan: "TPA", label: t("swe.u.open_dumping", { n: tm?.tpa.total || "" }) },
    { ikon: "petir", nilai: P.length ? num(P.length, 0) : "-", satuan: t("swe.u.proyek_k"), label: t("swe.u.proyek", { ton: num(ton, 0) }) },
    { ikon: "kawasan", nilai: B.sw ? num(B.sw.program.ringkas.kota, 0) : "-", satuan: t("swe.u.kota_k"), label: t("swe.u.kota_l") },
  ];
  const lencana = [bukti(tm?.timbulan.tingkat_bukti, { sumber: "KLH/BPLH (SIPSN)", tanggal: "2025" }), bukti(tm?.tpa.tingkat_bukti, { sumber: "KLH/BPLH", tanggal: "2025" }), bukti("media", { sumber: "psel.json (kurasi METI)", tanggal: B.psel?.dibangun_pada || "" }), bukti("media", { sumber: "Detik, Bisnis.com", tanggal: "2025" })];
  return { lead, ubin: ubin.map((u, i) => ({ ...u, bukti: lencana[i] })) };
}
halamanModul({ kode: "swe", tab: TAB, kosong: "swe.kosong", kepala, muat: async () => { await muat(); return !!B.sw; } });
