#!/usr/bin/env node
// public/data/papan_tender.json: papan tender energi terbarukan (K-9 PENGETAHUAN-MITRA). Tiap baris: pemberi, jadwal, batas waktu,
// syarat pokok, tautan resmi, dan sumber terbuka. Baris yang merujuk putaran di public/data/lelang.json mewarisi teknologi, kapasitas,
// dan lokasinya (lelang.json hanya dibaca). Status terbuka atau arsip TIDAK ditulis di sini: layar menghitungnya dari batas waktu
// terhadap tanggal hari ini (public/lelang_papan_hitung.js), jadi tender lewat batas pindah sendiri.
// Hanya tender yang punya sumber publik. Tanpa jaringan. Jalankan: node scripts/pipa/papan_tender.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const TGL = "2026-12-25";
const T = (id, en, zh) => ({ id, en, zh });
const RESMI = {
  genesis: { nama: "Aplikasi Genesis, Ditjen EBTKE Kementerian ESDM", url: "https://genesis.ebtke.esdm.go.id/" },
  eproc: { nama: "Pengadaan elektronik PLN", url: "https://eproc.pln.co.id/" },
  ungm: { nama: "Pengumuman di United Nations Global Marketplace", url: "https://www.ungm.org/Public/Notice/297929" },
};
const SYARAT_USAHA = T("Peserta berupa badan usaha atau konsorsium.", "Bidders are business entities or consortia.", "投标人须为企业或联合体。");

export const BARIS = [
  { id: "ranau-ulang-2026", putaran_id: "lel_tdw_wkp_danau_ranau", judul: T("Lelang ulang wilayah kerja panas bumi Danau Ranau", "Re-tender of the Danau Ranau geothermal working area", "达瑙拉瑙地热工作区重新招标"),
    pemberi: "Kementerian ESDM", jenis: "lelang_pemerintah", teknologi: "panas-bumi", kapasitas_mw: 40, lokasi: "Sumatera Selatan dan Lampung", provinsi: ["16", "18"],
    buka: "2026-12-21", tenggat: "2027-01-25", tenggat_ket: T("Batas pengambilan formulir pendaftaran", "Deadline to collect registration forms", "领取报名表截止日"),
    jadwal: [{ tanggal: "2026-12-21", ket: T("Pengambilan formulir pendaftaran dibuka", "Registration form collection opens", "开始领取报名表") }, { tanggal: "2027-01-25", ket: T("Pengambilan formulir pendaftaran ditutup", "Registration form collection closes", "停止领取报名表") }],
    syarat: [SYARAT_USAHA, T("Pelelangan memakai tahap prakualifikasi.", "The tender uses a prequalification stage.", "招标设资格预审阶段。"), T("Pendaftaran lewat aplikasi Genesis.", "Registration is through the Genesis application.", "通过Genesis系统报名。")],
    tautan_resmi: RESMI.genesis, tingkat_bukti: "media",
    sumber: [{ penerbit: "Warta Ekonomi", judul: "ESDM lelang ulang panas bumi Danau Ranau, potensinya 40 MW", url: "https://wartaekonomi.co.id/read656376/esdm-lelang-ulang-panas-bumi-danau-ranau-potensinya-40-mw", terbit: "2026-12-22" },
      { penerbit: "RMOL", judul: "Mangkrak sejak 2011, proyek panas bumi Danau Ranau kembali dilelang", url: "https://rmol.id/read/2026/12/22/732665/mangkrak-sejak-2011-proyek-panas-bumi-danau-ranau-kembali-dilelang", terbit: "2026-12-22" }],
    catatan: T("Batas pemasukan dokumen penawaran belum disebut di sumber terbuka.", "The bid submission deadline is not yet stated in open sources.", "公开来源尚未说明投标文件提交截止日。") },
  { id: "ranau-2026-11", putaran_id: "lel_tdw_wkp_danau_ranau", judul: T("Lelang wilayah kerja panas bumi Danau Ranau, putaran November 2026", "Danau Ranau geothermal working area tender, November 2026 round", "达瑙拉瑙地热工作区招标，2026年11月轮次"),
    pemberi: "Kementerian ESDM", jenis: "lelang_pemerintah", teknologi: "panas-bumi", kapasitas_mw: 40, lokasi: "Sumatera Selatan dan Lampung", provinsi: ["16", "18"],
    buka: "2026-11-26", tenggat: "2026-12-15", tenggat_ket: T("Batas pemasukan dokumen persyaratan, pukul 12.00 WIB", "Deadline to submit requirement documents, 12.00 Western Indonesia Time", "资格文件提交截止，印尼西部时间12:00"),
    jadwal: [{ tanggal: "2026-11-26", ket: T("Pengambilan formulir dan pendaftaran dibuka", "Form collection and registration open", "开始领取表格并报名") }, { tanggal: "2026-12-15", ket: T("Pendaftaran dan pemasukan dokumen ditutup", "Registration and document submission close", "报名和文件提交截止") }],
    syarat: [T("Badan usaha atau konsorsium berpengalaman di panas bumi, migas, mineral, batu bara, pembangkitan listrik, atau jasa penunjangnya.", "Business entities or consortia with experience in geothermal, oil and gas, minerals, coal, power generation or related services.", "具有地热、油气、矿产、煤炭、发电或相关服务经验的企业或联合体。"),
      T("Jaminan lelang Rp1 miliar.", "Bid bond of Rp1 billion.", "投标保证金10亿印尼盾。"), T("Dokumen dimasukkan lewat aplikasi Genesis.", "Documents are submitted through the Genesis application.", "通过Genesis系统提交文件。")],
    tautan_resmi: RESMI.genesis, tingkat_bukti: "media",
    sumber: [{ penerbit: "Kontan", judul: "Kementerian ESDM buka lelang WKP Danau Ranau, tawarkan pengembangan panas bumi 40 MWe", url: "https://industri.kontan.co.id/news/kementerian-esdm-buka-lelang-wkp-danau-ranau-tawarkan-pengembangan-panas-bumi-40-mwe", terbit: "2026-11-29" }],
    catatan: T("Wilayah ini dilelang ulang mulai 21 Desember 2026.", "This area was re-tendered starting 21 December 2026.", "该区域自2026年12月21日起重新招标。") },
  { id: "giga-mentari-1", putaran_id: "lel_giga_mentari1", judul: T("GIGA ONE: PLTS Mentari Nusantara I, 22 lokasi", "GIGA ONE: Mentari Nusantara I solar, 22 sites", "GIGA ONE：Mentari Nusantara I光伏，22个场址"),
    pemberi: "PLN", jenis: "pemilihan_langsung", teknologi: "surya", kapasitas_mw: 1225, lokasi: "Sumatera, Kalimantan, Jawa, Sulawesi, Nusa Tenggara Barat, Maluku, dan Papua", provinsi: [],
    buka: "2026-04-30", tenggat: "2026-06-15", tenggat_ket: T("Batas pemasukan proposal menurut pemberitaan", "Proposal deadline as reported", "据报道的方案提交截止日"),
    jadwal: [{ tanggal: "2026-04-30", ket: T("Tender dimulai", "Tender begins", "招标启动") }, { tanggal: "2026-06-15", ket: T("Batas pemasukan proposal", "Proposal deadline", "方案提交截止") }],
    syarat: [T("Pengembang listrik swasta yang masuk daftar penyedia terseleksi PLTS PLN, dari dalam atau luar negeri.", "Independent power producers on PLN's selected solar provider list, domestic or foreign.", "列入PLN光伏入围供应商名单的国内外独立发电商。"), T("Peserta boleh menawar lebih dari satu paket sampai batas kapasitas.", "Bidders may bid for more than one package up to a capacity limit.", "投标人可在容量上限内投多个标包。")],
    tautan_resmi: RESMI.eproc, tingkat_bukti: "media",
    sumber: [{ penerbit: "Kontan", judul: "PLN luncurkan Giga One PLTS 1,22 GW, catat jadwal tender dan target proyeknya", url: "https://industri.kontan.co.id/news/pln-luncurkan-giga-one-plts-122-gw-catat-jadwal-tender-dan-target-proyeknya", terbit: "2026-05-04" },
      { penerbit: "pv magazine", judul: "Indonesia tenders 1.2 GW of solar", url: "https://www.pv-magazine.com/2026/05/05/indonesia-tenders-1-2-gw-of-solar/", terbit: "2026-05-05" }],
    catatan: T("Dua sumber berbeda: Kontan menulis batas proposal 15 Juni 2026, sedangkan pv magazine pada 5 Mei 2026 menulis batas waktunya belum diumumkan.", "Two sources differ: Kontan reports a proposal deadline of 15 June 2026, while pv magazine on 5 May 2026 wrote that the deadline had not been announced.", "两个来源不一致：Kontan称方案截止日为2026年6月15日，而pv magazine在2026年5月5日称截止日尚未公布。") },
  { id: "giga-bayu-1", putaran_id: null, judul: T("GIGA ONE: PLTB Bayu Nusantara I, 14 proyek", "GIGA ONE: Bayu Nusantara I wind, 14 projects", "GIGA ONE：Bayu Nusantara I风电，14个项目"),
    pemberi: "PLN", jenis: "pemilihan_langsung", teknologi: "bayu", kapasitas_mw: 1275, lokasi: "Delapan provinsi, sebagian besar di Jawa", provinsi: [],
    rencana: true, buka: "2027-01", tenggat: null, tenggat_ket: null,
    jadwal: [{ tanggal: "2027-01", ket: T("Rencana peluncuran tender", "Planned tender launch", "计划启动招标") }],
    syarat: [T("Pemilihan lewat daftar penyedia terseleksi PLN.", "Selection is through PLN's selected provider list.", "通过PLN入围供应商名单遴选。"), T("Mencakup PLTB dan PLTB dengan baterai.", "Covers wind plants and wind plants with batteries.", "涵盖风电以及配储风电。")],
    tautan_resmi: RESMI.eproc, tingkat_bukti: "media",
    sumber: [{ penerbit: "SolarQuarter", judul: "Indonesia's PLN to launch 1,275 MW gigawatt-scale wind energy tender in January 2027", url: "https://solarquarter.com/2026/12/18/indonesias-pln-to-launch-1275-mw-gigawatt-scale-wind-energy-tender-in-january-2027/", terbit: "2026-12-18" },
      { penerbit: "Kontan", judul: "AEAI: program PLTB Bayu Nusantara I sekitar 1 GW telah masuk rencana pengadaan PLN", url: "https://industri.kontan.co.id/news/aeai-program-pltb-bayu-nusantara-i-sekitar-1-gw-telah-masuk-rencana-pengadaan-pln", terbit: "2026-12-06" }],
    catatan: T("Dua sumber berbeda soal kapasitas: SolarQuarter menulis 1.275 MW, sedangkan Kontan mengutip asosiasi angin yang menyebut sekitar 1 GW. Tender belum dibuka dan batas waktunya belum diumumkan.", "Two sources differ on capacity: SolarQuarter reports 1,275 MW, while Kontan quotes the wind association at about 1 GW. The tender has not opened and no deadline has been announced.", "两个来源的容量不一致：SolarQuarter称1,275兆瓦，而Kontan引述风能协会称约1吉瓦。招标尚未开始，截止日尚未公布。") },
  { id: "undp-idn-00829", putaran_id: null, judul: T("Perluasan PLTS 8 kWp dengan baterai, mesin es balok, dan perahu listrik", "8 kWp solar PV expansion with battery, block ice machine and electric boat", "8千瓦峰值光伏扩建及电池、块冰机和电动船"),
    pemberi: "UNDP Indonesia", jenis: "permintaan_penawaran", teknologi: "surya", kapasitas_mw: 0.008, lokasi: "Sulawesi Tenggara", provinsi: ["74"],
    buka: "2026-04-16", tenggat: "2026-05-08", tenggat_ket: T("Batas pemasukan penawaran, pukul 17.00 WIB", "Quotation deadline, 17.00 Western Indonesia Time", "报价截止，印尼西部时间17:00"),
    jadwal: [{ tanggal: "2026-04-16", ket: T("Pengumuman terbit", "Notice published", "公告发布") }, { tanggal: "2026-05-08", ket: T("Batas pemasukan penawaran", "Quotation deadline", "报价截止") }],
    syarat: [T("Permintaan penawaran harga dengan nomor rujukan UNDP-IDN-00829.", "Request for quotation with reference number UNDP-IDN-00829.", "询价，编号UNDP-IDN-00829。"), T("Penyedia terdaftar di United Nations Global Marketplace.", "Suppliers are registered on the United Nations Global Marketplace.", "供应商须在联合国全球采购市场注册。")],
    tautan_resmi: RESMI.ungm, tingkat_bukti: "resmi",
    sumber: [{ penerbit: "United Nations Global Marketplace", judul: "Provision of Solar PV Expansion, Direct Cooling Block Ice Machine, Electric Boat", url: "https://www.ungm.org/Public/Notice/297929", terbit: "2026-04-16" }],
    catatan: null },
];

export function periksa(baris, putaranAda) {
  const g = [], id = new Set(), iso = /^\d{4}-\d{2}(-\d{2})?$/;
  for (const b of baris) {
    const p = (m) => g.push(`${b.id}: ${m}`);
    if (id.has(b.id)) p("id ganda"); id.add(b.id);
    if (!b.sumber?.length || b.sumber.some((s) => !/^https:\/\//.test(s.url) || /antaranews/.test(s.url) || !/^\d{4}-\d{2}-\d{2}$/.test(s.terbit))) p("sumber publik wajib (https, bertanggal, bukan antaranews)");
    if (!/^https:\/\//.test(b.tautan_resmi?.url || "")) p("tautan resmi wajib");
    if (!b.pemberi) p("pemberi kosong");
    if (b.tenggat != null && !/^\d{4}-\d{2}-\d{2}$/.test(b.tenggat)) p("tenggat bukan tanggal");
    if (b.tenggat && !b.tenggat_ket) p("tenggat tanpa keterangan");
    if (!b.tenggat && !b.catatan) p("tanpa tenggat wajib bercatatan");
    if (b.buka && !iso.test(b.buka)) p("buka bukan tanggal");
    if (b.buka && b.tenggat && b.buka > b.tenggat) p("buka sesudah tenggat");
    if (!b.jadwal?.length || b.jadwal.some((j) => !iso.test(j.tanggal))) p("jadwal kosong atau tidak bertanggal");
    if (!b.syarat?.length) p("syarat pokok kosong");
    if (b.putaran_id && !putaranAda.has(b.putaran_id)) p("putaran tidak ada di lelang.json");
    for (const x of [b.judul, b.tenggat_ket, b.catatan, ...b.syarat, ...b.jadwal.map((j) => j.ket)]) if (x && !(x.id && x.en && x.zh)) p("teks tidak tiga bahasa");
  }
  return g;
}
export function bangun(lelang) {
  const g = periksa(BARIS, new Set(lelang.putaran.map((p) => p.id)));
  if (g.length) throw new Error(g.join("\n"));
  const baris = BARIS.map((b) => ({ rencana: false, ...b, tanggal_periksa: TGL })).sort((a, z) => a.id.localeCompare(z.id));
  return { lapis: "publik", dibangun_pada: TGL, jumlah: baris.length, baris,
    meta: { diperbarui: TGL, aturan: "Hanya tender bersumber publik. Terbuka atau arsip dihitung di layar dari batas waktu terhadap tanggal hari ini (WIB).",
      celah: ["Portal pengadaan PLN dan LPSE memerlukan akun, jadi dokumen tender tidak dibaca; jadwal diambil dari pengumuman dan pemberitaan.", "Pengadaan pemerintah daerah belum tercakup.", "Batas waktu dari pemberitaan bisa berubah; periksa tautan resmi sebelum mendaftar."] } };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const d = bangun(JSON.parse(readFileSync(new URL("../../public/data/lelang.json", import.meta.url), "utf8")));
  writeFileSync(new URL("../../public/data/papan_tender.json", import.meta.url), JSON.stringify(d) + "\n");
  console.log("papan_tender.json:", d.jumlah, "tender");
}
