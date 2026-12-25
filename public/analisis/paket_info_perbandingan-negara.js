/* Kartu info tema perbandingan-negara. Panduan: docs/perencanaan/RUANG-ANALISIS.md. */
import { n, jumlah, persen } from "./alat.js";

const E = (d) => d["informasi/perbandingan-negara_ember.json"];
const ID = "IDN";
const ri = (rows) => rows.find((r) => r.ri) ?? rows.find((r) => r.label?.id === "Indonesia");
const hasil = (baris, nilai, nama, lain) => ({ baris, ringkas: { nilai, ...(nama ? { nama } : {}) }, ...lain });
const seriNegara = [
  { k: ID, nama: n("Indonesia", "Indonesia", "印度尼西亚") }, { k: "VNM", nama: n("Vietnam", "Vietnam", "越南") }, { k: "IND", nama: n("India", "India", "印度") },
  { k: "PHL", nama: n("Filipina", "Philippines", "菲律宾") }, { k: "CHN", nama: n("Tiongkok", "China", "中国") },
];

export const hitung = {
  "in-pn-vietnam-surya": (d) => { const b = E(d).vietnam; return hasil(b, b.at(-1).surya, null, { seri: [{ k: "surya", nama: n("Surya", "Solar", "太阳能") }, { k: "batubara", nama: n("Batu bara", "Coal", "煤电") }, { k: "hidro", nama: n("Hidro", "Hydro", "水电") }] }); },
  "in-pn-surya-satu-lima": (d) => { const b = E(d).lima.map((r) => ({ label: r.label, v: r.s5 - r.s1 })).toSorted((x, y) => x.v - y.v); return hasil(b, b[0].v, b[0].label); },
  "in-pn-surya-pdb": (d) => { const b = d["informasi/perbandingan-negara_pdb.json"].pdb, i = ri(b); return hasil(b, i.y, i.label, { sumbu: { x: n("PDB per orang (USD)", "GDP per person (USD)", "人均GDP（美元）"), y: n("Porsi surya (%)", "Solar share (%)", "太阳能占比（%）") }, sorot: b.filter((r) => ["Indonesia", "Vietnam", "India", "Tiongkok", "Australia", "Malaysia"].includes(r.label.id)).map((r) => r.label) }); },
  "in-pn-bersih-permintaan": (d) => { const b = E(d).bersih, i = ri(b); return hasil(b.map((r) => ({ label: r.label, a: r.permintaan, b: r.bersih })), persen(i.bersih, i.permintaan), null, { kepA: n("Tambahan permintaan", "Demand added", "新增需求"), kepB: n("Tambahan listrik bersih", "Clean power added", "新增清洁电力") }); },
  "in-pn-puncak-batubara": (d) => {
    const b = E(d).puncak.map((r) => ({ ...r, label: Object.fromEntries(Object.entries(r.label).map(([bahasa, s]) => [bahasa, `${s} (${r.tahun})`])) }));
    return hasil(b, b[0].turun, b[0].label, { kolom: [{ k: "turun", judul: n("Turun sejak puncak (%)", "Fall from peak (%)", "较峰值降幅（%）"), d: 1 }, { k: "puncak", judul: n("Puncak (TWh)", "Peak (TWh)", "峰值（TWh）"), d: 1 }, { k: "kini", judul: n("Tahun terakhir (TWh)", "Latest year (TWh)", "最新年份（TWh）"), d: 1 }] });
  },
  "in-pn-ganti-batubara": (d) => { const b = E(d).ganti, t = b.reduce((a, r) => (r.v > a.v ? r : a)); return hasil(b, t.v, t.label); },
  "in-pn-permintaan-tumbuh": (d) => { const b = E(d).tumbuh; return hasil(b, b.at(-1)[ID], null, { seri: seriNegara }); },
  "in-pn-porsi-asean": (d) => {
    const b = E(d).porsi, k = ["bara", "gas", "hidro", "surya", "lain", "minyak"], tot = (r) => jumlah(k, (x) => r[x]);
    return hasil(b, persen(tot(b.find((r) => r.label.id === "Indonesia")), jumlah(b, tot)), null, { seri: [{ k: "bara", nama: n("Batu bara", "Coal", "煤电") }, { k: "gas", nama: n("Gas", "Gas", "天然气") }, { k: "hidro", nama: n("Hidro", "Hydro", "水电") }, { k: "surya", nama: n("Surya, angin", "Solar and wind", "风光") }, { k: "lain", nama: n("Bio, panas bumi", "Bio and geothermal", "生物质与地热") }, { k: "minyak", nama: n("Minyak, lainnya", "Oil and other", "石油及其他") }] });
  },
  "in-pn-faktor-batubara": (d) => { const b = E(d).fk, i = ri(b); return hasil(b, i.v, i.label, { ref: i.v }); },
  "in-pn-fosil-asean": (d) => { const b = E(d).sebaran, t = b.at(-1); return hasil(b, t.t, null, { tengahNama: n("Garis tegak: Indonesia", "Tick: Indonesia", "竖线：印度尼西亚") }); },
  "in-pn-emisi-asean": (d) => { const b = E(d).emisiAsean; return hasil(b, persen(b[0].v, jumlah(b, (r) => r.v)), b[0].label); },
  "in-pn-tambahan-dunia": (d) => {
    const { tambah, totalTambah } = E(d), surya = tambah[0].v;
    return hasil([{ ...tambah[0], total: true }, ...tambah.slice(1), { label: n("Total", "Total", "合计"), v: totalTambah, total: true }], persen(surya, totalTambah), tambah[0].label);
  },
  "in-pn-hidro-mekong": (d) => {
    const b = E(d).mekong, seri = [{ k: "VNM", nama: n("Vietnam", "Vietnam", "越南") }, { k: "LAO", nama: n("Laos", "Laos", "老挝") }, { k: "MMR", nama: n("Myanmar", "Myanmar", "缅甸") }, { k: "THA", nama: n("Thailand", "Thailand", "泰国") }, { k: "KHM", nama: n("Kamboja", "Cambodia", "柬埔寨") }];
    const anjlok = (k) => b.filter((r, i) => i && r[k] !== null && r[k] < 0.9 * b[i - 1][k]).length;
    const top = seri.reduce((a, s) => (anjlok(s.k) > anjlok(a.k) ? s : a));
    return hasil(b, anjlok(top.k), top.nama, { seri });
  },
  "in-pn-lewat-surya": (d) => { const b = E(d).lewat; return hasil(b, b.at(-1).v); },
};

/* Kartu yang barisnya sudah jadi di data/informasi/perbandingan-negara-<berkas>.json (dibuat scripts/pipa/informasi/perbandingan-negara_dua.mjs): "id:kunci". */
const JADI = {
  "ember_tren": "bara-turun:baraTurun surya-lompat:suryaLompat pakistan-surya:pakistan tanpa-hidro:tanpaHidro tambah-angin-surya:tambahAnginSurya impor-asean:impor gas-asean:gas pulau-angin-surya:pulau sistem-surya:kecil bio-asean:bio tambahan-terbarukan:tambahTerbarukan nuklir-baru:nuklirBaru jepang-nuklir:jepang cina-surya:cinaSurya jarak-angin-surya:jarak",
  "ember_orang": "jetp-terbarukan:jetp g20-terbarukan:g20 bersih-orang:bersihOrang emisi-listrik-orang:emisiOrang puncak-emisi-listrik:puncakEmisi kapasitas-beban:kapasitasBeban konsentrasi-sumber:hhi setara-surya:setaraSurya afsel-surya-angin:afsel mayoritas-terbarukan:mayoritas tambahan-orang:tambahOrang",
  "co2": "energi-orang:energiOrang co2-orang:co2Orang lepas-kaitan:lepas",
  "irena": "angin-lepas-asia:lepas panas-bumi:panas",
  "mobil": "mobil-listrik:mobil",
};
for (const [f, daftar] of Object.entries(JADI)) for (const [id, k] of daftar.split(" ").map((x) => x.split(":"))) hitung["in-pn-" + id] = (d) => d["informasi/perbandingan-negara-" + f + ".json"][k];

/* Kartu rekomendasi (data dari scripts/pipa/informasi/rek_aturan.mjs). */
const rk19 = (d, jenis) => d["informasi/rek-19-ekspor.json"].baris.filter((r) => r.jenis === jenis);
hitung["rk19-ekspor-tahap"] = (d) => {
  const t = rk19(d, "tahap");
  return hasil(t.map((r) => ({ label: r.label, v: r.gw })), t.find((r) => r.tahap === "lisensi").gw);
};
hitung["rk19-kabar"] = (d, p) => {
  const b = rk19(d, "kabar").map((r) => ({ label: n(`${r.tanggal}. ${r.label.id}`, `${r.tanggal}. ${r.label.en}`, `${r.tanggal}。${r.label.zh}`), h: Math.round((Date.parse(p.kini) - Date.parse(r.tanggal)) / 864e5), g: r.gw })).toSorted((x, y) => x.h - y.h);
  return hasil(b, b[0].h, null, { kolom: [{ k: "h", judul: n("Hari sejak kabar", "Days since", "距今天数") }, { k: "g", judul: n("GW disebut", "GW cited", "提及吉瓦"), d: 1 }] });
};
