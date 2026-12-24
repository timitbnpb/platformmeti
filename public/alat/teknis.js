/* Alat teknis: B13 mikrohidro, B14 angin, B15 cofiring, B16 lahan PLTS, B19 TKDN. */
import { mikrohidro, turbinAngin, cofiring, lahanPlts, tkdnGabung } from "../inti/alat_rumus.js";
import { ASUMSI, KURVA } from "../inti/kelayakan_rumus.js";

const HIP = { hipotesis: true };
const dari = (A, k, a, sat, lain) => ({ k, nilai: A[a].nilai, sat, asal: A[a], ...lain });
const bahan = (D) => Object.keys(D["riset/biomassa"].faktor.lhv_gj_per_t);
const median = (D, kat) => {
  const s = D.tkdn.baris.filter((b) => b.kategori === kat && b.tkdn_persen != null).map((b) => b.tkdn_persen).sort((a, b) => a - b);
  return s.length ? Math.round((s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2) : null;
};
/* kunci baris TKDN, nilai bawaan (Rp), kategori sertifikat untuk persen bawaan */
const BARIS = [["modul", 6e9, "modul_surya"], ["inverter", 1.5e9, "inverter"], ["bos", 2e9, null], ["jasa", 1.5e9, null]];

export const ALAT_TEKNIS = [
  {
    id: "B13", ikon: "hidro", untuk: "desa", data: ["alat_asumsi"], rumus: 2,
    medan: (D) => [
      { k: "debit", nilai: ASUMSI.mikrohidro.debit, sat: "m3_s" }, { k: "head", nilai: ASUMSI.mikrohidro.head, sat: "m" },
      dari(D.alat_asumsi.asumsi, "eta", "eff_air", "persen", { maks: 100 }), dari(D.alat_asumsi.asumsi, "fk", "fk_pltm", "persen", { maks: 100 }),
    ],
    hitung: (v) => {
      const r = mikrohidro(v);
      return r && { utama: ["daya_listrik", r.kw, "kw", 1], rinci: [["listrik_setahun", r.mwh, "mwh_tahun", 0]], catatan: [["hidro_survei"]] };
    },
    sumber: () => [],
  },
  {
    id: "B14", ikon: "angin", untuk: "investor", data: ["alat_asumsi"], rumus: 3,
    medan: (D) => {
      const tahun = D.alat_asumsi.dibangun_pada.slice(0, 4), asal = { ...HIP, tahun };
      return [
        { k: "mw", nilai: 20, sat: "mw" }, { k: "v", nilai: 6, sat: "m_s", maks: KURVA.vOut },
        { k: "ukur", nilai: 50, sat: "m", min: 1 }, { k: "hub", nilai: ASUMSI.pltb.hub, sat: "m", min: 1, asal },
        { k: "rugi", lb: "rugi_angin", nilai: ASUMSI.pltb.rugi * 100, sat: "persen", maks: 99, asal },
      ];
    },
    hitung: (v) => {
      const r = turbinAngin(v);
      return r && { utama: ["listrik_setahun", r.mwh, "mwh_tahun", 0], rinci: [["fk", r.fk, "persen", 1], ["v_hub", r.vHub, "m_s", 1]], catatan: [["angin_ukur"]] };
    },
    sumber: () => [],
  },
  {
    id: "B15", ikon: "pltu", untuk: "industri", data: ["riset/biomassa", "alat_asumsi"], rumus: 2,
    medan: (D, v) => {
      const A = D.alat_asumsi.asumsi, lhv = D["riset/biomassa"].faktor.lhv_gj_per_t, jenis = v.bahan ?? bahan(D)[0];
      const s = D["riset/biomassa"].sumber.find((x) => x.id === "iea-bioenergy-stichnothe");
      return [
        { k: "mw", nilai: 300, sat: "mw" }, dari(A, "fk", "fk_pltu", "persen", { maks: 100 }), dari(A, "eff", "eff_pltu", "persen", { maks: 100, lb: "eff_pltu" }),
        { k: "persen", nilai: 5, sat: "persen", maks: 100 },
        { k: "bahan", nilai: bahan(D)[0], opsi: bahan(D).map((x) => ({ v: x, k: "bahan_" + x })) },
        { k: "lhv", nilai: lhv[jenis], sat: "gj_t", ikut: "bahan", asal: { sumber: s.judul, tahun: String(s.tahun), url: s.url, tingkat: "est" } },
      ];
    },
    hitung: (v) => {
      const r = cofiring(v);
      return r && { utama: ["biomassa_tahun", r.ton, "t_biomassa", 0], rinci: [["biomassa_hari", r.tonHari, "t_hari", 0], ["listrik_setahun", r.mwh, "mwh_tahun", 0]], catatan: [["cofiring_energi"]] };
    },
    sumber: () => [],
  },
  {
    id: "B16", ikon: "peta", untuk: "desa", data: ["plts_atap_hitung", "alat_asumsi"], rumus: 3,
    medan: (D) => {
      const A = D.alat_asumsi.asumsi;
      return [
        { k: "mwp", nilai: 10, sat: "mwp" }, { k: "prov", nilai: "31", opsi: D.plts_atap_hitung.provinsi.map((p) => ({ v: p.kode, teks: p.provinsi })) },
        dari(A, "wp", "panel_wp", "wp"), dari(A, "ha", "ha_mwp", "ha_mwp"),
      ];
    },
    hitung: (v, D) => {
      const r = lahanPlts({ mwp: v.mwp, wp: v.wp, haPerMwp: v.ha, pvout: D.plts_atap_hitung.provinsi.find((p) => p.kode === v.prov)?.pvout_kwh_per_kwp_tahun });
      return r && { utama: ["lahan", r.ha, "ha", 1], rinci: [["panel", r.panel, "panel", 0], ["listrik_setahun", r.mwh, "mwh_tahun", 0]], catatan: [["lahan_cek"]] };
    },
    sumber: () => [{ judul: "Global Solar Atlas, PVOUT", url: "https://globalsolaratlas.info/" }],
  },
  {
    id: "B19", ikon: "pabrik", untuk: "industri", data: ["tkdn", "alat_asumsi"], rumus: 2,
    medan: (D) => {
      const tahun = D.tkdn.dibangun_pada.slice(0, 4), asal = { ...HIP, tahun: D.alat_asumsi.dibangun_pada.slice(0, 4) }, s = D.tkdn.sumber[0];
      return BARIS.flatMap(([k, nilai, kat]) => [
        { k: "n_" + k, nilai, sat: "rp" },
        { k: "t_" + k, nilai: kat ? median(D, kat) : 40, sat: "persen", maks: 100, asal: kat ? { sumber: s.judul, tahun, url: s.url } : asal },
      ]);
    },
    hitung: (v) => {
      const r = tkdnGabung(BARIS.map(([k]) => ({ nilai: v["n_" + k], persen: v["t_" + k] })));
      return r && { utama: ["tkdn", r.persen, "persen", 2], rinci: [["nilai_dn", r.dalam, "rp"], ["nilai_proyek", r.total, "rp"]], catatan: [["tkdn_bawaan"], ["tkdn_resmi"]] };
    },
    sumber: () => [
      { judul: "Permenperin 34/2024", tahun: 2024, url: "/regulasi?id=permen-kemenperin-34-2024" },
    ],
  },
];
