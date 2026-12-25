// Membangun public/data/jalur_dagang.json (P22) dan public/data/dunia10.json (P23): hanya olahan, berkas mentah tidak disalin ke repo.
// Pakai: node scripts/pipa/rantai_dunia.mjs <folder_comtrade>... ; folder berisi jawaban API preview UN Comtrade (*.json),
// irena_2015.json + irena_2025.json (PxWeb IRENASTAT), dan wb_negara.json (api.worldbank.org/v2/country).
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const AKAR = fileURLToPath(new URL("../../", import.meta.url));
const baca = (f) => JSON.parse(readFileSync(f, "utf8"));
const TANGGAL = "2026-12-25", TOP = 12, TAHUN_AWAL = 2018;

export const BARANG = [
  { k: "feronikel", hs: ["7202"] }, { k: "nikel", hs: ["7501", "7502", "282540", "283324"] },
  { k: "sel", hs: ["854142"] }, { k: "modul", hs: ["854143"] }, { k: "inverter", hs: ["850440"], dk: "inverter" },
  { k: "baterai", hs: ["850760"], dk: "baterai" }, { k: "turbin", hs: ["850231"], dk: "angin" }, { k: "menara", hs: ["730820"] },
  { k: "trafo", hs: ["850422", "850423"] }, { k: "polisilikon", hs: ["280461"] }, { k: "kaca", hs: ["700719"] },
];
/* kode M49 -> "cn"; 490 (Asia lain, tidak dirinci) tetap disebut, mitra tanpa iso2 lain masuk "lainnya" */
const ref = baca(AKAR + "data/dagang_komponen/mitra.json").results;
const ISO = new Map(ref.filter((r) => r.PartnerCodeIsoAlpha2 && !r.isGroup).map((r) => [r.PartnerCode, r.PartnerCodeIsoAlpha2.toLowerCase()]));
ISO.set(490, "x490");

/** baris: [{hs, alir:'impor'|'ekspor', tahun, mitra: kode M49 (0 = dunia), usd}] -> {alir: {tahun: {usd, m: [[iso, usd]], lain}}} */
export function ringkas(baris, hs) {
  const out = {};
  for (const alir of ["impor", "ekspor"]) {
    const per = {};
    for (const r of baris) {
      if (r.alir !== alir || !hs.includes(r.hs)) continue;
      const t = (per[r.tahun] ??= { dunia: 0, m: new Map() });
      if (r.mitra === 0) t.dunia += r.usd; else if (ISO.has(r.mitra)) t.m.set(ISO.get(r.mitra), (t.m.get(ISO.get(r.mitra)) || 0) + r.usd);
    }
    for (const [th, t] of Object.entries(per)) {
      const m = [...t.m].map(([i, v]) => [i, Math.round(v)]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, TOP);
      const usd = Math.round(t.dunia);
      if (usd > 0) (out[alir] ??= {})[th] = { usd, m, lain: Math.max(0, usd - m.reduce((a, x) => a + x[1], 0)) };
    }
  }
  return out;
}

export function dariComtrade(folder) {
  const peta = new Map(); // kunci unik: berkas yang tumpang tindih tidak dijumlah dua kali
  for (const d of folder) for (const f of readdirSync(d).filter((f) => /^(ct_|[MX]_)/.test(f))) {
    for (const r of baca(`${d}/${f}`).data || []) {
      if (r.motCode !== 0 || r.partner2Code !== 0 || r.customsCode !== "C00") continue;
      const x = { hs: r.cmdCode, alir: r.flowCode === "M" ? "impor" : "ekspor", tahun: +r.period, mitra: r.partnerCode, usd: r.primaryValue };
      peta.set([x.hs, x.alir, x.tahun, x.mitra].join(), x);
    }
  }
  return [...peta.values()];
}

/* seri 2018-2024 yang sudah diolah di dagang_komponen.json (inverter, baterai, turbin, modul) */
function dariOlahan(sudah) {
  const out = [];
  for (const r of baca(AKAR + "public/data/dagang_komponen.json").tahunan) {
    if (r.tahun < TAHUN_AWAL || r.hs === "854140" || sudah.has([r.hs, r.alir, r.tahun].join())) continue;
    const b = { hs: r.hs, alir: r.alir, tahun: r.tahun };
    out.push({ ...b, mitra: 0, usd: r.usd }, ...r.mitra.map((m) => ({ ...b, mitra: m.kode, usd: m.usd })));
  }
  return out;
}

const IRENA_TEK = { surya: ["4"], angin: ["5", "21"], air: ["3"], panas: ["15"], bio: ["8", "10", "12"], simpan: ["13"] };
export function sepuluh(lama, baru, iso2) {
  const nilai = (d) => {
    const C = d.dimension["Country/area"].category.index, T = d.dimension.Technology.category.index, n = Object.keys(T).length;
    return (iso3, kode) => kode.reduce((a, k) => a + (d.value[C[iso3] * n + T[k]] || 0), 0);
  };
  const a = nilai(lama), z = nilai(baru), negara = Object.keys(baru.dimension["Country/area"].category.index);
  const bulat = (v) => Math.round(v);
  return Object.entries(IRENA_TEK).filter(([, kode]) => kode.some((k) => k in baru.dimension.Technology.category.index)).map(([k, kode]) => {
    const urut = negara.map((c) => [c, z(c, kode)]).sort((x, y) => y[1] - x[1]);
    const baris = (c) => [urut.findIndex((u) => u[0] === c) + 1, iso2.get(c), bulat(a(c, kode)), bulat(z(c, kode))];
    return { k, baris: urut.slice(0, 10).map(([c]) => baris(c)), id: baris("IDN") };
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const folder = process.argv.slice(2);
  const cari = (nama) => { for (const d of folder) try { return baca(`${d}/${nama}`); } catch { /* folder berikut */ } throw new Error("tidak ada " + nama); };
  const ct = dariComtrade(folder), semua = [...ct, ...dariOlahan(new Set(ct.map((r) => [r.hs, r.alir, r.tahun].join())))];
  const barang = BARANG.map((b) => ({ k: b.k, hs: b.hs, data: ringkas(semua, b.hs) }));
  const wb = cari("wb_negara.json")[1], dipakai = new Set(barang.flatMap((b) => Object.values(b.data).flatMap((a) => Object.values(a).flatMap((t) => t.m.map((x) => x[0])))));
  const titik = Object.fromEntries(wb.filter((n) => n.longitude && dipakai.has(n.iso2Code.toLowerCase())).map((n) => [n.iso2Code.toLowerCase(), [+n.longitude, +n.latitude]]));
  titik.id ??= [106.8, -6.2];
  writeFileSync(AKAR + "public/data/jalur_dagang.json", JSON.stringify({
    dibangun_pada: TANGGAL,
    sumber: [
      { url: "https://comtradeapi.un.org/public/v1/preview/C/A/HS?reporterCode=360&period=2025&cmdCode=854143&flowCode=X", judul: "UN Comtrade (pelapor Indonesia, HS 6 digit), diolah: total dan 12 mitra terbesar", tanggal: TANGGAL },
      { url: "https://api.worldbank.org/v2/country?format=json", judul: "World Bank: koordinat ibu kota negara (ujung garis)", tanggal: TANGGAL },
    ],
    barang, titik,
  }) + "\n");
  const iso2 = new Map(wb.map((n) => [n.id, n.iso2Code.toLowerCase()]));
  writeFileSync(AKAR + "public/data/dunia10.json", JSON.stringify({
    dibangun_pada: TANGGAL,
    sumber: [{ url: "https://pxweb.irena.org/pxweb/en/IRENASTAT/", judul: "IRENA (2026), Renewable Energy Statistics 2026: kapasitas listrik terpasang. Pemakaian nonkomersial dengan atribusi.", tanggal: TANGGAL }],
    tek: sepuluh(cari("irena_2015.json"), cari("irena_2025.json"), iso2),
  }) + "\n");
}
