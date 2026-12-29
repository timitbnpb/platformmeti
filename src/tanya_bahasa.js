// tanya_bahasa.js: padanan Inggris dan Mandarin untuk aturan alat data Tanya. Fungsi MURNI: pertanyaan diterjemahkan ke kata kunci
// Indonesia yang dikenali tanya_alat.js, dan saran lanjutan diterjemahkan balik. Kata yang tidak ada di daftar dibiarkan,
// sehingga alat tetap diam (tidak menebak). ponytail: daftar frasa, bukan penerjemah; tambah baris bila ada pertanyaan yang lolos.

const EN_TANDA = /\b(what|how|which|who|is|are|the|of|in|list|compare|projects?|regulations?|capacity|renewable|under|still)\b/;
const MATA = { north: "utara", south: "selatan", west: "barat", east: "timur", central: "tengah", southeast: "tenggara" };
const PULAU_EN = { java: "jawa", sumatra: "sumatera", sumatera: "sumatera", sulawesi: "sulawesi", kalimantan: "kalimantan", papua: "papua", maluku: "maluku", "nusa tenggara": "nusa tenggara" };
// urutan penting: frasa panjang lebih dulu
const EN = [
  [/\b(north|south|west|east|central|southeast) (java|sumatra|sumatera|sulawesi|kalimantan|papua|maluku|nusa tenggara)\b/g, (m, a, p) => `${PULAU_EN[p]} ${MATA[a]}`],
  [/\bjava\b/g, "jawa"], [/\bsumatra\b/g, "sumatera"],
  [/\b(presidential regulation)\b/g, "perpres"], [/\bgovernment regulation\b/g, "pp"],
  [/\b(\d{1,4}) of ((?:19|20)\d\d)\b/g, "$1 tahun $2"],
  [/\b(what is the issue with|what is the issue on)\b/g, "apa isu"],
  [/\bwhat is the status of\b/g, "apa status"],
  [/\bwhat is the capacity of\b/g, "berapa kapasitas"],
  [/\b(how much|how many|what is the|what s the|what is)\b/g, "berapa"],
  [/\belectrification ratio\b/g, "rasio elektrifikasi"], [/\brenewable energy\b|\brenewables?\b/g, "energi terbarukan"], [/\benergy mix\b|\bmix\b/g, "bauran"], [/\bshare\b/g, "porsi"],
  [/\brooftop solar\b/g, "plts atap"], [/\bsolar\b/g, "surya"], [/\bgeothermal\b/g, "panas bumi"], [/\bhydro ?power\b|\bhydro\b/g, "plta"], [/\bwind\b/g, "bayu"], [/\bbiomass\b/g, "biomassa"], [/\bnuclear\b/g, "nuklir"],
  [/\bunder construction\b/g, "konstruksi"], [/\b(operating|operational|in operation)\b/g, "beroperasi"], [/\bplanned\b/g, "rencana"],
  [/\b(still in force|still valid)\b/g, "masih berlaku"], [/\b(in force|in effect)\b/g, "berlaku"], [/\brevoked\b/g, "dicabut"],
  [/\b(are |is )?installed\b/g, "terpasang"], [/\b(are )?(recorded|listed)\b/g, "tercatat"], [/\b(are )?tracked\b/g, "terlacak"],
  [/\bthis project\b/g, "proyek ini"], [/\bthis regulation\b/g, "regulasi ini"],
  [/\bprojects?\b/g, "proyek"], [/\bregulations?\b|\brules?\b/g, "regulasi"], [/\bcapacity\b/g, "kapasitas"], [/\bpotential\b/g, "potensi"], [/\btarget\b/g, "target"],
  [/\bcoal prices?\b/g, "harga batubara"], [/\bpower plants?\b/g, "pembangkit"], [/\bsolar\b/g, "surya"], [/\bmodules?\b/g, "modul"], [/\bsuppliers?\b/g, "pemasok"], [/\blargest\b/g, "terbesar"], [/\bworld\b/g, "dunia"],
  [/\bcompare\b/g, "bandingkan"], [/\blist( of)?\b/g, "daftar"], [/\b(govern|governs|regulate|regulates)\b/g, "mengatur"], [/\bwhich\b/g, "apa"], [/\bwho( are)?\b/g, "siapa"],
  [/\band\b/g, "dan"], [/\bin\b/g, "di"], [/\b(not|without)\b/g, "tidak"], [/\b(except|excluding)\b/g, "kecuali"], [/\boutside\b/g, "luar"], [/\bis\b/g, "apakah"],
  [/\b(the|of|a|an|are|for|with|does|do)\b/g, ""],
];
const ZH = Object.entries({
  "西爪哇": "jawa barat", "中爪哇": "jawa tengah", "东爪哇": "jawa timur", "北苏门答腊": "sumatera utara", "西苏门答腊": "sumatera barat", "南苏门答腊": "sumatera selatan",
  "南苏拉威西": "sulawesi selatan", "北苏拉威西": "sulawesi utara", "中苏拉威西": "sulawesi tengah", "东加里曼丹": "kalimantan timur", "西加里曼丹": "kalimantan barat", "南加里曼丹": "kalimantan selatan",
  "爪哇": "jawa", "苏门答腊": "sumatera", "苏拉威西": "sulawesi", "加里曼丹": "kalimantan", "巴布亚": "papua", "巴厘": "bali", "亚齐": "aceh", "廖内": "riau", "雅加达": "jakarta", "日惹": "yogyakarta",
  "这个项目": "proyek ini", "这项法规": "regulasi ini", "是否仍然有效": "masih berlaku", "仍然有效": "masih berlaku", "现行": "berlaku", "有效": "berlaku", "已废止": "dicabut",
  "可再生能源": "energi terbarukan", "装机容量": "kapasitas terpasang", "电气化率": "rasio elektrifikasi", "占比": "bauran", "屋顶光伏": "plts atap", "太阳能": "surya", "光伏": "plts", "地热": "panas bumi", "水电": "plta", "风电": "bayu", "核电": "nuklir", "生物质": "biomassa",
  "在建": "konstruksi", "运营中": "beroperasi", "规划中": "rencana", "总统条例": "perpres", "法规": "regulasi", "规范": "mengatur", "项目": "proyek", "清单": "daftar", "列表": "daftar", "潜力": "potensi", "目标": "target", "容量": "kapasitas", "状态": "status",
  "煤价": "harga batubara", "电厂": "pembangkit", "问题": "isu", "组件": "modul", "供应商": "pemasok", "全球": "dunia", "最大": "terbesar", "记录了": "tercatat", "跟踪了": "terlacak", "比较": "bandingkan",
  "有哪些": "siapa", "哪些": "apa", "是什么": "apa", "是多少": "berapa", "多少": "berapa", "不": "tidak", "除": "kecuali", "以外": "luar", "和": "dan", "与": "dan", "的": "", "个": "",
}).sort((a, b) => b[0].length - a[0].length);

export const masihHan = (s) => /\p{Script=Han}/u.test(s);

/** Pertanyaan Inggris/Mandarin menjadi kata kunci Indonesia; pertanyaan Indonesia dikembalikan apa adanya. */
export function keIndonesia(q) {
  let s = String(q ?? "").normalize("NFKC").toLowerCase();
  const han = masihHan(s);
  if (!han && !EN_TANDA.test(s)) return q;
  s = s.replace(/['’]s\b/g, "").replace(/[?!.。、]/g, " ");
  if (han) {
    s = s.replace(/((?:19|20)\d\d)\s*年第\s*(\d{1,4})\s*号总统条例/g, " perpres $2 tahun $1 ");
    for (const [zh, id] of ZH) s = s.replaceAll(zh, ` ${id} `);
  } else for (const [re, id] of EN) s = s.replace(re, id);
  return s.replace(/\s+/g, " ").trim();
}

// Saran lanjutan dari alat data: kalimat tetap atau berpola nama provinsi.
const SARAN = [
  [/^Berapa bauran energi terbarukan\?$/, "What is the renewable energy mix?", "可再生能源占比是多少？"],
  [/^Berapa kapasitas surya terpasang\?$/, "How much solar capacity is installed?", "太阳能装机容量是多少？"],
  [/^Berapa target RUPTL 2034\?$/, "What is the RUPTL 2034 target?", "RUPTL 2034 的目标是多少？"],
  [/^Berapa proyek terlacak\?$/, "How many projects are tracked?", "跟踪了多少个项目？"],
  [/^Berapa rasio elektrifikasi\?$/, "What is the electrification ratio?", "电气化率是多少？"],
  [/^Berapa regulasi berlaku tercatat\?$/, "How many regulations in force are recorded?", "记录了多少现行法规？"],
  [/^Regulasi PLTS atap yang berlaku$/, "Rooftop solar regulations in force", "现行屋顶光伏法规"],
  [/^Apakah PP 40 tahun 2025 masih berlaku\?$/, "Is PP 40 of 2025 still in force?", "PP 40 tahun 2025 是否仍然有效？"],
  [/^Proyek panas bumi yang sedang konstruksi$/, "Geothermal projects under construction", "在建的地热项目"],
  [/^Proyek panas bumi di (.+)$/, "Geothermal projects in $1", "$1的地热项目"],
  [/^Proyek surya di (.+)$/, "Solar projects in $1", "$1的太阳能项目"],
  [/^Proyek energi terbarukan di (.+)$/, "Renewable energy projects in $1", "$1的可再生能源项目"],
  [/^Proyek di (.+)$/, "Projects in $1", "$1的项目"],
  [/^Rasio elektrifikasi (.+)$/, "Electrification ratio of $1", "$1的电气化率"],
  [/^Potensi panas bumi (.+)$/, "Geothermal potential of $1", "$1的地热潜力"],
  [/^Bandingkan (.+) dan (.+)$/, "Compare $1 and $2", "比较$1和$2"],
];
export function saranBahasa(saran = [], bahasa) {
  const i = { en: 1, zh: 2 }[bahasa];
  return !i ? saran : saran.map((s) => { const p = SARAN.find(([re]) => re.test(s)); return p ? s.replace(p[0], p[i]) : s; });
}
