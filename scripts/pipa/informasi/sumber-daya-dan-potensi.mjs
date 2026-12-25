/* Data olahan kartu info tema sumber-daya-dan-potensi.
   Pakai: node scripts/pipa/informasi/sumber-daya-dan-potensi.mjs <folder-masukan>
   Isi folder: titik.json [{kode,nama,lat,lng}] (satu titik ibu kota per provinsi),
   klim-<kode>.json  = https://power.larc.nasa.gov/api/temporal/climatology/point?parameters=ALLSKY_SFC_SW_DWN,CLRSKY_SFC_SW_DWN,ALLSKY_SFC_SW_DIFF,WS10M,WS50M,PRECTOTCORR&community=RE&longitude=..&latitude=..&format=JSON
   bulan-<kode>.json = https://power.larc.nasa.gov/api/temporal/monthly/point?parameters=ALLSKY_SFC_SW_DWN,PRECTOTCORR,WS50M&start=1984&end=2024&community=RE&longitude=..&latitude=..&format=JSON
   Angka RUEN disalin dari Perpres 22/2017 Lampiran I, Tabel 35 (panas bumi) dan Tabel 42 (bioenergi); jumlahnya diperiksa terhadap baris Total. */
import fs from "node:fs";
import path from "node:path";
const dari = process.argv[2];
if (!dari) throw new Error("beri folder masukan");
const baca = (f) => JSON.parse(fs.readFileSync(path.join(dari, f), "utf8"));
const OUT = new URL("../../../public/data/informasi/", import.meta.url);
fs.mkdirSync(OUT, { recursive: true });
const tulis = (f, o) => { const s = JSON.stringify(o); if (Buffer.byteLength(s) > 61440) throw new Error(`${f} > 60 KB`); fs.writeFileSync(new URL(f, OUT), s + "\n"); console.log(f, Buffer.byteLength(s)); };

const BLN = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const HARI = [31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const b2 = (x, d = 2) => +x.toFixed(d);
const sah = (x, j) => { if (!Number.isFinite(x) || x <= -998) throw new Error(`nilai kosong: ${j}`); return x; };
const prov = baca("titik.json").map((t) => {
  const k = baca(`klim-${t.kode}.json`).properties.parameter, m = baca(`bulan-${t.kode}.json`).properties.parameter;
  const bln = (p, f = (v) => v) => BLN.map((b, i) => b2(f(sah(k[p][b], `${t.kode} ${p} ${b}`), i)));
  const deret = (p, a, z) => Array.from({ length: z - a + 1 }, (_, y) => BLN.map((_b, i) => sah(m[p][`${a + y}${String(i + 1).padStart(2, "0")}`], `${t.kode} ${p} ${a + y}`)));
  const rad = deret("ALLSKY_SFC_SW_DWN", 2001, 2024), hujan = deret("PRECTOTCORR", 1984, 2024).map((th) => th.map((v, i) => v * HARI[i]));
  return {
    kode: t.kode, titik: t.nama,
    rad: bln("ALLSKY_SFC_SW_DWN"), cerah: bln("CLRSKY_SFC_SW_DWN"), hambur: bln("ALLSKY_SFC_SW_DIFF"), a10: bln("WS10M"), a50: bln("WS50M"), hujan: bln("PRECTOTCORR", (v, i) => v * HARI[i]),
    radTahun: rad.map((th) => b2(th.reduce((s, v, i) => s + v * HARI[i], 0) / 365.25, 3)),
    hujanTahun: hujan.map((th) => Math.round(th.reduce((s, v) => s + v, 0))),
    keringTahun: hujan.map((th) => th.filter((v) => v < 100).length),
  };
});
tulis("sumber-daya-dan-potensi-iklim.json", {
  meta: {
    sumber: "NASA POWER (Prediction of Worldwide Energy Resources), komunitas RE, NASA Langley Research Center",
    url: "https://power.larc.nasa.gov/", lisensi: "data terbuka NASA, bebas dipakai dengan atribusi", diakses: "2026-12-25",
    periode: "klimatologi bawaan NASA POWER; deret radiasi 2001-2024; hujan 1984-2024",
    catatan: "Satu titik per provinsi (pusat kota atau kabupaten ibu kota). Data satelit dan reanalisis beresolusi puluhan km, bukan pengukuran stasiun. Radiasi kWh/m2/hari, angin m/s, hujan mm.",
  },
  tahun: { rad: 2001, hujan: 1984 }, prov,
});

/* Tabel 35: kode, sumber daya spekulatif, hipotetis, cadangan terduga, mungkin, terbukti (MW). */
const PB = `32,1225,934,1687,543,1535;12,300,134,1996,0,320;18,600,643,1319,0,20;16,273,645,964,0,0;33,130,387,949,115,280;13,532,269,1035,0,0;53,226,403,748,0,15;35,105,257,1012,0,0;17,357,223,780,0,0;11,640,340,332,0,0;15,348,74,566,15,40;71,55,73,540,150,78;82,190,7,580,0,0;72,349,36,368,0,0;81,370,84,220,0,0;36,100,161,365,0,0;76,316,53,162,0,0;73,172,120,163,0,0;51,70,22,262,0,0;74,200,25,98,0,0;75,129,11,110,0,0;52,0,6,169,0,0;19,100,6,0,0,0;92,75,0,0,0,0;61,65,0,0,0,0;63,50,0,0,0,0;65,20,30,0,0,0;14,41,0,0,0,0;64,18,0,0,0,0;34,0,0,10,0,0`
  .split(";").map((r) => { const [kode, ...v] = r.split(","); return { kode, v: v.map(Number) }; });
/* Tabel 42: kode, biomassa dan biofuel, biogas (MW). Kalimantan Timur memuat Kalimantan Utara. */
const BIO = `14,4157.4,37.7;35,2851.3,569.6;12,2796.1,115.5;32,1979.8,574.3;33,1884.1,348.4;16,2061.4,71.2;15,1821,18.9;62,1486.7,12.2;18,1407.6,84.5;61,1279.3,28.9;63,1266.3,23.6;11,1136.6,37.7;64,946.6,17.7;73,890.3,69.1;13,923.1,34.7;17,633,11.8;36,346.5,118.6;52,341.3,52.8;72,307.4,19.5;53,192.5,48;34,183.1,41.1;19,217.7,5.4;76,197.8,8.1;51,146.9,44.7;71,150.2,13.8;74,132.8,17.7;75,119.1,11.5;31,0.5,126.1;91,81.4,15.1;92,50.8,4.1;82,27.5,7;81,23.6,9;21,11.6,4.3`
  .split(";").map((r) => { const [kode, a, g] = r.split(","); return { kode, a: +a, g: +g }; });
const cek = (dapat, harus, j) => { if (Math.abs(dapat - harus) > 2) throw new Error(`${j}: ${dapat} bukan ${harus}`); };
[7055, 4943, 14435, 823, 2288].forEach((h, i) => cek(PB.reduce((s, r) => s + r.v[i], 0), h, `panas bumi kolom ${i}`));
cek(BIO.reduce((s, r) => s + r.a, 0), 30051.2, "biomassa"); cek(BIO.reduce((s, r) => s + r.g, 0), 2602.6, "biogas");
tulis("sumber-daya-dan-potensi-ruen.json", {
  meta: {
    sumber: "Perpres 22/2017 tentang Rencana Umum Energi Nasional, Lampiran I, Tabel 35 dan 42", url: "https://peraturan.bpk.go.id/Details/68772",
    lisensi: "peraturan perundang-undangan (tidak dilindungi hak cipta)", diakses: "2026-12-25", periode: "data potensi 2015",
    catatan: "Disalin dari naskah pindaian lalu jumlah tiap kolom diperiksa terhadap baris Total (selisih pembulatan paling banyak 2 MW). Satuan MW.",
  },
  panasbumi: PB, bio: BIO,
});
