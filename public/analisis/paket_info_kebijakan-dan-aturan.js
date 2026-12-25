/* Kartu info tema kebijakan-dan-aturan. Panduan: docs/perencanaan/RUANG-ANALISIS.md. */
import { PROV, TEK, n, tahunKe, turun, median, jumlah, kelompok, cacah, persen } from "./alat.js";

const bulat = (x, k = 1) => +x.toFixed(k);
const reg = (d) => d["regulasi.json"].baris;
const JENIS = { uu: "UU", pp: "PP", perpres: "Perpres", permen: "Permen", perda: n("Perda, pergub", "Regional rules", "地方法规"), keppres: "Keppres", inpres: "Inpres", kepmen: "Kepmen", perppu: "Perppu", lainnya: n("Lainnya", "Other", "其他") };
const UTAMA = ["uu", "pp", "perpres", "permen", "perda"];
/* label pendek aturan: "Permen ESDM 11/2021" */
const KEM = [["esdm", "ESDM"], ["kemenkeu", "Kemenkeu"], ["kemenperin", "Kemenperin"]];
const nama = (r) => {
  if (r.jenis === "permen") return `Permen ${KEM.find(([k]) => r.id.includes(k))?.[1] ?? ""} ${String(r.nomor).split("/")[0]}/${r.tahun}`.replace("  ", " ");
  return `${typeof JENIS[r.jenis] === "string" ? JENIS[r.jenis] : r.jenis} ${r.nomor}/${r.tahun}`;
};
const hari = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
/* aturan yang dicabut: id lama -> tahun pencabutnya */
const dicabut = (b) => { const m = new Map(); for (const baru of b) for (const i of baru.ikatan ?? []) if (i.jenis === "mencabut" && baru.tahun) m.set(i.ke, baru.tahun); return m; };
const BULAN = [n("Jan", "Jan", "1月"), n("Feb", "Feb", "2月"), n("Mar", "Mar", "3月"), n("Apr", "Apr", "4月"), n("Mei", "May", "5月"), n("Jun", "Jun", "6月"), n("Jul", "Jul", "7月"), n("Agu", "Aug", "8月"), n("Sep", "Sep", "9月"), n("Okt", "Oct", "10月"), n("Nov", "Nov", "11月"), n("Des", "Dec", "12月")];
/* RUED terbaru per provinsi */
const rued = (d) => [...new Map(d["rued_capaian.json"].baris.toSorted((x, y) => x.perda.split("/")[1] - y.perda.split("/")[1]).map((r) => [r.kode, r])).values()];
const tahunRued = (r) => +r.perda.split("/")[1];
const RUEN = 2017;
const PROGRAM = {
  "plts-100gw": n("PLTS 100 GW", "Solar 100 GW", "100吉瓦光伏"), wte: n("Sampah jadi listrik", "Waste to power", "垃圾发电"), dedieselisasi: n("Ganti diesel", "Diesel replacement", "柴油替代"), b50: "B50", e20: "E20", ruptl: "RUPTL", psn: "PSN", jetp: "JETP",
  "pensiun-dini-pltu": n("Pensiun dini PLTU", "Early coal retirement", "煤电提前退役"), "panas-bumi": TEK["panas-bumi"], "plts-atap": n("PLTS atap", "Rooftop solar", "屋顶光伏"), "kendaraan-listrik": n("Kendaraan listrik", "Electric vehicles", "电动汽车"),
  "hidrogen-hijau": n("Hidrogen hijau", "Green hydrogen", "绿氢"), nuklir: TEK.nuklir, "co-firing": n("Campur biomassa di PLTU", "Biomass co-firing", "生物质掺烧"), "super-grid": "Super grid",
};
const TAHAP = { rencana: n("rencana", "planned", "规划"), lelang: n("lelang", "tendering", "招标"), konstruksi: n("konstruksi", "building", "在建"), berjalan: n("berjalan", "running", "实施中") };
const gab = (a, b) => n(`${a.id ?? a} (${b.id})`, `${a.en ?? a} (${b.en})`, `${a.zh ?? a}(${b.zh})`);

export const hitung = {
  "in-keb-jarak-undang": (d) => {
    const x = reg(d).filter((r) => r.tanggal_ditetapkan && r.tanggal_diundangkan).map((r) => hari(r.tanggal_ditetapkan, r.tanggal_diundangkan));
    const K = [[n("Di hari penetapan", "Same day", "当天"), (h) => h <= 0], [n("Sampai seminggu", "Within a week", "一周内"), (h) => h > 0 && h <= 7], [n("Sampai sebulan", "Within a month", "一个月内"), (h) => h > 7 && h <= 30], [n("Di atas sebulan", "Over a month", "超过一个月"), (h) => h > 30]];
    const baris = K.map(([label, f]) => ({ label, v: x.filter(f).length }));
    return { baris, ringkas: { nilai: bulat(persen(baris[0].v, x.length)), nama: `${x.length}` } };
  },
  "in-keb-sering-diubah": (d) => {
    const x = reg(d).filter((r) => r.jenis !== "perda").map((r) => ({ label: nama(r), v: (r.diikat_oleh ?? []).filter((i) => i.jenis === "mengubah").length }));
    const baris = turun(x.filter((r) => r.v >= 3));
    return { baris, ringkas: { nilai: baris[0].v, nama: baris[0].label } };
  },
  "in-keb-dicabut-tahun": (d, p) => {
    const m = [...dicabut(reg(d)).values()], g = kelompok(m.filter((t) => t >= 2004), (t) => t), akhir = +p.kini.slice(0, 4);
    const baris = Array.from({ length: akhir - 2003 }, (_, i) => ({ label: String(2004 + i), v: g.get(2004 + i)?.length ?? 0 }));
    const top = turun(baris)[0];
    return { baris, ringkas: { nilai: top.v, nama: tahunKe(+top.label) } };
  },
  "in-keb-bulan": (d) => {
    const x = reg(d).filter((r) => UTAMA.includes(r.jenis) && r.tanggal_ditetapkan), bl = (r) => +r.tanggal_ditetapkan.slice(5, 7) - 1;
    const baris = UTAMA.flatMap((j) => BULAN.map((kolom, i) => ({ label: JENIS[j], kolom, v: x.filter((r) => r.jenis === j && bl(r) === i).length })));
    const tiap = BULAN.map((label, i) => ({ label, v: x.filter((r) => bl(r) === i).length })), top = turun(tiap)[0];
    return { baris, ringkas: { nilai: top.v, nama: top.label } };
  },
  "in-keb-instansi-topik": (d) => {
    const R = [["Pemerintah Pusat", n("Pemerintah pusat", "Central government", "中央政府")], ["Kementerian Energi", "ESDM"], ["Kementerian Keuangan", "Kemenkeu"], ["Kementerian Perindustrian", "Kemenperin"], ["daerah", n("Pemerintah daerah", "Regional governments", "地方政府")]];
    const T = [["jaringan", n("Listrik", "Power", "电力")], ["perizinan", n("Izin", "Licensing", "许可")], ["harga", n("Harga", "Pricing", "价格")], ["perencanaan", n("Rencana", "Planning", "规划")], ["bioenergi", TEK.bioenergi], ["kendaraan_listrik", n("Kendaraan listrik", "EVs", "电动车")]];
    const topik = (r) => (r.topik ?? []).map((t) => (t === "penyimpanan" && /kendaraan bermotor/i.test(r.judul) ? "kendaraan_listrik" : t));
    const siapa = (r) => (/^Pemerintah (Provinsi|Kabupaten|Kota|Daerah|Aceh)/.test(r.instansi_penerbit ?? "") ? "daerah" : r.instansi_penerbit);
    const baris = R.flatMap(([k, label]) => T.map(([t, kolom]) => ({ label, kolom, v: reg(d).filter((r) => siapa(r)?.startsWith(k) && topik(r).includes(t)).length })));
    const top = turun(baris)[0];
    return { baris, ringkas: { nilai: top.v, nama: n(`${top.label.id ?? top.label}, ${top.kolom.id}`, `${top.label.en ?? top.label}, ${top.kolom.en}`, `${top.label.zh ?? top.label},${top.kolom.zh}`) } };
  },
  "in-keb-perda-lain": (d) => {
    const R = d["rued.json"], id = new Set([...R.baris, ...(R.riwayat ?? [])].map((r) => r.perda_id));
    const baris = d["wilayah.json"].baris.map((w) => ({ kode: w.kode, label: w.nama, v: w.perda.filter((p) => p.status !== "dicabut" && !id.has(p.id) && !/Rencana Umum Energi/i.test(p.judul)).length }));
    const urut = turun(baris.filter((r) => r.v > 0));
    return { baris: urut, ringkas: { nilai: urut[0].v, nama: urut[0].label } };
  },
  "in-keb-rued-ambisi": (d) => {
    const x = rued(d).filter((r) => r.target_2025_persen != null && r.target_akhir?.persen != null);
    const baris = turun(x.map((r) => ({ label: r.provinsi, a: r.target_2025_persen, b: r.target_akhir.persen })), (r) => r.b);
    return { baris, kepA: n("Target 2025", "2025 target", "2025年目标"), kepB: n("Target akhir", "Final target", "远期目标"), ringkas: { nilai: bulat(median(baris.map((r) => r.b - r.a))) } };
  },
  "in-keb-rued-jeda": (d) => {
    const x = rued(d).map((r) => tahunRued(r) - RUEN), maks = Math.max(...x), min = Math.min(...x);
    const baris = Array.from({ length: maks - min + 1 }, (_, i) => ({ label: String(RUEN + min + i), v: x.filter((v) => v === min + i).length }));
    return { baris, ringkas: { nilai: median(x), nama: `${x.length}` } };
  },
  "in-keb-rued-capaian": (d) => {
    const x = rued(d).filter((r) => r.rasio_persen != null);
    const baris = x.map((r) => ({ label: r.provinsi, x: tahunRued(r) - RUEN, y: r.rasio_persen }));
    const awal = baris.filter((r) => r.x <= 2019 - RUEN).map((r) => r.y), lain = baris.filter((r) => r.x > 2019 - RUEN).map((r) => r.y);
    return { baris, sumbu: { x: n("Jeda RUEN ke perda RUED (tahun)", "Years from national to regional plan", "国家规划到地方规划的年数"), y: n("Capaian terhadap target 2025 (%)", "Progress to 2025 target (%)", "2025年目标完成度(%)") }, ringkas: { nilai: bulat(median(awal) - median(lain), 0), nama: `${x.length}` } };
  },
  "in-keb-amdal-ukuran": (d) => {
    const x = d["amdal.json"].baris.filter((r) => r.kapasitas_mw > 0), TK = { surya: TEK.surya, hidro: TEK.hidro, "panas-bumi": TEK["panas-bumi"], bayu: TEK.bayu, biomassa: n("Biomassa", "Biomass", "生物质"), bioenergi: TEK.bioenergi };
    const baris = [...kelompok(x, (r) => `${r.teknologi}|${r.jenis_dokumen}`)].filter(([, v]) => v.length >= 3).map(([k, v]) => {
      const [t, j] = k.split("|"), mw = v.map((r) => r.kapasitas_mw);
      return { label: gab(TK[t] ?? t, { id: j, en: j, zh: j }), t: bulat(median(mw)), a: Math.min(...mw), b: Math.max(...mw), n: mw.length };
    }).toSorted((p, q) => q.t - p.t);
    const kolom = [["t", n("Median MW", "Median MW", "中位数(兆瓦)")], ["a", n("Terkecil MW", "Smallest MW", "最小(兆瓦)")], ["b", n("Terbesar MW", "Largest MW", "最大(兆瓦)")], ["n", n("Pengumuman", "Announcements", "公示数")]].map(([k, judul]) => ({ k, judul, d: k === "n" ? 0 : 1 }));
    return { baris, kolom, ringkas: { nilai: bulat(median(x.filter((r) => r.jenis_dokumen === "AMDAL").map((r) => r.kapasitas_mw))), nama: "AMDAL" } };
  },
  "in-keb-amdal-kewenangan": (d) => {
    const x = d["amdal.json"].baris, K = [["Pusat", n("Pusat", "National", "中央")], ["Provinsi", n("Provinsi", "Province", "省级")], ["Kabupaten", n("Kabupaten, kota", "Regency, city", "县市级")]];
    const baris = K.map(([k, label]) => ({ label, v: x.filter((r) => r.kewenangan === k).length }));
    return { baris, ringkas: { nilai: bulat(persen(baris[0].v, jumlah(baris, (r) => r.v))), nama: `${x.length}` } };
  },
  "in-keb-insentif-teknologi": (d) => {
    const x = d["insentif_fiskal.json"].baris, G = [["kendaraan listrik", n("Kendaraan listrik", "Electric vehicles", "电动汽车")], ["panas bumi", TEK["panas-bumi"]], ["pembangkit", n("Pembangkit listrik", "Power plants", "发电项目")], ["komponen", n("Industri komponen", "Component industry", "零部件产业")]];
    const baris = turun(G.map(([k, label]) => ({ label, v: x.filter((r) => r.teknologi.some((t) => t.includes(k))).length })));
    return { baris, ringkas: { nilai: baris[0].v, nama: baris[0].label } };
  },
  "in-keb-izin-kosong": (d) => {
    const b = d["perizinan_provinsi.json"].baris, G = [["rued", "RUED"], ["perda", n("Perda energi", "Energy by-laws", "能源地方法规")], ["wkp", n("Wilayah panas bumi", "Geothermal areas", "地热工作区")], ["oss", n("Data izin OSS", "OSS permit data", "OSS许可数据")]];
    const baris = turun(G.map(([k, label]) => ({ label, v: b.filter((r) => !r.komponen[k].skor).length })));
    return { baris, ref: b.length, ringkas: { nilai: baris[0].v, nama: baris[0].label } };
  },
  "in-keb-program-aturan": (d) => {
    const baris = turun(d["program_analisis.json"].baris.map((p) => ({ label: gab(PROGRAM[p.kode] ?? p.kode, TAHAP[p.tahap] ?? { id: p.tahap, en: p.tahap, zh: p.tahap }), v: p.dasar_hukum.length })));
    return { baris, ringkas: { nilai: baris[0].v, nama: baris[0].label } };
  },
  "in-keb-ruptl-paruh": (d) => {
    const x = d["ruptl.json"].baris.filter((r) => r.cod_tahun?.length && r.kapasitas_mw > 0), telat = (r) => Math.min(...r.cod_tahun) >= 2030;
    const T = [["surya", TEK.surya], ["hidro", TEK.hidro], ["panas-bumi", TEK["panas-bumi"]], ["bayu", TEK.bayu], ["bioenergi", TEK.bioenergi], ["biomassa-sampah", TEK["biomassa-sampah"]], ["penyimpanan", TEK.penyimpanan]];
    const mw = (a) => jumlah(a, (r) => r.kapasitas_mw), ebt = x.filter((r) => r.teknologi !== "penyimpanan" && r.teknologi !== "nuklir");
    const baris = turun(T.map(([k, label]) => ({ label, a: x.filter((r) => r.teknologi === k) })).filter((r) => r.a.length).map((r) => ({ label: r.label, v: bulat(persen(mw(r.a.filter(telat)), mw(r.a))) })));
    return { baris, ringkas: { nilai: bulat(persen(mw(ebt.filter(telat)), mw(ebt))) } };
  },
  "in-keb-listrik-akses": (d) => {
    const x = d["informasi/kebijakan-dan-aturan-listrik.json"].akses, S = [["IDN", n("Indonesia", "Indonesia", "印度尼西亚")], ["IND", n("India", "India", "印度")], ["VNM", n("Vietnam", "Vietnam", "越南")]];
    return { baris: x.map((r) => ({ label: String(r.t), ...Object.fromEntries(S.map(([k]) => [k, r[k] ?? null])) })), seri: S.map(([k, nama]) => ({ k, nama })), ringkas: { nilai: x.at(-1).IDN, nama: tahunKe(x.at(-1).t) } };
  },
  "in-keb-insentif-status": (d) => {
    const x = d["insentif.json"].baris, S = [["berlaku", n("Berlaku", "In force", "现行")], ["dicabut", n("Dicabut", "Revoked", "已废止")], ["berlaku-belum-dicek", n("Status perlu dicek", "Status unchecked", "状态待核实")]];
    const baris = S.map(([k, label]) => ({ label, fiskal: x.filter((r) => r.status_berlaku === k && r.jenis === "fiskal").length, non: x.filter((r) => r.status_berlaku === k && r.jenis === "nonfiskal").length }));
    return { baris, seri: [{ k: "fiskal", nama: n("Fiskal", "Fiscal", "财税类") }, { k: "non", nama: n("Nonfiskal", "Non-fiscal", "非财税类") }], ringkas: { nilai: baris[0].fiskal + baris[0].non, nama: `${x.length}` } };
  },
  "in-keb-baru-atau-ubah": (d, p) => {
    const akhir = +p.kini.slice(0, 4), ubah = (r) => (r.ikatan ?? []).some((i) => i.jenis === "mengubah");
    const baris = Array.from({ length: akhir - 2009 }, (_, i) => {
      const a = reg(d).filter((r) => r.tahun === 2010 + i);
      return { label: String(2010 + i), baru: a.filter((r) => !ubah(r)).length, ubah: a.filter(ubah).length };
    });
    const a = reg(d).filter((r) => r.tahun >= 2010 && r.tahun <= akhir);
    return { baris, seri: [{ k: "baru", nama: n("Tanpa catatan mengubah", "No amendment recorded", "未记录修订关系") }, { k: "ubah", nama: n("Mengubah aturan lama", "Amends an older rule", "修订旧法规") }], ringkas: { nilai: bulat(persen(a.filter(ubah).length, a.length)), nama: `${a.length}` } };
  },
  "in-keb-mencabut": (d) => {
    const x = reg(d).filter((r) => r.jenis !== "perda").map((r) => ({ label: nama(r), v: (r.ikatan ?? []).filter((i) => i.jenis === "mencabut").length }));
    const baris = turun(x.filter((r) => r.v >= 3));
    return { baris, ringkas: { nilai: baris[0].v, nama: baris[0].label } };
  },
  "in-keb-emisi-sistem": (d) => {
    const baris = d["transisi.json"].sistem.map((s) => ({ label: s.nama, x: bulat(s.bauran_ebt_persen.at(-1) - s.bauran_ebt_persen[0]), y: bulat(persen(s.emisi_juta_ton.at(-1) - s.emisi_juta_ton[0], s.emisi_juta_ton[0])) }));
    return { baris, sumbu: { x: n("Kenaikan porsi terbarukan (poin)", "Rise in renewable share (points)", "可再生占比提升(百分点)"), y: n("Perubahan emisi (%)", "Change in emissions (%)", "排放变化(%)") }, ringkas: { nilai: baris.filter((r) => r.y > 0 && r.x > 0).length, nama: `${baris.length}` } };
  },
  "in-keb-kawasan-tanpa-rued": (d) => {
    const kode = Object.fromEntries(Object.entries(PROV).map(([k, v]) => [v, k]));
    const tanpa = new Set(d["perizinan_provinsi.json"].baris.filter((r) => !r.komponen.rued.skor).map((r) => r.nama));
    const k = d["kawasan.json"].baris;
    const baris = turun(cacah(k.filter((r) => tanpa.has(r.provinsi)), (r) => r.provinsi).map(([p, v]) => ({ kode: kode[p], label: p, v })));
    return { baris, ringkas: { nilai: jumlah(baris, (r) => r.v), nama: `${k.length}` } };
  },
  "in-keb-psel-ton": (d) => {
    const x = d["psel.json"].baris.filter((r) => r.kapasitas_ton_hari?.length);
    const kali = new Map();
    const baris = turun(x.map((r) => { const i = (kali.get(r.kota) ?? 0) + 1; kali.set(r.kota, i); const k = r.kota.replace(/^(Kota|Kabupaten) /, (m) => (m.startsWith("Kab") ? "Kab. " : "")); return { label: i > 1 ? `${k} (${i})` : k, v: Math.min(...r.kapasitas_ton_hari) }; }));
    return { baris, ref: 1000, ringkas: { nilai: baris.filter((r) => r.v < 1000).length, nama: `${baris.length}` } };
  },
  "in-keb-rued-asal": (d) => {
    const R = d["rued.json"].baris, G = [["pasal", n("Batang tubuh perda", "By-law articles", "法规正文")], ["lampiran", n("Lampiran perda", "By-law annex", "法规附件")], ["pemodelan", n("Hasil pemodelan", "Modelling results", "模型结果")], ["ruen", n("Mengikuti RUEN", "Copied from national plan", "沿用国家规划")]];
    const baris = G.map(([k, label]) => ({ label, v: R.filter((r) => r.target?.jenis === k).length }));
    const tanpa = R.filter((r) => !r.target).length;
    return { baris: [...baris, { label: n("Tanpa angka", "No figure", "无数值"), v: tanpa }], ringkas: { nilai: tanpa, nama: `${R.length}` } };
  },
  "in-keb-pltu-mulai": (d, p) => {
    const a = d["pltu.json"].unit.filter((u) => u.st === "operasi" && u.mw > 0 && u.th); // per unit, bukan per lokasi
    const akhir = Math.min(+p.kini.slice(0, 4), Math.max(...a.map((u) => u.th)));
    const baris = Array.from({ length: akhir - 2014 }, (_, i) => ({ label: String(2015 + i), v: bulat(jumlah(a.filter((u) => u.th === 2015 + i), (u) => u.mw), 0) }));
    return { baris, ringkas: { nilai: bulat(jumlah(a.filter((u) => u.th >= 2023), (u) => u.mw), 0) } };
  },
};

/* Kartu rekomendasi (data dari scripts/pipa/informasi/rek_aturan.mjs). */
const rk16 = (d) => d["informasi/rek-16-putusan.json"].baris;
hitung["rk16-putusan"] = (d, p) => {
  const b = rk16(d).map((r) => ({ label: r.label, u: +p.kini.slice(0, 4) - r.tahun })).toSorted((x, y) => x.u - y.u);
  return { baris: b, kolom: [{ k: "u", judul: n("Umur, tahun", "Age, years", "距今年数"), mini: false }], ringkas: { nilai: b.length } };
};
hitung["rk16-pokok-perkara"] = (d) => {
  const m = new Map();
  for (const r of rk16(d)) m.set(r.kategori.id, { label: r.kategori, v: (m.get(r.kategori.id)?.v ?? 0) + 1 });
  const baris = turun([...m.values()]);
  return { baris, ringkas: { nilai: baris[0].v, nama: `${rk16(d).length}` } };
};
hitung["rk17-amanat"] = (d) => {
  const a = d["informasi/rek-17-amanat.json"].baris, B = [["pp", "Peraturan Pemerintah", n("Peraturan Pemerintah", "Government regulation", "政府条例")], ["perpres", "Peraturan Presiden", n("Peraturan Presiden", "Presidential regulation", "总统条例")], ["permen", "Peraturan Menteri", n("Peraturan Menteri", "Ministerial regulation", "部长条例")]];
  const baris = [...new Set(a.map((r) => r.dasar))].map((dasar) => ({ label: dasar.match(/^\S+ \S+/)[0], ...Object.fromEntries(B.map(([k, bentuk]) => [k, a.filter((r) => r.dasar === dasar && r.bentuk === bentuk).length])) }));
  return { baris, seri: B.map(([k, , nama]) => ({ k, nama })), ringkas: { nilai: a.length } };
};
hitung["rk18-tanggal-tahap"] = (d) => {
  const a = d["informasi/rek-18-corong.json"].baris, T = [["rencana", n("Rencana", "Plan", "计划")], ["pengumuman", n("Pengumuman", "Announcement", "公告")], ["rfp", n("RFP dikirim", "RFP issued", "发出招标书")], ["penetapan", n("Pemenang ditetapkan", "Winner named", "确定中标方")], ["ppa", n("PPA diteken", "PPA signed", "签署购电协议")], ["financial_close", n("Financial close", "Financial close", "融资关闭")], ["cod", n("Beroperasi (COD)", "Operating (COD)", "投入商运")]];
  const baris = T.map(([k, label]) => ({ label, v: a.filter((r) => r[k]).length }));
  return { baris, ringkas: { nilai: a.filter((r) => r.ppa).length, nama: `${a.length}` } };
};
hitung["rk20-temuan-audit"] = (d) => {
  // urut tahun temuan, bukan nilai: jenis nilainya berbeda dan tidak boleh diperingkat
  const b = d["informasi/rek-20-audit.json"].baris.toSorted((x, y) => (x.tahun_temuan ?? 9999) - (y.tahun_temuan ?? 9999)).map((r) => ({ label: r.label, m: r.nilai_idr / 1e9 }));
  return { baris: b, kolom: [{ k: "m", judul: n("Nilai, Rp miliar", "Value, Rp billion", "金额（十亿印尼盾）"), d: 1, mini: false }], ringkas: { nilai: b.length } };
};
hitung["rk21-lama-tahap"] = (d) => {
  const a = d["informasi/rek-21-lama.json"].baris, hari = d["izin_kontrak.json"].batas_waktu.map((r) => r.hari);
  const baris = [...a.map((r) => ({ label: r.label, a: r.min, b: r.maks })), { label: n("Batas aturan: penunjukan, pemilihan langsung", "Legal limit: direct appointment and selection", "法定期限：直接指定与直接遴选"), a: Math.min(...hari) / 30, b: Math.max(...hari) / 30 }];
  return { baris, ringkas: { nilai: a.find((r) => r.min === 12).maks } };
};
