import { n, kunci, TEK, nama, num, jumlah, turun, kelompok, pipeline, cacah, tersepi } from "./alat.js";

const UNIT = { penasihat: n("Dewan Penasihat", "Advisory Board", "顾问委员会"), dewan: kunci("ra.l.dewan"), ketum: n("Ketua Umum", "Chair", "会长"), waketum: n("Wakil Ketua Umum", "Vice Chairs", "副会长"), bendahara: n("Bendahara", "Treasury", "财务"), sekjen: n("Sekretariat Jenderal", "Secretariat General", "秘书长处"), eksekutif: n("Direktorat Eksekutif", "Executive Office", "执行办公室"), komite: n("Komite", "Committees", "专门委员会"), institute: n("METI Institute", "METI Institute", "METI 学院"), wilayah: n("Koordinator Wilayah", "Regional Coordinators", "地区协调员"), muda: n("METI Muda", "Young METI", "青年 METI"), sdu: n("Satuan Dukungan Usaha", "Business Support Units", "业务支持单元"), staf: n("Staf", "Staff", "工作人员") };

export const hitung = {
  "kursi-pengurus": (d) => {
    const baris = Object.entries(d["pengurus-meti.json"].unit).map(([k, r]) => ({ label: UNIT[k] ?? k, v: r.length, isi: r.filter((x) => x.nama && !x.kosong).length, kosong: r.filter((x) => !x.nama || x.kosong).length }));
    return { baris: turun(baris), kolom: [{ k: "v", judul: n("Kursi", "Seats", "席位") }, { k: "isi", judul: n("Terisi", "Filled", "已任") }, { k: "kosong", judul: n("Kosong", "Vacant", "空缺") }], ringkas: { nilai: jumlah(baris, (x) => x.kosong), nama: `${jumlah(baris, (x) => x.v)}` } };
  },
  "anggota-vs-proyek": (d) => {
    const pr = kelompok(pipeline(d["proyek_terpadu.json"].baris), (x) => x.prov_kode);
    const semua = d["meti-wilayah.json"].provinsi.map((x) => ({ label: x.nama, v: jumlah(pr.get(x.kode) ?? [], (p) => p.mw), org: num(x.organisasi) }));
    const baris = turun(semua.filter((x) => x.v > 0)).slice(0, 15);
    return { baris, kolom: [{ k: "v", judul: kunci("ra.l.pipeline_mw") }, { k: "org", judul: n("Anggota organisasi METI", "METI organisation members", "METI 机构会员") }], ringkas: { nilai: semua.filter((x) => x.v > 0 && !x.org).length, nama: `${semua.filter((x) => x.v > 0).length}` } };
  },
  "perhatian-meti": (d) => {
    const topik = new Map(cacah(d["siaran_pers.json"].baris.flatMap((x) => x.topik ?? []), (x) => x));
    const pr = kelompok(pipeline(d["proyek_terpadu.json"].baris), (x) => x.tek);
    const baris = ["surya", "hidro", "panas-bumi", "bayu", "bioenergi", "biomassa-sampah", "penyimpanan", "nuklir"].map((t) => ({ label: nama(TEK, t), x: topik.get(t) ?? 0, y: jumlah(pr.get(t) ?? [], (r) => r.mw) }));
    const sunyi = tersepi(baris);
    return { baris, sorot: [sunyi.label], sumbu: { x: n("Siaran METI bertopik", "METI releases on topic", "METI 相关发布"), y: kunci("ra.l.pipeline_mw") }, ringkas: { nilai: sunyi.y / 1000, nama: sunyi.label } };
  },
  "iuran-anggota": (d) => {
    const baris = d["keanggotaan.json"].kategori.filter((x) => x.iuran_awal > 0).map((x) => ({ label: n(x.nama.id, x.nama.en, x.nama.en), v: x.iuran_awal / 1000 }));
    return { baris: turun(baris), ringkas: { nilai: Math.min(...baris.map((x) => x.v)), nama: `${baris.length}` } };
  },
  "roadmap-kapasitas": (d) => {
    const R = d["roadmap.json"].NASIONAL;
    const baris = R.tahun.map((th, i) => ({ label: String(th), historis: R.historis[i], ruptl: R.ruptl[i], ambisi: R.ambisi[i] }));
    return { baris, seri: [{ k: "historis", nama: n("Laju historis", "Historical pace", "历史速度") }, { k: "ruptl", nama: n("RUPTL", "RUPTL", "RUPTL") }, { k: "ambisi", nama: n("Ambisi roadmap", "Roadmap ambition", "路线图目标") }], ringkas: { nilai: baris.at(-1).ambisi - baris.at(-1).historis, nama: n(`tahun ${baris.at(-1).label}`, `year ${baris.at(-1).label}`, `${baris.at(-1).label}年`) } };
  },
  "roadmap-anggaran": (d) => {
    const P = d["roadmap.json"].PROGRAM;
    const baris = turun(P.map((x) => ({ label: `${x.id} ${x.nama}`, v: num(x.anggaran) })).filter((x) => x.v > 0));
    return { baris, ringkas: { nilai: jumlah(baris, (x) => x.v) / 1000, nama: `${baris.length}` } };
  },
};
