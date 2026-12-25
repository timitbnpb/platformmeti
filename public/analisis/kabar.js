import { n, kunci, PROV, TEK, nama, jumlah, persen, median, turun, kelompok, silang, pipeline, cacah, tersepi } from "./alat.js";

const KATA = { hidro: /plta|pltm|tenaga air|hydro ?(power|electric)|\bhidro\b/i, "panas-bumi": /panas bumi|geothermal|pltp/i, bayu: /pltb\b|(tenaga|energi) (bayu|angin)|\bwind (power|farm|energy|turbine)/i, bioenergi: /bioenergi|biomass|biodiesel|bioetanol|biogas/i, "biomassa-sampah": /sampah|psel|pltsa|waste/i, penyimpanan: /baterai|battery|bess|penyimpanan/i, nuklir: /nuklir|nuclear|pltn/i };
/* "solar" dalam judul Indonesia berarti bahan bakar diesel, jadi hanya dihitung pada judul Inggris atau bila jelas soal panel. */
export const judulSurya = (x) => /surya|plts|\bsolar (panel|cell|pv)\b/i.test(x.judul) || (x.bahasa === "en" && /\bsolar\b/i.test(x.judul));
const COCOK = { surya: judulSurya, ...Object.fromEntries(Object.entries(KATA).map(([t, re]) => [t, (x) => re.test(x.judul)])) };

export const hitung = {
  "berita-vs-proyek": (d) => {
    const berita = d["berita.json"].baris.flatMap((x) => [...new Set((x.wilayah ?? []).map((w) => w.prov))]);
    const c = new Map(cacah(berita, (x) => x));
    const pr = kelompok(pipeline(d["proyek_terpadu.json"].baris), (x) => x.prov);
    const baris = [...new Set([...c.keys(), ...pr.keys()])].map((p) => ({ label: p, x: c.get(p) ?? 0, y: jumlah(pr.get(p) ?? [], (r) => r.mw) }));
    const sunyi = tersepi(baris);
    return { baris, median: true, sorot: [sunyi.label], sumbu: { x: n("Jumlah berita", "News items", "新闻条数"), y: kunci("ra.l.pipeline_mw") },
      ringkas: { nilai: sunyi.y, nama: sunyi.label } };
  },
  "isu-vs-proyek": (d) => {
    const isu = new Map(cacah(d["isu.json"].baris.filter((x) => x.status === "aktif").flatMap((x) => [...new Set(x.prov ?? [])]), (x) => x));
    const pr = kelompok(pipeline(d["proyek_terpadu.json"].baris), (x) => x.prov_kode);
    const baris = [...new Set([...isu.keys(), ...pr.keys()])].filter((k) => PROV[k]).map((k) => ({ label: PROV[k], x: isu.get(k) ?? 0, y: jumlah(pr.get(k) ?? [], (r) => r.mw) }));
    const mx = median(baris.map((b) => b.x)), my = median(baris.map((b) => b.y));
    const ramai = turun(baris.filter((b) => b.x > mx && b.y > my), (b) => b.x);
    return { baris, median: true, sorot: ramai.map((b) => b.label), sumbu: { x: n("Isu aktif", "Active issues", "活跃议题"), y: kunci("ra.l.pipeline_mw") },
      ringkas: { nilai: ramai.length, nama: ramai.slice(0, 3).map((b) => b.label).join(", ") } };
  },
  "media-teratas": (d) => {
    const b = d["berita.json"].baris, c = cacah(b, (x) => x.media);
    return { baris: c.slice(0, 12).map(([label, v]) => ({ label, v })), ringkas: { nilai: persen(jumlah(c.slice(0, 10), (x) => x[1]), b.length), nama: `${c.length}` } };
  },
  "perhatian-teknologi": (d) => {
    const judul = d["berita.json"].baris;
    const pr = kelompok(pipeline(d["proyek_terpadu.json"].baris), (x) => x.tek);
    const baris = Object.entries(COCOK).map(([t, cocok]) => ({ label: nama(TEK, t), x: judul.filter(cocok).length, y: jumlah(pr.get(t) ?? [], (r) => r.mw) }));
    const sunyi = tersepi(baris);
    return { baris, sorot: [sunyi.label], sumbu: { x: n("Judul berita menyebut", "Headlines mentioning", "提及的新闻标题"), y: kunci("ra.l.pipeline_mw") }, ringkas: { nilai: sunyi.y / 1000, nama: sunyi.label } };
  },
  "isu-tema": (d) => {
    const TEMA = { proyek: n("Proyek", "Projects", "项目"), rued: n("RUED", "RUED", "地区能源规划"), sampah: n("Sampah", "Waste", "垃圾"), lingkungan: n("Lingkungan", "Environment", "环境"), desa: n("Desa", "Villages", "村庄"), lahan: n("Lahan", "Land", "土地"), batubara: n("Batubara", "Coal", "煤炭"), kebijakan: n("Kebijakan", "Policy", "政策"), jaringan: n("Jaringan", "Grid", "电网"), harga: n("Harga", "Pricing", "价格") };
    const b = d["isu.json"].baris, m = silang(b, (x) => x.tema, (x) => x.tingkat);
    const top = cacah(b, (x) => x.tema).slice(0, 9);
    return { baris: top.flatMap(([t]) => [["nasional", n("Nasional", "National", "全国")], ["daerah", n("Daerah", "Regional", "地方")]].map(([k, v]) => ({ label: TEMA[t] ?? t, kolom: v, v: m.get(t)?.[k] ?? 0 }))), ringkas: { nilai: persen(b.filter((x) => x.tingkat === "daerah").length, b.length), nama: `${b.length}` } };
  },
  "agenda-tahunan": (d) => {
    const J = [["regulasi", n("Regulasi", "Regulation", "法规")], ["seminar", n("Seminar", "Seminar", "研讨会")], ["lokakarya", n("Lokakarya", "Workshop", "工作坊")], ["konferensi", n("Konferensi", "Conference", "大会")], ["audiensi", n("Audiensi", "Audience", "拜会")]];
    const b = d["kalender.json"].baris, m = silang(b, (x) => x.tanggal?.slice(0, 4), (x) => x.jenis);
    const baris = [...m].toSorted().map(([th, v]) => ({ label: th, ...v }));
    return { baris, seri: J.map(([k, v]) => ({ k, nama: v })), ringkas: { nilai: b.length, nama: baris.map((x) => x.label).join(", ") } };
  },
};
