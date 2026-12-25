/* Kartu lanjutan tema sosial-kesehatan-dan-akses.
   Pakai: node scripts/pipa/informasi/sosial-kesehatan-dan-akses_lanjut.mjs <folder berisi gho_AIR_41.json, gho_fuels.json (API GHO WHO),
   wb_IC.ELC.DURS.json (API Bank Dunia v2), owid_polusi.csv (grapher OWID death-rate-household-and-ambient-air-pollution)>
   Angka survei CLASP 2019 diketik dari tabel 49, 56, 55, 59-65 laporan (nomor di tiap baris). */
import { masukan, csv, angka, negara, tulis } from "./perbandingan-negara_alat.mjs";
const baca = masukan(), j = (f) => JSON.parse(baca(f));

const CLASP = "https://www.clasp.ngo/wp-content/uploads/2021/01/Indonesia-Residential-End-Use-Survey.pdf";
/* tabel 62: porsi rumah dengan kompor minyak tanah (%); provinsi yang tidak ada di tabel tidak diisi */
const MINYAK = { 11: 1.1, 12: 6.7, 13: 13.2, 14: 3.2, 19: 1.7, 21: 18.9, 31: 0.5, 32: 0.4, 33: 0.5, 35: 9.7, 52: 4.9, 53: 76.6, 62: 1.6, 63: 7.7, 64: 1.6, 65: 2.6, 71: 1.3, 72: 14.4, 73: 0.9, 74: 3.1, 75: 1.4, 81: 88.7, 92: 95.5, 91: 86.5 };
/* tabel 64: porsi rumah dengan tungku biomassa (%) */
const BIOMASSA = { 12: 0.3, 13: 33.3, 14: 1.0, 18: 1.4, 19: 2.4, 31: 0.5, 32: 5.3, 33: 3.4, 34: 1.0, 35: 12.0, 52: 17.3, 53: 79.5, 63: 2.5, 65: 6.4, 72: 2.9, 73: 5.2, 74: 3.1, 76: 40.2 };
/* tabel 61: porsi rumah dengan gas kota (%), hanya provinsi yang punya */
const GASKOTA = { 16: 2.3, 18: 0.5, 21: 9.4, 31: 4.2, 32: 1.8, 33: 0.1, 35: 1.1, 36: 25.3, 65: 10.2, 71: 2.7 };
tulis("sosial-kesehatan-dan-akses_survei", { sumber: "CLASP, Indonesia Residential End-Use Survey (2020)", url: CLASP, lisensi: "Lisensi pakai ulang tidak dinyatakan; hanya angka ringkas dengan atribusi", periode: "2019", catatan: "Survei 5.443 rumah tangga; contoh tiap provinsi kecil (puluhan sampai ratusan), jadi angka provinsi berketidakpastian lebar. Provinsi yang tidak ada di tabel tidak diisi." },
  { minyak: MINYAK, biomassa: BIOMASSA, gasKota: GASKOTA, gasNasional: 2.1,
    /* tabel 65 */ jenisBiomassa: { kayu: 88.4, batok: 10.1, sekam: 1.2, arang: 0.3 },
    /* tabel 55: porsi pemilik (%) dan hari pakai sebulan */ alat: [["lpg", 77, 29], ["kota", 2, 29], ["biomassa", 6, 26], ["tanah", 4, 23], ["pelita", 2, 2], ["pemanas", 0.3, 24]],
    /* tabel 49: hal yang dipertimbangkan saat membeli lampu (%): kota, desa */ beli: [["harga", 16, 19], ["merek", 21, 23], ["teknologi", 12, 13], ["hemat", 30, 23], ["lokal", 5, 7], ["terang", 15, 14]],
    /* tabel 56: porsi pemilik kompor kayu dan minyak tanah per kelompok pengeluaran bulanan (%) */
    belanja: { kayu: [20, 16, 10, 4, 2, 0, 0], minyak: [9, 9, 8, 4, 3, 2, 2] } });

const luar = j("gho_AIR_41.json").value.filter((r) => r.SpatialDim === "IDN" && r.Dim1 === "SEX_BTSX");
const SEBAB = ["001130", "001140", "001180", "000390", "000680"];
const sebab = SEBAB.map((k) => ({ k, v: Math.round(luar.find((r) => r.Dim2 === `GHECAUSE_GHE${k}`).NumericValue) }));
const fuel = j("gho_fuels.json").value.filter((r) => r.Dim1 === "RESIDENCEAREATYPE_TOTL");
const fv = (c, y, k) => angka(fuel.find((r) => r.SpatialDim === c && r.TimeDim === y && r.Dim2 === `HOUSEHOLDCOOKINGFUEL_FUEL_${k}`)?.NumericValue, 1);
const NEG = [...new Set(fuel.map((r) => r.SpatialDim))];
const masak = NEG.map((c) => ({ iso: c, listrik: fv(c, 2023, "ELECTRICITY"), bersih13: angka(fv(c, 2013, "ELECTRICITY") + fv(c, 2013, "GAS"), 1), bersih23: angka(fv(c, 2023, "ELECTRICITY") + fv(c, 2023, "GAS"), 1) }));
tulis("sosial-kesehatan-dan-akses_who2", { sumber: "WHO Global Health Observatory: bahan bakar memasak dan kematian akibat polusi udara luar", url: "https://www.who.int/data/gho/data/themes/air-pollution", lisensi: "CC BY-NC-SA 3.0 IGO (nonkomersial, atribusi WHO)", periode: "2013-2023", catatan: "Perkiraan model WHO. Kematian polusi udara luar Indonesia menurut penyakit, 2023. Memasak: porsi penduduk yang bahan bakar utamanya listrik atau gas; hanya negara Asia dalam unduhan." },
  { sebabLuar: sebab, masak, negara: Object.fromEntries(NEG.map((c) => [c, negara(c)])) });

const sambung = j("wb_IC.ELC.DURS.json")[1].filter((r) => r.countryiso3code === "IDN" && r.value !== null).map((r) => ({ tahun: r.date, v: angka(r.value, 1) })).toSorted((a, z) => a.tahun - z.tahun);
const ujung = csv(baca("owid_polusi.csv")), kolom = Object.keys(ujung[0])[3];
const laju = ["IDN", "VNM", "THA", "MYS", "PHL", "SGP", "MMR", "KHM", "LAO", "BRN", "OWID_WRL"].flatMap((c) => { const r = ujung.find((x) => x.Code === c && x.Year === "2019"); return r ? [{ iso: c === "OWID_WRL" ? "DUNIA" : c, v: angka(r[kolom], 1) }] : []; });
tulis("sosial-kesehatan-dan-akses_dunia", { sumber: "Bank Dunia (Enterprise Surveys/Doing Business, IC.ELC.DURS); Our World in Data (WHO) laju kematian polusi udara", url: "https://www.enterprisesurveys.org/", lisensi: "Bank Dunia dan OWID CC BY 4.0", periode: "2009-2023", catatan: "Laju kematian disesuaikan umur per 100 ribu penduduk, 2019, gabungan polusi rumah tangga dan udara luar." },
  { sambung, laju, negara: Object.fromEntries(laju.map((l) => l.iso).map((c) => [c, negara(c)])) });

/* tabel 21: porsi rumah pemilik (%) menurut golongan daya: 450 subsidi, 900 subsidi, 900 mampu, 1.300, 2.200, R-2 dan R-3 */
tulis("sosial-kesehatan-dan-akses_golongan", { sumber: "CLASP, Indonesia Residential End-Use Survey (2020), tabel 21", url: CLASP, lisensi: "Lisensi pakai ulang tidak dinyatakan; hanya angka ringkas dengan atribusi", periode: "2019", catatan: "Porsi rumah tangga pemilik menurut golongan daya PLN." },
  { alat: { kulkas: [51, 64, 79, 86, 97, 90], penanak: [61, 71, 75, 68, 82, 85], kipas: [56, 62, 70, 72, 81, 87], cuci: [14, 23, 38, 46, 60, 87], dispenser: [8, 21, 24, 35, 47, 77], ac: [0, 2, 5, 18, 44, 82] } });
