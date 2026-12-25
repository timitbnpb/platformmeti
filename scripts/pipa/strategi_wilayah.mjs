#!/usr/bin/env node
// public/data/strategi_wilayah.json: arah transisi energi per wilayah (tujuh gugus pulau) dari buku kajian
// "Strategi Transisi Energi Berbasis Kewilayahan Menuju Indonesia Emas" (Kementerian PPN/Bappenas, 2026, 188 halaman PDF).
// K-6 PENGETAHUAN-MITRA: isi diringkas dengan kata sendiri, tiap butir membawa halaman PDF rujukannya; tidak ada teks buku yang disalin.
// Angka potensi dibaca dari peta per wilayah di buku (buku mengutip Kementerian ESDM 2022). Angka skenario adalah keluaran model buku,
// bukan target resmi. Angka yang hanya terbaca dari grafik atau saling bertentangan di dalam buku dikosongkan dan dicatat.
// Tanpa jaringan. Jalankan: node scripts/pipa/strategi_wilayah.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const TGL = "2026-12-25";
const T = (id, en, zh) => ({ id, en, zh });
export const SUMBER = [
  { id: "bappenas-kewilayahan-2026", judul: "Strategi Transisi Energi Berbasis Kewilayahan Menuju Indonesia Emas", penerbit: "Kementerian PPN/Bappenas", tahun: 2026, halaman: 188, pustaka_id: "pk-strategi-transisi-energi-berbasis-kewilayahan-menuju-ind",
    url: "https://suarapemerintah.id/2026/06/bappenas-dan-giz-luncurkan-strategi-transisi-energi-berbasis-wilayah-menuju-indonesia-emas-2045/", url_jenis: "kabar peluncuran", tanggal_periksa: TGL,
    lisensi: "Hak cipta penerbit; diringkas dengan kata sendiri beserta halaman" },
];
const S = SUMBER[0].id;

export const SKENARIO = [
  { id: "base", nama: T("Dasar", "Base", "基准"), ket: T("Ekonomi tumbuh 7 persen, energi terbarukan bertambah secara moderat.", "Economy grows 7 percent, renewables expand moderately.", "经济增长7%，可再生能源适度增长。"), hal: "13" },
  { id: "trans", nama: T("Transisi", "Transition", "转型"), ket: T("Ekonomi tumbuh 7 persen dan sistem energi diarahkan ke emisi nol bersih.", "Economy grows 7 percent and the energy system is steered to net zero.", "经济增长7%，能源系统转向净零排放。"), hal: "13" },
  { id: "accel", nama: T("Percepatan", "Accelerated", "加速"), ket: T("Ekonomi tumbuh 8 persen sampai 2029 dan sistem energi diarahkan ke emisi nol bersih.", "Economy grows 8 percent to 2029 and the energy system is steered to net zero.", "到2029年经济增长8%，能源系统转向净零排放。"), hal: "13" },
];

// potensi: [surya, angin, air, laut, bioenergi, panas bumi, total] dalam GW, dari peta wilayah di buku.
// permintaan: energi final (MTOE) [2022, base 2045, trans 2045, accel 2045]; pasokan: energi primer 2045 (MTOE) [base, trans, accel].
// null = buku tidak menulis angkanya di teks atau tabel, atau angkanya saling bertentangan.
const W = [
  { id: "sumatera", nama: T("Sumatera", "Sumatra", "苏门答腊"), provinsi: ["11", "12", "13", "14", "15", "16", "17", "18", "19", "21"], hal: "97-107",
    potensi: [1173.70, 11.32, 6.80, 10.41, 29.50, 9.48, 1241.21], hal_potensi: "99",
    permintaan: [29.9, 80.9, 65.8, null], hal_permintaan: "102-103", pasokan: [104.81, 119.12, 128.26], hal_pasokan: "103-104",
    penopang: [T("minyak bumi", "oil", "石油"), T("nuklir", "nuclear", "核能"), T("biomassa", "biomass", "生物质")], tema: null,
    arah: [
      T("Jaringan listrik pulau diperkuat pada 2025 sampai 2029, lalu disambungkan ke Jawa dan Bali pada 2030 sampai 2034 lewat saluran 500 kV Lampung ke Banten.", "The island grid is strengthened in 2025 to 2029, then linked to Java and Bali in 2030 to 2034 through a 500 kV Lampung to Banten line.", "2025至2029年加强岛内电网，2030至2034年通过楠榜至万丹500千伏线路与爪哇和巴厘相连。"),
      T("PLTS skala besar di Riau dan Sumatera Selatan disiapkan untuk memasok pulau lain, bersama pengembangan panas bumi.", "Large solar plants in Riau and South Sumatra are prepared to supply other islands, alongside geothermal development.", "廖内和南苏门答腊的大型光伏用于向其他岛屿供电，并同步开发地热。"),
      T("Gas menjadi penyangga: pipa Sei Mangkei ke Dumai dan terminal gas alam cair.", "Gas acts as a buffer: the Sei Mangkei to Dumai pipeline and liquefied natural gas terminals.", "天然气作为过渡：双溪芒克至杜迈管道和液化天然气接收站。"),
      T("PLTU beralih ke campuran biomassa 20 sampai 40 persen, dan sampah kota Medan, Palembang, dan Pekanbaru diolah menjadi bahan bakar.", "Coal plants shift to 20 to 40 percent biomass co-firing, and municipal waste in Medan, Palembang and Pekanbaru is turned into fuel.", "燃煤电厂改为掺烧20%至40%生物质，棉兰、巨港和北干巴鲁的城市垃圾制成燃料。"),
    ] },
  { id: "jawa-bali", nama: T("Jawa dan Bali", "Java and Bali", "爪哇和巴厘"), provinsi: ["31", "32", "33", "34", "35", "36", "51"], hal: "108-121",
    potensi: [661.83, 40.60, 0.73, 9.20, 9.60, 8.24, 730.40], hal_potensi: "111",
    catatan_potensi: T("Rincian per jenis berjumlah 730,20 GW, sedangkan peta di buku menulis 730,40 GW.", "The per-type figures add up to 730.20 GW, while the map in the book states 730.40 GW.", "各类型合计为730.20吉瓦，而书中地图标注为730.40吉瓦。"),
    permintaan: [null, 182, null, null], hal_permintaan: "109-116",
    catatan_permintaan: T("Buku menulis dua angka berbeda untuk 2022 (sekitar 105 dan 101 MTOE), jadi tidak ditampilkan.", "The book gives two different 2022 figures (about 105 and 101 MTOE), so none is shown.", "书中2022年有两个不同数字（约105和101百万吨油当量），故不显示。"),
    pasokan: [261.94, 175.35, 220.49], hal_pasokan: "118-119",
    penopang: [T("batu bara", "coal", "煤炭"), T("surya", "solar", "太阳能"), T("surya", "solar", "太阳能")], tema: null,
    arah: [
      T("PLTU diganti bertahap dengan gas, tenaga air, dan panas bumi.", "Coal plants are replaced step by step with gas, hydropower and geothermal.", "燃煤电厂逐步由天然气、水电和地热替代。"),
      T("PLTS atap dan PLTS terapung di waduk menjadi tambahan utama, didukung baterai dan penyimpanan pompa air.", "Rooftop solar and floating solar on reservoirs are the main additions, backed by batteries and pumped storage.", "屋顶光伏和水库漂浮光伏是主要新增来源，并配套电池和抽水蓄能。"),
      T("Interkoneksi dengan pulau lain dan pipa gas lintas Jawa diperkuat.", "Interconnection with other islands and the trans-Java gas pipeline are strengthened.", "加强与其他岛屿的互联以及跨爪哇天然气管道。"),
      T("Transportasi dialihkan ke listrik dan bioetanol, dengan opsi nuklir dan penangkapan karbon untuk jangka panjang.", "Transport shifts to electricity and bioethanol, with nuclear and carbon capture as long-term options.", "交通转向电力和生物乙醇，核能和碳捕集作为长期选项。"),
    ] },
  { id: "nusa-tenggara", nama: T("Nusa Tenggara", "Nusa Tenggara", "努沙登加拉"), provinsi: ["52", "53"], hal: "121-129",
    potensi: [392.90, 16.02, 0.03, 13.20, 1.20, 1.28, 424.63], hal_potensi: "123",
    permintaan: [2.89, 5.02, 4.33, 4.77], hal_permintaan: "123-125", pasokan: [10.59, 16.16, 18.64], hal_pasokan: "125-126",
    penopang: [T("surya", "solar", "太阳能"), T("biomassa", "biomass", "生物质"), T("biomassa", "biomass", "生物质")],
    tema: T("Pusat pariwisata dan ekonomi kreatif bertaraf internasional", "International tourism and creative economy hub", "国际旅游和创意经济中心"),
    arah: [
      T("PLTS atap di kawasan wisata dan PLTS terapung menjadi sumber utama.", "Rooftop solar in tourism areas and floating solar are the main sources.", "旅游区屋顶光伏和漂浮光伏是主要来源。"),
      T("Kelebihan listrik surya direncanakan dikirim ke Jawa dan Bali lewat kabel arus searah tegangan tinggi.", "Surplus solar power is planned for export to Java and Bali through high-voltage direct current cables.", "富余光伏电力计划通过高压直流电缆输往爪哇和巴厘。"),
      T("PLTB 20 sampai 50 MW di Sumbawa dan penyimpanan pompa air skala kecil menambah keandalan.", "Wind plants of 20 to 50 MW in Sumbawa and small pumped storage add reliability.", "松巴哇20至50兆瓦风电和小型抽水蓄能提高可靠性。"),
      T("Jaringan mikro untuk pulau kecil dan kabel laut penghubung Nusa Tenggara Barat dan Nusa Tenggara Timur.", "Microgrids for small islands and a subsea cable linking West and East Nusa Tenggara.", "小岛微电网以及连接西努沙登加拉和东努沙登加拉的海底电缆。"),
    ] },
  { id: "kalimantan", nama: T("Kalimantan", "Kalimantan", "加里曼丹"), provinsi: ["61", "62", "63", "64", "65"], hal: "129-139",
    potensi: [430.15, 25.99, 48.50, 0.01, 12.70, 0.17, 517.52], hal_potensi: "131",
    catatan_potensi: T("Tabel per provinsi di halaman 138 menulis angin sekitar 2,5 GW dan bioenergi sekitar 2,3 GW, jauh di bawah angka peta di halaman 131.", "The provincial table on page 138 gives wind at about 2.5 GW and bioenergy at about 2.3 GW, far below the map figures on page 131.", "第138页的分省表显示风能约2.5吉瓦、生物能约2.3吉瓦，远低于第131页地图的数字。"),
    permintaan: [null, 20.2, 16.9, 19.6], hal_permintaan: "133-135",
    catatan_permintaan: T("Buku menulis dua angka berbeda untuk 2022 (11,09 dan 17 MTOE), jadi tidak ditampilkan.", "The book gives two different 2022 figures (11.09 and 17 MTOE), so none is shown.", "书中2022年有两个不同数字（11.09和17百万吨油当量），故不显示。"),
    pasokan: [32.5, 35, 36], hal_pasokan: "135-136",
    penopang: [T("tenaga air", "hydropower", "水电"), T("tenaga air", "hydropower", "水电"), T("tenaga air", "hydropower", "水电")],
    tema: T("Pusat ekonomi Nusantara", "Economic hub of the archipelago", "群岛经济中心"),
    arah: [
      T("PLTA besar di Sungai Kayan, Kapuas, Barito, dan Mahakam, sebagian untuk hidrogen dan amonia hijau.", "Large hydropower on the Kayan, Kapuas, Barito and Mahakam rivers, partly for green hydrogen and ammonia.", "在卡扬河、卡普阿斯河、巴里托河和马哈坎河建设大型水电，部分用于绿氢和绿氨。"),
      T("Lahan bekas tambang dipakai untuk tanaman energi.", "Former mining land is used for energy crops.", "废弃矿区土地用于种植能源作物。"),
      T("Tiga sistem kelistrikan disambungkan, ditambah pipa gas lintas Kalimantan dan terminal gas alam cair di Pontianak.", "The three power systems are interconnected, with a trans-Kalimantan gas pipeline and a liquefied natural gas terminal in Pontianak.", "三个电力系统实现互联，并建设跨加里曼丹天然气管道和坤甸液化天然气接收站。"),
      T("Hilirisasi batu bara, nikel, bauksit, dan silika, dengan opsi reaktor modular kecil sekitar 300 MW.", "Downstream processing of coal, nickel, bauxite and silica, with an option for a small modular reactor of about 300 MW.", "煤炭、镍、铝土矿和硅砂的下游加工，并考虑约300兆瓦的小型模块化反应堆。"),
    ] },
  { id: "sulawesi", nama: T("Sulawesi", "Sulawesi", "苏拉威西"), provinsi: ["71", "72", "73", "74", "75", "76"], hal: "140-149",
    potensi: [223, 14.89, 3.00, 10.10, 3.50, 2.99, 257.48], hal_potensi: "142",
    permintaan: [12.8, 27.99, 23.16, 27.47], hal_permintaan: "142-146", pasokan: [46.51, 38.20, 43.95], hal_pasokan: "146-147",
    penopang: [T("batu bara", "coal", "煤炭"), T("surya", "solar", "太阳能"), T("surya", "solar", "太阳能")],
    tema: T("Penunjang pusat ekonomi Nusantara dan industri berbasis sumber daya alam", "Support for the archipelago's economic hub and resource-based industry", "支撑群岛经济中心和资源型产业"),
    arah: [
      T("Jaringan tulang punggung 500 kV dan jaringan cerdas menyatukan sistem utara dan selatan.", "A 500 kV backbone and smart grid unite the northern and southern systems.", "500千伏主干网和智能电网将南北系统连为一体。"),
      T("PLTA di Sulawesi Tengah ditambah penyimpanan pompa air 300 MW.", "Hydropower in Central Sulawesi plus 300 MW of pumped storage.", "中苏拉威西水电加300兆瓦抽水蓄能。"),
      T("PLTU beralih ke campuran biomassa sekitar 20 persen, dengan pasokan dari Kalimantan dan Nusa Tenggara.", "Coal plants shift to about 20 percent biomass co-firing, supplied from Kalimantan and Nusa Tenggara.", "燃煤电厂改为掺烧约20%生物质，原料来自加里曼丹和努沙登加拉。"),
      T("Pipa gas dan gas alam cair skala kecil untuk kawasan industri, dan kandungan lokal baterai ditargetkan 60 persen.", "Gas pipelines and small-scale liquefied natural gas for industrial zones, and battery local content targeted at 60 percent.", "为工业区建设天然气管道和小型液化天然气设施，电池本地化率目标为60%。"),
    ] },
  { id: "maluku", nama: T("Maluku", "Maluku", "马鲁古"), provinsi: ["81", "82"], hal: "150-163",
    potensi: [94.69, 23.04, 0.20, 17.00, 0.14, 1.15, 136.22], hal_potensi: "154-155",
    catatan_potensi: T("Halaman 157 menulis potensi Maluku 119,18 GW, berbeda dari peta di halaman 154 dan 155.", "Page 157 states a Maluku potential of 119.18 GW, which differs from the map on pages 154 and 155.", "第157页称马鲁古潜力为119.18吉瓦，与第154和155页地图不同。"),
    permintaan: [2.87, 9.81, 7.90, 9.72], hal_permintaan: "158-159", pasokan: [15.42, 12.82, 17.49], hal_pasokan: "160-161",
    penopang: [T("batu bara", "coal", "煤炭"), T("biomassa", "biomass", "生物质"), T("biomassa", "biomass", "生物质")], tema: null,
    arah: [
      T("PLTS atap dan PLTS mandiri untuk pulau kecil, dengan jaringan per pulau.", "Rooftop and stand-alone solar for small islands, with island-by-island grids.", "小岛采用屋顶光伏和独立光伏，并按岛建设电网。"),
      T("Gas dari Blok Masela menggantikan PLTU dan PLTD.", "Gas from the Masela Block replaces coal and diesel plants.", "马塞拉区块的天然气替代燃煤和柴油电厂。"),
      T("Koperasi dan badan usaha milik daerah mengelola listrik di daerah tertinggal, terdepan, dan terluar.", "Cooperatives and regional enterprises run electricity in remote and frontier areas.", "合作社和地方企业在偏远和边境地区经营电力。"),
      T("Hidrogen dan amonia dari gas di Saumlaki, dengan dukungan dana transfer daerah.", "Hydrogen and ammonia from gas in Saumlaki, supported by regional transfer funds.", "在绍姆拉基利用天然气生产氢和氨，并由地方转移资金支持。"),
    ] },
  { id: "papua", nama: T("Papua", "Papua", "巴布亚"), provinsi: ["91", "92", "93", "94", "95", "96"], hal: "164-178",
    potensi: [318.09, 23.11, 35.90, 3.30, 0.10, 0.08, 380.57], hal_potensi: "166",
    permintaan: [1.82, 2.71, 1.99, 2.57], hal_permintaan: "173-175", pasokan: [5.33, 4.44, 6.37], hal_pasokan: "175-176",
    penopang: [T("tenaga air", "hydropower", "水电"), T("tenaga air", "hydropower", "水电"), T("tenaga air", "hydropower", "水电")],
    tema: T("Industri kimia dasar dan industri berbasis pertanian", "Basic chemicals and agro-based industry", "基础化工和农基产业"),
    arah: [
      T("PLTA besar memasok kawasan industri hidrogen.", "Large hydropower supplies a hydrogen industrial zone.", "大型水电为氢能工业区供电。"),
      T("PLTM dan PLTMH untuk kampung yang jauh dari jaringan.", "Mini and micro hydropower for villages far from the grid.", "为远离电网的村庄建设小型和微型水电。"),
      T("Angin lepas pantai dan peluang menjual listrik ke Papua Nugini.", "Offshore wind and the opportunity to sell power to Papua New Guinea.", "海上风电以及向巴布亚新几内亚售电的机会。"),
      T("Pelaksanaan memakai pendekatan adat dan memperkuat kemampuan pemerintah daerah.", "Delivery uses a customary approach and builds local government capacity.", "实施过程采用习俗方式并增强地方政府能力。"),
    ] },
];

const JENIS = ["surya", "angin", "air", "laut", "bioenergi", "panas_bumi"];
const bulat = (x) => Math.round(x * 100) / 100;
export function bangun() {
  const wilayah = W.map((w) => {
    const [s22, b, t, a] = w.permintaan, [pb, pt, pa] = w.pasokan, tot = w.potensi[6];
    return {
      id: w.id, nama: w.nama, provinsi: w.provinsi, hal: w.hal, tema: w.tema, arah: w.arah,
      potensi_gw: { ...Object.fromEntries(JENIS.map((j, i) => [j, w.potensi[i]])), total: tot, jumlah_rincian: bulat(w.potensi.slice(0, 6).reduce((x, y) => x + y, 0)), tahun_data: 2022, hal: w.hal_potensi, catatan: w.catatan_potensi || null },
      permintaan_mtoe: { tahun_2022: s22, base_2045: b, trans_2045: t, accel_2045: a, hal: w.hal_permintaan, catatan: w.catatan_permintaan || null },
      pasokan_mtoe: { base_2045: pb, trans_2045: pt, accel_2045: pa, penopang: { base: w.penopang[0], trans: w.penopang[1], accel: w.penopang[2] }, hal: w.hal_pasokan },
      sumber_id: S,
    };
  });
  const jumlah = Object.fromEntries(JENIS.map((j) => [j, bulat(wilayah.reduce((x, w) => x + w.potensi_gw[j], 0))]));
  return {
    lapis: "publik", dibangun_pada: TGL, jumlah: wilayah.length, wilayah, skenario: SKENARIO, sumber: SUMBER,
    nasional: {
      potensi_gw: { ...jumlah, total: bulat(wilayah.reduce((x, w) => x + w.potensi_gw.total, 0)), cara: "jumlah tujuh wilayah", tahun_data: 2022 },
      investasi: { nilai: 400, satuan: "miliar USD", sampai: 2045, hal: "182", ket: T("Perkiraan kebutuhan investasi sampai 2045 agar energi terbarukan mencapai 70 persen bauran energi primer.", "Estimated investment needed to 2045 for renewables to reach 70 percent of the primary energy mix.", "到2045年使可再生能源占一次能源结构70%所需的估算投资。") },
    },
    meta: { diperbarui: TGL, halaman: "halaman PDF", metode: "Diringkas dengan kata sendiri dari bab strategi regional; angka dari teks, tabel, dan peta buku. Angka skenario adalah keluaran model, bukan target resmi.",
      celah: ["Angka yang hanya terbaca dari grafik tidak diambil.", "Papua Selatan, Papua Tengah, Papua Pegunungan, dan Papua Barat Daya ikut wilayah Papua; buku belum merinci provinsi baru.", "Tema pembangunan wilayah Sumatera, Jawa dan Bali, dan Maluku tidak ditemukan di teks buku."] },
  };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const d = bangun();
  writeFileSync(new URL("../../public/data/strategi_wilayah.json", import.meta.url), JSON.stringify(d) + "\n");
  console.log("strategi_wilayah.json:", d.jumlah, "wilayah,", d.nasional.potensi_gw.total, "GW");
}
