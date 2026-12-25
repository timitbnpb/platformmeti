import { n, TEK, nama, num, jumlah, persen, median, turun, kelompok, silang, cacah } from "./alat.js";

const BUKTI = [["resmi", n("Resmi", "Official", "官方")], ["media", n("Media", "Media", "媒体")], ["pihak3", n("Pihak ketiga", "Third party", "第三方")], ["sendiri", n("Kata pihak", "Self reported", "自述")], ["lain", n("Lainnya", "Other", "其他")]];
const golong = (s) => (s === "resmi" || s === "primer" ? "resmi" : s === "media" ? "media" : s === "via-pihak-ketiga" ? "pihak3" : s === "kata-pihak" || s === "situs-sendiri" ? "sendiri" : s ? "lain" : "");
const SET = [["proyek.json", "baris", n("Proyek", "Projects", "项目")], ["lelang.json", "putaran", n("Lelang", "Auctions", "招标")], ["pendanaan.json", "pendanaan", n("Pendanaan", "Funding", "融资")], ["organisasi.json", "baris", n("Organisasi", "Organisations", "机构")],
  ["tkdn_produk.json", "baris", n("Produk TKDN", "Local content products", "本地化产品")], ["isu.json", "baris", n("Isu", "Issues", "议题")], ["kalender.json", "baris", n("Agenda", "Events", "活动")], ["transaksi.json", "baris", n("Transaksi", "Deals", "交易")], ["komitmen_iklim.json", "baris", n("Komitmen iklim", "Climate pledges", "气候承诺")], ["obligasi_hijau.json", "baris", n("Obligasi hijau", "Green bonds", "绿色债券")]];

export const hitung = {
  "kelengkapan-provinsi": (d) => {
    const baris = d["indeks.json"].provinsi.map((x) => ({ kode: x.kode, label: x.nama, v: num(x.kelengkapan) * 100 }));
    return { baris: baris.toSorted((a, z) => a.v - z.v), ringkas: { nilai: median(baris.map((x) => x.v)) } };
  },
  /* p.kini = tanggal hari ini (YYYY-MM-DD); tanpa itu dipakai tanggal catatan dibuat */
  kesegaran: (d, p = {}) => {
    const kini = Date.parse(p.kini ?? d["kesegaran.json"].dibangun_pada);
    const baris = turun(d["kesegaran.json"].dataset.map((x) => ({ label: x.kunci.replaceAll("_", " "), v: Math.round((kini - Date.parse(x.dibangun)) / 864e5) })).filter((x) => Number.isFinite(x.v)));
    return { baris, ringkas: { nilai: baris[0]?.v ?? 0, nama: baris[0]?.label } };
  },
  "bukti-per-data": (d) => {
    const b = SET.flatMap(([f, k, label]) => d[f][k].map((x) => ({ label, g: golong(x.tingkat_bukti ?? x.bukti ?? x.sumber?.[0]?.tingkat_bukti ?? x.sumber?.tingkat_bukti) })).filter((x) => x.g));
    const m = silang(b, (x) => x.label, (x) => x.g);
    return { baris: [...m].flatMap(([label, r]) => BUKTI.map(([k, v]) => ({ label, kolom: v, v: num(r[k]) }))), ringkas: { nilai: persen(b.filter((x) => x.g === "resmi").length, b.length), nama: `${b.length}` } };
  },
  "presisi-lokasi": (d) => {
    const P = [["titik_persis", n("Titik persis", "Exact point", "精确点位")], ["kabupaten", n("Kabupaten", "Regency", "县级")], ["provinsi", n("Provinsi", "Province", "省级")]];
    const b = d["proyek_terpadu.json"].baris;
    const m = silang(b, (x) => x.tek, (x) => x.presisi);
    return { baris: cacah(b, (x) => x.tek).filter(([, c]) => c > 1).flatMap(([t]) => P.map(([k, v]) => ({ label: nama(TEK, t), kolom: v, v: num(m.get(t)?.[k]) }))), ringkas: { nilai: persen(b.filter((x) => x.presisi === "titik_persis").length, b.length), nama: `${b.length}` } };
  },
  "katalog-tema": (d) => {
    const T = { teknologi: n("Teknologi", "Technology", "技术"), proyek: n("Proyek", "Projects", "项目"), kebijakan: n("Kebijakan", "Policy", "政策"), kabar: n("Kabar", "News", "资讯"), meti: n("METI", "METI", "METI"), data: n("Data platform", "Platform data", "平台数据"), listrik: n("Listrik", "Power", "电力"), pembangkit: n("Pembangkit", "Plants", "电厂"), karbon: n("Karbon", "Carbon", "碳"), keuangan: n("Keuangan", "Finance", "金融"), regulasi: n("Regulasi", "Regulation", "法规"), wilayah: n("Wilayah", "Regions", "地区"), pelaku: n("Pelaku", "Actors", "主体"), pengetahuan: n("Pengetahuan", "Knowledge", "知识"), lainnya: n("Lainnya", "Other", "其他") };
    const baris = turun([...kelompok(d["katalog_data.json"].berkas, (x) => x.tema)].map(([t, r]) => ({ label: T[t] ?? t, v: jumlah(r, (x) => x.baris), berkas: r.length })));
    return { baris, kolom: [{ k: "v", judul: n("Baris data", "Data rows", "数据行") }, { k: "berkas", judul: n("Berkas", "Files", "文件") }], ringkas: { nilai: jumlah(baris, (x) => x.v), nama: `${jumlah(baris, (x) => x.berkas)}` } };
  },
  "beda-sumber": (d) => {
    const b = d["rekonsiliasi.json"].besaran.filter((x) => Number.isFinite(x.selisih_rel));
    const baris = turun(b.map((x) => ({ label: n(x.nama.id, x.nama.en, x.nama.en), v: x.selisih_rel * 100 })));
    return { baris, ringkas: { nilai: baris[0]?.v ?? 0, nama: baris[0]?.label } };
  },
};
