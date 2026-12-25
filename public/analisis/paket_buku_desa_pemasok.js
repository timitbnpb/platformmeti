/* Paket "buku desa dan pemasok" untuk /pengetahuan. Fungsi hitung murni dari berkas public/data; tidak ada angka tulis tangan. */
import { n, PROV, num, jumlah, persen, median, turun, kelompok } from "./alat.js";

const ring = (nilai, nama) => ({ nilai, ...(nama !== undefined && { nama: String(nama) }) });
const KODE = Object.fromEntries(Object.entries(PROV).map(([k, v]) => [v, k]));
const pabrik = (d) => d["rantai_plts.json"].pabrikan.filter((x) => x.mwp > 0);
/* Baris "sub sistem kecil lainnya" di Kepmen BPP memberi tarif sama untuk banyak pulau, jadi bukan angka sistem itu sendiri. */
const BPP_GENERIK = 2805.5;
const KAT = { baterai: n("Baterai", "Batteries", "电池"), inverter: n("Inverter", "Inverters", "逆变器"), kabel: n("Kabel", "Cables", "电缆"), struktur: n("Struktur penyangga", "Mounting structures", "支架"), modul: n("Modul surya", "Solar modules", "光伏组件"), trafo: n("Trafo", "Transformers", "变压器"), turbin: n("Turbin", "Turbines", "涡轮机") };
const KOMP = [["surya", { k: "gbk.sel_dan_modul_surya_hs_854143" }], ["inverter", n("Pengubah daya (HS 850440)", "Power converters (HS 850440)", "变流器 (HS 850440)")], ["baterai", n("Baterai litium (HS 850760)", "Lithium batteries (HS 850760)", "锂电池 (HS 850760)")]];
const NEGARA = { China: n("Tiongkok", "China", "中国"), "China, Hong Kong SAR": n("Hong Kong", "Hong Kong", "中国香港"), "Viet Nam": n("Vietnam", "Viet Nam", "越南"), Japan: n("Jepang", "Japan", "日本"), India: n("India", "India", "印度"), Singapore: n("Singapura", "Singapore", "新加坡"), Italy: n("Italia", "Italy", "意大利"), "Rep. of Korea": n("Korea Selatan", "South Korea", "韩国"), USA: n("Amerika Serikat", "United States", "美国"), "United Kingdom": n("Inggris", "United Kingdom", "英国"), Germany: n("Jerman", "Germany", "德国"), Thailand: n("Thailand", "Thailand", "泰国"), Malaysia: n("Malaysia", "Malaysia", "马来西亚") };
/* Satu pabrikan bisa tertulis "PT X" dan "PT. X" di sertifikat. */
const namaPabrikan = (s) => s.toUpperCase().replace(/\b(PT|CV)\b/g, "").replace(/[^A-Z0-9]/g, "");
const tkdnAktif = (d, p) => d["tkdn_produk.json"].baris.filter((x) => x.aktif && x.berlaku_sampai >= p.kini && x.tkdn_persen > 0);

export const hitung = {
  "desa-gelap-peta": (d) => {
    const f = d["desa_listrik.json"];
    return { baris: turun(f.baris.map((x) => ({ kode: x.kode, label: x.provinsi, v: x.belum_berlistrik }))), ringkas: ring(f.nasional.belum_berlistrik) };
  },
  "desa-gelap-tren": (d) => {
    const b = d["desa_listrik.json"].nasional.tren.map((x) => ({ label: String(x.tahun), v: x.jumlah_desa - x.desa_terlistriki }));
    return { baris: b, ringkas: ring(b.at(-1).v) };
  },
  "desa-lokasi-gelap": (d) => {
    const l = d["akses_energi.json"].lokasi_belum_berlistrik;
    const NAMA = { timur: n("Maluku, Papua, Nusa Tenggara", "Maluku, Papua, Nusa Tenggara", "马鲁古、巴布亚、努沙登加拉"), jawa: n("Jawa", "Java", "爪哇"), kalimantan: n("Kalimantan", "Kalimantan", "加里曼丹"), sumatera: n("Sumatera", "Sumatra", "苏门答腊"), sulawesi: n("Sulawesi", "Sulawesi", "苏拉威西") };
    return { baris: turun(l.wilayah.map((x) => ({ label: NAMA[x.id] ?? x.id, v: x.nilai }))), ringkas: ring(l.nasional) };
  },
  "desa-solar-bpp": (d) => {
    const f = d["dedieselisasi.json"], surya = (f.asumsi.biaya_sen_usd_kwh.rendah / 100) * f.asumsi.kurs;
    const s = f.sistem_terisolasi.filter((x) => x.bpp_rp_kwh !== BPP_GENERIK);
    return { baris: turun(s, (x) => x.bpp_rp_kwh).slice(0, 14).map((x) => ({ label: x.nama, a: surya, b: x.bpp_rp_kwh })), kepA: n("PLTS plus baterai (asumsi rendah)", "Solar plus battery (low assumption)", "光伏加储能（低位假设）"), kepB: n("Biaya pokok PLN 2020", "PLN supply cost 2020", "2020年PLN供电成本"),
      ringkas: ring(s.filter((x) => x.bpp_rp_kwh > surya).length, s.length) };
  },
  "desa-umur-mati": (d) => {
    const u = d["desa_energi_mandiri.json"].baris.filter((x) => x.status !== "hidup" && x.tahun_bangun && x.tahun_henti).map((x) => x.tahun_henti - x.tahun_bangun);
    const BAND = [[0, 0, { k: "gbk.tahun_yang_sama" }], [1, 2, n("1-2 tahun", "1-2 years", "1-2年")], [3, 5, n("3-5 tahun", "3-5 years", "3-5年")], [6, Infinity, { k: "gbk.6_tahun_atau_lebih" }]];
    return { baris: BAND.map(([lo, hi, label]) => ({ label, v: u.filter((x) => x >= lo && x <= hi).length })), ringkas: ring(median(u), u.length) };
  },
  "desa-nasib-jenis": (d) => {
    const b = d["desa_energi_mandiri.json"].baris;
    const JENIS = { "plts-komunal": n("PLTS komunal", "Communal solar", "村级光伏"), pltmh: n("PLTMH", "Micro hydro", "微水电"), biogas: n("Biogas", "Biogas", "沼气") };
    const ST = [["hidup", n("Masih hidup", "Still running", "仍在运行")], ["rusak", n("Rusak", "Broken", "损坏")], ["mati", n("Mati", "Stopped", "停运")]];
    const baris = turun([...kelompok(b, (x) => x.jenis)].map(([k, r]) => ({ label: JENIS[k] ?? k, ...Object.fromEntries(ST.map(([s]) => [s, r.filter((x) => x.status === s).length])), v: r.length })));
    return { baris, seri: ST.map(([k, nama]) => ({ k, nama })), ringkas: ring(b.filter((x) => x.status !== "hidup").length, b.length) };
  },
  "desa-mikrohidro": (d) => {
    const b = d["peluang.json"].baris.filter((x) => x.potensi.mikrohidro?.mw > 0).map((x) => ({ label: x.nama, v: x.potensi.mikrohidro.mw }));
    return { baris: turun(b).slice(0, 12), ringkas: ring(jumlah(b, (x) => x.v) / 1000) };
  },
  "pasok-pabrik-peta": (d) => {
    const b = pabrik(d), total = jumlah(b, (x) => x.mwp);
    const baris = turun([...kelompok(b, (x) => KODE[x.provinsi])].map(([kode, r]) => ({ kode, label: PROV[kode], v: jumlah(r, (x) => x.mwp) })));
    return { baris, ringkas: ring(persen(baris[0].v, total), baris[0].label) };
  },
  "pasok-pabrik-pasar": (d) => {
    const b = pabrik(d), SERI = [["lokal", n("Pasar dalam negeri", "Domestic market", "国内市场")], ["keduanya", { k: "gbk.dalam_negeri_dan_ekspor" }], ["ekspor", n("Ekspor saja", "Export only", "仅出口")]];
    const baris = turun([...kelompok(b, (x) => x.kota)].map(([k, r]) => ({ label: k, ...Object.fromEntries(SERI.map(([s]) => [s, jumlah(r.filter((x) => x.pasar === s), (x) => x.mwp)])), v: jumlah(r, (x) => x.mwp) }))).slice(0, 7);
    return { baris, seri: SERI.map(([k, nama]) => ({ k, nama })), ringkas: ring(persen(jumlah(b.filter((x) => x.pasar === "ekspor"), (x) => x.mwp), jumlah(b, (x) => x.mwp))) };
  },
  "pasok-pabrik-besar": (d) => {
    const b = turun(pabrik(d).map((x) => ({ label: x.nama.replace(/^PT\.? /, ""), v: x.mwp })));
    return { baris: b.slice(0, 12), ringkas: ring(persen(jumlah(b.slice(0, 5), (x) => x.v), jumlah(b, (x) => x.v)), b.length) };
  },
  "pasok-tkdn-rentang": (d, p) => {
    const b = tkdnAktif(d, p);
    const baris = [...kelompok(b, (x) => x.kategori)].map(([k, r]) => ({ label: KAT[k] ?? k, a: median(r.map((x) => x.tkdn_persen)), b: Math.max(...r.map((x) => x.tkdn_persen)) }));
    return { baris: turun(baris, (x) => x.a), kepA: n("Median", "Median", "中位数"), kepB: n("Tertinggi", "Highest", "最高值"), ringkas: ring(median(b.filter((x) => x.kategori === "modul").map((x) => x.tkdn_persen))) };
  },
  "pasok-pabrikan-tkdn": (d, p) => {
    const baris = [...kelompok(tkdnAktif(d, p), (x) => x.kategori)].map(([k, r]) => ({ label: KAT[k] ?? k, pabrikan: new Set(r.map((x) => namaPabrikan(x.pabrikan))).size, sertifikat: r.length, provinsi: new Set(r.map((x) => x.provinsi).filter(Boolean)).size }));
    return { baris: turun(baris, (x) => x.pabrikan), kolom: [{ k: "pabrikan", judul: n("Pabrikan", "Makers", "厂商数") }, { k: "sertifikat", judul: n("Sertifikat berlaku", "Valid certificates", "有效证书") }, { k: "provinsi", judul: n("Provinsi", "Provinces", "省份数") }],
      ringkas: ring(baris.filter((x) => x.pabrikan < 5).length) };
  },
  "pasok-impor-negara": (d) => {
    const g = d["dagang_komponen.json"], nm = new Map(g.mitra.map((m) => [m.kode, m.nama])), total = new Map(), m = new Map();
    const thn = Math.max(...g.tahunan.map((x) => x.tahun));
    for (const t of g.tahunan.filter((x) => x.alir === "impor" && x.tahun === thn && KOMP.some(([k]) => k === x.komponen))) {
      total.set(t.komponen, num(t.usd));
      for (const r of t.mitra) { const c = nm.get(r.kode) ?? String(r.kode); if (!m.has(c)) m.set(c, {}); m.get(c)[t.komponen] = (m.get(c)[t.komponen] || 0) + r.usd / 1e6; }
    }
    const jml = (v) => jumlah(KOMP, ([k]) => v[k]);
    const baris = turun([...m], ([, v]) => jml(v)).slice(0, 7).map(([c, v]) => ({ label: NEGARA[c] ?? c, ...v }));
    return { baris, seri: KOMP.map(([k, nama]) => ({ k, nama })), ringkas: ring(persen(jml(m.get("China") ?? {}) * 1e6, jumlah([...total.values()])), thn) };
  },
  "pasok-impor-tren": (d) => {
    const imp = d["dagang_komponen.json"].tahunan.filter((x) => x.alir === "impor" && (x.komponen === "inverter" || x.komponen === "baterai"));
    const baris = turun([...kelompok(imp, (x) => x.tahun)], ([t]) => -t).map(([t, r]) => ({ label: String(t), ...Object.fromEntries(r.map((x) => [x.komponen, x.usd / 1e6])) })).filter((x) => x.inverter > 0 && x.baterai > 0);
    const akhir = baris.at(-1);
    return { baris, seri: KOMP.slice(1).map(([k, nama]) => ({ k, nama })), ringkas: ring(akhir.inverter + akhir.baterai, akhir.label) };
  },
};
