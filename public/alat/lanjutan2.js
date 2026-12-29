/* Alat lanjutan: C07 cuci panel, C08 rasio performa, C09 DC/AC dan string, C10 iuran desa, C11 pompa surya, C12 banding vendor. */
import { cuciPanel, rasioPerforma, rasioDcAc, iuranDesa, pompaSurya, bandingVendor } from "../inti/alat_rumus_lanjut.js";
import { dari, prov, pvout, GSA, tarifRumah, atap, hargaBaterai } from "./lanjutan.js";

const VENDOR = ["a", "b", "c"];
/* kisaran harga pasang (Rp juta per kW) per kelompok pemakai */
const kisaran = (D, kelas) => D.biaya_bangun.skala.find((s) => s.id === "plts-atap-" + kelas).capex_rp_juta_kw;

export const ALAT_LANJUTAN2 = [
  {
    id: "C07", ikon: "panel-surya", untuk: "umum", data: ["plts_atap_hitung", "alat_asumsi"], rumus: 3,
    medan: (D) => {
      const A = D.alat_asumsi.asumsi;
      return [{ k: "ukuran_kwp", nilai: 100, sat: "kwp" }, prov(D), tarifRumah(D), dari(A, "laju", "laju_kotor", "persen_hari", { maks: 100 }), dari(A, "biaya_cuci", "biaya_cuci", "rp_kwp")];
    },
    hitung: (v, D) => {
      const r = cuciPanel({ kwp: v.ukuran_kwp, pvout: pvout(D, v.prov), tarif: v.tarif, laju: v.laju, biayaKwp: v.biaya_cuci });
      return r && {
        utama: ["selang_cuci", r.selang, "hari", 0],
        rinci: [["cuci_setahun", r.kali, "kali", 1], ["biaya_sekali", r.cuci, "rp"], ["nilai_harian", r.nilaiHari, "rp_hari"], ["turun_cuci", r.turun, "persen", 1]],
        batang: { judul: "per_tahun", sat: "rp", baris: [["biaya_cuci_tahun", r.biayaTahun], ["hilang_kotor", r.hilangTahun]] },
        catatan: [["cuci_hujan"], ["cuci_aman"]],
      };
    },
    sumber: () => [GSA],
  },
  {
    id: "C08", ikon: "insight", untuk: "umum", data: ["alat_asumsi"], rumus: 3,
    medan: (D) => {
      const A = D.alat_asumsi.asumsi;
      return [
        { k: "kwh_bln", nilai: 12000, sat: "kwh_bulan" }, { k: "ukuran_kwp", nilai: 100, sat: "kwp" }, { k: "iradiasi", nilai: 150, sat: "kwh_m2_bulan" },
        dari(A, "pr_baik", "pr_baik", "persen", { maks: 100 }), dari(A, "pr_periksa", "pr_periksa", "persen", { maks: 100 }),
      ];
    },
    hitung: (v) => {
      const r = rasioPerforma({ kwh: v.kwh_bln, kwp: v.ukuran_kwp, iradiasi: v.iradiasi, baik: v.pr_baik, periksa: v.pr_periksa });
      return r && {
        utama: ["pr", r.pr, "persen", 1],
        rinci: [["produksi_ideal", r.ideal, "kwh_bulan", 0], ["hasil_kwp", r.hasilKwp, "kwh_kwp_bulan", 0], ["kurang_pr", r.hilang, "kwh_bulan", 0]],
        catatan: [r.nilai && ["pr_" + r.nilai], ["pr_iradiasi"]].filter(Boolean),
      };
    },
    sumber: () => [],
  },
  {
    id: "C09", ikon: "sistem-listrik", untuk: "industri", data: ["alat_asumsi"], rumus: 4,
    medan: (D) => {
      const A = D.alat_asumsi.asumsi;
      return [
        { k: "panel_n", nilai: 200, sat: "panel" }, dari(A, "wp", "panel_wp", "wp"), { k: "ac", nilai: 100, sat: "kw" },
        dari(A, "voc", "voc_panel", "volt"), dari(A, "turun_voc", "turun_voc", "persen_c", { maks: 100 }), dari(A, "tmin", "suhu_min", "c", { min: -60, maks: 60 }), dari(A, "vmaks", "volt_maks", "volt"),
      ];
    },
    hitung: (v) => {
      const r = rasioDcAc({ panel: v.panel_n, wp: v.wp, ac: v.ac, voc: v.voc, turunV: v.turun_voc, tmin: v.tmin, vmaks: v.vmaks });
      return r && {
        utama: ["dc_ac", r.rasio, "kali", 2],
        rinci: [["daya_dc", r.dc, "kwp", 1], ["daya_kuota", v.ac, "kw", 1], ["voc_dingin", r.vocDingin, "volt", 1], ["panel_string", r.maks, "panel", 0], ["jumlah_string", r.string, "string", 0]],
        catatan: [["kuota_inverter"], ["string_lembar"], r.maks < 1 && ["string_nol"]].filter(Boolean),
      };
    },
    sumber: () => [{ judul: "Permen ESDM 2/2024", tahun: 2024, url: "/regulasi?id=permen-esdm-2-2024" }],
  },
  {
    id: "C10", ikon: "desa", untuk: "desa", data: ["pasar", "alat_asumsi"], rumus: 4,
    medan: (D) => {
      const A = D.alat_asumsi.asumsi;
      return [
        { k: "kk", nilai: 100, sat: "kk", min: 1 }, { k: "kk_ringan", nilai: 20, sat: "kk" }, { k: "porsi_ringan", nilai: 50, sat: "persen", maks: 100 },
        dari(A, "operator", "operator_desa", "rp_bulan"), dari(A, "rawat", "rawat_desa", "rp_bulan"),
        { k: "bat_kwh", nilai: 100, sat: "kwh" }, hargaBaterai(D, "harga_bat"), dari(A, "bat_th", "umur_baterai", "tahun", { min: 1 }), dari(A, "tunggak", "tunggakan", "persen", { maks: 99 }),
      ];
    },
    hitung: (v) => {
      if (v.bat_kwh == null || v.harga_bat == null) return null;
      const r = iuranDesa({ operator: v.operator, rawat: v.rawat, baterai: v.bat_kwh * v.harga_bat, umurBat: v.bat_th, kk: v.kk, ringan: v.kk_ringan, porsi: v.porsi_ringan, tunggak: v.tunggak });
      return r && {
        utama: ["iuran_penuh", r.penuh, "rp_bulan"],
        rinci: [["iuran_ringan", r.ringan, "rp_bulan"], ["biaya_kk", r.rata, "rp_bulan"], ["biaya_kelola", r.total, "rp_bulan"], ["tagihan_terbit", r.tagihan, "rp_bulan"]],
        batang: { judul: "susunan_biaya", sat: "rp_bulan", baris: [["operator", v.operator], ["rawat", v.rawat], ["cadangan_bat", r.cadangan]] },
        catatan: [["iuran_musyawarah"], ["baterai_utilitas"]],
      };
    },
    sumber: () => [],
  },
  {
    id: "C11", ikon: "air-energi", untuk: "desa", data: ["plts_atap_hitung", "dedieselisasi", "alat_asumsi"], rumus: 4,
    medan: (D, v) => {
      const A = D.alat_asumsi.asumsi, d = D.dedieselisasi, asal = { hipotesis: true, tahun: d.dibangun_pada.slice(0, 4) };
      const pv = pvout(D, v.prov ?? "31");
      return [
        { k: "debit_hari", nilai: 50, sat: "m3_hari" }, { k: "angkat", nilai: 30, sat: "m" }, prov(D),
        { k: "psh", nilai: pv == null ? null : Math.round((pv / 365) * 100) / 100, sat: "jam_hari", maks: 24, ikut: "prov", asal: { sumber: GSA.judul, url: GSA.url, tingkat: "est" } },
        dari(A, "eta_pompa", "eff_pompa", "persen", { maks: 100 }), dari(A, "effs", "eff_kendali", "persen", { lb: "effk", maks: 100 }), { k: "hari_pakai", nilai: 300, sat: "hari_tahun", maks: 366 },
        { k: "sfc", nilai: d.asumsi.sfc_l_kwh, sat: "l_kwh", asal }, { k: "solar", nilai: d.harga_solar.rp_per_liter, sat: "rp_liter", asal },
      ];
    },
    hitung: (v) => {
      const r = pompaSurya({ debit: v.debit_hari, head: v.angkat, eta: v.eta_pompa, psh: v.psh, effs: v.effs, hari: v.hari_pakai, sfc: v.sfc, solar: v.solar });
      return r && {
        utama: ["kwp", r.kwp, "kwp", 1],
        rinci: [["listrik_hari", r.kwhHari, "kwh_hari", 1], ["daya_pompa", r.kw, "kw", 1], ["solar_hemat", r.liter, "liter_tahun", 0], ["hemat_tahun", r.hemat, "rp"]],
        catatan: [["pompa_head"], ["pompa_air"]],
      };
    },
    sumber: () => [GSA],
  },
  {
    id: "C12", ikon: "lelang", untuk: "warga", data: ["plts_atap_hitung", "biaya_bangun", "alat_asumsi"], rumus: 3,
    medan: (D, v) => {
      const kelas = v.kelas ?? "rumah", asal = { hipotesis: true, tahun: D.biaya_bangun.dibangun_pada.slice(0, 4) }, K = kisaran(D, kelas);
      return [
        { k: "kelas", nilai: "rumah", opsi: ["rumah", "industri"].map((x) => ({ v: x, k: "kelas_" + x })) }, prov(D),
        ...VENDOR.flatMap((x, i) => [{ k: "harga_" + x, nilai: [75e6, 60e6, 96e6][i], sat: "rp" }, { k: "kwp_" + x, nilai: [5, 5, 6][i], sat: "kwp" }]),
        { k: "bawah", nilai: K.rendah * 1e6, sat: "rp_kwp", ikut: "kelas", asal }, { k: "atas", nilai: K.tinggi * 1e6, sat: "rp_kwp", ikut: "kelas", asal },
        dari(D.alat_asumsi.asumsi, "umur", "umur_plts", "tahun", { min: 1, maks: 100 }), atap(D, "susut", "umum", "degradasi_persen_per_tahun", "persen_tahun", { maks: 100 }),
        atap(D, "om", "rumah", "om_persen_per_tahun", "persen_tahun", { lb: "om_persen", maks: 100 }),
      ];
    },
    hitung: (v, D) => {
      const r = bandingVendor(VENDOR.map((x) => ({ harga: v["harga_" + x], kwp: v["kwp_" + x] })), { pvout: pvout(D, v.prov), susut: v.susut, umur: v.umur, om: v.om, rendah: v.bawah, tinggi: v.atas });
      return r && {
        utama: ["termurah_kwh", r.terbaik.perKwh, "rp_kwh", 0],
        rinci: [["termurah", VENDOR[r.terbaik.i].toUpperCase(), "teks"], ...r.baris.flatMap((b) => [["kwp_vendor_" + VENDOR[b.i], b.perKwp, "rp_kwp", 0], ["kwh_vendor_" + VENDOR[b.i], b.perKwh, "rp_kwh", 0]])],
        batang: { judul: "banding_kwp", sat: "rp", baris: r.baris.map((b) => ["vendor_" + VENDOR[b.i], b.perKwp]) },
        catatan: [...r.baris.filter((b) => b.tanda).map((b) => [`vendor_${VENDOR[b.i]}_${b.tanda}`]), ["vendor_isi"]],
      };
    },
    sumber: () => [GSA],
  },
];
