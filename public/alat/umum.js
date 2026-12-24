/* Alat umum, warga, dan desa: B06, B08, B10, B12. */
import { konversi, SATUAN_GJ, biayaKendaraan, biogasTernak, biogasPome } from "../inti/alat_rumus.js";
import { energiTahun, emisiDihindari } from "../inti/karbon_rumus.js";
import { grid, faktorGrid, SUMBER_GRID } from "./investor.js";

const dari = (A, k, a, sat, lain) => ({ k, nilai: A[a].nilai, sat, asal: A[a], ...lain });

export const ALAT_UMUM = [
  {
    id: "B06", ikon: "daur", untuk: "umum", data: ["karbon_pasar", "alat_asumsi"], rumus: 2,
    medan: (D) => [{ k: "mw", nilai: 10, sat: "mw" }, dari(D.alat_asumsi.asumsi, "fk", "fk_plts", "persen", { maks: 100 }), grid(D)],
    hitung: (v, D) => {
      const g = faktorGrid(D, v.grid), mwh = energiTahun(v.mw, v.fk), t = emisiDihindari(mwh, g?.intensitas_t_per_mwh);
      return t == null ? null : { utama: ["tco2", t, "t_tahun", 0], rinci: [["mwh", mwh, "mwh_tahun", 0], ["fe", g.intensitas_t_per_mwh, "tco2_mwh", 2], ["tahun_data", String(g.tahun), "teks"]], catatan: [["fe_turunan"]] };
    },
    sumber: SUMBER_GRID,
  },
  {
    id: "B08", ikon: "banding", untuk: "umum", data: [], rumus: 2,
    medan: () => {
      const opsi = Object.keys(SATUAN_GJ).map((x) => ({ v: x, teks: x }));
      return [{ k: "n", nilai: 1, sat: "" }, { k: "dari", nilai: "GWh", opsi }, { k: "ke", nilai: "SBM", opsi }];
    },
    hitung: (v) => {
      const h = konversi(v.n, v.dari, v.ke);
      return h == null ? null : { utama: ["hasil", h, "=" + v.ke, 3], rinci: Object.keys(SATUAN_GJ).filter((x) => x !== v.ke).map((x) => ["=" + x, konversi(v.n, v.dari, x), "=" + x, 3]), catatan: [] };
    },
    sumber: () => [
      { judul: "IEA, Unit converter", url: "https://www.iea.org/data-and-statistics/data-tools/unit-converter" },
      { judul: "US EIA, Glossary: barrel of oil equivalent", url: "https://www.eia.gov/tools/glossary/index.php?id=Barrel%20of%20oil%20equivalent" },
    ],
  },
  {
    id: "B10", ikon: "mobil", untuk: "warga", data: ["plts_atap_hitung", "alat_asumsi"], rumus: 3,
    medan: (D) => {
      const A = D.alat_asumsi.asumsi, r = D.plts_atap_hitung.tarif.find((x) => x.kelompok === "rumah tangga");
      return [
        { k: "km", nilai: 1000, sat: "km_bulan" }, dari(A, "kml", "ev_kml", "km_l"), dari(A, "bensin", "bensin", "rp_liter"), dari(A, "kwh100", "ev_kwh100", "kwh_100km"),
        { k: "tarif", nilai: r.tarif_idr_per_kwh, sat: "rp_kwh", asal: { sumber: `ESDM, ${r.golongan}`, tahun: r.periode.slice(0, 4), url: r.sumber_url } },
        dari(A, "rugi", "ev_rugi", "persen"), { k: "selisih", nilai: 0, sat: "rp" },
      ];
    },
    hitung: (v) => {
      const r = biayaKendaraan({ km: v.km, kmPerLiter: v.kml, bensin: v.bensin, kwh100: v.kwh100, tarif: v.tarif, rugi: v.rugi });
      return r && {
        utama: ["hemat_bulan", r.hemat, "rp"],
        rinci: [
          ["biaya_bbm", r.bbm, "rp_bulan"], ["biaya_listrik", r.listrik, "rp_bulan"], ["liter", r.liter, "liter_bulan", 1], ["kwh_bulan", r.kwh, "kwh_bulan", 0],
          ["hemat_tahun", r.hemat * 12, "rp"], v.selisih > 0 && ["balik", r.hemat > 0 ? v.selisih / (r.hemat * 12) : null, "tahun", 1],
        ].filter(Boolean),
        batang: { judul: "biaya_bulan", sat: "rp", baris: [["bensin", r.bbm], ["listrik", r.listrik]] },
        catatan: [["ev_hanya_energi"]],
      };
    },
    sumber: () => [],
  },
  {
    id: "B12", ikon: "bioenergi", untuk: "desa", data: ["riset/biomassa", "alat_asumsi"], rumus: 4,
    medan: (D, v) => {
      const A = D.alat_asumsi.asumsi, f = D["riset/biomassa"].faktor, src = D["riset/biomassa"].sumber.find((s) => s.id === "iea-bioenergy-stichnothe");
      const iea = { sumber: src.judul, tahun: String(src.tahun), url: src.url, tingkat: "est" };
      const jenis = { k: "jenis", nilai: "ternak", opsi: ["ternak", "pome"].map((x) => ({ v: x, k: "jenis_" + x })) };
      return (v.jenis ?? "ternak") === "pome"
        ? [jenis, { k: "tph", nilai: 60, sat: "ton_jam" }, dari(A, "jam", "pks_jam", "jam_hari", { maks: 24 }), dari(A, "hari", "pks_hari", "hari_tahun", { maks: 366 }),
          { k: "pome", nilai: f.pome_m3_per_t_tbs, sat: "m3_ton", asal: iea }, { k: "gj", nilai: f.pome_gj_per_m3_biogas, sat: "gj_m3", asal: iea }, dari(A, "effp", "pome_eff", "persen", { maks: 100 })]
        : [jenis, { k: "ekor", nilai: 50, sat: "ekor" }, dari(A, "gas", "sapi_gas", "m3_ekor"), dari(A, "metana", "metana", "persen", { maks: 100 }), dari(A, "eff", "genset_eff", "persen", { maks: 100 })];
    },
    hitung: (v) => {
      if (v.jenis === "pome") {
        const r = biogasPome({ tph: v.tph, jam: v.jam, hari: v.hari, pomePerTbs: v.pome, gjPerM3: v.gj, eff: v.effp });
        return r && { utama: ["daya_rata", r.kw, "kw", 0], rinci: [["pome_hari", r.pome, "m3_hari", 0], ["listrik_hari", r.kwhHari, "kwh_hari", 0], ["mwh", r.mwhTahun, "mwh_tahun", 0]], catatan: [["pome_hipotesis"]] };
      }
      const r = biogasTernak({ ekor: v.ekor, gasPerEkor: v.gas, metana: v.metana, eff: v.eff });
      return r && { utama: ["listrik_hari", r.kwhHari, "kwh_hari", 1], rinci: [["biogas_hari", r.m3, "m3_hari", 1], ["daya_rata", r.kw, "kw", 1], ["lpg_setara", r.lpgKg, "kg_hari", 1]], catatan: [["lpg_atau_listrik"]] };
    },
    sumber: () => [{ judul: "IPCC 2006 Guidelines, Vol. 2 Energy", tahun: 2006, url: "https://www.ipcc-nggip.iges.or.jp/public/2006gl/vol2.html" }],
  },
];
