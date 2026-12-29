/* Alat usaha dan daerah: B17 lindung nilai, B18 utang, B22 REC, B23 emisi produk, B24 target daerah. */
import { lindungNilai, utangMaks, kebutuhanRec, emisiProduk, targetDaerah, BAHAN_BAKAR } from "../inti/alat_rumus.js";
import { PENDANAAN } from "../inti/finansial_rumus.js";
import { TEK, bebanDasar, ebtAwal, ruptlMw } from "../inti/daerah_rumus.js";
import { grid, faktorGrid, SUMBER_GRID } from "./investor.js";

const dari = (A, k, a, sat, lain) => ({ k, nilai: A[a].nilai, sat, asal: A[a], ...lain });
const daerah = (D) => D.rued.baris.filter((b) => b.realisasi);
/* faktor kapasitas bawaan (%) per teknologi untuk B24; surya dari PVOUT provinsi */
const CF_ASUMSI = { hidro: "pltmh_faktor_kapasitas", bumi: "pltp_faktor_kapasitas", bayu: "pltb_faktor_kapasitas" };
function cfDaerah(D, kode, id) {
  if (id === "surya") { const p = D.potensi_atlas.baris.find((x) => x.kode === kode); return { nilai: Math.round((p.pvout_kwh_per_kwp_tahun / 87.6) * 10) / 10, asal: { sumber: "Global Solar Atlas", tahun: D.potensi_atlas.meta.diperbarui.slice(0, 4), url: "https://globalsolaratlas.info/", tingkat: "est" } }; }
  const a = CF_ASUMSI[id] && D.hitung_asumsi.asumsi[CF_ASUMSI[id]];
  if (!a) return { nilai: 65, asal: { hipotesis: true, tahun: D.alat_asumsi.dibangun_pada.slice(0, 4) } };
  const s = D.hitung_asumsi.sumber.find((x) => x.id === a.sumber_id);
  return { nilai: Math.round(a.nilai * 1000) / 10, asal: { sumber: s?.judul, tahun: a.tanggal.slice(0, 4), url: s?.url, tingkat: a.tingkat_bukti } };
}
/* bauran bawaan = energi (MW x faktor kapasitas) proyek RUPTL di provinsi itu; tanpa proyek = surya */
function bauranDaerah(D, kode) {
  const mw = ruptlMw(D.kelistrikan.baris.find((b) => b.kode === kode).provinsi, D);
  const e = Object.fromEntries(TEK.map((k) => [k, mw[k] * cfDaerah(D, kode, k).nilai])), total = TEK.reduce((s, k) => s + e[k], 0);
  return Object.fromEntries(TEK.map((k) => [k, total ? Math.round((e[k] * 1000) / total) / 10 : k === "surya" ? 100 : 0]));
}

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
    id: "B24", ikon: "sasaran", untuk: "desa", data: ["rued", "alat_asumsi", "hitung_asumsi", "kelistrikan", "statistik_pln", "potensi_atlas", "ruptl"], rumus: 3,
    medan: (D, v) => {
      const kode = v.prov ?? "31", b = daerah(D).find((x) => x.kode === kode), t = b?.target?.ebt_akhir;
      const perda = b && { sumber: `Perda ${b.provinsi} ${b.perda}`, tahun: b.perda.split("/")[1], url: b.sumber_url };
      const stat = { sumber: "Statistik Ketenagalistrikan", tahun: String(D.statistik_pln.tahun), url: D.statistik_pln.url };
      const h = D.hitung_asumsi.asumsi, mix = bauranDaerah(D, kode), hip = { hipotesis: true, tahun: D.alat_asumsi.dibangun_pada.slice(0, 4) };
      const rugi = h.rugi_jaringan, sr = D.hitung_asumsi.sumber.find((x) => x.id === rugi.sumber_id);
      return [
        { k: "prov", nilai: "31", opsi: daerah(D).map((x) => ({ v: x.kode, teks: x.provinsi })) },
        { k: "porsi_target", nilai: t?.persen ?? null, sat: "persen", maks: 100, ikut: "prov", asal: t && perda },
        { k: "tahun", nilai: t?.tahun ?? null, min: 2025, maks: 2100, bulat: true, ikut: "prov", asal: t && perda },
        { k: "gwh_jual", nilai: Math.round(bebanDasar(kode, D).gwh), sat: "gwh_tahun", ikut: "prov", asal: stat },
        { k: "ebt_listrik", nilai: Math.round(ebtAwal(kode, D) * 10) / 10, sat: "persen", maks: 100, ikut: "prov", asal: stat },
        dari(D.alat_asumsi.asumsi, "tumbuh", "tumbuh_listrik", "persen_tahun"),
        { k: "rugi_jaringan", nilai: rugi.nilai, sat: "persen", maks: 40, asal: { sumber: sr?.judul, tahun: rugi.tanggal.slice(0, 4), url: sr?.url, tingkat: rugi.tingkat_bukti } },
        ...TEK.map((k) => ({ k: "bauran_" + k, nilai: mix[k], sat: "persen", maks: 100, ikut: "prov", asal: hip })),
        ...TEK.map((k) => { const c = cfDaerah(D, kode, k); return { k: "cf_" + k, nilai: c.nilai, sat: "persen", maks: 100, ikut: "prov", asal: c.asal }; }),
      ];
    },
    hitung: (v, D) => {
      const dasar = D.statistik_pln.tahun; /* tahun penjualan dan porsi EBT awal, sama dengan TAHUN_DATA di /hitung */
      const r = targetDaerah({ persen: v.porsi_target, tahun: v.tahun, dasar, beban: v.gwh_jual, ebtAwal: v.ebt_listrik, tumbuh: v.tumbuh, rugi: v.rugi_jaringan, porsi: Object.fromEntries(TEK.map((k) => [k, v["bauran_" + k]])), cf: Object.fromEntries(TEK.map((k) => [k, v["cf_" + k]])) });
      if (!r) return null;
      const bawa = new URLSearchParams({ prov: v.prov, target: String(v.porsi_target), tahun_akhir: String(v.tahun), beban: String(v.gwh_jual), tumbuh: String(v.tumbuh), rugi: String(v.rugi_jaringan), ebt_awal: String(v.ebt_listrik), ...Object.fromEntries(TEK.map((k) => ["porsi_" + k, String(v["bauran_" + k])])), ...Object.fromEntries(["surya", "bayu", "bio"].map((k) => ["cf_" + k, String(v["cf_" + k])])) });
      /* /hitung tidak punya isian cf air dan panas bumi: beri tahu bila diubah di sini */
      const cfTetap = ["hidro", "bumi"].some((k) => v["cf_" + k] !== cfDaerah(D, v.prov, k).nilai);
      return {
        utama: ["tambah_total", r.mw, "mw", 0],
        rinci: [["tambah_mwh", r.tambahMwh, "mwh_tahun", 0], ["target_mwh", r.targetMwh, "mwh_tahun", 0], ["tambah_tahun", r.perTahun, "mw_tahun", 1], ["dari_tahun", String(dasar), "teks"],
          ...r.tek.flatMap((x) => [["mwh_" + x.id, x.mwh, "mwh_tahun", 0], ["mw_" + x.id, x.mw, "mw", 0]])],
        batang: { judul: "energi_ebt", sat: "mwh_tahun", baris: [["kini", r.lamaMwh], ["target", r.targetMwh]] },
        catatan: [["target_ukuran"], ["target_listrik"], ...(cfTetap ? [["target_cf"]] : [])],
        taut: [["bauran", `/hitung#bauran-daerah?${bawa}`]],
      };
    },
    sumber: () => [],
  },
];
