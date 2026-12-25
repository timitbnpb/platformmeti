/* Kartu lanjutan tema rumah-tangga-dan-umkm.
   Pakai: node scripts/pipa/informasi/rumah-tangga-dan-umkm_lanjut.mjs <folder berisi wb_IC.FRM.*.json (API Bank Dunia v2), un.csv (UNdata neraca energi 2022), eurostat.json (nrg_d_hhq)>
   Angka dispenser dari tabel 43 laporan CLASP diketik. */
import { masukan, angka, negara, tulis } from "./perbandingan-negara_alat.mjs";
const baca = masukan(), j = (f) => JSON.parse(baca(f));
const ASEAN = ["IDN", "VNM", "THA", "PHL", "MYS", "KHM", "LAO", "MMR", "IND", "CHN"];
const wb = (kode) => ASEAN.flatMap((c) => { const x = j(`wb_${kode}.json`)[1].filter((r) => r.countryiso3code === c && r.value != null).toSorted((a, z) => a.date - z.date).at(-1); return x ? [{ iso: c, tahun: +x.date, v: angka(x.value, 1) }] : []; });
tulis("rumah-tangga-dan-umkm-survei", { sumber: "World Bank Enterprise Surveys (lewat API Bank Dunia)", url: "https://www.enterprisesurveys.org/", lisensi: "CC BY 4.0", periode: "2012-2018", catatan: "Survei perusahaan formal; tahun survei berbeda antarnegara. Negara tanpa angka tidak ditampilkan." },
  { kali: wb("IC.FRM.INFRA.IN2"), lama: wb("IC.FRM.INFRA.IN3_C"), genset: wb("IC.FRM.INFRA.IN10_C"), pinjaman: wb("IC.FRM.FIN.FIN14"), negara: Object.fromEntries(ASEAN.map((c) => [c, negara(c)])) });

const un = baca("un.csv").trim().split("\n").map((l) => l.split(","));
const M49 = { 360: "IDN", 704: "VNM", 764: "THA", 458: "MYS", 608: "PHL", 116: "KHM", 104: "MMR", 418: "LAO", 356: "IND", 156: "CHN" };
const tani = Object.entries(M49).flatMap(([kode, iso]) => {
  const v = (k) => un.find((r) => r[1] === kode && r[3] === "B48_1232" && r[2] === k && r[5] === "2022")?.[6];
  return v("B09_TE") > 0 && v("B07_EL") !== undefined && v("B03_OP") !== undefined ? [{ iso, listrik: angka((100 * v("B07_EL")) / v("B09_TE"), 1), minyak: angka((100 * v("B03_OP")) / v("B09_TE"), 1) }] : [];
});
tulis("rumah-tangga-dan-umkm-tani", { sumber: "UNdata, neraca energi (UNSD), sektor pertanian, kehutanan, dan perikanan", url: "https://data.un.org/", lisensi: "Data PBB; bebas dipakai dengan atribusi", periode: "2022", catatan: "Porsi terhadap energi akhir sektor itu di tiap negara. Negara yang tidak melaporkan listrik sektor ini dilewati." }, { tani, negara: Object.fromEntries(Object.values(M49).map((c) => [c, negara(c)])) });

const e = j("eurostat.json"), cat = e.id.map((k) => Object.keys(e.dimension[k].category.index).toSorted((a, b) => e.dimension[k].category.index[a] - e.dimension[k].category.index[b]));
const nilai = (nrg, geo, tahun) => { const pilih = { nrg_bal: nrg, geo, time: tahun }; const i = e.id.reduce((s, k, n) => s * e.size[n] + (pilih[k] ? cat[n].indexOf(pilih[k]) : 0), 0); return e.value[i] ?? null; };
const guna = ["SH", "SC", "WH", "CK", "LE", "OE"].map((k) => ({ k, v: angka((100 * nilai(`FC_OTH_HH_E_${k}`, "EU27_2020", "2024")) / nilai("FC_OTH_HH_E", "EU27_2020", "2024"), 1) }));
const dn = ["id", "en", "zh"].map((b) => new Intl.DisplayNames([b], { type: "region" }));
const sejuk = cat[e.id.indexOf("geo")].flatMap((g) => {
  const porsi = (t) => { const a = nilai("FC_OTH_HH_E_SC", g, t), b = nilai("FC_OTH_HH_E", g, t); return a === null || !b ? null : angka((100 * a) / b, 1); };
  const lama = porsi("2019"), baru = porsi("2024");
  if (lama === null || baru === null || baru < 1 || /^E[UA]/.test(g)) return [];
  const [id, en, zh] = dn.map((d) => d.of({ EL: "GR", XK: "XK" }[g] ?? g));
  return [{ nama: { id, en, zh }, lama, baru }];
}).toSorted((a, z) => z.baru - a.baru);
tulis("rumah-tangga-dan-umkm-eropa", { sumber: "Eurostat, pemakaian energi akhir rumah tangga menurut penggunaan (nrg_d_hhq)", url: "https://ec.europa.eu/eurostat/databrowser/view/nrg_d_hhq/default/table", lisensi: "Kebijakan pakai ulang Eurostat (atribusi)", periode: "2019-2024", catatan: "Uni Eropa 27 negara dan negara Eropa lain; porsi pendingin hanya negara dengan porsi 2024 paling sedikit 1 persen dan punya data 2019." }, { guna, sejuk });
tulis("rumah-tangga-dan-umkm-dispenser", { sumber: "CLASP, Indonesia Residential End-Use Survey (2020), tabel 43", url: "https://www.clasp.ngo/wp-content/uploads/2021/01/Indonesia-Residential-End-Use-Survey.pdf", lisensi: "Lisensi pakai ulang tidak dinyatakan; hanya angka ringkas dengan atribusi", periode: "2019", catatan: "Jawaban 1.153 unit dispenser pada sampel survei." },
  /* seberapa sering dicabut (%): tiap hari, 3-4 kali seminggu, 1-2 kali seminggu, kurang dari sekali seminggu */
  { cabut: [46, 20, 13, 21] });
