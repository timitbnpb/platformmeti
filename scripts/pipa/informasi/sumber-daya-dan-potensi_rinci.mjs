/* Data olahan tambahan kartu info tema sumber-daya-dan-potensi.
   Pakai: node scripts/pipa/informasi/sumber-daya-dan-potensi_rinci.mjs <folder-masukan>
   Isi folder (P = https://power.larc.nasa.gov/api/temporal, semua community=RE&format=JSON):
   titik.json [{kode,nama,lat,lng}] satu titik ibu kota per provinsi
   hari-<kode>.json  P/daily/point ALLSKY_SFC_SW_DWN,PRECTOTCORR,WS50M 20010101-20251231
   jam-<kode>.json   P/hourly/point ALLSKY_SFC_SW_DWN,WS50M 2025, time-standard=LST
   suhu-<kode>.json  P/climatology/point T2M,T2M_MAX,T2M_MIN
   gsa-<kode>.json   https://api.globalsolaratlas.info/data/lta?loc=<lat>,<lng>
   jam-jeneponto.json sama, titik -5.6515,119.7615
   titik-<nama>.json P/climatology/point WS50M; sst-<nama>.json TS; kota-<nama>.json ALLSKY_SFC_SW_DWN
   ember.csv         Ember Yearly Electricity Data (full release, long format)
   Tabel RUEN (Perpres 22/2017 Lampiran I, Tabel 37, 40, 44, 45, 48) disalin di bawah dan diperiksa terhadap baris Total. */
import fs from "node:fs";
import path from "node:path";
const dari = process.argv[2];
if (!dari) throw new Error("beri folder masukan");
const teks = (f) => fs.readFileSync(path.join(dari, f), "utf8");
const baca = (f) => JSON.parse(teks(f));
const OUT = new URL("../../../public/data/informasi/", import.meta.url);
const tulis = (f, o) => { const s = JSON.stringify(o); if (Buffer.byteLength(s) > 61440) throw new Error(`${f} > 60 KB`); fs.writeFileSync(new URL(`sumber-daya-dan-potensi-${f}.json`, OUT), s + "\n"); console.log(f, Buffer.byteLength(s)); };
const POWER = { sumber: "NASA POWER, komunitas RE, NASA Langley Research Center", url: "https://power.larc.nasa.gov/", lisensi: "data terbuka NASA, bebas dipakai dengan atribusi", diakses: "2026-12-25" };

const b = (x, d = 2) => +x.toFixed(d);
const jumlah = (a) => a.reduce((s, x) => s + x, 0);
const rata = (a) => jumlah(a) / a.length;
const median = (a) => { const s = a.toSorted((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const PULAU = { sum: /^[12]/, jaw: /^3/, bns: /^5/, kal: /^6/, sul: /^7/, mp: /^[89]/ };
const TITIK = baca("titik.json");
if (TITIK.length !== 38) throw new Error("titik harus 38");
const deret = (f, p) => { const o = baca(f).properties.parameter[p], v = Object.values(o); if (v.some((x) => !(x > -998))) throw new Error(`nilai kosong ${f} ${p}`); return v; };
const perPulau = (per, f) => Object.fromEntries(Object.entries(PULAU).map(([k, re]) => [k, f(per.filter((x) => re.test(x.kode)))]));
const rentang = (v, sel) => { let maks = 0, n = 0; for (const x of v) { n = sel(x) ? n + 1 : 0; if (n > maks) maks = n; } return maks; };

/* ---------- Global Solar Atlas: bulanan ---------- */
{
  const prov = TITIK.map((t) => {
    const m = baca(`gsa-${t.kode}.json`).monthly.data;
    const ambil = (k, d) => { if (m[k]?.length !== 12 || m[k].some((x) => !(x > 0))) throw new Error(`GSA ${t.kode} ${k}`); return m[k].map((x) => b(x, d)); };
    return { kode: t.kode, pvout: ambil("PVOUT_csi", 1), ghi: ambil("GHI", 1), gti: ambil("GTI_opta", 1), dni: ambil("DNI", 1) };
  });
  tulis("gsa", { meta: { sumber: "Global Solar Atlas 2.0 (World Bank Group/ESMAP, data Solargis)", url: "https://globalsolaratlas.info/", lisensi: "CC BY 4.0", diakses: "2026-12-25", periode: "rata-rata jangka panjang sampai 2025", catatan: "Satu titik per provinsi (ibu kota), bukan rata-rata luas. PVOUT kWh/kWp per bulan; GHI, GTI, DNI kWh/m2 per bulan." }, prov });
}

/* ---------- Harian 2001-2025 ---------- */
{
  const tgl = Object.keys(baca(`hari-${TITIK[0].kode}.json`).properties.parameter.ALLSKY_SFC_SW_DWN);
  const tahun = [...new Set(tgl.map((t) => t.slice(0, 4)))];
  const per = TITIK.map((t) => {
    const f = `hari-${t.kode}.json`, r = deret(f, "ALLSKY_SFC_SW_DWN"), h = deret(f, "PRECTOTCORR");
    const perTahun = (v) => tahun.map((y) => v.filter((_, i) => tgl[i].startsWith(y)));
    const sebar = [0, 3, 4, 5, 6].map((bawah, i, a) => b((r.filter((x) => x >= bawah && x < (a[i + 1] ?? 99)).length / r.length) * 100, 1));
    const basah = rata(perTahun(h).map((v) => (jumlah(v.toSorted((x, y) => y - x).slice(0, 10)) / jumlah(v)) * 100));
    /* anomali harian: nilai dikurangi rata-rata bulan kalender yang sama, supaya musim tidak ikut dihitung */
    const bln = {}; r.forEach((x, i) => (bln[tgl[i].slice(4, 6)] ??= []).push(x)); const mean = Object.fromEntries(Object.entries(bln).map(([k, v]) => [k, rata(v)]));
    /* koefisien variasi antar tahun per bulan kalender: radiasi (rata-rata bulan) dan hujan (jumlah bulan) */
    const cv = (v, f) => Array.from({ length: 12 }, (_x, m) => { const x = tahun.map((y) => { const k = `${y}${String(m + 1).padStart(2, "0")}`; return f(v.filter((_z, i) => tgl[i].startsWith(k))); }), mx = rata(x); return (Math.sqrt(rata(x.map((z) => (z - mx) ** 2))) / mx) * 100; });
    return { kode: t.kode, cvRad: cv(r, rata), cvHujan: cv(h, jumlah), mendung: b(r.filter((x) => x < 3).length / tahun.length, 1), lama: rentang(r, (x) => x < 3), sebar, basah: b(basah, 1), kering: perTahun(h).map((v) => rentang(v, (x) => x < 1)), anom: r.map((x, i) => x - mean[tgl[i].slice(4, 6)]) };
  });
  const anom = perPulau(per, (a) => a[0].anom.map((_, i) => rata(a.map((x) => x.anom[i]))));
  const korel = (x, y) => { const mx = rata(x), my = rata(y); let s = 0, a = 0, c = 0; for (let i = 0; i < x.length; i++) { s += (x[i] - mx) * (y[i] - my); a += (x[i] - mx) ** 2; c += (y[i] - my) ** 2; } return b(s / Math.sqrt(a * c), 2); };
  const korelasi = Object.fromEntries(Object.entries(anom).map(([i, x]) => [i, Object.fromEntries(Object.entries(anom).map(([j, y]) => [j, korel(x, y)]))]));
  const pulau = {
    cvRad: perPulau(per, (a) => Array.from({ length: 12 }, (_x, m) => b(median(a.map((x) => x.cvRad[m])), 1))),
    cvHujan: perPulau(per, (a) => Array.from({ length: 12 }, (_x, m) => Math.round(median(a.map((x) => x.cvHujan[m]))))),
    lama: perPulau(per, (a) => median(a.map((x) => x.lama))),
    sebar: perPulau(per, (a) => [0, 1, 2, 3, 4].map((i) => b(rata(a.map((x) => x.sebar[i])), 1))),
    kering: perPulau(per, (a) => tahun.map((_, y) => b(median(a.map((x) => x.kering[y])), 1))),
    n: perPulau(per, (a) => a.length),
  };
  tulis("harian", { meta: { ...POWER, periode: "harian 2001-2025", catatan: "Satu titik per provinsi (ibu kota). Radiasi kWh/m2/hari; hari mendung pekat di bawah 3; hari kering di bawah 1 mm hujan. Angka pulau dari titik ibu kota provinsinya. Data model dan satelit, bukan stasiun; gerimis model memendekkan rentetan kering." }, tahun: +tahun[0], prov: per.map(({ anom, kering, sebar, cvRad, cvHujan, ...x }) => x), pulau, korelasi });
}

/* ---------- Jam demi jam 2025 ---------- */
{
  const baca2 = (kode) => { const r = deret(`jam-${kode}.json`, "ALLSKY_SFC_SW_DWN"), a = deret(`jam-${kode}.json`, "WS50M"); if (r.length !== 8760 || a.length !== 8760) throw new Error(`jam ${kode}`); return { r, a }; };
  const perJam = (v) => Array.from({ length: 24 }, (_, j) => rata(v.filter((_x, i) => i % 24 === j)));
  const per = TITIK.map((t) => {
    const { r, a } = baca2(t.kode);
    const pagi = jumlah(r.filter((_x, i) => i % 24 < 12)), total = jumlah(r);
    return { kode: t.kode, profil: perJam(r), jam200: b(r.filter((x) => x > 200).length / 365, 2), angin3: b((a.filter((x) => x > 3).length / 8760) * 100, 1), pagi: b((pagi / total) * 100, 1), lemah: r.filter((x, i) => x < 50 && a[i] < 3).length };
  });
  const HARI = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  /* rata-rata per bulan dan per jam dari deret 8.760 jam */
  const bulanJam = (v, d) => { let i = 0; return HARI.map((n) => { const x = v.slice(i, i + n * 24); i += n * 24; return perJam(x).map((y) => +y.toFixed(d)); }); };
  tulis("jam", {
    meta: { ...POWER, periode: "jam demi jam 2025", catatan: "Waktu matahari setempat (LST). Angin 50 m dari reanalisis beresolusi puluhan km: angin di punggung bukit tapak PLTB lebih kencang daripada angka ini. Satu titik per provinsi (ibu kota)." },
    pulau: { profil: perPulau(per, (a) => a[0].profil.map((_, j) => Math.round(rata(a.map((x) => x.profil[j]))))), pagi: perPulau(per, (a) => b(rata(a.map((x) => x.pagi)), 1)), lemah: perPulau(per, (a) => median(a.map((x) => x.lemah))) },
    prov: per.map(({ kode, jam200, angin3 }) => ({ kode, jam200, angin3 })),
    surabaya: bulanJam(baca2("35").r, 0), jeneponto: bulanJam(baca2("jeneponto").a, 2),
  });
}

/* ---------- Laut, suhu maksimum, kota pembanding ---------- */
{
  const BLN = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  const bln = (f, p) => { const o = baca(f).properties.parameter[p]; return BLN.map((m) => { if (!(o[m] > -998)) throw new Error(`${f} ${m}`); return b(o[m]); }); };
  tulis("titik", {
    meta: { ...POWER, periode: "klimatologi 2001-2025", catatan: "Titik model beresolusi puluhan km. Angin 50 m m/s, suhu permukaan derajat C, radiasi kWh/m2/hari. Suhu maksimum: nilai tertinggi 2001-2025 di titik ibu kota provinsi." },
    laut: ["jawa", "arafura", "makassar"].map((k, i) => ({ k, laut: bln(`titik-laut-${k}.json`, "WS50M"), darat: bln(`titik-darat-${["semarang", "merauke", "mamuju"][i]}.json`, "WS50M") })),
    sst: ["bali-utara", "banda", "laut-sulawesi"].map((k) => ({ k, v: bln(`sst-${k}.json`, "TS") })),
    kota: ["jakarta", "hochiminh", "delhi", "sydney", "berlin"].map((k) => ({ k, v: bln(`kota-${k}.json`, "ALLSKY_SFC_SW_DWN") })),
    suhuMaks: TITIK.map((t) => { const v = baca(`suhu-${t.kode}.json`).properties.parameter.T2M_MAX.ANN; if (!(v > 0)) throw new Error("suhu"); return { kode: t.kode, v: b(v, 1) }; }),
  });
}

/* ---------- Tabel RUEN ---------- */
{
  const cek = (dapat, harus, toleransi, j) => { if (Math.abs(dapat - harus) > toleransi) throw new Error(`${j}: ${dapat} bukan ${harus}`); };
  /* kode: potensi surya (Tabel 44), rencana terpasang surya 2025 (Tabel 45), potensi minihidro dan mikrohidro (Tabel 40). MW. */
  const PROV = `11,7881,211.4,1538;12,11851,224.1,1204;13,5898,151,1353;14,753,94.2,284;15,8847,256.3,447;16,17233,296.6,448;17,3475,159.2,108;18,2238,134.3,352;19,2810,110.3,0;21,7763,130.4,0;31,225,13.8,0;32,9099,163,647;33,8753,186.4,1044;34,996,81.5,5;35,10335,186.4,1142;36,2461,94.3,72;51,1254,108.2,15;52,9931,292,31;53,7272,414.9,95;61,20113,366.4,124;62,8459,221.1,3313;63,6031,160,158;64,13479,232.1,3562;65,4643,101.7,943;71,2113,113.6,111;72,6187,224.1,370;73,7588,184,762;74,3917,212.9,301;75,1218,343.3,117;76,1677,261.8,7;81,2020,180.8,190;82,3036,203.5,24;91,2035,218.8,615;92,6307,167.8,3`
    .split(";").map((r) => { const [kode, s, r25, m] = r.split(","); return { kode, surya: +s, rencana: +r25, mini: +m }; });
  cek(jumlah(PROV.map((x) => x.surya)), 207898, 2, "surya"); cek(jumlah(PROV.map((x) => x.mini)), 19385, 2, "minihidro"); cek(jumlah(PROV.map((x) => x.rencana)), 6500, 2, "rencana surya 2025");
  /* Tabel 37: potensi PLTA besar per wilayah (MW); jawa = 1 untuk baris di Pulau Jawa. */
  const air = [[22371, 0], [16844, 0], [6340, 0], [5062, 0], [4737, 0], [3967, 0], [3808, 0], [3607, 0], [3102, 0], [2861, 1], [813, 1], [624, 0], [525, 1], [430, 0]].map(([mw, jawa]) => ({ mw, jawa }));
  cek(jumlah(air.map((x) => x.mw)), 75091, 1, "hidro");
  /* Tabel 48: energi laut per wilayah: teoretis, teknis, praktis (MW). */
  const laut = [["ntb", 138308, 34577, 8644], ["kepri", 96432, 24108, 6027], ["jabar-lampung", 36367, 9092, 2273], ["papua-barat", 6261, 1565, 391], ["ntt", 5335, 1334, 333], ["bali", 5119, 1280, 320]].map(([k, teori, teknis, praktis]) => ({ k, teori, teknis, praktis }));
  cek(jumlah(laut.map((x) => x.teori)), 287822, 1, "laut teori"); cek(jumlah(laut.map((x) => x.teknis)), 71955, 2, "laut teknis"); cek(jumlah(laut.map((x) => x.praktis)), 17989, 2, "laut praktis");
  tulis("ruen2", { meta: { sumber: "Perpres 22/2017 tentang Rencana Umum Energi Nasional, Lampiran I, Tabel 37, 40, 44, 45, dan 48", url: "https://peraturan.bpk.go.id/Details/68772", lisensi: "peraturan perundang-undangan (tidak dilindungi hak cipta)", diakses: "2026-12-25", periode: "potensi 2015, rencana 2025", catatan: "Disalin dari naskah pindaian; jumlah tiap kolom cocok dengan baris Total. Potensi surya 34 provinsi. Satuan MW." }, prov: PROV, air, laut });
}

/* ---------- Ember: faktor kapasitas ASEAN 2024 ---------- */
{
  const belah = (s) => s.match(/("(?:[^"]|"")*"|[^,]*)(,|$)/g).map((x) => x.replace(/,$/, "").replace(/^"|"$/g, ""));
  const baris = teks("ember.csv").split("\n"), h = belah(baris[0]);
  const i = (n) => h.indexOf(n);
  const NEG = ["IDN", "MYS", "THA", "VNM", "PHL", "LAO", "KHM", "MMR", "SGP"];
  const data = new Map();
  for (const s of baris.slice(1)) {
    if (!/,202[34],/.test(s)) continue;
    const c = belah(s), iso = c[i("ISO 3 code")], sum = c[i("Electricity source")];
    if (!NEG.includes(iso) || !["Hydro", "Solar", "Wind"].includes(sum)) continue;
    data.set(`${iso} ${sum} ${c[i("Year")]}`, { gen: c[i("Generation (TWh)")] === "" ? null : +c[i("Generation (TWh)")], cap: c[i("Capacity (GW)")] === "" ? null : +c[i("Capacity (GW)")] });
  }
  const fk = NEG.map((iso) => ({ iso, ...Object.fromEntries(["Hydro", "Solar", "Wind"].map((s) => {
    const a = data.get(`${iso} ${s} 2023`), z = data.get(`${iso} ${s} 2024`);
    const cap = a?.cap != null && z?.cap != null ? (a.cap + z.cap) / 2 : 0;
    /* di bawah 100 MW faktor kapasitas terlalu peka pembulatan: dikosongkan */
    const f = cap >= 0.1 && z?.gen != null ? ((z.gen * 1000) / (cap * 8784)) * 100 : null;
    /* surya di atas 40 persen tidak mungkin secara fisik tanpa penjejak dan cermin: kapasitas sumbernya jelas tertinggal */
    return [s, f == null || (s === "Solar" && f > 40) ? null : b(f, 1)];
  })) }));
  tulis("ember", { meta: { sumber: "Ember, Yearly Electricity Data", url: "https://ember-energy.org/data/yearly-electricity-data/", lisensi: "CC BY 4.0", diakses: "2026-12-25", periode: "2024", catatan: "Faktor kapasitas hitungan sendiri: produksi 2024 dibagi rata-rata kapasitas akhir 2023 dan akhir 2024, 8.784 jam. Sel kosong: kapasitas di bawah 100 MW, tanpa data, atau surya di atas 40 persen (kapasitas sumber tertinggal)." }, fk });
}
