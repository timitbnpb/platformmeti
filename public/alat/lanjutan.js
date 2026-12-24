/* Alat lanjutan: C01 CBAM, C02 emisi Cakupan 2, C03 PPA atau beli, C04 biaya memiliki PLTS, C05 baterai cadangan, C06 geser beban puncak. */
import { cbam, naikanBaku, FAKTOR_CBAM, cakupan2, ppaBeli, milikPlts, cadangan, geserPuncak } from "../inti/alat_rumus_lanjut.js";
import { grid, faktorGrid, SUMBER_GRID } from "./investor.js";

export const dari = (A, k, a, sat, lain) => ({ k, nilai: A[a].nilai, sat, asal: A[a], ...lain });
export const prov = (D) => ({ k: "prov", nilai: "31", opsi: D.plts_atap_hitung.provinsi.map((p) => ({ v: p.kode, teks: p.provinsi })) });
export const pvout = (D, kode) => D.plts_atap_hitung.provinsi.find((p) => p.kode === kode)?.pvout_kwh_per_kwp_tahun;
export const GSA = { judul: "Global Solar Atlas, PVOUT", url: "https://globalsolaratlas.info/" };
export const tarifRumah = (D) => {
  const r = D.plts_atap_hitung.tarif.find((x) => x.kelompok === "rumah tangga");
  return { k: "tarif", nilai: r.tarif_idr_per_kwh, sat: "rp_kwh", asal: { sumber: `Kementerian ESDM, ${r.golongan}`, tahun: r.periode.slice(0, 4), url: r.sumber_url } };
};
/* asumsi hipotesis bersama kalkulator PLTS atap */
export const atap = (D, k, kel, kunci, sat, lain) => ({ k, nilai: D.plts_atap_hitung.asumsi[kel][kunci].nilai, sat, asal: { hipotesis: true, tahun: D.plts_atap_hitung.dibangun_pada.slice(0, 4) }, ...lain });
/* biaya sistem baterai: rata-rata dunia skala utilitas (IRENA) x kurs harian; perkiraan, bukan harga pasar Indonesia */
export const hargaBaterai = (D, k) => {
  const s = D.pasar.sistem_baterai, b = s.titik.at(-1);
  return { k, nilai: Math.round((b.y * D.pasar.kurs.terakhir.nilai) / 1000) * 1000, sat: "rp_kwh_bat", asal: { sumber: s.sumber.judul.split(" (")[0], tahun: String(b.x), url: s.sumber.url, tingkat: "est" } };
};

/* Nilai baku Indonesia tanpa kenaikan (tCO2e/t), Lampiran I Peraturan (EU) 2025/2621; tolok ukur Kolom B Peraturan (EU) 2025/2620, [2026-27, 2028-30]. Dibaca 25 Des 2026.
   Baja: jalur BF/BOF; aluminium: primer. Koreksi (EU) 2026/1740 tidak mengubah lima angka Indonesia ini. */
const BARANG = {
  feronikel: { baku: 6.15, tolok: [2.39, 2.295] },
  baja_setengah: { baku: 8.23, tolok: [1.364, 1.364] },
  baja_nirkarat: { baku: 8.67, tolok: [1.189, 1.151] },
  aluminium: { baku: 1.7, tolok: [1.423, 1.423] },
  amonia: { baku: 2.28, tolok: [1.522, 1.522], pupuk: true },
  lain: { baku: null, tolok: [null, null] },
};
const PLN_TARIF = "https://www.pln.co.id/webapi/media/file/webkorp/asset/TARIFF-ADJUSTMENT-Okt-Des-2026.pdf";
const EU_BAKU = "https://eur-lex.europa.eu/eli/reg_impl/2025/2621/oj", EU_TOLOK = "https://eur-lex.europa.eu/eli/reg_impl/2025/2620/oj";

export const ALAT_LANJUTAN = [
  {
    id: "C01", ikon: "kapal", untuk: "industri", data: ["alat_asumsi"], rumus: 4,
    medan: (D, v) => {
      const A = D.alat_asumsi.asumsi, b = BARANG[v.barang ?? "feronikel"], th = Number(v.th_cbam ?? 2026);
      return [
        { k: "barang", nilai: "feronikel", opsi: Object.keys(BARANG).map((x) => ({ v: x, k: "cbam_" + x })) },
        { k: "th_cbam", nilai: "2026", opsi: Object.keys(FAKTOR_CBAM).map((x) => ({ v: x, teks: x })) },
        { k: "ton", nilai: 1000, sat: "ton_tahun" },
        { k: "emisi_nyata", nilai: null, sat: "tco2_t" },
        { k: "emisi_baku", nilai: b.baku, sat: "tco2_t", ikut: "barang", asal: b.baku == null ? undefined : { sumber: "Implementing Regulation (EU) 2025/2621", tahun: "2025", url: EU_BAKU } },
        { k: "tolok", nilai: b.tolok[th <= 2027 ? 0 : 1], sat: "tco2_t", ikut: "barang", asal: b.tolok[0] == null ? undefined : { sumber: "Implementing Regulation (EU) 2025/2620", tahun: "2025", url: EU_TOLOK } },
        dari(A, "harga_cbam", "harga_cbam", "eur_t"), dari(A, "kurs_eur", "kurs_eur", "rp_eur"),
      ];
    },
    hitung: (v) => {
      const tahun = Number(v.th_cbam), sama = { ton: v.ton, tolok: v.tolok, tahun, harga: v.harga_cbam, kurs: v.kurs_eur };
      const naik = naikanBaku(tahun, BARANG[v.barang].pupuk), baku = v.emisi_baku == null ? null : v.emisi_baku * (1 + naik / 100);
      const nyata = cbam({ ...sama, emisi: v.emisi_nyata }), pakaiBaku = cbam({ ...sama, emisi: baku }), r = nyata || pakaiBaku;
      return r && {
        utama: [nyata ? "cbam_nyata" : "cbam_baku", r.rp, "rp_tahun"],
        rinci: [
          ["cbam_eur", r.eur, "eur_tahun", 0], ["sertifikat", r.sertifikat, "sertifikat", 0], ["emisi_dibayar", r.bayar, "tco2_t", 3], ["porsi_dibayar", r.porsi, "persen", 1],
          ["jatah_gratis", r.jatah, "tco2_t", 3], ["baku_naik", baku, "tco2_t", 3], ["cbam_per_ton", v.ton > 0 ? r.rp / v.ton : null, "rp_ton"],
          nyata && pakaiBaku && ["hemat_data", pakaiBaku.rp - nyata.rp, "rp_tahun"],
        ].filter(Boolean),
        batang: nyata && pakaiBaku ? { judul: "cbam_banding", sat: "rp", baris: [["pakai_nyata", nyata.rp], ["pakai_baku", pakaiBaku.rp]] } : undefined,
        catatan: [["cbam_importir"], !nyata && ["cbam_isi_nyata"], tahun > 2026 && ["cbam_harga_tetap"], tahun > 2030 && ["cbam_tolok_lama"], ["cbam_usulan"]].filter(Boolean),
      };
    },
    sumber: () => [
      { judul: "Directive (EU) 2023/959", tahun: 2023, url: "https://eur-lex.europa.eu/eli/dir/2023/959/oj" },
      { judul: "Implementing Decision (EU) 2026/1862", tahun: 2026, url: "https://eur-lex.europa.eu/eli/dec_impl/2026/1862/oj" },
      { judul: "Regulation (EU) 2023/956 (CBAM)", tahun: 2023, url: "https://eur-lex.europa.eu/eli/reg/2023/956/oj" },
    ],
  },
  {
    id: "C02", ikon: "gedung", untuk: "industri", data: ["karbon_pasar"], rumus: 3,
    medan: (D) => [
      { k: "listrik", nilai: 10000000, sat: "kwh_tahun" }, { k: "plts_pakai", nilai: 1000000, sat: "kwh_tahun" },
      { k: "rec_punya", nilai: 2000, sat: "rec_tahun" }, grid(D),
    ],
    hitung: (v, D) => {
      if (v.listrik == null || v.plts_pakai == null) return null;
      const fe = faktorGrid(D, v.grid)?.intensitas_t_per_mwh, r = cakupan2({ mwh: v.listrik / 1000, plts: v.plts_pakai / 1000, rec: v.rec_punya, fe });
      return r && {
        utama: ["c2_pasar", r.pasar, "t_tahun", 0],
        rinci: [["c2_lokasi", r.lokasi, "t_tahun", 0], ["listrik_beli", r.beli, "mwh_tahun", 0], ["listrik_tanpa_rec", r.sisa, "mwh_tahun", 0], ["fe", fe, "tco2_mwh", 2]],
        batang: { judul: "c2_banding", sat: "t_tahun", baris: [["c2_lokasi", r.lokasi], ["c2_pasar", r.pasar]] },
        catatan: [["c2_dua_angka"], ["c2_campuran"], r.recLebih > 0 && ["c2_rec_lebih"], ["fe_turunan"]].filter(Boolean),
      };
    },
    sumber: (D) => [{ judul: "GHG Protocol, Scope 2 Guidance", tahun: 2015, url: "https://ghgprotocol.org/scope-2-guidance" }, ...SUMBER_GRID(D)],
  },
  {
    id: "C03", ikon: "transaksi", untuk: "industri", data: ["plts_atap_hitung", "alat_asumsi"], rumus: 4,
    medan: (D) => {
      const A = D.alat_asumsi.asumsi;
      return [
        { k: "ukuran_kwp", nilai: 1000, sat: "kwp" }, prov(D),
        { k: "tarif_ppa", nilai: null, sat: "rp_kwh" }, { k: "naik_ppa", nilai: 0, sat: "persen_tahun" }, dari(A, "tenor", "tenor_ppa", "tahun", { lb: "tenor_ppa", min: 1, maks: 40 }),
        atap(D, "harga", "industri", "harga_per_kwp_idr", "rp_kwp"), atap(D, "om", "industri", "om_persen_per_tahun", "persen_tahun", { lb: "om_persen", maks: 100 }),
        atap(D, "disk", "umum", "diskonto_persen", "persen"),
      ];
    },
    hitung: (v, D) => {
      const u = D.plts_atap_hitung.asumsi.umum;
      const r = ppaBeli({
        kwp: v.ukuran_kwp, pvout: pvout(D, v.prov), tarif: v.tarif_ppa, naik: v.naik_ppa, harga: v.harga, om: v.om, tenor: v.tenor, diskonto: v.disk,
        susut: u.degradasi_persen_per_tahun.nilai, inverterTahun: u.ganti_inverter_tahun.nilai, inverterPersen: u.ganti_inverter_persen_capex.nilai,
      });
      const ada = r?.ppa != null;
      return r && {
        utama: ada ? ["selisih_ppa", r.selisih, "rp"] : ["ppa_impas", r.impas, "rp_kwh", 0],
        rinci: [["biaya_beli", r.beli, "rp"], ada && ["biaya_ppa", r.ppa, "rp"], ada && ["ppa_impas", r.impas, "rp_kwh", 0], ["modal", r.modal, "rp"]].filter(Boolean),
        batang: ada ? { judul: "biaya_kini", sat: "rp", baris: [["biaya_ppa", r.ppa], ["biaya_beli", r.beli]] } : undefined,
        catatan: [!ada && ["ppa_isi_tarif"], ada && [r.selisih > 0 ? "ppa_lebih_mahal" : "ppa_lebih_murah"], ["ppa_sisa_umur"], ["ppa_pajak"]].filter(Boolean),
      };
    },
    sumber: () => [GSA],
  },
  {
    id: "C04", ikon: "beranda", untuk: "warga", data: ["plts_atap_hitung", "alat_asumsi", "pasar"], rumus: 4,
    medan: (D) => {
      const A = D.alat_asumsi.asumsi;
      return [
        { k: "ukuran_kwp", nilai: 5, sat: "kwp" }, prov(D), tarifRumah(D),
        atap(D, "harga", "rumah", "harga_per_kwp_idr", "rp_kwp"), atap(D, "porsi", "rumah", "pakai_sendiri_persen", "persen", { maks: 100 }),
        atap(D, "om", "rumah", "om_persen_per_tahun", "persen_tahun", { lb: "om_persen", maks: 100 }), atap(D, "susut", "umum", "degradasi_persen_per_tahun", "persen_tahun", { maks: 100 }),
        atap(D, "inv_th", "umum", "ganti_inverter_tahun", "tahun"), atap(D, "inv_persen", "umum", "ganti_inverter_persen_capex", "persen", { maks: 100 }),
        { k: "bat_kwh", nilai: 0, sat: "kwh" }, hargaBaterai(D, "harga_bat"), dari(A, "bat_th", "umur_baterai", "tahun", { min: 1 }),
        atap(D, "umur", "umum", "umur_tahun", "tahun", { min: 1, maks: 100 }), dari(A, "disk_riil", "diskonto_riil", "persen"),
      ];
    },
    hitung: (v, D) => {
      const r = milikPlts({
        kwp: v.ukuran_kwp, pvout: pvout(D, v.prov), harga: v.harga, om: v.om, susut: v.susut, porsi: v.porsi, tarif: v.tarif, umur: v.umur, diskonto: v.disk_riil,
        inverterTahun: v.inv_th, inverterPersen: v.inv_persen, baterai: v.bat_kwh, hargaBaterai: v.harga_bat, bateraiTahun: v.bat_th,
      });
      return r && {
        utama: ["biaya_per_kwh", r.perKwh, "rp_kwh", 0],
        rinci: [["biaya_umur", r.total, "rp"], ["modal", r.modal, "rp"], ["rawat_umur", r.rawat, "rp"], ["ganti_umur", r.ganti, "rp"], ["kwh_umur", r.kwh, "kwh", 0], ["npv", r.npv, "rp"], ["balik", r.balik, "tahun", 1]],
        batang: { judul: "susunan_biaya", sat: "rp", baris: [["modal", r.modal], ["rawat_umur", r.rawat], ["ganti_umur", r.ganti]] },
        catatan: [["riil"], v.bat_kwh > 0 && ["baterai_utilitas"], r.balik == null && ["tak_balik"]].filter(Boolean),
      };
    },
    sumber: () => [GSA],
  },
  {
    id: "C05", ikon: "petir", untuk: "umum", data: ["alat_asumsi"], rumus: 3,
    medan: (D) => {
      const A = D.alat_asumsi.asumsi;
      return [
        { k: "beban", nilai: 2, sat: "kw" }, { k: "jam_padam", nilai: 4, sat: "jam" },
        dari(A, "dod", "dod", "persen", { maks: 100 }), dari(A, "effb", "eff_baterai", "persen", { maks: 100 }), dari(A, "lebih", "cadangan_inverter", "persen"),
      ];
    },
    hitung: (v) => {
      const r = cadangan({ beban: v.beban, jam: v.jam_padam, dod: v.dod, effb: v.effb, lebih: v.lebih });
      return r && { utama: ["baterai", r.kwh, "kwh", 1], rinci: [["listrik_terpakai", r.pakai, "kwh", 1], ["rugi_inverter", r.rugi, "kwh", 1], ["inverter_kw", r.inverter, "kw", 1]], catatan: [["cadangan_motor"]] };
    },
    sumber: () => [],
  },
  {
    id: "C06", ikon: "baterai", untuk: "industri", data: ["kembaran/deret", "pasar", "alat_asumsi"], rumus: 4,
    medan: (D) => {
      const A = D.alat_asumsi.asumsi, T = D["kembaran/deret"].tarif, i3 = T.golongan.find((g) => /^I-3/.test(g.kode));
      const pln = { sumber: `PLN, ${i3.kode}`, tahun: String(T.berlaku.tahun), url: PLN_TARIF };
      return [
        { k: "bat_kwh", nilai: 1000, sat: "kwh" }, { k: "lwbp", nilai: i3.lwbp_rp_per_kwh, sat: "rp_kwh", asal: pln }, { k: "k_wbp", nilai: 1.4, sat: "kali", min: 1, asal: pln },
        dari(A, "siklus", "siklus_tahun", "siklus_tahun", { maks: 1000 }), dari(A, "dod", "dod", "persen", { maks: 100 }), dari(A, "eff_rt", "eff_pulang_pergi", "persen", { maks: 100 }),
        hargaBaterai(D, "harga_bat"), dari(A, "om", "om_baterai", "persen_tahun", { lb: "om_persen", maks: 100 }), dari(A, "bat_th", "umur_baterai", "tahun", { min: 1, maks: 100 }),
      ];
    },
    hitung: (v) => {
      const r = geserPuncak({ kwh: v.bat_kwh, dod: v.dod, siklus: v.siklus, eff: v.eff_rt, lwbp: v.lwbp, k: v.k_wbp, harga: v.harga_bat, om: v.om, umur: v.bat_th });
      return r && {
        utama: ["hemat_bersih", r.bersih, "rp_tahun"],
        rinci: [["hemat_kotor", r.kotor, "rp_tahun"], ["om", r.rawat, "rp_tahun"], ["modal", r.modal, "rp"], ["listrik_lepas", r.lepas, "kwh_tahun", 0], ["listrik_isi", r.isi, "kwh_tahun", 0], ["selisih_impas", r.selisihImpas, "rp_kwh", 0], ["balik", r.balik, "tahun", 1]],
        catatan: [["k_wbp"], ["puncak_kva"], ["baterai_utilitas"], (r.balik == null || r.balik > v.bat_th) && ["baterai_tak_balik"]].filter(Boolean),
      };
    },
    sumber: () => [],
  },
];
