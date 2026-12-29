/* Alat usaha dan daerah: B17 lindung nilai, B18 utang, B22 REC, B23 emisi produk, B24 target daerah. */
import { lindungNilai, utangMaks, kebutuhanRec, emisiProduk, targetDaerah, BAHAN_BAKAR } from "../inti/alat_rumus.js";
import { PENDANAAN } from "../inti/finansial_rumus.js";
import { grid, faktorGrid, SUMBER_GRID } from "./investor.js";

const dari = (A, k, a, sat, lain) => ({ k, nilai: A[a].nilai, sat, asal: A[a], ...lain });
const daerah = (D) => D.rued.baris.filter((b) => b.realisasi);

function kalorBatubara(D) {
  const a = D.hitung_asumsi.asumsi.nilai_kalor_batubara, s = D.hitung_asumsi.sumber.find((x) => x.id === a.sumber_id);
  return { k: "kalor", nilai: a.nilai, sat: "gj_t", asal: { sumber: s.judul, tahun: a.tanggal.slice(0, 4), url: s.url, tingkat: a.tingkat_bukti } };
}
export const ALAT_USAHA = [
  {
    id: "B17", ikon: "perisai", untuk: "investor", data: ["alat_asumsi"], rumus: 2,
    medan: (D) => {
      const A = D.alat_asumsi.asumsi;
      return [
        { k: "usd", nilai: 10000000, sat: "usd" }, { k: "tenor", nilai: PENDANAAN.tenor, sat: "tahun", min: 1, maks: 40 },
        dari(A, "premi", "premi_lindung", "persen_tahun"), { k: "porsi", nilai: 100, sat: "persen", maks: 100 }, dari(A, "kurs", "kurs", "rp_usd"),
      ];
    },
    hitung: (v) => {
      const r = lindungNilai({ pinjaman: v.usd, tenor: v.tenor, premi: v.premi, porsi: v.porsi, kurs: v.kurs });
      return r && { utama: ["lindung_total", r.total, "rp"], rinci: [["lindung_pertama", r.pertama, "rp"], ["lindung_rata", r.rata, "rp_tahun"]], catatan: [["lindung_kutipan"]] };
    },
    sumber: () => [],
  },
  {
    id: "B18", ikon: "transaksi", untuk: "investor", data: ["alat_asumsi"], rumus: 3,
    medan: (D) => {
      const tahun = D.alat_asumsi.dibangun_pada.slice(0, 4), asal = { hipotesis: true, tahun };
      return [
        { k: "cfads", nilai: 10000000000, sat: "rp_tahun" }, dari(D.alat_asumsi.asumsi, "dscr", "dscr", "kali"),
        { k: "bunga", nilai: PENDANAAN.bunga, sat: "persen", asal }, { k: "tenor", nilai: PENDANAAN.tenor, sat: "tahun", min: 1, maks: 40, asal },
        { k: "utang", nilai: 40000000000, sat: "rp" },
      ];
    },
    hitung: (v) => {
      const r = utangMaks(v);
      return r && {
        utama: ["utang_maks", r.maks, "rp"],
        rinci: [["cicilan_maks", r.cicilanMaks, "rp_tahun"], ["cicilan", r.cicilan, "rp_tahun"], ["dscr", r.dscrUtang, "kali", 2]],
        catatan: [["dscr_rata"], r.dscrUtang != null && r.dscrUtang < v.dscr && ["dscr_kurang"]].filter(Boolean),
      };
    },
    sumber: () => [],
  },
  {
    id: "B22", ikon: "kalender-bintang", untuk: "industri", data: ["alat_asumsi"], rumus: 2,
    medan: (D) => [
      { k: "mwh", nilai: 10000, sat: "mwh_tahun" }, { k: "target", nilai: 100, sat: "persen", maks: 100 },
      { k: "sendiri", nilai: 0, sat: "mwh_tahun" }, dari(D.alat_asumsi.asumsi, "harga", "harga_rec", "rp_rec"),
    ],
    hitung: (v) => {
      const r = kebutuhanRec(v);
      return r && { utama: ["rec", r.rec, "rec_tahun", 0], rinci: [["listrik_ebt", r.perlu, "mwh_tahun", 0], ["biaya_rec", r.biaya, "rp_tahun"]], catatan: [["rec_klaim"]] };
    },
    sumber: () => [],
  },
  {
    id: "B23", ikon: "industri", untuk: "industri", data: ["karbon_pasar", "hitung_asumsi"], rumus: 4,
    medan: (D, v) => [
      { k: "produksi", nilai: 100000, sat: "t_produk" }, { k: "listrik", nilai: 50000, sat: "mwh_tahun" }, { k: "bersih", nilai: 0, sat: "mwh_tahun" }, grid(D),
      { k: "bahan", nilai: "batubara", opsi: Object.keys(BAHAN_BAKAR).map((x) => ({ v: x, k: "bakar_" + x })) },
      ...((v.bahan ?? "batubara") === "batubara" ? [kalorBatubara(D)] : []),
      { k: "pakai", nilai: 0, sat: "bakar_" + (v.bahan ?? "batubara") }, { k: "proses", nilai: 0, sat: "t_tahun" },
    ],
    hitung: (v, D) => {
      const r = emisiProduk({ ...v, fe: faktorGrid(D, v.grid)?.intensitas_t_per_mwh, efBatubara: D.hitung_asumsi.asumsi.faktor_emisi_batubara.nilai });
      return r && {
        utama: ["emisi_per_ton", r.perTon, "tco2_t", 3],
        rinci: [["emisi_total", r.total, "t_tahun", 0], ["emisi_listrik", r.dariListrik, "t_tahun", 0], ["emisi_bakar", r.dariBakar, "t_tahun", 0]],
        catatan: [["cbam"]],
      };
    },
    sumber: (D) => [
      ...SUMBER_GRID(D),
      { judul: "IPCC 2006 Guidelines, Vol. 2 Energy", tahun: 2006, url: "https://www.ipcc-nggip.iges.or.jp/public/2006gl/vol2.html" },
      { judul: "Regulation (EU) 2023/956 (CBAM)", tahun: 2023, url: "https://eur-lex.europa.eu/eli/reg/2023/956/oj" },
    ],
  },
  {
    id: "B24", ikon: "sasaran", untuk: "desa", data: ["rued", "alat_asumsi"], rumus: 3,
    medan: (D, v) => {
      const b = daerah(D).find((x) => x.kode === (v.prov ?? "31")), t = b?.target?.ebt_akhir, r = b?.realisasi;
      const perda = b && { sumber: `Perda ${b.provinsi} ${b.perda}`, tahun: b.perda.split("/")[1], url: b.sumber_url };
      const stat = r && { sumber: "Statistik Ketenagalistrikan", tahun: String(r.tahun), url: r.sumber_url };
      return [
        { k: "prov", nilai: "31", opsi: daerah(D).map((x) => ({ v: x.kode, teks: x.provinsi })) },
        { k: "porsi_target", nilai: t?.persen ?? null, sat: "persen", maks: 100, ikut: "prov", asal: t && perda },
        { k: "tahun", nilai: t?.tahun ?? null, min: 2025, maks: 2100, bulat: true, ikut: "prov", asal: t && perda },
        { k: "total", nilai: r?.total_mw ?? null, sat: "mw", ikut: "prov", asal: stat },
        { k: "mw_ebt", nilai: r?.ebt_mw ?? null, sat: "mw", ikut: "prov", asal: stat },
        dari(D.alat_asumsi.asumsi, "tumbuh", "tumbuh_listrik", "persen_tahun"),
      ];
    },
    hitung: (v, D) => {
      const dasar = daerah(D).find((x) => x.kode === v.prov)?.realisasi.tahun;
      const r = targetDaerah({ ...v, persen: v.porsi_target, ebt: v.mw_ebt, dasar });
      return r && {
        utama: ["tambah_tahun", r.perTahun, "mw_tahun", 1],
        rinci: [["tambah_total", r.tambah, "mw", 0], ["target_mw", r.target, "mw", 0], ["total_akhir", r.totalAkhir, "mw", 0], ["dari_tahun", String(dasar), "teks"]],
        batang: { judul: "kapasitas_ebt", sat: "mw", baris: [["kini", v.mw_ebt], ["target", r.target]] },
        catatan: [["target_ukuran"]],
      };
    },
    sumber: () => [],
  },
];
