/* Alat surya dan diesel: B01, B02, B03, B09. Data saja + hitung murni; layar di /alat.js. */
import { hitungPltsAtap, dayaVA, kuotaAtap } from "../inti/plts_atap_rumus.js";
import { alat as ATAP_RUMAH } from "../hitung/alat/plts-rumah.js";
import { alat as ATAP_USAHA } from "../hitung/alat/plts-usaha.js";
import { buatD, nilaiAwal } from "../hitung/nalar.js";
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
/* daya dari nama golongan; "6.600 VA ke atas" memakai batas bawahnya */
const dayaGol = (g) => dayaVA(g.golongan) ?? dayaVA(g.golongan.replace(/\s*(di|ke) atas.*/i, ""));
/* bawaan R-2 (3.500 VA), sama dengan daya bawaan /hitung */
const golAwal = (D) => tarifRumah(D).find((x) => /^R-2/.test(x.golongan)) ?? tarifRumah(D)[0];
const golRumah = (D, id) => D.plts_atap_hitung.tarif.find((x) => x.id === id) ?? golAwal(D);
const contoh = (alat) => (id) => alat.isian.find((i) => i.id === id).asal().nilai;
const contohAtap = contoh(ATAP_RUMAH), contohUsaha = contoh(ATAP_USAHA);
/* sisa kuota tidak ada di data: hanya kuota tahun berjalan, atau dikatakan tidak diketahui */
const catatanKuota = (D, kode) => {
  const tahun = new Date().getFullYear(), k = kuotaAtap(D.plts_atap, kode, tahun);
  return k?.mw == null ? ["kuota_tak_tahu", { tahun: String(tahun) }] : ["kuota", { wilayah: k.wilayah, tahun: String(tahun), mw: String(k.mw) }];
};
/* B01 memakai rumus /hitung PLTS atap rumah, jadi isian yang sama memberi hasil yang sama */
function atapRumah(v, D) {
  if (!(lengkap(v) && v.tagihan > 0 && v.luas > 0)) return null;
  const data = { potensi_atlas: D.potensi_atlas, plts_atap: D.plts_atap }, Dh = buatD(data, D.hitung_asumsi);
  const isi = { prov: v.prov, tagihan: v.tagihan, daya: v.daya, luas: v.luas, tarif: golRumah(D, v.gol).tarif_idr_per_kwh, harga_kwp: v.harga, porsi: v.porsi, siang: v.siang, prabayar: v.bayar === "pra", ppj: v.ppj };
  const { m } = nilaiAwal(ATAP_RUMAH, Dh, isi), r = ATAP_RUMAH.hitung(m, Dh);
  if (r.tolak.length) return null;
  const kwp = r.utama[1].nilai, pakai = r.grafik[0].seri[0].y[0];
  const min = r.peringatan.find((p) => p.kunci === "ingat.minimum");
  return {
    rekeningMinimumBulan: min?.nilai.rp ?? 0, penghematanTahun: r.utama[0].nilai * 12, kwp, luasM2: kwp * Dh.asumsi("plts_luas_per_kwp").nilai, produksiKwhTahun: r.produksi.tahunan_kwh,
    pakaiSendiriKwhTahun: pakai, capex: r.capex.total, omTahun: r.opex.total, penghematanBersihTahun: r.utama[0].nilai * 12 - r.opex.total,
    balikModalTahun: r.ukuran.balik, melebihiDaya: kwp * 1000 > v.daya, terbatasAtap: r.peringatan.some((p) => p.kunci === "ingat.atap"),
  };
}
/* asumsi plts_atap_hitung dengan dua nilai yang boleh diubah pengguna */
const asumsiUbah = (D, kel, v) => {
  const a = D.plts_atap_hitung.asumsi;
  return { ...a, [kel]: { ...a[kel], harga_per_kwp_idr: v.harga, pakai_sendiri_persen: v.porsi, porsi_siang_persen: v.siang } };
};
const medanAsumsi = (D, kel) => {
  const a = D.plts_atap_hitung.asumsi[kel], tahun = D.plts_atap_hitung.dibangun_pada.slice(0, 4);
  return [
    { k: "harga", nilai: a.harga_per_kwp_idr.nilai, sat: "rp_kwp", asal: { ...HIP, tahun } },
    { k: "porsi", nilai: a.pakai_sendiri_persen.nilai, sat: "persen", maks: 100, asal: { ...HIP, tahun } },
    { k: "siang", nilai: a.porsi_siang_persen.nilai, sat: "persen", maks: 100, asal: { ...HIP, tahun } },
    { k: "bayar", nilai: "pasca", opsi: ["pasca", "pra"].map((x) => ({ v: x, k: "bayar_" + x })) },
    { k: "ppj", nilai: 0, sat: "persen", maks: 20 },
  ];
};
/* isian kosong atau negatif bukan 0: tanpa biaya, porsi pakai, dan daya tersambung tidak ada hasil */
const lengkap = (v) => v.harga > 0 && v.porsi > 0 && v.siang > 0 && v.daya > 0 && v.ppj != null;
function hasilPlts(r, tagihan, catatan = []) {
  if (!r) return null;
  const sesudah = Math.max(0, tagihan - r.penghematanTahun / 12);
  return {
    utama: ["hemat_bulan", r.penghematanTahun / 12, "rp"],
    rinci: [
      ["kwp", r.kwp, "kwp", 1], ["luas", r.luasM2, "m2", 0], ["produksi", r.produksiKwhTahun, "kwh_tahun", 0],
      ["pakai_sendiri", r.pakaiSendiriKwhTahun, "kwh_tahun", 0], ["capex", r.capex, "rp"], ["om", r.omTahun, "rp_tahun"],
      ["hemat_bersih", r.penghematanBersihTahun, "rp_tahun"], ["balik", r.balikModalTahun, "tahun", 1],
      ["tagihan_sesudah", sesudah, "rp_bulan"], ...(r.rekeningMinimumBulan ? [["rek_minimum", r.rekeningMinimumBulan, "rp_bulan"]] : []),
    ],
    batang: { judul: "tagihan_bulan", sat: "rp", baris: [["sebelum", tagihan], ["sesudah", sesudah]] },
    catatan: [...catatan, r.melebihiDaya && ["lewat_daya"], r.terbatasAtap && ["dibatasi_atap"], r.balikModalTahun == null && ["tak_balik"]].filter(Boolean),
  };
}

export const ALAT_SURYA = [
  {
    id: "B01", ikon: "panel-surya", untuk: "warga", data: ["plts_atap_hitung", "hitung_asumsi", "potensi_atlas", "plts_atap"], rumus: 3,
    medan: (D, v) => [
      { k: "gol", nilai: golAwal(D).id, opsi: tarifRumah(D).map((x) => ({ v: x.id, teks: x.golongan })) },
      { k: "tagihan", nilai: 1500000, sat: "rp_bulan" },
      { k: "daya", nilai: dayaGol(golRumah(D, v?.gol)), sat: "va", ikut: "gol" },
      prov(D), { k: "luas", nilai: contohAtap("luas"), sat: "m2" }, ...medanAsumsi(D, "rumah"),
    ],
    hitung: (v, D) => hasilPlts(atapRumah(v, D), v.tagihan, [["seperti_hitung"], catatanKuota(D, v.prov)]),
    sumber: (D) => [{ k: "tarif_esdm", tahun: 2026, url: tarifRumah(D)[0].sumber_url }, ...SUMBER_PLTS(D)],
  },
  {
    id: "B02", ikon: "pabrik", untuk: "industri", data: ["plts_atap_hitung", "hitung_asumsi", "plts_atap"], rumus: 3,
    medan: (D, v) => {
      const a = D.hitung_asumsi.asumsi["tarif_" + (v?.gol ?? "i3")], s = D.hitung_asumsi.sumber.find((x) => x.id === a.sumber_id);
      return [
        { k: "gol", nilai: "i3", opsi: [{ v: "i3", teks: "I-3" }, { v: "i4", teks: "I-4" }] },
        { k: "tagihan", nilai: 500000000, sat: "rp_bulan" },
        { k: "tarif", nilai: a.nilai, sat: "rp_kwh", ikut: "gol", asal: { sumber: s.judul, tahun: a.tanggal.slice(0, 4), url: s.url, tingkat: a.tingkat_bukti } },
        { k: "daya", nilai: 1000, sat: "kva" },
        prov(D), { k: "luas", nilai: contohUsaha("luas"), sat: "m2" }, ...medanAsumsi(D, "industri"),
      ];
    },
    hitung: (v, D) => hasilPlts(lengkap(v) && v.luas > 0 && hitungPltsAtap({
      tarif: v.tarif, luas: v.luas, tagihan: v.tagihan, pvout: pvout(D, v.prov), asumsi: asumsiUbah(D, "industri", v), kelompok: "industri",
      daya: v.daya * 1000, minimum: v.bayar !== "pra", ppj: v.ppj,
    }), v.tagihan, [catatanKuota(D, v.prov)]),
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
        { k: "solar", nilai: A.solar.nilai, sat: "rp_liter", asal: A.solar },
        { k: "sfc", nilai: d.asumsi.sfc_l_kwh, sat: "l_kwh", asal },
        { k: "om", nilai: A.om_diesel.nilai, sat: "rp_kwh", asal: A.om_diesel },
        { k: "ebt", nilai: Math.round((d.asumsi.biaya_sen_usd_kwh.dasar / 100) * A.kurs.nilai), sat: "rp_kwh", asal },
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
