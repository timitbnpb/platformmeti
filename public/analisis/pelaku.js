import { n, kunci, TEK, nama, num, jumlah, bagi, persen, turun, kelompok, silang, pipeline, cacah, multinegara } from "./alat.js";

const KAT = {
  swasta: n("Swasta", "Private", "民营"), asing: n("Asing", "Foreign", "外资"), lain: n("Lembaga lain", "Other bodies", "其他机构"), bumn: n("BUMN", "State owned", "国企"),
  "kementerian-lembaga": n("Kementerian", "Ministries", "部委"), pemda: n("Pemda", "Local gov", "地方政府"), keuangan: n("Keuangan", "Finance", "金融"), asosiasi: n("Asosiasi", "Associations", "协会"),
};
/* satu dimensi: swasta, BUMN, asing (perusahaan internasional dan pemasok dunia), lembaga lain */
const asal = (k) => (k === "swasta" || k === "bumn" ? k : k === "internasional" || k === "global" ? "asing" : "lain");
const PERAN = {
  manufaktur: n("Manufaktur", "Manufacturing", "制造"), pengembang: n("Pengembang", "Developer", "开发商"), modul: n("Modul surya", "Solar module", "组件"), pemasok: n("Pemasok", "Supplier", "供应商"),
  lembaga: n("Lembaga", "Institution", "机构"), bess: n("Baterai (BESS)", "Battery (BESS)", "储能电池"), pendana: n("Pendana", "Financier", "出资方"), IPP: n("IPP", "IPP", "独立发电商"), "produsen BBN": n("Produsen BBN", "Biofuel producer", "生物燃料生产商"), epc: n("EPC", "EPC", "EPC"),
};

export const hitung = {
  "peran-kategori": (d) => {
    const b = d["organisasi.json"].baris.flatMap((o) => (o.peran_rantai ?? []).filter((r) => r !== "penyedia-teknologi-global").map((r) => ({ r, k: asal(o.kategori?.kode) })));
    const peran = cacah(b, (x) => x.r).slice(0, 8), kat = cacah(b, (x) => x.k).slice(0, 5);
    const m = silang(b, (x) => x.r, (x) => x.k);
    return { baris: peran.flatMap(([r]) => kat.map(([k]) => ({ label: PERAN[r] ?? r, kolom: KAT[k] ?? k, v: num(m.get(r)?.[k]) }))), ringkas: { nilai: peran[0]?.[1] ?? 0, nama: PERAN[peran[0]?.[0]] ?? peran[0]?.[0] } };
  },
  "pelaku-vs-pipeline": (d) => {
    const pr = kelompok(pipeline(d["proyek_terpadu.json"].baris), (x) => x.tek);
    const org = d["organisasi.json"].baris;
    const baris = ["surya", "hidro", "panas-bumi", "bayu", "bioenergi", "penyimpanan"].map((t) => ({ label: nama(TEK, t), x: org.filter((o) => o.kepakaran?.includes(t)).length, y: jumlah(pr.get(t) ?? [], (p) => p.mw) })).filter((x) => x.x > 0);
    const top = turun(baris, (x) => bagi(x.y, x.x))[0];
    return { baris, sorot: [top.label], sumbu: { x: n("Organisasi berkepakaran", "Organisations with expertise", "具备专长的机构"), y: kunci("ra.l.pipeline_mw") }, ringkas: { nilai: bagi(top.y, top.x), nama: top.label } };
  },
  "pendana-negara": (d) => {
    const semua = turun(d["pendanaan.json"].negara.map((x) => ({ label: x.negara, v: jumlah((x.rincian ?? []).filter((r) => !multinegara(r.kejadian)), (r) => r.usd) / 1e6 })).filter((x) => x.v > 0));
    return { baris: semua.slice(0, 12), ringkas: { nilai: persen(jumlah(semua.slice(0, 3), (x) => x.v), jumlah(semua, (x) => x.v)), nama: semua.slice(0, 3).map((x) => x.label).join(", ") } };
  },
  "dana-tahunan": (d) => {
    const b = d["pendanaan_internasional.json"].baris.filter((x) => x.tahun >= 2012 && x.tahun <= 2026 && x.status !== "Dropped");
    const nilai = (x) => (num(x.nilai_usd) * num(x.porsi_energi_persen ?? 100)) / 100 / 1e6;
    const baris = [...kelompok(b, (x) => x.tahun)].toSorted((a, z) => a[0] - z[0]).map(([th, r]) => ({
      label: String(th), indonesia: jumlah(r.filter((x) => !multinegara(x.nama, x.pemberi)), nilai), multi: jumlah(r.filter((x) => multinegara(x.nama, x.pemberi)), nilai) }));
    return { baris, seri: [{ k: "indonesia", nama: n("Khusus Indonesia", "Indonesia only", "仅印尼") }, { k: "multi", nama: n("Program multinegara (nilai penuh)", "Multi country (full value)", "多国项目（全额）") }],
      ringkas: { nilai: jumlah(baris, (x) => x.indonesia), nama: `${b.filter((x) => !multinegara(x.nama, x.pemberi)).length}` } };
  },
  "pltu-pemilik": (d) => {
    const ebt = kelompok(d["proyek_terpadu.json"].baris.filter((x) => x.status !== "dibatalkan" && x.pemilik?.org_id), (x) => x.pemilik.org_id);
    const semua = turun([...kelompok(d["pltu.json"].baris.filter((x) => x.mw_operasi > 0 && x.pemilik?.org_id), (x) => x.pemilik.org_id)].map(([id, r]) => {
      const pltu = jumlah(r, (x) => x.mw_operasi), e = jumlah(ebt.get(id) ?? [], (x) => x.mw);
      return { label: r[0].pemilik.nama, v: pltu, ebt: e, rasio: persen(e, pltu) };
    })).slice(0, 15);
    return { baris: semua,
      kolom: [{ k: "v", judul: n("PLTU beroperasi (MW)", "Operating coal (MW)", "在运煤电（MW）") }, { k: "ebt", judul: n("Proyek terbarukan (MW)", "Renewable projects (MW)", "可再生项目（MW）") }, { k: "rasio", judul: n("Terbarukan per PLTU (%)", "Renewables to coal (%)", "可再生与煤电之比（%）"), d: 1 }],
      ringkas: { nilai: semua.filter((x) => !x.ebt).length, nama: `${semua.length}` } };
  },
  "kampus-topik": (d) => {
    const T = [["surya", TEK.surya], ["panas_bumi", TEK["panas-bumi"]], ["bioenergi", TEK.bioenergi], ["baterai", TEK.baterai], ["angin", TEK.bayu], ["hidro", TEK.hidro], ["hidrogen", n("Hidrogen", "Hydrogen", "氢能")]];
    const k = turun(d["riset_kampus.json"].baris, (x) => x.karya_energi_2019_sekarang).slice(0, 10);
    return { baris: k.flatMap((x) => T.map(([t, v]) => ({ label: x.nama, kolom: v, v: num(x.per_topik?.[t]) }))), ringkas: { nilai: jumlah(k, (x) => x.karya_energi_2019_sekarang), nama: k[0]?.nama } };
  },
};
