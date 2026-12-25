/* Kartu info tema emisi-iklim-dan-karbon. Panduan: docs/perencanaan/RUANG-ANALISIS.md. */
import { n, jumlah, persen, turun, median, kelompok, tahunKe } from "./alat.js";

const F = (d, x) => d["informasi/emisi-iklim-dan-karbon" + (x === "listrik" ? "-" : "_") + x + ".json"];
const hasil = (baris, nilai, nama, lain) => ({ baris, ringkas: { nilai, ...(nama ? { nama } : {}) }, ...lain });
const seri = (...a) => a.map(([k, id, en, zh]) => ({ k, nama: n(id, en, zh) }));
const langkah = (label, v) => ({ label, v });
const total = (label, v) => ({ label, v, total: true });
const unitHidup = (d) => d["pltu.json"].unit.filter((u) => (u.st === "operasi" || u.st === "konstruksi") && u.th && u.co2_gem_jt);
const PAYBACK = [["bara", "PLTU batu bara Indonesia", "Indonesian coal power", "印尼煤电"], ["gas", "Pembangkit gas Indonesia", "Indonesian gas power", "印尼燃气发电"], ["rata", "Rata-rata listrik Indonesia", "Indonesian grid average", "印尼电网平均"], ["dunia", "Rata-rata listrik dunia", "World grid average", "全球电网平均"]];

export const hitung = {
  "in-eik-sektor": (d) => { const b = F(d, "sektor").sektor, s = seri(["lahan", "Lahan, hutan", "Land and forests", "土地与森林"], ["listrik", "Listrik, panas", "Electricity and heat", "电力与热力"], ["tani", "Pertanian", "Agriculture", "农业"], ["transportasi", "Transportasi", "Transport", "交通"], ["industri", "Industri", "Industry", "工业"], ["lain", "Lainnya", "Other", "其他"]), top = s.reduce((a, x) => (b.at(-1)[x.k] > b.at(-1)[a.k] ? x : a)); return hasil(b, b.at(-1)[top.k], top.nama, { seri: s }); },
  "in-eik-lahan-fosil": (d) => { const b = F(d, "co2").lahan; return hasil(b, b.filter((r) => r.lahan > r.fosil).length, null, { seri: seri(["lahan", "Perubahan lahan", "Land-use change", "土地利用变化"], ["fosil", "Fosil, semen", "Fossil and cement", "化石燃料与水泥"]) }); },
  "in-eik-bahan-bakar": (d) => { const b = F(d, "co2").bahan, t = b.at(-1); return hasil(b, persen(t.bara, jumlah(["bara", "minyak", "gas", "semen", "suar"], (k) => t[k])), null, { seri: seri(["bara", "Batu bara", "Coal", "煤炭"], ["minyak", "Minyak", "Oil", "石油"], ["gas", "Gas", "Gas", "天然气"], ["semen", "Semen", "Cement", "水泥"], ["suar", "Suar bakar", "Flaring", "火炬燃烧"]) }); },
  "in-eik-kumulatif": (d) => { const k = F(d, "co2").kumulatif; return hasil([{ label: n("Hanya fosil, semen", "Fossil and cement only", "仅化石与水泥"), v: k.fosil }, { label: n("Hanya perubahan lahan", "Land-use change only", "仅土地利用变化"), v: k.lahan }, { label: n("Gabungan", "Combined", "合计"), v: k.semua }], k.semua, n("Gabungan", "Combined", "合计")); },
  "in-eik-konsumsi": (d) => { const b = F(d, "co2").konsumsi, t = b.at(-1); return hasil(b, t.konsumsi, null, { seri: seri(["produksi", "Di dalam negeri (produksi)", "Territorial (production)", "生产端"], ["konsumsi", "Basis konsumsi", "Consumption-based", "消费端"]) }); },
  "in-eik-kaya": (d) => {
    const k = F(d, "co2").kaya, [p, g, e, c] = k.langkah;
    return hasil([total(String(k.awal), k.c0), langkah(n("Penduduk", "Population", "人口"), p), langkah(n("PDB per orang", "GDP per person", "人均GDP"), g), langkah(n("Energi per PDB", "Energy per GDP", "单位GDP能耗"), e), langkah(n("CO2 per energi", "CO2 per energy", "单位能耗CO2"), c), total(String(k.ujung), k.c1)], g, n("PDB per orang", "GDP per person", "人均GDP"));
  },
  "in-eik-emisi-listrik": (d) => {
    const l = F(d, "ember").listrik, [bara, gas, minyak, lain] = l.langkah;
    return hasil([total("2000", l.awal), langkah(n("Batu bara", "Coal", "煤电"), bara), langkah(n("Gas", "Gas", "天然气"), gas), langkah(n("Minyak, lainnya", "Oil and other fossil", "石油等"), minyak), langkah(n("Terbarukan", "Renewables", "可再生能源"), lain), total("2025", l.akhir)], persen(bara, l.akhir - l.awal), n("Batu bara", "Coal", "煤电"));
  },
  "in-eik-intensitas-bara": (d) => { const b = F(d, "ember").intensitas, i = b.find((r) => r.ri); return hasil(b, i.v, i.label); },
  "in-eik-pltu-2050": (d) => {
    const u = unitHidup(d), U = [30, 35, 40], tahun = Array.from({ length: 8 }, (_, i) => 2026 + i * 5);
    const hidup = (y, L) => jumlah(u.filter((x) => x.th <= y && y < x.th + L), (x) => x.co2_gem_jt);
    const b = tahun.map((y) => ({ label: String(y), ...Object.fromEntries(U.map((L) => [`u${L}`, hidup(y, L)])) }));
    const sesudah = jumlah(u, (x) => x.co2_gem_jt * Math.max(0, x.th + 35 - Math.max(x.th, 2051)));
    return hasil(b, sesudah / 1000, null, { seri: seri(["u30", "Umur 30 tahun", "30-year life", "寿命30年"], ["u35", "Umur 35 tahun", "35-year life", "寿命35年"], ["u40", "Umur 40 tahun", "40-year life", "寿命40年"]) });
  },
  "in-eik-co2-terkunci": (d) => {
    const u = d["pltu.json"].unit.filter((x) => x.st === "operasi" && x.th && x.co2_gem_jt && x.sisa_umur > 0), m = new Map();
    for (const x of u) { const k = x.th < 2000 ? 0 : Math.floor(x.th / 5) * 5; m.set(k, (m.get(k) ?? 0) + x.co2_gem_jt * x.sisa_umur); }
    const b = [...m].toSorted((p, q) => p[0] - q[0]).map(([k, v]) => ({ label: k ? `${k}-${k + 4}` : n("Sebelum 2000", "Before 2000", "2000年以前"), v: v / 1000 }));
    return hasil(b, jumlah(b, (r) => r.v));
  },
  "in-eik-teknologi-pltu": (d) => {
    const nama = { subcritical: n("Subkritis", "Subcritical", "亚临界"), supercritical: n("Superkritis", "Supercritical", "超临界"), "ultra-supercritical": n("Ultra-superkritis", "Ultra-supercritical", "超超临界") }, u = d["pltu.json"].unit.filter((x) => x.st === "operasi" && x.co2_gem_jt), m = new Map();
    for (const x of u) { const k = x.tek ?? ""; m.set(k, (m.get(k) ?? 0) + x.co2_gem_jt); }
    const b = turun([...m].map(([k, v]) => ({ label: nama[k] ?? n("Tak tercatat", "Not recorded", "未记录"), v, k })));
    return hasil(b, persen(m.get("subcritical") ?? 0, jumlah(b, (r) => r.v)), nama.subcritical);
  },
  "in-eik-daur-hidup": (d) => { const b = F(d, "ipcc").ipcc, bara = b[0], surya = b.find((r) => r.label.en === "Utility solar PV"); return hasil(b, bara.t / surya.t, null, { tengahNama: n("Garis tegak: median", "Tick: median", "竖线：中位数") }); },
  "in-eik-balik-emisi": (d) => {
    const { ipcc, umur_plts: L } = F(d, "ipcc"), s = ipcc.find((r) => r.label.en === "Utility solar PV"), j = F(d, "ember").jaringan;
    const b = PAYBACK.map(([k, id, en, zh]) => ({ label: n(id, en, zh), a: (L * s.a) / j[k], b: (L * s.b) / j[k], t: (L * s.t) / j[k] }));
    return hasil(b, b[2].t, b[2].label, { tengahNama: n("Garis tegak: median", "Tick: median", "竖线：中位数") });
  },
  "in-eik-suhu": (d) => {
    const s = F(d, "suhu").suhu, rata = (y) => { const a = s.filter((r) => Math.floor(r.label / 10) * 10 === y); return jumlah(a, (r) => r.v) / a.length; }, awal = rata(1980);
    const b = [1990, 2000, 2010, 2020].map((y) => ({ label: `${y}-${String(Math.min(y + 9, +s.at(-1).label)).slice(2)}`, v: Math.max(0, rata(y) - awal) }));
    return hasil(b, b.at(-1).v);
  },
  "in-eik-muka-laut": (d) => {
    const m = F(d, "laut").muka, dasar = Math.min(...m.map((r) => r.v)), b = m.filter((r) => r.label % 10 === 0 || r === m.at(-1)).map((r) => ({ label: r.label, naik: r.v - dasar }));
    return hasil(b, m.at(-1).v - m[0].v, null, { seri: seri(["naik", "Di atas titik terendah", "Above the lowest year", "高于最低年份"]) });
  },
  "in-eik-semua-gas": (d) => { const b = F(d, "co2").perkapita, i = b.find((r) => r.label.id === "Indonesia"); return hasil(b, i.b, i.label, { kepA: n("CO2 fosil saja", "Fossil CO2 only", "仅化石CO2"), kepB: n("Semua gas rumah kaca, lahan", "All greenhouse gases and land", "全部温室气体含土地") }); },
};

/* Kartu yang barisnya sudah jadi di data/informasi/emisi-iklim-dan-karbon-<berkas>.json (dibuat scripts/pipa/informasi/emisi-iklim-dan-karbon_dua.mjs): "id:kunci". */
const JADI = {
  "gas": "tiga-gas:gas suhu-gas:suhuGas co2-per-energi:intensitasEnergi tahun-turun:tahunTurun",
  "listrik": "intensitas-listrik-tren:intensitas emisi-terhindar:terhindar",
  "ghg": "bangunan:bangunan limbah-asean:limbah bunker:internasional",
  "bulan": "suhu-bulan:bulan",
  "ipcc": "daur-rinci:rinci",
};
for (const [f, daftar] of Object.entries(JADI)) for (const [id, k] of daftar.split(" ").map((x) => x.split(":"))) hitung["in-eik-" + id] = (d) => d["informasi/emisi-iklim-dan-karbon-" + f + ".json"][k];

/* Kartu dari data situs (karbon.json, karbon_registri.json, emisi_provinsi.json), dihitung saat dibuka. */
const plantCt = (d) => d["karbon.json"].baris.filter((r) => r.kelompok === "pembangkit" && Number.isFinite(r.emisi_tco2e));
const BERSAMA_PLN = n("Bersama PLN", "Joint, with PLN", "与PLN联合持股"), BERSAMA = n("Bersama tanpa PLN", "Joint, without PLN", "不含PLN的联合持股"), TAKTERCATAT = n("Pemilik tak tercatat", "Owner not recorded", "业主未记录"), LAIN = n("Pemilik lain", "Other owners", "其他业主");
hitung["in-eik-aset-pemilik"] = (d) => {
  const m = new Map();
  for (const r of plantCt(d)) {
    const p = r.pemilik ?? [], k = !p.length ? TAKTERCATAT : p.length > 1 ? (p.some((x) => /\bPLN\b/.test(x)) ? BERSAMA_PLN : BERSAMA) : /\bPLN\b/.test(p[0]) ? "PLN" : p[0];
    m.set(k, (m.get(k) ?? 0) + r.emisi_tco2e / 1e6);
  }
  const semua = jumlah([...m.values()]), satu = turun([...m].filter(([k]) => typeof k === "string" && k !== "PLN").map(([label, v]) => ({ label, v })));
  const pln = { label: n("Grup PLN", "PLN group", "PLN 集团"), v: m.get("PLN") };
  const b = [pln, ...[BERSAMA_PLN, BERSAMA, TAKTERCATAT].filter((k) => m.has(k)).map((label) => ({ label, v: m.get(label) })), ...satu.slice(0, 4), { label: LAIN, v: jumlah(satu.slice(4), (r) => r.v) }];
  return hasil(b, persen(pln.v, semua), pln.label);
};
hitung["in-eik-faktor-bahan-bakar"] = (d) => {
  const b = [["coal", "Batu bara", "Coal", "煤电"], ["gas", "Gas", "Gas", "天然气"], ["oil", "Minyak", "Oil", "燃油"]].map(([k, id, en, zh]) => {
    const v = plantCt(d).filter((r) => r.jenis_aset === k).map((r) => r.faktor_emisi_tco2e_per_mwh).filter(Number.isFinite);
    return { label: n(id, en, zh), a: Math.min(...v), b: Math.max(...v), t: median(v) };
  });
  return hasil(b, b[0].t, b[0].label, { tengahNama: n("Garis tegak: median", "Tick: median", "竖线：中位数") });
};
hitung["in-eik-kredit-metode"] = (d) => {
  const kode = (s) => [...new Set((s ?? "").match(/\b(?:VM\d{4}|VMR\d{4}|ACM\d{4}|AM\d{4}|AR-[A-Z]+\d{4}|AMS-[IV]+\.[A-Z]+)/g) ?? [])];
  const m = new Map();
  for (const r of d["karbon_registri.json"].baris) {
    const t = r.kredit?.diterbitkan, k = kode(r.metodologi);
    if (!(t > 0)) continue;
    const label = k.length > 1 ? n("Gabungan beberapa metodologi", "Several methodologies", "多种方法学组合") : (k[0] ?? n("Metodologi lain, tak tercatat", "Other or not recorded", "其他或未记录"));
    const kunciM = typeof label === "string" ? label : label.en;
    m.set(kunciM, { label, v: (m.get(kunciM)?.v ?? 0) + t / 1e6 });
  }
  const urut = turun([...m.values()]), b = urut.slice(0, 7), sisa = jumlah(urut.slice(7), (r) => r.v), top = b.find((r) => typeof r.label === "string");
  if (sisa) b.push({ label: n("Sisanya", "The rest", "其余"), v: sisa });
  return hasil(b, persen(top.v, jumlah(urut, (r) => r.v)), top.label);
};
const SEKTOR = { "energi-terbarukan": n("Energi terbarukan", "Renewable energy", "可再生能源"), redd: n("Hutan (REDD+)", "Forests (REDD+)", "森林（REDD+）"), limbah: n("Limbah", "Waste", "废弃物"), mangrove: n("Mangrove", "Mangroves", "红树林"), gambut: n("Gambut", "Peatland", "泥炭地"), agroforestri: n("Agroforestri", "Agroforestry", "农林复合"), efisiensi: n("Efisiensi energi", "Energy efficiency", "能效"), lain: n("Lainnya", "Other", "其他") };
hitung["in-eik-kredit-lama"] = (d) => {
  const p = d["karbon_registri.json"].baris.flatMap((r) => { const { mulai, akhir } = r.periode_kredit ?? {}; return mulai && akhir ? [{ s: r.sektor, lama: (Date.parse(akhir) - Date.parse(mulai)) / 31557600000, akhir: +akhir.slice(0, 4) }] : []; });
  const b = turun([...kelompok(p, (x) => x.s)].map(([s, a]) => {
    const v = a.map((x) => x.lama), u = Math.max(...a.map((x) => x.akhir)), l = SEKTOR[s] ?? SEKTOR.lain;
    return { label: n(`${l.id} (sampai ${u})`, `${l.en} (to ${u})`, `${l.zh}（至${u}年）`), a: Math.min(...v), b: Math.max(...v), t: median(v) };
  }), (r) => r.t);
  return hasil(b, median(p.map((x) => x.lama)), null, { tengahNama: n("Garis tegak: median", "Tick: median", "竖线：中位数") });
};
hitung["in-eik-mitigasi-esdm"] = (d) => {
  const e = new Map(F(d, "listrik").emisiListrik.map((r) => [r.tahun, r.juta_ton]));
  const b = d["emisi_provinsi.json"].nasional.mitigasi_ketenagalistrikan.baris.map((r) => ({ label: String(r.tahun), a: r.juta_ton_co2, b: e.get(r.tahun) - e.get(r.tahun - 1) }));
  const t = b.at(-1);
  return hasil(b, t.a, tahunKe(t.label), { kepA: n("Mitigasi dilaporkan ESDM", "Reported mitigation", "报告的减排量"), kepB: n("Kenaikan emisi listrik", "Rise in power emissions", "电力排放增量") });
};

/* Kartu rekomendasi (data dari scripts/pipa/informasi/rek_aturan.mjs). */
const rk3 = (d) => d["informasi/rek-3-metana.json"].baris;
const rk11 = (d, jenis) => d["informasi/rek-11-jcm.json"].baris.filter((r) => (jenis ? r.jenis === jenis : r.ref));
const JCM_STATUS = { "Project registered": n("Terdaftar", "Registered", "已注册"), Validation: n("Validasi", "Validation", "审定中"), "Open for Public Inputs": n("Menunggu masukan publik", "Open for public inputs", "公开征求意见"), "Request for Registration withdrawn": n("Permohonan ditarik", "Request withdrawn", "注册申请撤回") };
hitung["rk3-resmi-lawan-estimasi"] = (d) => {
  const r = rk3(d).filter((x) => x.ukuran !== "tambang_bawah_tanah_baru"), v = (u) => r.find((x) => x.ukuran === u && x.tahun === 2019).kt;
  return hasil(r.map((x) => ({ label: x.label, v: x.kt })), v("cmm_tingkat_tambang") / v("cmm_resmi"), tahunKe(2019));
};
hitung["rk3-satu-tambang"] = (d) => {
  const r = rk3(d).filter((x) => x.ukuran === "tambang_bawah_tanah_baru" || (x.ukuran === "cmm_resmi" && x.tahun === 2022));
  return hasil(r.map((x) => ({ label: x.label, v: x.kt })), r.find((x) => x.tahun === 2030).kt);
};
hitung["rk11-jcm-status"] = (d) => {
  const p = rk11(d), baris = turun(Object.entries(JCM_STATUS).map(([k, label]) => ({ label, v: p.filter((r) => r.status === k).length })));
  return hasil(baris, p.filter((r) => r.status === "Project registered").length, `${p.length}`);
};
hitung["rk11-jcm-proyek"] = (d) => {
  const p = rk11(d).filter((r) => r.penurunan_2025_tco2 !== null);
  return hasil(turun(p.map((r) => ({ label: `${r.ref}. ${r.judul}`, t: r.penurunan_2025_tco2 })), (r) => r.t), jumlah(p, (r) => r.penurunan_2025_tco2), null, { kolom: [{ k: "t", judul: n("Ton CO2 pada 2025", "Tonnes of CO2 in 2025", "2025年吨CO2") }] });
};
hitung["rk11-pintu-pembeli"] = (d, p) => {
  const umur = (t) => (+p.kini.slice(0, 4) - +t.slice(0, 4)) * 12 + +p.kini.slice(5, 7) - +t.slice(5, 7);
  const mra = rk11(d, "mra"), baris = [
    ...rk11(d, "otorisasi").map((r) => ({ label: n(`${r.teks.id} (${r.pasal_teks})`, `${r.teks.en} (${r.pasal_teks.replace("Pasal", "article")})`, `${r.teks.zh}（${r.pasal_teks.replace("Pasal", "条款")}）`), b: umur(r.tanggal) })),
    ...mra.map((r) => ({ label: n(`Pengakuan setara diumumkan: ${r.standar}`, `Mutual recognition announced: ${r.standar}`, `已宣布互认：${r.standar}`), b: umur(r.tanggal) })),
  ];
  return hasil(baris, mra.length, null, { kolom: [{ k: "b", judul: n("Umur, bulan", "Age, months", "距今月数") }] });
};
