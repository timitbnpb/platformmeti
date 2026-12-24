/* Paket "strategi energi": bentuk kajian strategi (mekko, jembatan, kipas, peringkat, panel, wafel, kurung).
   Fungsi hitung murni; aturan bentuk hasil di docs/perencanaan/RUANG-ANALISIS.md. */
import { n, kunci, TEK, num, jumlah, persen, turun } from "./alat.js";

const PULAU = [
  [["1", "2"], n("Sumatera", "Sumatra", "苏门答腊")], [["3"], n("Jawa", "Java", "爪哇")], [["5"], n("Bali dan Nusa Tenggara", "Bali and Nusa Tenggara", "巴厘和努沙登加拉")],
  [["6"], n("Kalimantan", "Kalimantan", "加里曼丹")], [["7"], n("Sulawesi", "Sulawesi", "苏拉威西")], [["8"], n("Maluku", "Maluku", "马鲁古")], [["9"], n("Papua", "Papua", "巴布亚")],
];
const URUT = ["hidro", "bioenergi", "panas-bumi", "surya", "bayu"];
const SERI = URUT.map((k) => ({ k, nama: TEK[k] }));
/* kolom kapasitas ESDM di target.json */
const KOLOM = { hidro: "hidro_mw", bioenergi: "bioenergi_mw", "panas-bumi": "panas_bumi_mw", surya: "surya_mw", bayu: "bayu_mw" };

/* sumber listrik Ember */
const LISTRIK = {
  Coal: n("Batu bara", "Coal", "煤炭"), Gas: n("Gas", "Gas", "天然气"), Hydro: TEK.hidro, Bioenergy: TEK.bioenergi,
  "Other renewables": kunci("ra.st_energi.terbarukan_lain"), "Other fossil": kunci("ra.st_energi.fosil_lain"), Solar: TEK.surya, Wind: TEK.bayu,
};
const TERBARUKAN = ["Hydro", "Bioenergy", "Other renewables", "Solar", "Wind"];
const ASEAN = {
  IDN: n("Indonesia", "Indonesia", "印度尼西亚"), VNM: n("Vietnam", "Vietnam", "越南"), PHL: n("Filipina", "Philippines", "菲律宾"), THA: n("Thailand", "Thailand", "泰国"), MYS: n("Malaysia", "Malaysia", "马来西亚"),
  SGP: n("Singapura", "Singapore", "新加坡"), LAO: n("Laos", "Laos", "老挝"), KHM: n("Kamboja", "Cambodia", "柬埔寨"), MMR: n("Myanmar", "Myanmar", "缅甸"), BRN: n("Brunei", "Brunei", "文莱"),
};

const esdm = (d) => d["target.json"].kapasitas_ebt.toSorted((a, b) => a.tahun - b.tahun);
const ember = (d) => d["ember_bulanan.json"].baris.filter((x) => !x.agregat && x.sumber_listrik in LISTRIK);

/* Tambahan RUPTL per teknologi: hanya tertulis di judul dokumen FAQ resmi yang dikutip data angin; sisanya dari total RUPTL. */
export function ruptlPerTeknologi(angin) {
  const judul = angin.sumber.find((s) => s.id === "ruptl-faq")?.judul ?? "";
  const gw = (kode) => { const m = judul.match(new RegExp(`${kode} ([\\d,]+) GW`)); return m ? Math.round(Number(m[1].replace(",", ".")) * 1000) : null; };
  return Object.fromEntries([["surya", gw("PLTS")], ["hidro", gw("PLTA")], ["bayu", gw("PLTB")], ["panas-bumi", gw("PLTP")]]);
}

export const hitung = {
  "st-pulau-teknologi": (d) => {
    const prov = d["banding_provinsi.json"].baris;
    const baris = PULAU.map(([awal, label]) => {
      const isi = prov.filter((p) => awal.includes(p.kode[0]));
      return { label, ...Object.fromEntries(URUT.map((k) => [k, jumlah(isi, (p) => p.ebt?.per_teknologi_mw?.[k])])) };
    });
    const total = (r) => jumlah(URUT, (k) => r[k]), atas = turun(baris, total)[0];
    return { seri: SERI, baris, ringkas: { nilai: persen(total(atas), jumlah(baris, total)), nama: atas.label } };
  },

  "st-jembatan-kapasitas": (d) => {
    const t = esdm(d), a = t[0], z = t.at(-1);
    const langkah = turun(URUT.map((k) => ({ label: TEK[k], v: z[KOLOM[k]] - a[KOLOM[k]] })));
    return { baris: [{ label: String(a.tahun), v: a.total_ebt_mw, total: true }, ...langkah, { label: String(z.tahun), v: z.total_ebt_mw, total: true }], ringkas: { nilai: z.total_ebt_mw - a.total_ebt_mw, nama: langkah[0].label } };
  },

  "st-jembatan-rencana": (d) => {
    const z = esdm(d).at(-1), tambah = d["angka_kunci.json"].angka.find((x) => x.id === "tambahan_kapasitas_ruptl").nilai;
    const per = ruptlPerTeknologi(d["angin.json"]);
    const langkah = turun(Object.entries(per).filter(([, v]) => v != null).map(([k, v]) => ({ label: TEK[k], v })));
    const sisa = tambah - jumlah(langkah, (x) => x.v);
    return {
      baris: [{ label: String(z.tahun), v: z.total_ebt_mw, total: true }, ...langkah, { label: kunci("ra.st_energi.sisa_ruptl"), v: sisa }, { label: kunci("ra.st_energi.sesudah_ruptl"), v: z.total_ebt_mw + tambah, total: true }],
      ringkas: { nilai: tambah, nama: langkah[0].label },
    };
  },

  "st-kipas-bauran": (d) => {
    const g = d["target_realisasi.json"].target.find((x) => x.id === "ken-2030"), s = g.seri, kini = g.terbaru;
    const laju = (a, z) => (z.v - a.v) / (z.t - a.t);
    const lima = s.slice(5).map((z, i) => laju(s[i], z)); // semua jendela 5 tahun
    const r = { bawah: Math.min(...lima), tengah: laju(s[0], s.at(-1)), atas: Math.max(...lima) };
    const pada = (th) => Object.fromEntries(Object.entries(r).map(([k, l]) => [k, kini.v + l * (th - kini.t)]));
    const baris = Array.from({ length: g.tahun - kini.t + 1 }, (_, i) => ({ label: String(kini.t + i), ...(!i && { v: kini.v }), ...pada(kini.t + i) }));
    return {
      baris, kipasNama: kunci("ra.st_energi.kipas"),
      target: [{ label: String(g.tahun), v: g.nilai, nama: kunci("ra.st_energi.ken_bawah") }, { label: String(g.tahun), v: g.maks, nama: kunci("ra.st_energi.ken_atas") }],
      ringkas: { nilai: baris.at(-1).tengah },
    };
  },

  "st-peringkat-asean": (d) => {
    const negara = d["asean.json"].baris.filter((x) => x.iso3 in ASEAN);
    const peta = negara.map((x) => [x.iso3, new Map(x.tren_bauran.map((t) => [t.tahun, t.nilai]))]);
    const tahun = [...peta[0][1].keys()].filter((th) => peta.every(([, m]) => m.has(th))).toSorted((a, b) => a - b);
    const baris = tahun.map((th) => ({ label: String(th), ...Object.fromEntries(peta.map(([k, m]) => [k, m.get(th)])) }));
    const akhir = baris.at(-1);
    return { seri: negara.map((x) => ({ k: x.iso3, nama: ASEAN[x.iso3] })), sorot: ["IDN"], baris, ringkas: { nilai: 1 + negara.filter((x) => akhir[x.iso3] > akhir.IDN).length } };
  },

  "st-produksi-sumber": (d) => {
    const e = ember(d), tahun = [...new Set(e.map((x) => x.tahun))].toSorted((a, b) => a - b);
    const nilai = (th, k) => e.find((x) => x.tahun === th && x.sumber_listrik === k)?.generasi_twh ?? null;
    const baris = tahun.map((th) => ({ label: String(th), ...Object.fromEntries(Object.keys(LISTRIK).map((k) => [k, nilai(th, k)])) }));
    const naik = turun(Object.keys(LISTRIK).map((k) => ({ k, v: num(baris.at(-1)[k]) - num(baris[0][k]) })))[0];
    return { seri: turun(Object.keys(LISTRIK), (k) => num(baris.at(-1)[k])).map((k) => ({ k, nama: LISTRIK[k] })), baris, ringkas: { nilai: naik.v, nama: LISTRIK[naik.k] } };
  },

  "st-seratus-kwh": (d) => {
    const e = ember(d), th = Math.max(...e.map((x) => x.tahun)), kini = e.filter((x) => x.tahun === th);
    const total = jumlah(kini, (x) => x.generasi_twh), dari = (...k) => persen(jumlah(kini.filter((x) => k.includes(x.sumber_listrik)), (x) => x.generasi_twh), total);
    const baris = [
      ...["Coal", "Gas", "Other fossil", "Hydro", "Bioenergy"].map((k) => ({ label: LISTRIK[k], v: dari(k), redup: ["Coal", "Gas", "Other fossil"].includes(k) })),
      { label: kunci("ra.st_energi.pabum_surya_bayu"), v: dari("Other renewables", "Solar", "Wind") },
    ];
    return { baris, ringkas: { nilai: dari(...TERBARUKAN) } };
  },

  "st-surya-kurung": (d) => {
    const baris = esdm(d).map((t) => ({ label: String(t.tahun), v: t.surya_mw }));
    return { baris, kurung: true, ringkas: { nilai: baris.at(-1).v / baris[0].v } };
  },

  "st-kapasitas-teknologi": (d) => {
    const t = d["kapasitas_tren.json"].baris.filter((x) => x.taksonomi);
    const tek = (x) => (x.taksonomi === "biomassa-sampah" ? "bioenergi" : x.taksonomi);
    const tahun = [...new Set(t.map((x) => x.tahun))].toSorted((a, b) => a - b);
    const baris = tahun.map((th) => ({
      label: String(th),
      ...Object.fromEntries(URUT.map((k) => { const s = t.filter((x) => x.tahun === th && tek(x) === k && x.kapasitas_mw != null); return [k, s.length ? jumlah(s, (x) => x.kapasitas_mw) : null]; })),
    }));
    const naik = turun(URUT.map((k) => ({ k, v: num(baris.at(-1)[k]) - num(baris[0][k]) })))[0];
    return { seri: turun(URUT, (k) => num(baris.at(-1)[k])).map((k) => ({ k, nama: TEK[k] })), skalaSendiri: true, baris, ringkas: { nilai: naik.v, nama: TEK[naik.k] } };
  },
};
