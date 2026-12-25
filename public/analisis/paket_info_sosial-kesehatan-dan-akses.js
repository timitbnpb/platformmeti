/* Kartu info tema sosial-kesehatan-dan-akses. Panduan: docs/perencanaan/RUANG-ANALISIS.md. */
import { n, jumlah, persen, bagi } from "./alat.js";

const F = (d, x) => d["informasi/sosial-kesehatan-dan-akses_" + x + ".json"];
const hasil = (baris, nilai, nama, lain) => ({ baris, ringkas: { nilai, ...(nama ? { nama } : {}) }, ...lain });
const seri = (...a) => a.map(([k, id, en, zh]) => ({ k, nama: n(id, en, zh) }));
const ri = (b) => b.find((r) => r.ri);
const teratas = (b) => hasil(b, b[0].v, b[0].label);

export const hitung = {
  "in-sos-masak-desa-kota": (d) => { const b = F(d, "bank-dunia").akses, t = b.at(-1); return hasil(b, t.kota - t.desa, null, { seri: seri(["desa", "Desa", "Rural", "农村"], ["kota", "Kota", "Urban", "城市"]) }); },
  "in-sos-bahan-bakar": (d) => { const b = F(d, "who").bahan; return hasil(b, b.at(-1).gas, null, { seri: seri(["biomassa", "Kayu, biomassa", "Wood and biomass", "薪柴与生物质"], ["minyak", "Minyak tanah", "Kerosene", "煤油"], ["gas", "Gas", "Gas", "燃气"], ["listrik", "Listrik", "Electricity", "电"], ["arang", "Arang", "Charcoal", "木炭"], ["batubara", "Batu bara", "Coal", "煤"]) }); },
  "in-sos-orang-polusi": (d) => { const b = F(d, "who").polusi, t = b.at(-1); return hasil(b, t.total, null, { seri: seri(["desa", "Desa", "Rural", "农村"], ["kota", "Kota", "Urban", "城市"]) }); },
  "in-sos-penyakit-dapur": (d) => { const b = F(d, "who").sebabRumah; return hasil(b, jumlah(b, (r) => r.v)); },
  "in-sos-dapur-vs-luar": (d) => { const b = F(d, "who").rumahLuar; return hasil(b, bagi(jumlah(b, (r) => r.b), jumlah(b, (r) => r.a)), null, { kepA: n("Asap dapur", "Cooking smoke", "厨房油烟"), kepB: n("Udara luar", "Outdoor air", "室外空气") }); },
  "in-sos-perempuan-lelaki": (d) => { const b = F(d, "who").gender; return hasil(b, persen(jumlah(b, (r) => r.a), jumlah(b, (r) => r.a + r.b)), null, { kepA: n("Perempuan", "Women", "女性"), kepB: n("Laki-laki", "Men", "男性") }); },
  "in-sos-laju-asean": (d) => { const b = F(d, "who").lajuAsean, i = ri(b); return hasil(b, i.v, i.label); },
  "in-sos-kematian-twh": (d) => teratas(F(d, "owid").twh),
  "in-sos-rugi-polusi": (d) => { const b = F(d, "bank-dunia").rugi; return hasil(b, b.at(-1).v, null, { seri: seri(["v", "Kerugian", "Damage", "损失"]) }); },
  "in-sos-sekolah": (d) => { const b = F(d, "pbb").sekolah, t = b.findLast((r) => r.sd !== null); return hasil(b, t.sd, null, { seri: seri(["sd", "SD", "Primary", "小学"], ["smp", "SMP", "Lower secondary", "初中"], ["sma", "SMA", "Upper secondary", "高中"]) }); },
  "in-sos-subsidi-orang": (d) => { const b = F(d, "pbb").subsidiOrang; return hasil(b, b.at(-1).v); },
  "in-sos-subsidi-asean": (d) => { const b = F(d, "pbb").subsidiPdb, i = ri(b); return hasil(b, i.v, i.label); },
  "in-sos-subsidi-vs-dana": (d) => { const b = F(d, "pbb").banding, t = b.at(-1); return hasil(b, bagi(t.b, t.a), null, { kepA: n("Dana internasional energi bersih", "International clean-energy funds", "国际清洁能源资金"), kepB: n("Subsidi bahan bakar fosil", "Fossil-fuel subsidies", "化石燃料补贴") }); },
};
