// Olahan kartu info tema lingkungan-lahan-dan-air -> public/data/informasi/lingkungan_*.json
// Pakai: node scripts/pipa/informasi/lingkungan-lahan-dan-air.mjs <folder-masukan>
// Isi folder masukan (data tak tepercaya, hanya dibaca):
//   plos.xml       https://journals.plos.org/plosone/article/file?id=10.1371/journal.pone.0270155&type=manuscript
//   irena_eol.txt  pdftotext -layout dari IRENA/IEA-PVPS "End-of-Life Management: Solar PV Panels" (2016)
//   annual-deforestation.csv, palm-oil-yields.csv, water-withdrawals-per-capita.csv
//                  https://ourworldindata.org/grapher/<nama>.csv?csvType=full&useColumnShortNames=true
// Hitungan jarak memakai data repo (public/data: geo/, pltu, gem_pembangkit, hilirisasi, klaim_lahan).
import fs from "node:fs";

const M = process.argv[2];
if (!M) throw new Error("pakai: node lingkungan-lahan-dan-air.mjs <folder-masukan>");
const D = new URL("../../../public/data/", import.meta.url);
const repo = (f) => JSON.parse(fs.readFileSync(new URL(f, D), "utf8"));
const teks = (f) => fs.readFileSync(`${M}/${f}`, "utf8");
const bulat = (x, d = 1) => +x.toFixed(d);
const median = (a) => { const s = a.toSorted((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const tulis = (nama, meta, isi) => fs.writeFileSync(new URL(`informasi/lingkungan_${nama}.json`, D), JSON.stringify({ meta: { diakses: "2026-12-25", ...meta }, ...isi }) + "\n");

/* Lahan per TWh (PLOS ONE 2022, Tabel 1: median, IQR, mean, SE, n) */
{
  const tabel = teks("plos.xml").match(/<table-wrap.*?<\/table-wrap>/s)[0];
  const baris = [...tabel.matchAll(/<tr[^>]*>(.*?)<\/tr>/gs)].map((r) => [...r[1].matchAll(/<t[dh][^>]*>(.*?)<\/t[dh]>/gs)].map((c) => c[1].replace(/<[^>]+>/g, "").trim()))
    .filter((c) => c.length === 7).map(([sumber, , med, iqr, rata, , n]) => ({ sumber, median: +med.replace(/,/g, ""), iqr: +iqr.replace(/,/g, ""), rata: +rata.replace(/,/g, ""), n: +n }))
    .filter((b) => Number.isFinite(b.median) && b.median > 0);
  if (baris.length < 10) throw new Error("tabel PLOS berubah");
  tulis("lahan", { sumber: "Lovering dkk. (2022), Land-use intensity of electricity production and tomorrow's energy landscape, PLOS ONE 17(7)", url: "https://doi.org/10.1371/journal.pone.0270155", lisensi: "CC BY 4.0", periode: "studi lapangan dunia, terbit 2022", catatan: "Hektare per TWh per tahun, langsung dan tidak langsung; data lapangan dunia, sebagian besar bukan dari Indonesia." }, { baris });
}

/* Limbah panel surya (IRENA dan IEA-PVPS 2016, Tabel 6) */
{
  const t = teks("irena_eol.txt"), awal = t.indexOf("Modelled results of estimated cumulative"), isi = t.slice(t.indexOf("Asia", awal + 200));
  const negara = [["Indonesia", "Indonesia"], ["Malaysia", "Malaysia"], ["India", "India"], ["China", "Tiongkok"], ["Japan", "Jepang"], ["Republic of Korea", "Korea Selatan"]].map(([en, id]) => {
    const a = isi.match(new RegExp(`\\n\\s+${en}\\s+([\\d,]+(?:\\s+[\\d,]+){9})`))[1].split(/\s+/).map((x) => +x.replace(/,/g, ""));
    return { negara: en, id, biasa: [a[0], a[2], a[4], a[6], a[8]], dini: [a[1], a[3], a[5], a[7], a[9]] };
  });
  tulis("limbah", { sumber: "IRENA dan IEA-PVPS (2016), End-of-Life Management: Solar Photovoltaic Panels, Tabel 6 dan komposisi panel silikon", url: "https://www.irena.org/publications/2016/Jun/End-of-life-management-Solar-Photovoltaic-Panels", lisensi: "IRENA, pakai ulang dengan atribusi, nonkomersial", periode: "proyeksi 2016-2050", catatan: "Proyeksi model tahun 2016 atas proyeksi kapasitas saat itu, ton kumulatif. Skenario biasa: umur panel 30 tahun; skenario dini: menghitung kerusakan lebih awal." },
    { tahun: [2016, 2020, 2030, 2040, 2050], negara, komposisi: { kaca: 76, polimer: 10, aluminium: 8, silikon: 5, tembaga_dan_lain: 1 } });
}

/* OWID: deforestasi, hasil sawit, pengambilan air */
const csv = (f) => teks(f).trim().split("\n").slice(1).map((s) => { const v = s.split(","); return { kode: v.at(-3), t: +v.at(-2), v: +v.at(-1) }; });
const OWID = (nama, url, periode, catatan) => ({ sumber: nama, url: `https://ourworldindata.org/grapher/${url}`, lisensi: "CC BY 4.0", periode, catatan });
tulis("deforestasi", OWID("FAO, Global Forest Resources Assessment 2025 (via Our World in Data)", "annual-deforestation", "1990-2020", "Rata-rata hektare hutan yang berubah menjadi bukan hutan per tahun dalam tiap periode, menurut definisi FAO."),
  { baris: csv("annual-deforestation.csv").filter((r) => r.kode === "IDN").map((r) => ({ t: r.t, ha: r.v })) });
{
  const a = csv("palm-oil-yields.csv").filter((r) => (r.kode === "IDN" || r.kode === "MYS") && r.t >= 1980);
  tulis("sawit", OWID("FAO (via Our World in Data), hasil buah sawit", "palm-oil-yields", "1980-2024", "Ton buah sawit per hektare setahun, bukan ton minyak."),
    { baris: [...new Set(a.map((r) => r.t))].toSorted().map((t) => ({ t, idn: bulat(a.find((r) => r.t === t && r.kode === "IDN").v, 2), mys: bulat(a.find((r) => r.t === t && r.kode === "MYS").v, 2) })) });
  const w = csv("water-withdrawals-per-capita.csv").filter((r) => ["IDN", "MYS", "THA", "VNM", "PHL", "MMR"].includes(r.kode) && r.t >= 2000);
  const thn = [...new Set(w.map((r) => r.t))].toSorted().filter((t) => ["IDN", "MYS", "THA", "VNM", "PHL", "MMR"].every((k) => w.some((r) => r.t === t && r.kode === k)));
  tulis("air", OWID("FAO AQUASTAT (via Our World in Data), pengambilan air per orang", "water-withdrawals-per-capita", `${thn[0]}-${thn.at(-1)}`, "Meter kubik air tawar yang diambil per orang per tahun untuk pertanian, industri, dan rumah tangga; bukan air yang habis terpakai."),
    { baris: thn.map((t) => ({ t, ...Object.fromEntries(w.filter((r) => r.t === t).map((r) => [r.kode, Math.round(r.v)])) })) });
}

/* Jarak titik ke poligon (km), proyeksi datar lokal; 0 bila titik di dalam. Perkiraan: poligon sudah disederhanakan. */
const cincin = (geo, id) => geo.features.filter((f) => !id || id.includes(f.properties.j ?? f.properties.k)).flatMap((f) => (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates).map((p) => p[0]));
function jarak(lat, lng, R) {
  const kx = 111.32 * Math.cos((lat * Math.PI) / 180), ky = 110.57;
  let min = Infinity;
  for (const r of R) {
    let dalam = false;
    for (let i = 1; i < r.length; i++) {
      const ax = (r[i - 1][0] - lng) * kx, ay = (r[i - 1][1] - lat) * ky, bx = (r[i][0] - lng) * kx, by = (r[i][1] - lat) * ky;
      if (ay > 0 !== by > 0 && ax - (ay * (bx - ax)) / (by - ay) > 0) dalam = !dalam;
      const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy, u = L ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / L)) : 0;
      const d = Math.hypot(ax + u * dx, ay + u * dy);
      if (d < min) min = d;
    }
    if (dalam) return 0;
  }
  return min;
}
{
  const hutan = repo("geo/lahan_hutan.geojson");
  const G = { mangrove: cincin(repo("geo/lahan_mangrove.geojson")), lindung: cincin(hutan, ["lindung"]), jaga: cincin(hutan, ["lindung", "konservasi"]), gambut: cincin(repo("geo/risiko_gambut.geojson")) };
  const pltu = repo("pltu.json"), gem = repo("gem_pembangkit.json").baris;
  const dekatPltu = pltu.baris.filter((b) => b.mw_operasi > 0 && Number.isFinite(b.lat)).map((b) => ({ mw: b.mw_operasi, d: jarak(b.lat, b.lng, G.mangrove) }));
  const captive = [...new Map(pltu.unit.filter((u) => u.captive && u.st === "operasi" && u.akurasi === "exact").map((u) => [u.pid, u])).values()];
  const smelter = repo("hilirisasi.json").baris.filter((b) => b.rantai === "smelter" && b.status === "operasi" && Number.isFinite(b.lat) && Number.isFinite(b.lng));
  const kelompokDekat = (a) => { const d = a.map((x) => jarak(x.lat, x.lng, G.lindung)); return { n: a.length, dalam: d.filter((x) => x === 0).length, km1: d.filter((x) => x > 0 && x <= 1).length, km5: d.filter((x) => x > 1 && x <= 5).length, jauh: d.filter((x) => x > 5).length }; };
  const nikel = smelter.filter((b) => ["rkef", "feni", "matte"].includes(b.jenis)).map((b) => ({ jenis: b.jenis, dekat: jarak(b.lat, b.lng, G.mangrove) <= 5 }));
  const jenis = [...new Set(nikel.map((x) => x.jenis))];
  const gambut = {};
  for (const p of repo("klaim_lahan.json").proyek.filter((p) => p.jenis === "ebt")) {
    const k = p.id.split("-")[1];
    gambut[k] ??= { n: 0, dekat: 0 };
    gambut[k].n++;
    if (jarak(p.lat, p.lng, G.gambut) <= 5) gambut[k].dekat++;
  }
  const lindung = ["coal", "geothermal", "hydropower", "solar", "wind"].map((k) => {
    const a = gem.filter((b) => b.tracker === k && b.status === "operating" && b.akurasi === "exact");
    return { k, n: a.length, hutan: bulat(median(a.map((b) => jarak(b.lat, b.lon, G.jaga)))), mangrove: bulat(median(a.map((b) => jarak(b.lat, b.lon, G.mangrove)))) };
  });
  tulis("jarak", { sumber: "Hitungan dari poligon KLHK (kawasan hutan 2017, gambut) via Global Forest Watch, Global Mangrove Watch 2016, dan titik pembangkit Global Energy Monitor", url: "https://www.globalforestwatch.org/", lisensi: "CC BY 4.0 (GFW, Global Mangrove Watch, GEM)", periode: "2016-2026", catatan: "Jarak garis lurus dari satu titik lokasi ke tepi poligon yang disederhanakan; 0 berarti titik di dalam. Perkiraan, bukan batas hukum dan bukan bukti dampak." },
    { pltu_mangrove: [1, 5, 10].map((km) => ({ km, mw: Math.round(dekatPltu.filter((x) => x.d <= km).reduce((s, x) => s + x.mw, 0)), n: dekatPltu.filter((x) => x.d <= km).length })), pltu_n: dekatPltu.length,
      hutan_lindung: { smelter: kelompokDekat(smelter), captive: kelompokDekat(captive) }, nikel_mangrove: jenis.map((j) => ({ jenis: j, dekat: nikel.filter((x) => x.jenis === j && x.dekat).length, jauh: nikel.filter((x) => x.jenis === j && !x.dekat).length })), gambut, median: lindung });
}
console.log("selesai");
