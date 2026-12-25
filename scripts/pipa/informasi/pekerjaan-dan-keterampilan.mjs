/* node scripts/pipa/informasi/pekerjaan-dan-keterampilan.mjs <folder berisi:
   jobs.txt (pdftotext -layout dari IRENA_SOC_RE_and_jobs_2026.pdf, ilo.org)
   ilo_<id>.csv (rplumber.ilo.org/data/indicator/?id=<id>&ref_area=IDN&format=.csv):
     EMP_TEMP_SEX_ECO_NB_A, EMP_TEMP_SEX_AGE_ECO_NB_A, EMP_TEMP_SEX_ECO_EDU_NB_A, EAR_EMTA_SEX_ECO_NB_A, EAR_EMTA_SEX_OCU_NB_A,
     HOW_TEMP_SEX_ECO_NB_A, EMP_NIFL_SEX_ECO_NB_A, EMP_TEMP_SEX_STE_ECO_NB_A, EMP_TEMP_SEX_EDU_NB_A, EMP_TEMP_SEX_OC2_NB_A
   asean_emp.csv, asean_ear.csv (rplumber, id EMP_TEMP_SEX_ECO_NB_A / EAR_EMTA_SEX_ECO_NB_A, ref_area sepuluh negara ASEAN, sex=SEX_T, timefrom=2019)
   wb_fe.json (API Bank Dunia v2 SL.TLF.CACT.FE.ZS, IDN MYS THA VNM PHL), wb_ind.json (SL.IND.EMPL.ZS, IDN)
   un_manf.json (API SDG PBB SL_TLF_MANF, sepuluh negara ASEAN)> */
import { masukan, csv, angka, negara, tulis } from "./perbandingan-negara_alat.mjs";
const baca = masukan();
const n = (id, en, zh) => ({ id, en, zh });

/* IRENA: angka Figure 2 (dunia per teknologi), Tabel 1 (negara) dan Figure 7 (hidro), dibaca dari teks PDF */
const teks = baca("jobs.txt").replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, "").replace(/Table 1\s+Estimated/, "Table 1 Estimated");
const potong = (awal, akhir) => { const a = teks.indexOf(awal), b = teks.indexOf(akhir, a); if (a < 0 || b < 0) throw new Error(`jobs.txt: ${awal}`); return teks.slice(a, b); };
const bil = (s) => Number(s.replace(/\s/g, ""));
const fig2 = potong("Figure 2 Global renewable energy employment, by technology", "Jobs (thousands)");
const ANGKA = /(?<![\d])(\d{1,3}(?: \d{3})*)\s*$/;
const nilai2 = fig2.split("\n").map((l) => l.match(ANGKA)?.[1]).filter(Boolean).map(bil).slice(0, 13);
const TEK = [n("PLTS", "Solar PV", "光伏"), n("Bahan bakar nabati cair", "Liquid biofuels", "液体生物燃料"), n("Hidro", "Hydropower", "水电"), n("Angin", "Wind", "风电"), n("Biomassa padat", "Solid biomass", "固体生物质"), n("Pemanas surya", "Solar heating and cooling", "太阳能热利用"), n("Pompa panas", "Heat pumps", "热泵"), n("Biogas", "Biogas", "沼气"), n("Lainnya", "Others", "其他"), n("Panas bumi", "Geothermal", "地热"), n("Surya termal terpusat", "Concentrated solar power", "光热发电"), n("Sampah kota", "Municipal waste", "垃圾发电"), n("Arus, ombak, laut", "Tide, wave, ocean", "海洋能")];
const total = 16605;
if (nilai2.length !== 13 || Math.abs(nilai2.reduce((a, b) => a + b, 0) - total) > 2) throw new Error(`Figure 2 ${nilai2} != ${total}`);
const tekDunia = TEK.map((label, i) => ({ label, v: nilai2[i] }));
/* Tabel 1: kolom Dunia, Tiongkok, Brasil, India, AS, UE (ribu). Huruf catatan kaki menempel pada angka. */
const tab = potong("jobs in renewable energy worldwide, by industry", "Notes: The figures");
const baris1 = (awal) => tab.split("\n").find((l) => l.trim().startsWith(awal)).trim().slice(awal.length).replace(/^[a-z,]+/, "").trim().split(/\s{2,}/).map((s) => bil(s.replace(/[a-z]+$/, "").replace(/,/g, "")));
const negaraPekerja = (awal) => {
  const [dunia, cn, br, ind, us, eu] = baris1(awal);
  return { dunia, cn, br, in: ind, us, eu };
};
const pv = negaraPekerja("Solar photovoltaic"), bayu = negaraPekerja("Wind power");
if (pv.dunia !== 7237 || bayu.dunia !== 1925) throw new Error("Tabel 1 berubah bentuk");
const fig7 = potong("Figure 7 Hydropower employment (direct jobs), shares", "China\n");
const ISO = { "All others": null, "Russian Federation": "RUS", "Ethiopia": null, "Türkiye": "TUR", "Colombia": null, "United States": "USA", "Viet Nam": "VNM", "Pakistan": "PAK", "Brazil": "BRA", "China": "CHN", "India": "IND" };
const hidro = [...fig7.matchAll(/(\d+)%\s+([A-Za-zü ]+?)(?=\s{2,}|\n|$)/g)].map(([, v, k]) => ({ k: k.trim(), v: +v })).filter((r) => r.k in ISO);
for (const k of ["China", "India"]) { const m = fig7.match(new RegExp(`${k}\\s+(\\d+)%`)); if (!m) throw new Error(`Figure 7 ${k}`); hidro.push({ k, v: +m[1] }); }
hidro.sort((a, b) => b.v - a.v);
const LAIN = { "All others": n("Semua lainnya", "All others", "其他国家"), Ethiopia: n("Etiopia", "Ethiopia", "埃塞俄比亚"), Colombia: n("Kolombia", "Colombia", "哥伦比亚") };
if (Math.abs(hidro.reduce((a, r) => a + r.v, 0) - 100) > 1) throw new Error(`Figure 7 ${JSON.stringify(hidro)}`);
const metaIrena = { sumber: "IRENA dan ILO, Renewable Energy and Jobs: Annual Review 2025", url: "https://www.ilo.org/sites/default/files/2026-01/IRENA_SOC_RE_and_jobs_2026.pdf", lisensi: "IRENA 2026: boleh dipakai ulang dengan menyebut IRENA sebagai sumber", periode: "2024", catatan: "Perkiraan pekerjaan langsung dan tidak langsung (hidro: langsung saja), ribuan orang. Figure 2, Tabel 1, dan Figure 7." };
tulis("pekerjaan-dan-keterampilan-irena", metaIrena, { total, teknologi: tekDunia, pv, bayu, hidro: hidro.map((r) => ({ label: LAIN[r.k] ?? negara(ISO[r.k]), v: r.v, lain: r.k === "All others" })) });

/* ILO: Indonesia, ribuan orang (upah rupiah per bulan, jam per minggu) */
const ilo = (id) => csv(baca(`ilo_${id}.csv`));
const pilih = (baris, sex, k1, k2) => new Map(baris.filter((r) => r.sex === sex && r.classif1 === k1 && (k2 === undefined || r.classif2 === k2)).map((r) => [r.time, angka(r.obs_value, 3)]));
const emp = ilo("EMP_TEMP_SEX_ECO_NB_A"), umur = ilo("EMP_TEMP_SEX_AGE_ECO_NB_A"), didik = ilo("EMP_TEMP_SEX_ECO_EDU_NB_A"), upah = ilo("EAR_EMTA_SEX_ECO_NB_A"), upahJab = ilo("EAR_EMTA_SEX_OCU_NB_A"),
  jam = ilo("HOW_TEMP_SEX_ECO_NB_A"), informalN = ilo("EMP_NIFL_SEX_ECO_NB_A"), status = ilo("EMP_TEMP_SEX_STE_ECO_NB_A"), eduTot = ilo("EMP_TEMP_SEX_EDU_NB_A"), oc2 = ilo("EMP_TEMP_SEX_OC2_NB_A");
const thn = (m) => [...m.keys()].toSorted();
const s = (k) => `ECO_ISIC4_${k}`;
const ujung = thn(pilih(emp, "SEX_T", s("D"))).at(-1);
const di = (m, t = ujung) => m.get(t) ?? null;
const SEKTOR = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "O", "P", "Q", "R", "S", "T", "TOTAL"];
const sekarang = (baris, sex = "SEX_T") => Object.fromEntries(SEKTOR.map((k) => [k, di(pilih(baris, sex, s(k)))]));
const deret = (ambil) => thn(ambil("D")).map((t) => ({ t: +t, ...Object.fromEntries(["D", "B", "C", "F", "TOTAL"].map((k) => [k, ambil(k).get(t) ?? null])) })).filter((r) => r.t >= 2000);
const empDeret = deret((k) => pilih(emp, "SEX_T", s(k)));
const empF = pilih(emp, "SEX_F", s("D"));
const muda = (k) => pilih(umur, "SEX_T", "AGE_AGGREGATE_Y15-24", s(k));
const eduD = (sex, k = "D") => Object.fromEntries(["TOTAL", "LTB", "BAS", "INT", "ADV"].map((e) => [e, di(pilih(didik, sex, s(k), `EDU_AGGREGATE_${e}`))]));
const umurK = (k) => ["15-24", "25-54", "55-64"].map((u) => di(pilih(umur, "SEX_T", `AGE_AGGREGATE_Y${u}`, s(k)))).concat(di(pilih(umur, "SEX_T", "AGE_AGGREGATE_YGE65", s(k))));
const eduAdv = pilih(eduTot, "SEX_T", "EDU_AGGREGATE_ADV"), eduAll = pilih(eduTot, "SEX_T", "EDU_AGGREGATE_TOTAL");
tulis("pekerjaan-dan-keterampilan-ilo", {
  sumber: "ILO, ILOSTAT (Survei Angkatan Kerja Nasional Indonesia)", url: "https://ilostat.ilo.org/data/", lisensi: "CC BY 4.0", periode: `2000-${ujung}`,
  catatan: "Indonesia; ribuan orang, upah rupiah per bulan (nominal), jam kerja per minggu. Sektor D = pasokan listrik, gas, uap, dan AC (ISIC rev. 4).",
}, {
  tahun: +ujung, empDeret, empSektor: sekarang(emp),
  porsiF: thn(empF).filter((t) => +t >= 2000).map((t) => ({ t: +t, v: angka((empF.get(t) / empDeret.find((r) => r.t === +t).D) * 100, 1) })),
  muda: deret(muda).map((r) => ({ t: r.t, D: r.D, F: r.F })),
  umur: { D: umurK("D"), TOTAL: umurK("TOTAL") },
  didik: { T: eduD("SEX_T"), F: eduD("SEX_F"), M: eduD("SEX_M"), B: eduD("SEX_T", "B"), C: eduD("SEX_T", "C"), K: eduD("SEX_T", "F") },
  upah: sekarang(upah), upahF: sekarang(upah, "SEX_F"), upahM: sekarang(upah, "SEX_M"),
  upahAwal: Object.fromEntries(SEKTOR.map((k) => [k, di(pilih(upah, "SEX_T", s(k)), String(+ujung - 10))])),
  upahDeret: thn(pilih(upah, "SEX_T", s("D"))).filter((t) => +t >= 2010).map((t) => ({ t: +t, D: pilih(upah, "SEX_T", s("D")).get(t), TOTAL: pilih(upah, "SEX_T", s("TOTAL")).get(t) })),
  upahJabatan: Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9, "TOTAL"].map((k) => [k, di(pilih(upahJab, "SEX_T", `OCU_ISCO08_${k}`))])),
  jam: sekarang(jam), jamF: sekarang(jam, "SEX_F"), jamM: sekarang(jam, "SEX_M"),
  informalN: sekarang(informalN),
  status: Object.fromEntries([1, 2, 3, 5, "TOTAL"].map((k) => [k, di(pilih(status, "SEX_T", `STE_ICSE93_${k}`, s("D")))])),
  tinggi: thn(eduAdv).map((t) => ({ t: +t, v: angka((eduAdv.get(t) / eduAll.get(t)) * 100, 1) })),
  jabatan: Object.fromEntries(["21", "31", "71", "72", "74", "TOTAL"].map((k) => [k, di(pilih(oc2, "SEX_T", `OC2_ISCO08_${k}`))])),
});

/* Pembanding: ASEAN (ILO, PBB, Bank Dunia) */
const asean = csv(baca("asean_emp.csv")), aseanUpah = csv(baca("asean_ear.csv"));
const ASEAN = ["IDN", "MYS", "THA", "VNM", "PHL", "SGP", "KHM", "LAO", "MMR", "BRN"];
const terbaru = (baris, iso) => { const t = [...new Set(baris.filter((r) => r.ref_area === iso && r.classif1 === s("D") && r.obs_value !== "").map((r) => r.time))].toSorted().at(-1); if (!t) return null; const g = (k) => angka(baris.find((r) => r.ref_area === iso && r.time === t && r.classif1 === s(k))?.obs_value, 3); return { t: +t, d: g("D"), total: g("TOTAL") }; };
const banding = (baris) => ASEAN.flatMap((iso) => { const x = terbaru(baris, iso); return x && x.d !== null && x.total ? [{ iso, label: negara(iso), ...x }] : []; });
const wb = (f) => JSON.parse(baca(f))[1].filter((r) => r.value !== null);
const fe = {};
for (const r of wb("wb_fe.json")) (fe[r.date] ??= {})[r.countryiso3code] = angka(r.value, 1);
const M49 = { 360: "IDN", 458: "MYS", 764: "THA", 704: "VNM", 608: "PHL", 116: "KHM", 418: "LAO", 104: "MMR", 96: "BRN", 702: "SGP" };
const manf = JSON.parse(baca("un_manf.json")).data.filter((r) => r.dimensions.Sex === "BOTHSEX" && r.dimensions.Activity === "ISIC4_C");
const manfBaru = Object.entries(M49).flatMap(([m, iso]) => { const x = manf.filter((r) => String(r.geoAreaCode) === m && Number.isFinite(+r.value)).toSorted((a, b) => a.timePeriodStart - b.timePeriodStart).at(-1); return x ? [{ iso, label: negara(iso), t: +x.timePeriodStart, v: angka(x.value, 1) }] : []; });
tulis("pekerjaan-dan-keterampilan-asean", {
  sumber: "ILO ILOSTAT, PBB SDG Global Database, Bank Dunia WDI", url: "https://ilostat.ilo.org/data/", lisensi: "ILO dan Bank Dunia CC BY 4.0; data PBB dengan atribusi", periode: "1990-2025",
  catatan: "Negara ASEAN, tahun terakhir yang ada tiap negara (bisa berbeda). Partisipasi kerja perempuan adalah perkiraan model ILO.",
}, {
  kerja: banding(asean), upah: banding(aseanUpah), manufaktur: manfBaru,
  industri: wb("wb_ind.json").map((r) => ({ t: +r.date, v: angka(r.value, 1) })).toSorted((a, b) => a.t - b.t),
  perempuan: Object.keys(fe).toSorted().map((t) => ({ t: +t, ...fe[t] })),
});
