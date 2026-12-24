/* Alat surya dan diesel: B01, B02, B03, B09. Data saja + hitung murni; layar di /alat.js. */
import { hitungPltsAtap, dayaVA } from "../inti/plts_atap_rumus.js";
import { hitungDiesel } from "../inti/diesel_rumus.js";
import { offGrid } from "../inti/alat_rumus.js";

const prov = (D) => ({ k: "prov", nilai: "31", opsi: D.plts_atap_hitung.provinsi.map((p) => ({ v: p.kode, teks: p.provinsi })) });
const pvout = (D, kode) => D.plts_atap_hitung.provinsi.find((p) => p.kode === kode)?.pvout_kwh_per_kwp_tahun;
const HIP = { hipotesis: true };
const SUMBER_PLTS = (D) => [
  { judul: D.plts_atap_hitung.aturan.judul, tahun: 2024, url: D.plts_atap_hitung.aturan.url },
  { judul: "Global Solar Atlas, PVOUT", url: "https://globalsolaratlas.info/" },
];
const tarifRumah = (D) => D.plts_atap_hitung.tarif.filter((x) => x.kelompok === "rumah tangga");
/* asumsi plts_atap_hitung dengan dua nilai yang boleh diubah pengguna */
const asumsiUbah = (D, kel, v) => {
  const a = D.plts_atap_hitung.asumsi;
  return { ...a, [kel]: { ...a[kel], harga_per_kwp_idr: v.harga, pakai_sendiri_persen: v.porsi } };
};
const medanAsumsi = (D, kel) => {
  const a = D.plts_atap_hitung.asumsi[kel], tahun = D.plts_atap_hitung.dibangun_pada.slice(0, 4);
  return [
    { k: "harga", nilai: a.harga_per_kwp_idr.nilai, sat: "rp_kwp", asal: { ...HIP, tahun } },
    { k: "porsi", nilai: a.pakai_sendiri_persen.nilai, sat: "persen", maks: 100, asal: { ...HIP, tahun } },
  ];
};
/* isian kosong atau negatif bukan 0: tanpa biaya, porsi pakai, dan daya tersambung tidak ada hasil */
const lengkap = (v) => v.harga > 0 && v.porsi > 0 && v.daya > 0;
function hasilPlts(r, tagihan, catatan = []) {
  if (!r) return null;
  const sesudah = Math.max(0, tagihan - r.penghematanTahun / 12);
  return {
    utama: ["hemat_bulan", r.penghematanTahun / 12, "rp"],
    rinci: [
      ["kwp", r.kwp, "kwp", 1], ["luas", r.luasM2, "m2", 0], ["produksi", r.produksiKwhTahun, "kwh_tahun", 0],
      ["pakai_sendiri", r.pakaiSendiriKwhTahun, "kwh_tahun", 0], ["capex", r.capex, "rp"], ["om", r.omTahun, "rp_tahun"],
      ["hemat_bersih", r.penghematanBersihTahun, "rp_tahun"], ["balik", r.balikModalTahun, "tahun", 1],
    ],
    batang: { judul: "tagihan_bulan", sat: "rp", baris: [["sebelum", tagihan], ["sesudah", sesudah]] },
    catatan: [...catatan, r.dibatasiDaya && ["dibatasi_daya"], r.balikModalTahun == null && ["tak_balik"]].filter(Boolean),
  };
}

export const ALAT_SURYA = [
  {
    id: "B01", ikon: "panel-surya", untuk: "warga", data: ["plts_atap_hitung"], rumus: 3,
    medan: (D) => [
      { k: "gol", nilai: tarifRumah(D)[0].id, opsi: tarifRumah(D).map((x) => ({ v: x.id, teks: x.golongan })) },
      { k: "tagihan", nilai: 1500000, sat: "rp_bulan" },
      { k: "daya", nilai: dayaVA(tarifRumah(D)[0].golongan) || 5500, sat: "va" },
      prov(D), ...medanAsumsi(D, "rumah"),
    ],
    hitung: (v, D) => hasilPlts(lengkap(v) && hitungPltsAtap({
      tarif: D.plts_atap_hitung.tarif.find((x) => x.id === v.gol), tagihan: v.tagihan, pvout: pvout(D, v.prov),
      asumsi: asumsiUbah(D, "rumah", v), daya: v.daya,
    }), v.tagihan),
    sumber: (D) => [{ k: "tarif_esdm", tahun: 2026, url: tarifRumah(D)[0].sumber_url }, ...SUMBER_PLTS(D)],
  },
  {
    id: "B02", ikon: "pabrik", untuk: "industri", data: ["plts_atap_hitung"], rumus: 3,
    medan: (D) => { const p2 = D.plts_atap_hitung.tarif.find((x) => /^P-2/.test(x.golongan)); return [
      { k: "tagihan", nilai: 500000000, sat: "rp_bulan" },
      { k: "tarif", nilai: p2.tarif_idr_per_kwh, sat: "rp_kwh", asal: { sumber: `Kementerian ESDM, ${p2.golongan}`, tahun: "2026", url: p2.sumber_url, tingkat: "est" } },
      { k: "daya", nilai: 1000, sat: "kva" },
      prov(D), ...medanAsumsi(D, "industri"),
    ]; },
    hitung: (v, D) => hasilPlts(lengkap(v) && hitungPltsAtap({
      tarif: v.tarif, tagihan: v.tagihan, pvout: pvout(D, v.prov), asumsi: asumsiUbah(D, "industri", v), kelompok: "industri",
      daya: v.daya * 1000,
    }), v.tagihan, [["tarif_p2"]]),
    sumber: SUMBER_PLTS,
  },
  {
    id: "B03", ikon: "baterai", untuk: "desa", data: ["plts_atap_hitung", "alat_asumsi"], rumus: 2,
    medan: (D) => {
      const A = D.alat_asumsi.asumsi;
      return [
        { k: "kwh", nilai: 100, sat: "kwh_hari" }, prov(D),
        { k: "hari", nilai: A.otonomi.nilai, sat: "hari", asal: A.otonomi },
        { k: "dod", nilai: A.dod.nilai, sat: "persen", maks: 100, asal: A.dod },
        { k: "effs", nilai: A.eff_sistem.nilai, sat: "persen", maks: 100, asal: A.eff_sistem },
        { k: "effb", nilai: A.eff_baterai.nilai, sat: "persen", maks: 100, asal: A.eff_baterai },
      ];
    },
    hitung: (v, D) => {
      const r = offGrid({ kwhHari: v.kwh, pvout: pvout(D, v.prov), hari: v.hari, dod: v.dod / 100, effSistem: v.effs / 100, effBaterai: v.effb / 100 });
      return r && {
        utama: ["kwp", r.kwp, "kwp", 1],
        rinci: [["baterai", r.kwhBaterai, "kwh", 0], ["luas", r.kwp * D.plts_atap_hitung.asumsi.umum.luas_per_kwp_m2.nilai, "m2", 0], ["kwh_tahun", v.kwh * 365, "kwh_tahun", 0]],
        catatan: [["offgrid_cek"]],
      };
    },
    sumber: (D) => [SUMBER_PLTS(D)[1]],
  },
  {
    id: "B09", ikon: "colokan", untuk: "desa", data: ["dedieselisasi", "plts_atap_hitung", "alat_asumsi"], rumus: 3,
    medan: (D) => {
      const A = D.alat_asumsi.asumsi, d = D.dedieselisasi, tahun = d.dibangun_pada.slice(0, 4), asal = { ...HIP, tahun };
      return [
        { k: "kwh", nilai: 500, sat: "kwh_hari" }, prov(D),
        { k: "solar", nilai: d.harga_solar.rp_per_liter, sat: "rp_liter", asal },
        { k: "sfc", nilai: d.asumsi.sfc_l_kwh, sat: "l_kwh", asal },
        { k: "om", nilai: A.om_diesel.nilai, sat: "rp_kwh", asal: A.om_diesel },
        { k: "ebt", nilai: Math.round((d.asumsi.biaya_sen_usd_kwh.dasar / 100) * d.asumsi.kurs), sat: "rp_kwh", asal },
        { k: "hari", nilai: A.otonomi.nilai, sat: "hari", asal: A.otonomi },
      ];
    },
    hitung: (v, D) => {
      const A = D.alat_asumsi.asumsi;
      const r = hitungDiesel({ kwhHari: v.kwh, harga: v.solar, sfc: v.sfc, om: v.om, ebt: v.ebt });
      if (r.hemat == null) return null;
      const s = offGrid({ kwhHari: v.kwh, pvout: pvout(D, v.prov), hari: v.hari, dod: A.dod.nilai / 100, effSistem: A.eff_sistem.nilai / 100, effBaterai: A.eff_baterai.nilai / 100 });
      return {
        utama: ["hemat_tahun", r.hemat, "rp"],
        rinci: [
          ["biaya_diesel_kwh", r.dieselKwh, "rp_kwh", 0], ["diesel_tahun", r.dieselTahun, "rp_tahun"], ["ebt_tahun", r.ebtTahun, "rp_tahun"],
          ["solar_hemat", r.liter, "liter_tahun", 0], ["kwp", s?.kwp, "kwp", 1], ["baterai", s?.kwhBaterai, "kwh", 0],
        ],
        batang: { judul: "biaya_tahun", sat: "rp", baris: [["diesel", r.dieselTahun], ["surya_baterai", r.ebtTahun]] },
        catatan: [["biaya_ebt_termasuk_modal"], r.hemat < 0 && ["lebih_mahal"]].filter(Boolean),
      };
    },
    sumber: (D) => [{ judul: D.dedieselisasi.sumber[0].judul, tahun: 2024, url: D.dedieselisasi.sumber[0].url }],
  },
];
