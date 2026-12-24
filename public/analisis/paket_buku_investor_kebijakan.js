/* Grafik buku investor dan kebijakan di /pengetahuan. Fungsi hitung murni; bentuk hasil di docs/perencanaan/RUANG-ANALISIS.md. */
import { n, TEK, PROV, nama, jumlah, persen, turun, silang, kelompok } from "./alat.js";

const ring = (nilai, extra) => ({ nilai, ...(extra !== undefined && { nama: String(extra) }) });
const pilih = (peta, baris) => Object.entries(peta).filter(([k]) => baris.some((r) => r[k] !== undefined)).map(([k, v]) => ({ k, nama: v }));
const perTahun = (m) => [...m].toSorted((a, z) => String(a[0]).localeCompare(String(z[0]))).map(([k, v]) => ({ label: String(k), ...v }));

/* Kelas kapasitas Lampiran Perpres ditulis dalam bahasa Indonesia. */
const kelas = (s, b) => (b === "id" ? s : s.replace("s.d.", b === "en" ? "up to" : "不超过").replace(/(\d) MW/g, b === "zh" ? "$1兆瓦" : "$1 MW"));
const PATOKAN = [["surya", n("PLTS", "Solar", "光伏")], ["bayu", n("PLTB", "Wind", "风电")], ["hidro", n("PLTA", "Hydro", "水电")], ["panas_bumi", n("PLTP", "Geothermal", "地热")]];
const REGIONAL = { jmb: n("Jawa, Madura, Bali", "Java, Madura, Bali", "爪哇、马都拉、巴厘"), sum: n("Sumatera", "Sumatra", "苏门答腊"), kal: n("Kalimantan", "Kalimantan", "加里曼丹"), smpnt: n("Sulawesi, Maluku, Papua, Nusa Tenggara", "Sulawesi, Maluku, Papua, Nusa Tenggara", "苏拉威西、马鲁古、巴布亚、努沙登加拉") };
const TAHAP = { rencana: n("Rencana", "Planned", "计划"), pengumuman: n("Pengumuman", "Announced", "公告"), penawaran: n("Penawaran", "Bidding", "投标"), pemenang: n("Ada pemenang", "Awarded", "已定标"), cod: n("Beroperasi", "Operating", "已投运") };
const KELOMPOK_DANA = { ebt: n("Energi terbarukan", "Renewables", "可再生能源"), fosil: n("Fosil", "Fossil", "化石能源"), lain: { k: "gbk.nuklir_dan_lainnya" } };
const INSENTIF = { "tax-holiday": n("Tax holiday", "Tax holiday", "免税期"), "tax-allowance": n("Tax allowance", "Tax allowance", "投资税收减免"), "bea-masuk": n("Bea masuk", "Import duty", "进口关税"), ppn: n("PPN", "VAT", "增值税"), "ppn-dtp": n("PPN ditanggung pemerintah", "Government-borne VAT", "政府承担增值税"), "ppnbm-dtp": n("PPnBM ditanggung pemerintah", "Government-borne luxury tax", "政府承担奢侈品税") };
const SASARAN = { listrik: n("Pembangkit", "Power plants", "发电"), bumi: n("Panas bumi", "Geothermal", "地热"), industri: n("Industri", "Industry", "工业"), kendaraan: n("Kendaraan listrik", "Electric vehicles", "电动汽车") };
/* Proyek bernama terbarukan dan penyimpanan; PLTN di tabel yang sama tidak ikut. */
const proyek = (d) => d["ruptl.json"].baris.filter((x) => x.teknologi !== "nuklir");
const sasaran = (t) => (/kendaraan/.test(t) ? "kendaraan" : /panas bumi/.test(t) ? "bumi" : /industri/.test(t) ? "industri" : "listrik");

export const hitung = {
  "bik-inv-patokan": (d) => {
    const h = d["peluang.json"].harga_patokan.teknologi;
    const baris = PATOKAN.flatMap(([k, l]) => h[k].tingkat.map((x) => ({ label: n(...["id", "en", "zh"].map((b) => `${l[b]} ${kelas(x.kapasitas, b)}`)), a: x.koef_1_10, b: x.tahun_11_dst })));
    return { baris, kepA: n("Tahun 1 sampai 10 (F = 1)", "Years 1 to 10 (F = 1)", "第1至10年（F=1）"), kepB: { k: "gbk.tahun_11_dan_seterusnya" },
      ringkas: ring(persen(jumlah(baris, (r) => r.a - r.b), jumlah(baris, (r) => r.a))) };
  },
  "bik-inv-pengembang": (d) => {
    const b = proyek(d).filter((x) => x.cod_tahun?.[0] && x.kapasitas_mw > 0);
    const m = silang(b, (x) => x.cod_tahun[0], (x) => x.pengembang_status ?? "kosong", (x) => x.kapasitas_mw);
    const baris = perTahun(m);
    return { baris, seri: pilih({ IPP: n("Swasta (IPP)", "Private (IPP)", "独立发电商"), PLN: n("PLN", "PLN", "PLN"), "SH-PLN": n("Anak usaha PLN", "PLN subsidiary", "PLN子公司"), kosong: { k: "gbk.tidak_terbaca" } }, baris),
      ringkas: ring(persen(jumlah(b.filter((x) => x.pengembang_status === "IPP"), (x) => x.kapasitas_mw), jumlah(b, (x) => x.kapasitas_mw))) };
  },
  "bik-inv-wilayah": (d) => {
    const b = proyek(d).filter((x) => REGIONAL[x.regional] && x.kapasitas_mw > 0);
    const m = silang(b, (x) => x.regional, (x) => x.teknologi, (x) => x.kapasitas_mw);
    const tek = turun([...new Set(b.map((x) => x.teknologi))], (t) => jumlah(b.filter((x) => x.teknologi === t), (x) => x.kapasitas_mw));
    const baris = turun([...m], ([, v]) => jumlah(Object.values(v))).flatMap(([r, v]) => tek.map((t) => ({ label: REGIONAL[r], kolom: nama(TEK, t), v: v[t] ?? 0 })));
    return { baris, ringkas: ring(persen(jumlah(b.filter((x) => x.regional === "jmb"), (x) => x.kapasitas_mw), jumlah(b, (x) => x.kapasitas_mw))) };
  },
  "bik-inv-lelang": (d) => {
    /* Hijaunesia 2023 adalah induk paket 500 MW dan 300 MW yang tercatat sendiri. */
    const b = d["lelang.json"].putaran.filter((x) => x.id !== "lel_hijaunesia_2023" && x.tahun && x.kapasitas_mw > 0 && TAHAP[x.tahap]);
    const baris = perTahun(silang(b, (x) => x.tahun, (x) => x.tahap, (x) => x.kapasitas_mw));
    return { baris, seri: pilih(TAHAP, baris), ringkas: ring(persen(jumlah(b.filter((x) => x.tahap === "pemenang" || x.tahap === "cod"), (x) => x.kapasitas_mw), jumlah(b, (x) => x.kapasitas_mw))) };
  },
  "bik-inv-dana-publik": (d) => {
    const b = d["keuangan_hijau.json"].investasi_publik.filter((x) => x.tahun >= 2010);
    const baris = perTahun(silang(b, (x) => x.tahun, (x) => x.kelompok, (x) => x.usd_juta_2023));
    return { baris, seri: pilih(KELOMPOK_DANA, baris), ringkas: ring(persen(jumlah(b.filter((x) => x.kelompok === "ebt"), (x) => x.usd_juta_2023), jumlah(b, (x) => x.usd_juta_2023))) };
  },
  "bik-inv-insentif": (d, o) => {
    /* Fasilitas "Tahun Anggaran" lampau sudah habis walau katalog masih menandainya berlaku. */
    const kini = Number((o?.kini ?? new Date().toISOString()).slice(0, 4));
    const b = d["insentif_fiskal.json"].baris.filter((x) => x.status_berlaku === "berlaku" && !(Number(/Tahun Anggaran (\d{4})/i.exec(x.judul_resmi)?.[1]) < kini)).flatMap((x) => [...new Set(x.teknologi.map(sasaran))].map((s) => ({ j: x.jenis_insentif, s, id: x.id })));
    const m = silang(b, (x) => x.j, (x) => x.s);
    const baris = Object.keys(INSENTIF).filter((j) => m.has(j)).flatMap((j) => Object.entries(SASARAN).map(([s, l]) => ({ label: INSENTIF[j], kolom: l, v: m.get(j)[s] ?? 0 })));
    return { baris, ringkas: ring(new Set(b.map((x) => x.id)).size) };
  },
  "bik-keb-ken": (d) => {
    const baris = d["target.json"].target.filter((x) => x.dokumen === "ken-pp-40-2025").toSorted((a, z) => a.tahun_target - z.tahun_target).map((x) => ({ label: String(x.tahun_target), min: x.min, maks: x.maks }));
    return { baris, seri: [{ k: "min", nama: n("Batas bawah", "Lower bound", "下限") }, { k: "maks", nama: n("Batas atas", "Upper bound", "上限") }], ringkas: ring(baris.at(-1).min) };
  },
  "bik-keb-dua-ukuran": (d) => {
    const r = d["target.json"].realisasi, primer = new Map(r.energi_primer_ebt_persen_ei.map((x) => [x.tahun, x.nilai]));
    const baris = r.pembangkitan_ebt_persen.filter((x) => primer.has(x.tahun)).map((x) => ({ label: String(x.tahun), a: primer.get(x.tahun), b: x.nilai }));
    return { baris, kepA: n("Energi primer", "Primary energy", "一次能源"), kepB: n("Pembangkitan listrik", "Electricity generation", "发电量"), ringkas: ring(baris.at(-1).b - baris.at(-1).a) };
  },
  "bik-keb-karbon": (d) => {
    const k = d["karbon_pasar.json"], min = k.pajak_karbon.tarif_minimum_rp_per_ton;
    const baris = k.idxcarbon.bulanan.filter((x) => x.harga_rata > 0).map((x) => ({ label: x.periode, harga: x.harga_rata, min }));
    return { baris, seri: [{ k: "harga", nama: n("Harga rata-rata IDXCarbon", "IDXCarbon average price", "IDXCarbon均价") }, { k: "min", nama: { k: "gbk.tarif_minimum_pajak_karbon_belum_berlaku" } }],
      ringkas: ring(baris.at(-1).harga) };
  },
  "bik-keb-intensitas": (d) => {
    const b = d["asean_energi.json"].baris.filter((x) => x.intensitas_karbon_gco2_kwh?.nilai >= 0);
    const baris = turun(b.map((x) => ({ label: x.nama, v: x.intensitas_karbon_gco2_kwh.nilai })));
    const idn = b.find((x) => x.iso3 === "IDN").intensitas_karbon_gco2_kwh.nilai;
    return { baris, ref: idn, ringkas: ring(idn) };
  },
  "bik-keb-biodiesel": (d) => {
    const baris = d["bioenergi.json"].alokasi.filter((x) => x.alokasi_kl > 0).map((x) => ({ label: String(x.tahun), v: x.alokasi_kl / 1e6 }));
    return { baris, ringkas: ring(baris.at(-1).v) };
  },
  "bik-keb-atap": (d) => {
    const p = d["plts_atap.json"], b = p.baris.filter((x) => x.kuota_mw > 0);
    const baris = perTahun(silang(b, (x) => x.tahun, (x) => x.regional, (x) => x.kuota_mw));
    return { baris, seri: pilih(Object.fromEntries(p.regional.map((r) => [r.kode, REGIONAL[r.kode] ?? r.nama])), baris), ringkas: ring(jumlah(b, (x) => x.kuota_mw)) };
  },
  "bik-keb-peta-ruptl": (d) => {
    const kode = new Map(Object.entries(PROV).map(([k, v]) => [v, k]));
    const b = proyek(d).filter((x) => kode.has(x.provinsi) && x.kapasitas_mw > 0);
    const baris = turun([...kelompok(b, (x) => x.provinsi)].map(([p, r]) => ({ kode: kode.get(p), label: p, v: jumlah(r, (x) => x.kapasitas_mw) })));
    return { baris, ringkas: ring(persen(jumlah(baris.slice(0, 5), (x) => x.v), jumlah(b, (x) => x.kapasitas_mw))) };
  },
};
