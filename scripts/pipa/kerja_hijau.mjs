#!/usr/bin/env node
// public/data/kerja_hijau.json: tenaga kerja hijau menurut "Peta Jalan Pengembangan Tenaga Kerja Hijau Indonesia"
// (Kementerian PPN/Bappenas, 2025, 194 halaman PDF). K-7 PENGETAHUAN-MITRA: jabatan dan status standar kompetensi (SKKNI),
// jumlah pekerja, proyeksi (selalu disebut proyeksi beserta tahun dokumennya), pekerjaan per investasi, dan tempat pelatihan.
// Dokumen berhak cipta: isi diringkas dengan kata sendiri, tiap butir membawa halaman PDF. Tanpa jaringan.
// Jalankan: node scripts/pipa/kerja_hijau.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const TGL = "2026-12-25";
const T = (id, en, zh) => ({ id, en, zh });
export const SUMBER = [
  { id: "bappenas-kerja-hijau-2025", judul: "Peta Jalan Pengembangan Tenaga Kerja Hijau Indonesia", penerbit: "Kementerian PPN/Bappenas", tahun: 2025, halaman: 194,
    url: "https://www.cnbcindonesia.com/news/20250430075557-4-629829/bappenas-luncurkan-peta-jalan-pengembangan-tenaga-kerja-hijau", url_jenis: "kabar peluncuran", tanggal_periksa: TGL,
    lisensi: "Hak cipta penerbit; diringkas dengan kata sendiri beserta halaman" },
];
const S = SUMBER[0].id;

export const SEKTOR = [
  ["energi", T("Energi terbarukan", "Renewable energy", "可再生能源"), "92-93"],
  ["kehutanan", T("Kehutanan dan penggunaan lahan", "Forestry and land use", "林业和土地利用"), "94-95"],
  ["industri", T("Industri dan proses produksi", "Industry and production processes", "工业和生产过程"), "96-97"],
  ["limbah", T("Limbah dan daur ulang", "Waste and recycling", "废弃物和回收"), "97-98"],
  ["pertanian", T("Pertanian berkelanjutan", "Sustainable agriculture", "可持续农业"), "99"],
  ["transportasi", T("Transportasi berkelanjutan", "Sustainable transport", "可持续交通"), "100-101"],
  ["pariwisata", T("Pariwisata berkelanjutan", "Sustainable tourism", "可持续旅游"), "101-102"],
  ["pesisir", T("Pesisir dan kelautan", "Coastal and marine", "海岸和海洋"), "103-104"],
].map(([id, nama, hal]) => ({ id, nama, hal }));

// [sektor, nama id, en, zh, status skkni (ada | belum | belum_spesifik), nama standar yang disebut dokumen, teknologi situs]
const J = [
  ["energi", "Teknisi dan operator PLTS", "Solar PV technician and operator", "光伏技术员和运行员", "ada", "Teknisi PLTS", "surya"],
  ["energi", "Teknisi sistem penyimpanan energi baterai", "Battery energy storage technician", "电池储能技术员", "belum", null, "penyimpanan"],
  ["energi", "Manajer dan auditor efisiensi energi", "Energy efficiency manager and auditor", "能效经理和审计员", "ada", "Auditor Energi", null],
  ["energi", "Teknisi dan operator jaringan cerdas", "Smart grid technician and operator", "智能电网技术员和运行员", "belum", null, null],
  ["energi", "Insinyur dan teknisi penangkapan dan penyimpanan karbon", "Carbon capture and storage engineer and technician", "碳捕集与封存工程师和技术员", "belum", null, null],
  ["energi", "Ahli hidrogen dan operator pembangkit hidrogen", "Hydrogen specialist and hydrogen plant operator", "氢能专家和氢能电站运行员", "belum", null, "hidrogen"],
  ["kehutanan", "Spesialis pengelolaan hutan", "Forest management specialist", "森林经营专员", "ada", "Kehutanan", null],
  ["kehutanan", "Ahli karbon hutan", "Forest carbon specialist", "森林碳专家", "belum", null, null],
  ["kehutanan", "Pakar pengurangan emisi dari deforestasi dan degradasi hutan", "Specialist in reducing emissions from deforestation and forest degradation", "减少毁林和森林退化排放专家", "belum", null, null],
  ["kehutanan", "Spesialis biomaterial", "Biomaterials specialist", "生物材料专员", "belum", null, null],
  ["kehutanan", "Ahli restorasi", "Restoration specialist", "生态修复专家", "ada", "Daerah Aliran Sungai dan Perhutanan Sosial", null],
  ["kehutanan", "Manajer konservasi keanekaragaman hayati", "Biodiversity conservation manager", "生物多样性保护经理", "belum", null, null],
  ["kehutanan", "Pemandu ekowisata", "Ecotourism guide", "生态旅游向导", "ada", "Pemandu Ekowisata", null],
  ["industri", "Insinyur dekarbonisasi", "Decarbonisation engineer", "脱碳工程师", "belum", null, null],
  ["industri", "Spesialis penangkapan karbon industri", "Industrial carbon capture specialist", "工业碳捕集专员", "belum", null, null],
  ["industri", "Insinyur material", "Materials engineer", "材料工程师", "belum", null, null],
  ["industri", "Ahli baja hijau berbasis hidrogen", "Hydrogen-based green steel specialist", "氢基绿色钢铁专家", "belum", null, null],
  ["industri", "Ahli efisiensi energi dan karbon", "Energy and carbon efficiency specialist", "能源和碳效率专家", "ada", "Manajemen Energi", null],
  ["industri", "Teknisi manufaktur cerdas", "Smart manufacturing technician", "智能制造技术员", "belum_spesifik", "Industri 4.0", null],
  ["limbah", "Operator daur ulang plastik dan kertas", "Plastic and paper recycling operator", "塑料和纸张回收操作员", "belum_spesifik", null, null],
  ["limbah", "Teknisi limbah medis", "Medical waste technician", "医疗废物技术员", "ada", "Limbah Medik", null],
  ["limbah", "Ahli pengolahan sampah menjadi energi", "Waste-to-energy specialist", "垃圾发电专家", "belum_spesifik", null, "biomassa-sampah"],
  ["limbah", "Perekayasa material daur ulang", "Recycled materials engineer", "再生材料工程师", "belum_spesifik", null, null],
  ["limbah", "Pengelola limbah elektronik", "Electronic waste handler", "电子废物处理员", "belum_spesifik", null, null],
  ["pertanian", "Tenaga pertanian organik", "Organic farming worker", "有机农业从业者", "ada", "Pertanian Organik", null],
  ["pertanian", "Teknisi irigasi", "Irrigation technician", "灌溉技术员", "ada", "Irigasi", null],
  ["pertanian", "Teknisi biogas dan bioenergi", "Biogas and bioenergy technician", "沼气和生物能技术员", "ada", "Bioenergi dan Biogas", "bioenergi"],
  ["pertanian", "Ahli keanekaragaman hayati pertanian", "Agricultural biodiversity specialist", "农业生物多样性专家", "belum", null, null],
  ["pertanian", "Teknisi pertanian cerdas", "Smart farming technician", "智慧农业技术员", "belum", null, null],
  ["transportasi", "Teknisi stasiun pengisian kendaraan listrik", "Electric vehicle charging station technician", "电动汽车充电站技术员", "belum_spesifik", null, null],
  ["transportasi", "Ahli mobilitas cerdas", "Smart mobility specialist", "智慧出行专家", "belum", null, null],
  ["transportasi", "Ahli hidrogen untuk transportasi", "Hydrogen for transport specialist", "交通用氢专家", "belum", null, "hidrogen"],
  ["transportasi", "Teknisi kendaraan otonom", "Autonomous vehicle technician", "自动驾驶车辆技术员", "belum", null, null],
  ["transportasi", "Ahli keselamatan kerja transportasi hijau", "Green transport occupational safety specialist", "绿色交通职业安全专家", "ada", "Keselamatan dan Kesehatan Kerja", null],
  ["pariwisata", "Manajer destinasi berkelanjutan", "Sustainable destination manager", "可持续目的地经理", "ada", "Pengelolaan Destinasi", null],
  ["pariwisata", "Auditor pariwisata berkelanjutan", "Sustainable tourism auditor", "可持续旅游审计员", "belum", null, null],
  ["pariwisata", "Manajer akomodasi hijau", "Green accommodation manager", "绿色住宿经理", "belum_spesifik", "unit dalam standar perhotelan", null],
  ["pariwisata", "Petugas pengelolaan sampah dan energi", "Waste and energy management officer", "废弃物和能源管理员", "ada", "Pengelolaan Sampah, Energi Terbarukan", null],
  ["pesisir", "Teknisi rehabilitasi ekosistem pesisir", "Coastal ecosystem rehabilitation technician", "海岸生态系统修复技术员", "belum_spesifik", null, null],
  ["pesisir", "Petugas pemantauan dengan peta digital dan pesawat nirawak", "Monitoring officer using digital maps and drones", "使用数字地图和无人机的监测员", "ada", "Sistem Informasi Geografis, Penginderaan Jauh", null],
  ["pesisir", "Auditor ekowisata bahari", "Marine ecotourism auditor", "海洋生态旅游审计员", "belum", null, null],
  ["pesisir", "Analis karbon biru", "Blue carbon analyst", "蓝碳分析师", "belum", null, null],
  ["pesisir", "Penjaga kawasan laut", "Marine ranger", "海洋巡护员", "ada", "pengawasan perikanan dan kelautan", null],
];
const HAL = Object.fromEntries(SEKTOR.map((s) => [s.id, s.hal]));

// Angka kondisi 2022 (dokumen mengolah Sakernas BPS 2022). pembanding = angka lain untuk besaran yang sama di halaman lain dokumen.
const ANGKA = [
  { id: "pekerja_hijau", nama: T("Pekerja pada pekerjaan hijau", "Workers in green jobs", "绿色岗位从业者"), nilai: 3.45, satuan: "juta orang", tahun: 2022, hal: "37-38" },
  { id: "porsi_hijau", nama: T("Porsi pekerja hijau dari seluruh pekerja", "Share of green workers in total employment", "绿色从业者占全部就业的比重"), nilai: 2.6, satuan: "%", tahun: 2022, hal: "37",
    pembanding: { nilai: 2.5, hal: "38", beda: T("Dokumen menulis 2,6 persen di halaman 37 dan 2,5 persen di halaman 38 untuk besaran yang sama. Dokumen tidak menjelaskan bedanya.", "The document states 2.6 percent on page 37 and 2.5 percent on page 38 for the same measure. It does not explain the difference.", "文件在第37页写2.6%，在第38页写2.5%，为同一指标，文件未解释差异。") } },
  { id: "potensial_hijau", nama: T("Pekerja pada pekerjaan yang berpotensi hijau", "Workers in potentially green jobs", "潜在绿色岗位从业者"), nilai: 49.12, satuan: "juta orang", tahun: 2022, hal: "37-38" },
  { id: "perempuan", nama: T("Porsi perempuan pada pekerjaan hijau", "Share of women in green jobs", "绿色岗位中女性占比"), nilai: 14, satuan: "%", tahun: 2022, hal: "37, 40" },
  { id: "perempuan_energi", nama: T("Porsi perempuan pada pekerjaan hijau sektor energi", "Share of women in green jobs in the energy sector", "能源行业绿色岗位中女性占比"), nilai: 0.8, satuan: "%", tahun: 2022, hal: "46" },
  { id: "upah_hijau", nama: T("Rata-rata upah bulanan karyawan pekerjaan hijau", "Average monthly wage of green job employees", "绿色岗位雇员月均工资"), nilai: 3.4, satuan: "juta rupiah", tahun: 2022, hal: "50" },
  { id: "upah_nonhijau", nama: T("Rata-rata upah bulanan karyawan pekerjaan nonhijau", "Average monthly wage of non-green job employees", "非绿色岗位雇员月均工资"), nilai: 3.1, satuan: "juta rupiah", tahun: 2022, hal: "50" },
  { id: "formal", nama: T("Pekerjaan hijau yang berstatus formal", "Green jobs that are formal", "属于正规就业的绿色岗位"), nilai: 49.9, satuan: "%", tahun: 2022, hal: "49, 51" },
  { id: "sma", nama: T("Pekerja hijau berpendidikan paling rendah SMA atau SMK", "Green workers with at least upper secondary education", "至少高中学历的绿色从业者"), nilai: 52.7, satuan: "%", tahun: 2022, hal: "37, 39" },
].map((a) => ({ ...a, sumber_data: "Sakernas BPS 2022, diolah dalam dokumen", sumber_id: S }));

// Proyeksi pekerjaan hijau seluruh ekonomi 2025 sampai 2029 (orang), tiga skenario pertumbuhan ekonomi. Halaman 65.
const TAHUN = [2025, 2026, 2027, 2028, 2029];
const PROYEKSI = [
  { id: "rendah", nama: T("Pertumbuhan rendah", "Low growth", "低增长"), tumbuh_pdb: 5.51, nilai: [3980212, 4169190, 4368082, 4577463, 4797943], listrik_gas: [38798, 47074], hal_sektor: "66" },
  { id: "moderat", nama: T("Pertumbuhan moderat", "Moderate growth", "中等增长"), tumbuh_pdb: 6.34, nilai: [4014915, 4242306, 4483644, 4739852, 5011918], listrik_gas: [39339, 50333], hal_sektor: "67" },
  { id: "tinggi", nama: T("Pertumbuhan tinggi", "High growth", "高增长"), tumbuh_pdb: 7.58, nilai: [4062940, 4344516, 4646828, 4971488, 5320238], listrik_gas: [39873, 53828], hal_sektor: "68" },
];
// Tabel 7: pekerjaan hijau per Rp1 triliun investasi pembangkit (orang). Halaman 64 dan 68.
const INVESTASI = [
  ["surya", T("Surya", "Solar", "太阳能"), 306], ["bayu", T("Angin darat", "Onshore wind", "陆上风电"), 253], ["bayu", T("Angin lepas pantai", "Offshore wind", "海上风电"), 219],
  ["hidro", T("Tenaga air dan minihidro", "Hydropower and mini hydro", "水电和小水电"), 256], ["panas-bumi", T("Panas bumi", "Geothermal", "地热"), 256], ["bioenergi", T("Bioenergi", "Bioenergy", "生物能"), 256],
];
const PELATIHAN = [
  { id: "blk-plts", jenis: "blk", nama: T("Pelatihan PLTS di balai latihan kerja", "Solar PV training at public vocational training centres", "公共职业培训中心的光伏培训"), lokasi: ["Banda Aceh", "Lombok Timur", "Ambon", "Ternate"], provinsi: ["11", "52", "81", "82"], hal: "110" },
  { id: "smk-energi", jenis: "smk", nama: T("Program keahlian Teknik Energi Terbarukan di SMK, jumlahnya masih terbatas", "Renewable Energy Engineering programme at vocational high schools, still limited in number", "职业高中的可再生能源工程专业，数量仍有限"), lokasi: [], provinsi: [], hal: "110" },
  { id: "kampus", jenis: "kampus", nama: T("Perguruan tinggi yang disebut menyelenggarakan pendidikan terkait", "Universities named as offering related education", "被提及开设相关教育的高校"), lokasi: ["IPB", "UGM", "ITS", "Universitas Pertamina"], provinsi: [], hal: "110" },
];
const TAHAP = [
  [2025, 2029, T("Penguatan fondasi", "Strengthening the foundation", "夯实基础")], [2030, 2034, T("Akselerasi", "Acceleration", "加速")],
  [2035, 2039, T("Ekspansi global", "Global expansion", "全球拓展")], [2040, 2045, T("Keberlanjutan", "Sustainability", "可持续")],
];

export function bangun() {
  const jabatan = J.map(([sektor, id, en, zh, skkni, standar, tek], i) => ({ id: `kh-${String(i + 1).padStart(2, "0")}`, sektor, nama: T(id, en, zh), skkni, standar, teknologi: tek, hal: HAL[sektor], sumber_id: S }));
  const hitung = (k) => jabatan.filter((j) => j.skkni === k).length;
  return {
    lapis: "publik", dibangun_pada: TGL, jumlah: jabatan.length, tahun_dokumen: 2025, sektor: SEKTOR, jabatan,
    ringkas: { jabatan: jabatan.length, ada: hitung("ada"), belum: hitung("belum"), belum_spesifik: hitung("belum_spesifik") },
    angka: ANGKA,
    proyeksi: { tahun: TAHUN, hal: "65", satuan: "orang", skenario: PROYEKSI.map((p) => ({ id: p.id, nama: p.nama, tumbuh_pdb_persen: p.tumbuh_pdb, nilai: p.nilai, listrik_gas: { awal: p.listrik_gas[0], akhir: p.listrik_gas[1], hal: p.hal_sektor } })),
      asumsi: T("Proyeksi dokumen tahun 2025 dengan tabel input-output: koefisien tenaga kerja tetap, harga tetap, tanpa perubahan teknologi.", "A 2025 document projection using an input-output table: fixed labour coefficients, fixed prices, no technology change.", "2025年文件基于投入产出表的预测：劳动系数不变、价格不变、无技术变化。"), hal_asumsi: "57-61, 64", sumber_id: S },
    per_investasi: { satuan: "orang per Rp1 triliun", hal: "64, 68", baris: INVESTASI.map(([teknologi, nama, nilai]) => ({ teknologi, nama, nilai })), sumber_id: S,
      catatan: T("Perkiraan penyusun dokumen dari kajian luar negeri. Basisnya berbeda dari faktor kerja per MW yang dipakai pada perkiraan kebutuhan di halaman ini, jadi keduanya tidak dijumlahkan.", "An estimate by the document's authors drawn from international studies. Its basis differs from the per-MW job factors used for the demand estimate on this page, so the two are not added together.", "文件作者依据国外研究的估算。其口径与本页需求估算所用的每兆瓦就业系数不同，二者不相加。") },
    pelatihan: PELATIHAN.map((p) => ({ ...p, sumber_id: S })),
    tahap: TAHAP.map(([dari, sampai, nama]) => ({ dari, sampai, nama })), hal_tahap: "6",
    sumber: SUMBER,
    meta: { diperbarui: TGL, halaman: "halaman PDF", metode: "Diringkas dengan kata sendiri; status standar kompetensi sebagaimana dicatat dokumen tahun 2025, belum dicocokkan dengan daftar SKKNI terbaru.",
      celah: ["Dokumen tidak menulis nomor SKKNI, hanya nama bidangnya.", "Jumlah kebutuhan per jabatan tidak ada di dokumen; yang tersedia proyeksi per sektor ekonomi.", "Sebaran pekerja hijau per kabupaten hanya berupa peta gambar, jadi tidak diambil."] },
  };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const d = bangun();
  writeFileSync(new URL("../../public/data/kerja_hijau.json", import.meta.url), JSON.stringify(d) + "\n");
  console.log("kerja_hijau.json:", d.jumlah, "jabatan;", JSON.stringify(d.ringkas));
}
