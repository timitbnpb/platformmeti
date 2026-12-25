/* /bioenergi: bioenergi dan bahan bakar nabati ujung ke ujung. Kerangka: kepala + ubin angka, sepuluh tab ujung ke ujung (?tab=...), tiap tab dimuat malas (bio_<nama>.js).
   Data baru: bioenergi.json; data lama dirujuk saat runtime (bio_umum.js). INP: tab berganti seketika (aria-selected + panel), isi berat lewat nanti(). */
import { halamanModul } from "/inti/modul.js";
import { B, muat, t, num, bukti, juta } from "/bio_umum.js";

const TAB = [
  { k: "bahan", ikon: "desa" }, { k: "biodiesel", ikon: "pabrik" }, { k: "bioetanol", ikon: "air-energi" }, { k: "saf", ikon: "kapal" }, { k: "listrik", ikon: "petir" },
  { k: "biogas", ikon: "tek-listrik" }, { k: "pelet", ikon: "koper" }, { k: "dana", ikon: "kartu" }, { k: "neraca", ikon: "grafik" }, { k: "isu", ikon: "peringatan" },
  { k: "ringkasan", ikon: "analisis" }, { k: "dasar", ikon: "buku" },
].map((d) => ({ ...d, mod: d.k === "ringkasan" || d.k === "dasar" ? "/tek_" + d.k + ".js?k=" + ({ ringkasan: "bioenergi", dasar: "bioenergi" })[d.k] : "/bio_" + d.k + ".js" }));
function kepala() {
  const a = B.bio?.alokasi?.at(-1), luas = B.bio?.bahan_baku?.komoditas?.find((k) => k.k === "sawit-luas"), tr = B.bio?.dana?.tarif?.[0];
  const kl = B.lain?.butir?.find((b) => b.jenis === "kebijakan" && b.segmen === "biofuel" && b.uraian?.includes("15.646.372"));
  const lead = B.bio ? t("bn.lead", { m: "B50", a: juta(a?.alokasi_kl || 15646372, 2), h: luas ? juta(luas.luas_ha, 1) : "-", p: tr ? num(tr.cpo_persen) : "-", b: B.bio.neraca?.energi_b50_kl ? juta(B.bio.neraca.energi_b50_kl, 1) : "-" }) : t("bn.lead_kosong");
  const ubin = [
    { ikon: "petir", nilai: "B50", label: t("bn.u.mandat") },
    { ikon: "pabrik", nilai: a ? juta(a.alokasi_kl, 2) : "-", satuan: t("bn.u.juta_kl"), label: t("bn.u.alokasi", { th: a?.tahun || "" }) },
    { ikon: "desa", nilai: luas ? juta(luas.luas_ha, 1) : "-", satuan: t("bn.u.juta_ha"), label: t("bn.u.sawit") },
    { ikon: "tag", nilai: tr ? num(tr.cpo_persen) : "-", satuan: tr ? "%" : "", label: t("bn.u.pungutan") },
  ];
  const lencana = [bukti("cuplikan", { sumber: "Kementerian ESDM, media" }), bukti(kl ? kl.tingkat_bukti : "cuplikan", { sumber: "Kementerian ESDM" }), bukti("cuplikan", { sumber: "BPS via Jawa Pos", tanggal: "2025" }), bukti("cuplikan", { sumber: "PMK 30/2025 via Kontan", tanggal: "2025-05" })];
  return { lead, ubin: ubin.map((u, i) => ({ ...u, bukti: lencana[i] })) };
}
halamanModul({ kode: "bn", tab: TAB, kosong: "bn.kosong", kepala, muat: async () => { await muat(); return !!B.bio; } });
