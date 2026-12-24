import { n, kunci, TEK, nama, num, jumlah, persen, median, turun, kelompok, silang, pipeline, cacah } from "./alat.js";

const JENIS = { uu: "UU", pp: "PP", perpres: "Perpres", permen: "Permen", keppres: "Keppres", inpres: "Inpres", perda: "Perda" };
const TOPIK = {
  jaringan: n("Jaringan", "Grid", "电网"), harga: n("Harga", "Pricing", "价格"), perizinan: n("Perizinan", "Licensing", "许可"), perencanaan: n("Perencanaan", "Planning", "规划"), bioenergi: TEK.bioenergi,
  energi_umum: n("Energi umum", "General energy", "综合能源"), penyimpanan: TEK.penyimpanan, karbon: n("Karbon", "Carbon", "碳"), nuklir: TEK.nuklir, insentif: n("Insentif", "Incentives", "激励"),
};

export const hitung = {
  "regulasi-vs-mw": (d) => {
    const reg = new Map(cacah(d["regulasi.json"].baris.filter((x) => x.jenis !== "perda"), (x) => x.tahun));
    const op = d["proyek_terpadu.json"].baris.filter((x) => x.status === "beroperasi" && x.cod_jenis === "aktual" && x.cod_terbaru >= 2010);
    const mw = kelompok(op, (x) => x.cod_terbaru);
    const baris = [...mw].toSorted((a, z) => a[0] - z[0]).map(([th, r]) => ({ label: String(th), x: reg.get(th) ?? 0, y: jumlah(r, (x) => x.mw) }));
    return { baris, sumbu: { x: n("Aturan pusat terbit", "National rules issued", "中央法规数量"), y: n("MW mulai beroperasi", "MW starting operation", "投运容量（MW）") }, ringkas: { nilai: jumlah(baris, (x) => x.y) } };
  },
  "regulasi-topik": (d, p = {}) => {
    const b = d["regulasi.json"].baris.filter((x) => !p.jenis || x.jenis === p.jenis);
    const tahun = Math.max(...b.map((x) => x.tahun).filter(Number.isFinite));
    const th = Array.from({ length: 6 }, (_, i) => tahun - 5 + i);
    const pasang = b.filter((x) => x.tahun >= th[0]).flatMap((x) => (x.topik ?? []).map((t) => ({ t, th: x.tahun })));
    const top = cacah(pasang, (x) => x.t).slice(0, 8);
    const m = silang(pasang, (x) => x.t, (x) => x.th);
    return { baris: top.flatMap(([t]) => th.map((y) => ({ label: TOPIK[t] ?? t.replaceAll("_", " "), kolom: String(y), v: num(m.get(t)?.[y]) }))), ringkas: { nilai: top[0]?.[1] ?? 0, nama: TOPIK[top[0]?.[0]] ?? top[0]?.[0] } };
  },
  "regulasi-status": (d) => {
    const b = d["regulasi.json"].baris;
    const S = [["berlaku", n("Berlaku", "In force", "现行")], ["diubah", n("Diubah", "Amended", "已修订")], ["dicabut", n("Dicabut", "Revoked", "已废止")]];
    const m = silang(b, (x) => x.jenis, (x) => x.status);
    const jenis = cacah(b, (x) => x.jenis).filter(([k]) => JENIS[k]);
    return { baris: jenis.flatMap(([j]) => S.map(([k, v]) => ({ label: JENIS[j], kolom: v, v: num(m.get(j)?.[k]) }))), ringkas: { nilai: persen(b.filter((x) => x.status === "dicabut").length, b.length), nama: `${b.length}` } };
  },
  "target-capaian": (d) => {
    /* batas maksimum (arah "turun"): angka di atas 100% berarti gagal, jadi tidak disandingkan */
    const b = d["target_realisasi.json"].target.filter((x) => Number.isFinite(x.capaianPersen) && x.arah !== "turun");
    const baris = turun(b.map((x) => ({ label: n(x.nama.id, x.nama.en, x.nama.en), v: x.capaianPersen })));
    return { baris, ref: 100, ringkas: { nilai: median(baris.map((x) => x.v)), nama: `${baris.length}` } };
  },
  "rued-realisasi": (d) => {
    const b = d["rued_capaian.json"].baris.filter((x) => Number.isFinite(x.realisasi_persen));
    const gabung = persen(jumlah(b, (x) => x.ebt_mw), jumlah(b, (x) => x.total_mw));
    return { baris: turun(b.map((x) => ({ label: x.provinsi, v: x.realisasi_persen }))), ref: gabung, ringkas: { nilai: gabung, nama: `${b.length}` } };
  },
  "perda-vs-proyek": (d) => {
    const pr = kelompok(pipeline(d["proyek_terpadu.json"].baris), (x) => x.prov_kode);
    const baris = d["wilayah.json"].baris.map((x) => ({ label: x.nama, x: (x.perda ?? []).filter((r) => r.status === "berlaku").length, y: jumlah(pr.get(x.kode) ?? [], (p) => p.mw) }));
    const tanpa = turun(baris.filter((x) => !x.x && x.y > 0), (x) => x.y);
    return { baris, median: true, sorot: tanpa.slice(0, 5).map((x) => x.label), sumbu: { x: n("Perda energi berlaku", "Energy bylaws in force", "现行地方能源法规"), y: kunci("ra.l.pipeline_mw") },
      ringkas: { nilai: tanpa.length, nama: tanpa.slice(0, 3).map((x) => x.label).join(", ") } };
  },
};
