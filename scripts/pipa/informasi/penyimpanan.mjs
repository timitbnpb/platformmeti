/* Data olahan kartu info tema penyimpanan.
   Pakai: node scripts/pipa/informasi/penyimpanan.mjs <folder-masukan>
   Isi folder:
     atb.csv  = https://oedi-data-lake.s3.amazonaws.com/ATB/electricity/csv/2024/v4.0.0/ATBe.csv
     3_1_Generator_Y2024.xlsx, 3_4_Energy_Storage_Y2024.xlsx = isi zip EIA-860 2024, https://www.eia.gov/electricity/data/eia860/
     irena-penyimpanan.json = jawaban json-stat2 IRENASTAT, tabel Country_ELECSTAT_2026_H2_PX.px (kapasitas, semua sambungan, tahun 2015, 2024, 2025) */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import readline from "node:readline";
const dari = process.argv[2];
if (!dari) throw new Error("beri folder masukan");
const OUT = new URL("../../../public/data/informasi/", import.meta.url);
fs.mkdirSync(OUT, { recursive: true });
const tulis = (f, o) => { const s = JSON.stringify(o); if (Buffer.byteLength(s) > 61440) throw new Error(`${f} > 60 KB`); fs.writeFileSync(new URL(f, OUT), s + "\n"); console.log(f, Buffer.byteLength(s)); };
const b = (x, d = 0) => +x.toFixed(d);
const jml = (a, f) => a.reduce((s, x) => s + f(x), 0);
const kuantil = (a, q) => { const s = a.toSorted((x, y) => x - y), i = (s.length - 1) * q, l = Math.floor(i); return s[l] + (s[Math.ceil(i)] - s[l]) * (i - l); };

/* NREL ATB: kasus pasar, umur modal 20 tahun. */
const TEK = { "Utility-Scale Battery Storage": "jaringan", "Commercial Battery Storage": "gedung", "Residential Battery Storage": "rumah", "Pumped Storage Hydropower": "psh" };
const atb = [];
let kepala;
for await (const baris of readline.createInterface({ input: fs.createReadStream(path.join(dari, "atb.csv")), crlfDelay: Infinity })) {
  const v = baris.split(",");
  if (!kepala) { kepala = v; continue; }
  if (!baris.includes("Battery Storage") && !baris.includes("Pumped Storage")) continue;
  const r = Object.fromEntries(kepala.map((k, i) => [k, v[i]]));
  if (TEK[r.technology] && r.core_metric_case === "Market" && r.crpyears === "20" && ["CAPEX", "Fixed O&M", "GCC"].includes(r.core_metric_parameter))
    atb.push({ t: TEK[r.technology], p: r.core_metric_parameter, d: r.techdetail, s: r.scenario, th: +r.core_metric_variable, v: +r.value });
}
const satu = (t, p, d, th, s = "Moderate") => {
  const x = atb.filter((r) => r.t === t && r.p === p && r.d === d && r.th === th && r.s === s);
  if (!x.length || x.some((r) => Math.abs(r.v - x[0].v) > 0.01)) throw new Error(`ATB tidak tunggal: ${[t, p, d, th, s, x.length]}`);
  return x[0].v;
};
const JAM = [2, 4, 6, 8, 10];
const jaringan = JAM.map((j) => ({ jam: j, capex: b(satu("jaringan", "CAPEX", `${j}Hr Battery Storage`, 2023)), om: b(satu("jaringan", "Fixed O&M", `${j}Hr Battery Storage`, 2023), 1), sambung: b(satu("jaringan", "GCC", `${j}Hr Battery Storage`, 2023)) }));
const lintasan = [2023, 2025, 2030, 2035, 2040, 2045, 2050].map((th) => ({ th, cepat: b(satu("jaringan", "CAPEX", "4Hr Battery Storage", th, "Advanced") / 4), sedang: b(satu("jaringan", "CAPEX", "4Hr Battery Storage", th) / 4), lambat: b(satu("jaringan", "CAPEX", "4Hr Battery Storage", th, "Conservative") / 4) }));
const skala = { rumah: b(satu("rumah", "CAPEX", "5kW/20kWh Battery Storage", 2023) / 4), gedung: b(satu("gedung", "CAPEX", "4Hr Battery Storage", 2023) / 4), jaringan: b(satu("jaringan", "CAPEX", "4Hr Battery Storage", 2023) / 4) };
const psh = Array.from({ length: 15 }, (_, i) => ({ kelas: i + 1, capex: b(satu("psh", "CAPEX", `NatlClass${i + 1}`, 2023)) }));
tulis("penyimpanan-atb.json", {
  meta: {
    sumber: "NREL Annual Technology Baseline 2024, berkas ATBe.csv", url: "https://atb.nlr.gov/", lisensi: "data terbuka NREL (Amerika Serikat), dipakai dengan atribusi", diakses: "2026-12-25",
    periode: "tahun dasar 2023, proyeksi sampai 2050", catatan: "Biaya di Amerika Serikat, dolar 2022, kasus pasar, umur modal 20 tahun. Bukan harga Indonesia.",
  },
  jaringan, lintasan, skala, psh,
});

/* Pembaca xlsx seperlunya: zip + XML lembar. */
function xlsx(p) {
  const buf = fs.readFileSync(p);
  let e = buf.length - 22;
  while (buf.readUInt32LE(e) !== 0x06054b50) e--;
  let o = buf.readUInt32LE(e + 16);
  const f = {};
  for (let i = 0, n = buf.readUInt16LE(e + 10); i < n; i++) {
    const m = buf.readUInt16LE(o + 10), cs = buf.readUInt32LE(o + 20), nl = buf.readUInt16LE(o + 28), lo = buf.readUInt32LE(o + 42);
    const s = lo + 30 + buf.readUInt16LE(lo + 26) + buf.readUInt16LE(lo + 28);
    f[buf.toString("utf8", o + 46, o + 46 + nl)] = () => { const d = buf.subarray(s, s + cs); return (m ? zlib.inflateRawSync(d) : d).toString("utf8"); };
    o += 46 + nl + buf.readUInt16LE(o + 30) + buf.readUInt16LE(o + 32);
  }
  const un = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&apos;/g, "'").replace(/&amp;/g, "&");
  const sst = [...f["xl/sharedStrings.xml"]().matchAll(/<si>([\s\S]*?)<\/si>/g)].map((x) => un([...x[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((y) => y[1]).join("")));
  return (i) => {
    const rows = [...f[`xl/worksheets/sheet${i}.xml`]().matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)].map((r) => {
      const a = [];
      for (const c of r[1].matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        let k = 0;
        for (const ch of c[1]) k = k * 26 + ch.charCodeAt(0) - 64;
        const v = c[3]?.match(/<v>([\s\S]*?)<\/v>/)?.[1], t = c[2].match(/t="(\w+)"/)?.[1];
        a[k - 1] = v === undefined ? "" : t === "s" ? sst[+v] : t === "str" ? un(v) : +v;
      }
      return a;
    });
    const h = rows[1].map((x) => String(x ?? "").trim());
    const semua = rows.slice(2).map((r) => Object.fromEntries(h.map((k, j) => [k, r[j] ?? ""])));
    /* Lembar Operable (1) juga memuat unit siaga dan tidak beroperasi: hanya "OP" yang dihitung. */
    return i === 1 ? semua.filter((r) => r.Status === "OP") : semua;
  };
}
const simpan = xlsx(path.join(dari, "3_4_Energy_Storage_Y2024.xlsx")), gen = xlsx(path.join(dari, "3_1_Generator_Y2024.xlsx"));
const mw = (r) => +r["Nameplate Capacity (MW)"] || 0, mwh = (r) => +r["Nameplate Energy Capacity (MWh)"] || 0;
const ada = simpan(1).filter((r) => r["Utility ID"]), usul = simpan(2).filter((r) => r["Utility ID"]);
const bat = ada.filter((r) => r.Technology === "Batteries"), batUsul = usul.filter((r) => r.Technology === "Batteries");
const sektor = (s) => (/^IPP/.test(s) ? "swasta" : /Electric Utility/.test(s) ? "utilitas" : /Commercial/.test(s) ? "komersial" : /Industrial/.test(s) ? "industri" : "lain");
const milik = Object.fromEntries(["utilitas", "swasta", "industri", "komersial"].map((k) => [k, b(jml(bat.filter((r) => sektor(r["Sector Name"]) === k), mw), 1)]));
const durasi = [[0, 5], [5, 20], [20, 100], [100, Infinity]].map(([a, z]) => {
  const d = bat.filter((r) => mw(r) >= a && mw(r) < z && mwh(r) > 0 && mw(r) > 0).map((r) => mwh(r) / mw(r));
  return { dari: a, sampai: Number.isFinite(z) ? z : null, n: d.length, p10: b(kuantil(d, 0.1), 2), med: b(kuantil(d, 0.5), 2), p90: b(kuantil(d, 0.9), 2) };
});
const teman = new Map();
for (const r of gen(1)) if (r["Utility ID"] && r.Technology !== "Batteries") { const s = teman.get(r["Plant Code"]) ?? new Set(); s.add(r.Technology); teman.set(r["Plant Code"], s); }
const jenis = (s) => { if (!s) return "sendiri"; const t = [...s].join("|"); const x = [/Solar/.test(t) && "surya", /Wind/.test(t) && "angin", /Natural Gas/.test(t) && "gas"].filter(Boolean); return x.length > 1 ? "campuran" : x[0] ?? "lain"; };
const tempel = {};
for (const r of bat) { const k = jenis(teman.get(r["Plant Code"])); tempel[k] = b((tempel[k] ?? 0) + mw(r), 1); }
const tahap = {};
for (const r of batUsul) tahap[r.Status] = b((tahap[r.Status] ?? 0) + mw(r), 1);
const jadwal = {};
for (const r of batUsul) { const th = +r["Current Year"]; if (th >= 2025 && mwh(r) > 0) jadwal[th] = (jadwal[th] ?? 0) + mwh(r) / 1000; }
for (const k in jadwal) jadwal[k] = b(jadwal[k], 2);
const lain = {};
for (const r of ada.filter((x) => x.Technology !== "Batteries")) lain[r.Technology] = b((lain[r.Technology] ?? 0) + mw(r), 1);
tulis("penyimpanan-eia.json", {
  meta: {
    sumber: "U.S. Energy Information Administration, Form EIA-860 2024", url: "https://www.eia.gov/electricity/data/eia860/", lisensi: "domain publik (pemerintah Amerika Serikat)", diakses: "2026-12-25",
    periode: "keadaan akhir 2024", catatan: "Hanya Amerika Serikat, unit di pembangkit berkapasitas 1 MW atau lebih. Pumped storage tidak termasuk berkas penyimpanan ini.",
  },
  total: { unit: bat.length, mw: b(jml(bat, mw), 1), mwhUsul: b(jml(batUsul, mwh)) }, milik, durasi, tempel, tahap, jadwal, lain,
});

const ir = JSON.parse(fs.readFileSync(path.join(dari, "irena-penyimpanan.json"), "utf8"));
const [, nt, , , ny] = ir.size, iC = ir.dimension["Country/area"].category.index, iT = ir.dimension.Technology.category.index;
const KOLOM = { fosil: "0", terbarukan: "1", hidro: "3", surya: "4", pompa: "13", campuran: "16" };
const negara = Object.entries(iC).map(([kode, i]) => ({ kode, ...Object.fromEntries([["2015", 0], ["2025", 2]].map(([th, y]) => [`t${th}`, Object.fromEntries(Object.entries(KOLOM).map(([k, c]) => { const v = ir.value[(i * nt + iT[c]) * ny + y]; return [k, v == null ? null : b(v)]; }))])) }));
tulis("penyimpanan-irena.json", {
  meta: {
    sumber: "IRENA (2026), Renewable Energy Statistics 2026, IRENASTAT, International Renewable Energy Agency", url: "https://pxweb.irena.org/pxweb/en/IRENASTAT", lisensi: "IRENA: dipakai dengan atribusi, nonkomersial", diakses: "2026-12-25",
    periode: "2015 dan 2025", catatan: "Kapasitas terpasang (MW) negara terpilih. Kosong berarti IRENA tidak mencatat angkanya.",
  },
  negara,
});
