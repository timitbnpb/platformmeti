/* Kartu info tema sosial-kesehatan-dan-akses. Panduan: docs/perencanaan/RUANG-ANALISIS.md. */
import { n, jumlah, persen, bagi, turun, PROV } from "./alat.js";

const F = (d, x) => d["informasi/sosial-kesehatan-dan-akses_" + x + ".json"];
const hasil = (baris, nilai, nama, lain) => ({ baris, ringkas: { nilai, ...(nama ? { nama } : {}) }, ...lain });
const seri = (...a) => a.map(([k, id, en, zh]) => ({ k, nama: n(id, en, zh) }));
const ri = (b) => b.find((r) => r.ri);
const teratas = (b) => hasil(b, b[0].v, b[0].label);

function petaSurvei(d, medan) {
  const x = d["informasi/sosial-kesehatan-dan-akses_survei.json"][medan];
  return hasil(turun(Object.entries(x).map(([kode, v]) => ({ kode, label: PROV[kode], v }))), { minyak: 5.3, biomassa: 6 }[medan]);
}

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
  "in-sos-luar-penyakit": (d) => {
    const L = { "001130": n("Jantung iskemik", "Ischaemic heart disease", "缺血性心脏病"), "001140": n("Strok", "Stroke", "中风"), "001180": n("Paru obstruktif kronis", "COPD", "慢阻肺"), "000390": n("Infeksi napas bawah", "Lower respiratory infection", "下呼吸道感染"), "000680": n("Kanker paru", "Lung cancer", "肺癌") };
    const b = turun(d["informasi/sosial-kesehatan-dan-akses_who2.json"].sebabLuar.map((x) => ({ label: L[x.k], v: x.v })));
    return hasil(b, jumlah(b, (r) => r.v));
  },
  "in-sos-laju-dunia": (d) => {
    const x = d["informasi/sosial-kesehatan-dan-akses_dunia.json"], b = turun(x.laju.map((r) => ({ label: x.negara[r.iso], v: r.v, iso: r.iso })));
    return hasil(b.map(({ label, v }) => ({ label, v })), b.find((r) => r.iso === "IDN").v);
  },
  "in-sos-masak-listrik": (d) => {
    const x = d["informasi/sosial-kesehatan-dan-akses_who2.json"], b = turun(x.masak.map((r) => ({ label: x.negara[r.iso], v: r.listrik, iso: r.iso })));
    return hasil(b.map(({ label, v }) => ({ label, v })), x.masak.find((r) => r.iso === "IDN").listrik);
  },
  "in-sos-masak-naik": (d) => {
    const x = d["informasi/sosial-kesehatan-dan-akses_who2.json"], b = turun(x.masak.filter((r) => r.iso !== "MYS"), (r) => r.bersih23 - r.bersih13); /* Malaysia: rentang model WHO terlalu lebar */
    const i = x.masak.find((r) => r.iso === "IDN");
    return hasil(b.map((r) => ({ label: x.negara[r.iso], a: r.bersih13, b: r.bersih23 })), i.bersih23 - i.bersih13, null, { kepA: n("2013", "2013", "2013年"), kepB: n("2023", "2023", "2023年") });
  },
  "in-sos-minyak-peta": (d) => petaSurvei(d, "minyak"),
  "in-sos-kayu-peta": (d) => petaSurvei(d, "biomassa"),
  "in-sos-gaskota": (d) => {
    const x = d["informasi/sosial-kesehatan-dan-akses_survei.json"];
    return hasil(turun(Object.entries(x.gasKota).map(([k, v]) => ({ label: PROV[k], v }))), x.gasNasional);
  },
  "in-sos-biomassa-jenis": (d) => {
    const j = d["informasi/sosial-kesehatan-dan-akses_survei.json"].jenisBiomassa;
    return hasil([{ label: n("Kayu", "Wood", "木柴"), v: j.kayu }, { label: n("Batok kelapa", "Coconut shell", "椰壳"), v: j.batok }, { label: n("Sekam", "Husk", "稻壳"), v: j.sekam }, { label: n("Arang", "Charcoal", "木炭"), v: j.arang }], j.kayu);
  },
  "in-sos-kompor-hari": (d) => {
    const L = { lpg: n("Kompor gas LPG", "LPG stove", "液化气炉"), kota: n("Kompor gas kota", "City gas stove", "管道气炉"), biomassa: n("Tungku biomassa", "Biomass stove", "生物质炉"), tanah: n("Kompor minyak tanah", "Kerosene stove", "煤油炉"), pelita: n("Lampu minyak tanah", "Kerosene lamp", "煤油灯"), pemanas: n("Pemanas air gas", "Gas water heater", "燃气热水器") };
    const a = d["informasi/sosial-kesehatan-dan-akses_survei.json"].alat;
    return hasil(a.map(([k, milik, hari]) => ({ label: L[k], milik, hari })), a[0][2], null, { kolom: [{ k: "milik", judul: n("Rumah pemilik, %", "Homes owning, %", "拥有家庭%"), d: 1 }, { k: "hari", judul: n("Hari sebulan", "Days a month", "每月天数"), d: 0 }] });
  },
  "in-sos-beli": (d) => {
    const L = { harga: n("Harga terjangkau", "Affordable price", "价格实惠"), merek: n("Merek", "Brand", "品牌"), teknologi: n("Teknologi", "Technology", "技术"), hemat: n("Hemat energi", "Energy saving", "节能"), lokal: n("Produk lokal", "Local product", "本地产品"), terang: n("Tingkat terang", "Brightness", "亮度") };
    const b = d["informasi/sosial-kesehatan-dan-akses_survei.json"].beli.map(([k, kota, desa]) => ({ label: L[k], a: desa, b: kota }));
    return hasil(turun(b, (r) => r.b), b.find((r) => r.label === L.hemat).b, null, { kepA: n("Desa", "Rural", "农村"), kepB: n("Kota", "Urban", "城市") });
  },
  "in-sos-belanja-bahan": (d) => {
    const x = d["informasi/sosial-kesehatan-dan-akses_survei.json"].belanja;
    const K = [n("sampai 900 ribu", "up to 900k", "90万以内"), n("900 ribu sampai 1,25 juta", "900k to 1.25m", "90万至125万"), n("1,25 sampai 1,75 juta", "1.25m to 1.75m", "125万至175万"), n("1,75 sampai 2,5 juta", "1.75m to 2.5m", "175万至250万"), n("2,5 sampai 4 juta", "2.5m to 4m", "250万至400万"), n("4 sampai 6 juta", "4m to 6m", "400万至600万"), n("di atas 6 juta", "over 6m", "600万以上")];
    return hasil(K.map((label, i) => ({ label, kayu: x.kayu[i], minyak: x.minyak[i] })), x.kayu[0], null, { seri: [{ k: "kayu", nama: n("Tungku biomassa", "Biomass stove", "生物质炉") }, { k: "minyak", nama: n("Kompor minyak tanah", "Kerosene stove", "煤油炉") }] });
  },
  "in-sos-sambung": (d) => {
    const s = d["informasi/sosial-kesehatan-dan-akses_dunia.json"].sambung;
    return hasil(s.map((r) => ({ label: r.tahun, v: r.v })), s.at(-1).v);
  },
  "in-sos-alat-golongan": (d) => {
    const x = d["informasi/sosial-kesehatan-dan-akses_golongan.json"];
    const L = { kulkas: n("Kulkas", "Refrigerator", "冰箱"), penanak: n("Penanak nasi", "Rice cooker", "电饭煲"), kipas: n("Kipas angin", "Fan", "电风扇"), cuci: n("Mesin cuci", "Washing machine", "洗衣机"), dispenser: n("Dispenser air", "Water dispenser", "饮水机"), ac: n("AC", "Air conditioner", "空调") };
    const G = [n("450 VA subsidi", "450 VA subsidised", "450伏安补贴"), n("900 VA subsidi", "900 VA subsidised", "900伏安补贴"), n("900 VA nonsubsidi", "900 VA unsubsidised", "900伏安非补贴"), "1.300 VA", "2.200 VA", "R-2, R-3"];
    return hasil(Object.entries(x.alat).flatMap(([k, a]) => a.map((v, i) => ({ label: L[k], kolom: G[i], v }))), x.alat.kulkas[0]);
  },
  /* Rekomendasi warga: data scripts/pipa/informasi/rek_warga.mjs */
  "rk24-mati": (d) => {
    const b0 = d["informasi/rek-24-pltu-kesehatan.json"].baris;
    const b = turun(b0.map((r) => ({ label: r.pltu, v: r.kematian_dewasa })));
    return { baris: b, ringkas: { nilai: b[0].v, nama: b[0].label } };
  },
  "rk24-mw": (d) => {
    const b0 = d["informasi/rek-24-pltu-kesehatan.json"].baris;
    const t = turun(b0, (r) => r.kematian_dewasa)[0];
    return { baris: b0.map((r) => ({ label: r.pltu, x: r.mw, y: r.kematian_dewasa })), sumbu: { x: n("Kapasitas, MW", "Capacity, MW", "装机容量 MW"), y: n("Kematian dini dewasa per tahun (model)", "Modelled adult premature deaths a year", "每年成人过早死亡（模型）") }, ringkas: { nilai: t.mw, nama: t.pltu } };
  },
  "rk24-hindar": (d) => {
    const b0 = d["informasi/rek-24-pltu-kesehatan.json"].baris;
    const b = turun(b0.map((r) => ({ label: r.pltu, mati: r.hindar_mati, biaya: r.hindar_biaya })), (r) => r.mati);
    return { baris: b, kolom: [{ k: "mati", judul: n("Kematian terhindar", "Deaths avoided", "可避免死亡") }, { k: "biaya", judul: n("Beban terhindar, juta USD", "Burden avoided, USD million", "可避免成本 百万美元") }], ringkas: { nilai: b[0].mati, nama: b[0].label } };
  },
  "rk23-bersih": (d) => {
    const b0 = d["informasi/rek-23-survei-opini.json"].baris;
    const L = { surya: n("Surya", "Solar", "太阳能"), panas_bumi: n("Panas bumi", "Geothermal", "地热"), batu_bara: n("Batu bara", "Coal", "煤电"), nuklir: n("Nuklir", "Nuclear", "核电") };
    const b = turun(b0.filter((r) => r.jenis === "bersih").map((r) => ({ label: L[r.topik], v: r.nilai })));
    return { baris: b, ringkas: { nilai: b[0].v } };
  },
  "rk23-batubara": (d) => {
    const b0 = d["informasi/rek-23-survei-opini.json"].baris;
    const L = { "Stop immediately": n("Hentikan segera", "Stop immediately", "立即停止"), "Transition and close existing plants": n("Beralih, lalu tutup PLTU lama", "Transition and close existing plants", "转型后关闭现有煤电"), "Continue but reduce emissions": n("Terus pakai, turunkan emisi", "Keep, cut emissions", "继续使用但减排"), "Keep using, no new plants": n("Terus pakai tanpa PLTU baru", "Keep, no new plants", "继续使用，不建新厂"), "Build more coal plants": n("Bangun lebih banyak PLTU", "Build more", "建更多煤电") };
    const b = b0.filter((r) => r.jenis === "pandangan").map((r) => ({ label: L[r.jawaban.en], v: r.nilai }));
    return { baris: b, ringkas: { nilai: b[1].v } };
  },
  "rk23-nuklir": (d) => {
    const b0 = d["informasi/rek-23-survei-opini.json"].baris;
    const L = { sigma15: n("Setuju PLTN (Research Sigma bagi BATAN, 2015)", "Support plants (Research Sigma for BATAN, 2015)", "赞成建核电（Research Sigma受BATAN委托，2015）"), den24: n("Setuju PLTN (klaim Dewan Energi Nasional, 2024)", "Support plants (National Energy Council claim, 2024)", "赞成建核电（国家能源理事会说法，2024）"), yale25: n("Menilai nuklir bersih (Yale, 2025)", "Rate nuclear clean (Yale, 2025)", "认为核能清洁（耶鲁，2025）") };
    const b = turun(b0.filter((r) => r.jenis === "nuklir").map((r) => ({ label: L[r.survei], v: r.nilai, resp: r.n })));
    return { baris: b, kolom: [{ k: "v", judul: n("Persen", "Percent", "百分比"), d: 1 }, { k: "resp", judul: n("Responden", "Respondents", "受访人数") }], ringkas: { nilai: b0.find((r) => r.survei === "sigma15").nilai } };
  },
  "rk25-dirawat": (d) => {
    const b0 = d["informasi/rek-25-insiden.json"].baris;
    const b = b0.filter((r) => r.jenis_fasilitas === "PLTP").map((r) => ({ label: `${r.fasilitas} (${r.tanggal})`, v: r.terdampak_lain }));
    return { baris: b, ringkas: { nilai: Math.max(...b.map((r) => r.v)) } };
  },
  "rk25-korban": (d) => {
    const b0 = d["informasi/rek-25-insiden.json"].baris;
    const L = (r) => { const t = r.tanggal.slice(0, 4); return r.jenis_fasilitas === "jaringan" ? n(`Jaringan distribusi, Pesisir Barat (${t})`, `Distribution grid, Pesisir Barat (${t})`, `配电网，Pesisir Barat（${t}）`) : r.sumber_id === "antara23" ? n(`${r.fasilitas} (${t}, angka awal)`, `${r.fasilitas} (${t}, early count)`, `${r.fasilitas}（${t}，初步数字）`) : `${r.fasilitas} (${r.tanggal})`; };
    const x = b0.filter((r) => r.meninggal_pekerja !== null || r.meninggal_warga !== null);
    const b = turun(x.map((r) => ({ label: L(r), mati: (r.meninggal_pekerja ?? 0) + (r.meninggal_warga ?? 0), luka: r.terdampak_lain })), (r) => r.mati);
    return { baris: b, kolom: [{ k: "mati", judul: n("Meninggal", "Deaths", "死亡") }, { k: "luka", judul: n("Luka/dirawat", "Injured or hospitalised", "受伤或就医") }], ringkas: { nilai: b[0].mati, nama: b[0].label } };
  },
  "rk28-rumah": (d) => {
    const b0 = d["informasi/rek-28-terdampak.json"].baris;
    const L = { cisokan_milik: n("Upper Cisokan, lahan milik", "Upper Cisokan, owned land", "Upper Cisokan，自有土地"), cisokan_hutan: n("Upper Cisokan, lahan kehutanan", "Upper Cisokan, forestry land", "Upper Cisokan，林业用地"), dieng2: n("PLTP Dieng-2", "Dieng-2 geothermal", "Dieng-2地热") };
    const b = b0.map((r) => ({ label: L[r.kunci], v: r.v }));
    return { baris: b, ringkas: { nilai: b[0].v } };
  },
  "rk30-gas-tren": (d) => {
    const b0 = d["informasi/rek-30-bahan-bakar-masak.json"].baris;
    const L = { 2024: n("2024", "2024", "2024年"), "Maret 2025": n("Maret 2025", "March 2025", "2025年3月"), "Maret 2026": n("Maret 2026", "March 2026", "2026年3月") };
    const b = b0.filter((r) => r.jenis === "nasional").map((r) => ({ label: L[r.tahun], gas: r.gas, kayu: r.kayu, minyak: r.minyak_tanah }));
    return { baris: b, seri: [{ k: "gas", nama: n("Gas", "Gas", "燃气") }, { k: "kayu", nama: n("Kayu bakar", "Firewood", "薪柴") }, { k: "minyak", nama: n("Minyak tanah", "Kerosene", "煤油") }], ringkas: { nilai: b.at(-1).gas } };
  },
  "rk30-gas-provinsi": (d) => {
    const b0 = d["informasi/rek-30-bahan-bakar-masak.json"].baris;
    const b = turun(b0.filter((r) => r.jenis === "provinsi").map((r) => ({ label: r.wilayah, v: r.gas })));
    return { baris: b, ringkas: { nilai: b.at(-1).v, nama: b.at(-1).label } };
  },
  "rk33-prospek": (d) => {
    const b0 = d["informasi/rek-33-hibah-luar-jaringan.json"].baris;
    const x = b0, hitungK = (k, v) => x.filter((r) => r[k] === v).length;
    const b = [["Baik", n("Baik", "Good", "良好")], ["Cukup", n("Cukup", "Fair", "一般")], ["Buruk", n("Buruk", "Poor", "差")]].map(([v, label]) => ({ label, a: hitungK("prospek_2020", v), b: hitungK("prospek_2022", v) }));
    return { baris: b, kepA: n("2019/2020", "2019/2020", "2019/2020年"), kepB: n("2021/2022", "2021/2022", "2021/2022年"), ringkas: { nilai: b[2].b } };
  },
  "rk33-dana": (d) => {
    const b0 = d["informasi/rek-33-hibah-luar-jaringan.json"].baris;
    const P = { Baik: n("baik", "good", "良好"), Cukup: n("cukup", "fair", "一般"), Buruk: n("buruk", "poor", "差") };
    const b = turun(b0.map((r) => ({ label: n(`${r.hibah} (${P[r.prospek_2022].id})`, `${r.hibah} (${P[r.prospek_2022].en})`, `${r.hibah}（${P[r.prospek_2022].zh}）`), v: r.dana_et_usd })));
    return { baris: b, kolom: [{ k: "v", judul: n("Dana cair, USD", "Disbursed, USD", "拨付美元") }], ringkas: { nilai: jumlah(b0.filter((r) => r.prospek_2022 === "Buruk"), (r) => r.dana_et_usd) } };
  },
};
