/* PLTS darat (menjual ke PLN). Murni. Satuan: GTI kWh/m2/tahun, daya MWac dan MWp, energi kWh, luas m2, uang Rp; persen 0..100.
   Produksi = kWp x GTI x rantai rugi (suhu sel, kotor, bayangan, kabel DC, inverter, pemangkasan inverter, AC dan trafo, ketersediaan).
   Harga jual: harga patokan Perpres 112/2022 (sen USD/kWh), tahun 1 sampai 10 dikali faktor lokasi F, tahun 11 dan seterusnya tanpa F. */
import { arusKas, jadwalUtang, tahunGanti } from "../uang.js";
import { patokan, tabelDariData } from "../../inti/kelayakan_rumus.js";
import { kunciEmisi } from "./kendaraan.js";

/** Porsi energi terpangkas bila puncak daya DC melebihi batas inverter; profil harian sinus, a = puncak DC / batas AC. */
export function pangkas(a) {
  if (!(a > 1)) return 0;
  const c = 1 / a, t0 = Math.asin(c);
  return (2 * Math.cos(t0) - c * (Math.PI - 2 * t0)) / 2;
}

/** Rantai rugi berurutan. -> { langkah: [[id, porsi 0..1]], pr } */
export function rantaiRugi({ suhu, rasio, kotor, bayangan }, A) {
  const tsel = suhu + ((A("plts_noct") - 20) / 800) * A("plts_iradiasi_efektif");
  const awal = [
    ["suhu", Math.max(0, (A("plts_koef_suhu") * (tsel - 25)) / 100)],
    ["kotor", kotor / 100],
    ["bayangan", bayangan / 100],
    ["kabel", A("plts_rugi_kabel") / 100],
    ["inverter", 1 - A("plts_efisiensi_inverter") / 100],
  ];
  const sebelum = awal.reduce((p, [, r]) => p * (1 - r), 1);
  const langkah = [...awal, ["pangkas", pangkas(rasio * A("plts_puncak_iradiasi") * sebelum)], ["ac", A("plts_rugi_ac") / 100], ["siap", 1 - A("plts_ketersediaan") / 100]];
  return { langkah, pr: langkah.reduce((p, [, r]) => p * (1 - r), 1) };
}

/** Faktor lokasi F Perpres 112/2022 Lampiran II dari kode provinsi BPS (pulau kecil tidak dipetakan). */
export function faktorLokasi(kode) {
  const k = String(kode);
  if (k === "21") return 1.2;
  if (k[0] === "9") return 1.5;
  if (k[0] === "8") return 1.25;
  if (k === "52" || k === "53") return 1.2;
  if (k[0] === "3" || k === "51") return 1;
  return 1.1;
}

/** Harga patokan surya menurut kapasitas MW dari peluang.json. kolom: "koef_1_10" atau "tahun_11_dst". */
export function hargaPatokan(peluang, mw, kolom = "koef_1_10") {
  const t = peluang.harga_patokan.teknologi.surya.tingkat.map((x) => ({ kapasitas: x.kapasitas, koef_1_10: x[kolom] }));
  return patokan("surya", mw, tabelDariData(t));
}

/** Arus kas penjualan listrik; dipakai juga oleh PLTS terapung. */
export function jualListrik(m, D, { capex, capexAlat, om, kwhTahun1, lahan = 0 }) {
  const A = (k) => D.asumsi(k).nilai;
  const umur = Math.round(A("plts_umur")), degr = A("plts_degradasi") / 100;
  const energi = (y) => kwhTahun1 * (1 - degr) ** (y - 1);
  const rp = (y) => ((y <= 10 ? m.harga1 * m.faktor : m.harga2) / 100) * m.kurs;
  const pinjam = m.skema === "pinjaman";
  const skema = pinjam ? { utang: m.porsi_utang / 100, bunga: m.bunga / 100, tenor: m.tenor } : {};
  const r = arusKas({
    capex, opexTahun: om, manfaatTahun: (y) => energi(y) * rp(y), umur,
    ganti: tahunGanti(Math.round(A("plts_inverter_ganti_tahun")), umur).map((tahun) => ({ tahun, nilai: capexAlat * (A("plts_inverter_ganti_persen") / 100) })),
    skema, pajak: { tarif: m.pajak / 100, susut: A("plts_susut_pajak"), dasarSusut: capex - lahan }, diskonto: m.diskonto / 100, kwh: energi,
  });
  const n = pinjam ? Math.min(Math.round(m.tenor), umur) : 0;
  const jadwal = jadwalUtang(capex * (skema.utang || 0), skema.bunga || 0, n, n);
  // DSCR per tahun = (arus modal sendiri + cicilan) / cicilan
  const dscr = jadwal.map((j, i) => (j.cicilan > 0 ? (r.arus.ekuitas[i + 1] + j.cicilan) / j.cicilan : null)).filter((x) => x != null);
  const grafik = dscr.length
    ? { id: "dscr", bentuk: "garis", x: dscr.map((_, i) => String(i + 1)), seri: [{ id: "dscr", y: dscr }], satuan: "x" }
    : { id: "pendapatan", bentuk: "kolom", x: Array.from({ length: umur }, (_, i) => String(i + 1)), seri: [{ id: "pendapatan", y: Array.from({ length: umur }, (_, i) => (energi(i + 1) * rp(i + 1)) / 1e6) }], satuan: "jtrp" };
  return { ...r, pendapatan1: energi(1) * rp(1), grafik };
}

export function hitung(m, D) {
  const A = (k) => D.asumsi(k).nilai;
  const mwp = m.mwac * m.rasio, kwp = mwp * 1000;
  const m2PerMwp = A("plts_luas_darat"), luasHa = (mwp * m2PerMwp) / 1e4;
  if (luasHa > m.lahan) return { tolak: [{ isian: "lahan", kunci: "tolak.lahan", param: { perlu: Math.ceil(luasHa * 10) / 10, muat: Math.floor((m.lahan * 1e4 * 10) / (m2PerMwp * m.rasio)) / 10 } }] };

  const { langkah, pr } = rantaiRugi(m, A);
  const ideal = kwp * m.gti, produksi = ideal * pr;
  let sisa = ideal;
  const air = langkah.map(([id, r]) => { const hilang = sisa * r; sisa -= hilang; return [id, -hilang / 1000]; });

  const porsi = { modul_inverter: A("plts_modul_inverter"), struktur_kabel: A("plts_struktur_kabel"), pemasangan: A("plts_pemasangan") };
  const totPorsi = Object.values(porsi).reduce((s, x) => s + x, 0);
  const capexAlat = kwp * m.harga_usd * m.kurs;
  const lahan = mwp * m2PerMwp * m.harga_lahan;
  const tegangan = m.mwac <= 10 ? 20 : 150;
  const jaringan = m.jarak * (tegangan === 20 ? A("pltmh_jaringan") : A("plts_jaringan_150kv"));
  const capex = capexAlat + lahan + jaringan, om = m.om_usd * m.mwac * m.kurs;
  const u = jualListrik(m, D, { capex, capexAlat, om, kwhTahun1: produksi, lahan });

  const perString = Math.floor(A("plts_tegangan_maks") / (A("plts_modul_voc") * 1.05)), modul = Math.ceil((kwp * 1000) / m.modul_wp);
  const peringatan = [{ kunci: "ingat.patokan", nilai: {} }, { kunci: "ingat.ruptl", nilai: {} }];
  if (u.ukuran.dscr != null && u.ukuran.dscr < 1.3) peringatan.unshift({ kunci: "ingat.dscr", nilai: { dscr: u.ukuran.dscr } });

  const emisi = kunciEmisi(m.prov);

  return {
    tolak: [],
    utama: [
      { id: "irr", nilai: u.ukuran.irr == null ? null : u.ukuran.irr * 100, satuan: "%" },
      { id: "produksi", nilai: produksi / 1000, satuan: "MWh" },
      { id: "capex", nilai: capex, satuan: "Rp" },
      { id: "fk", nilai: (produksi / (m.mwac * 1000 * 8760)) * 100, satuan: "%" },
      { id: "balik", nilai: u.ukuran.balik, satuan: "tahun" },
    ],
    rancangan: [
      { id: "modul", jumlah: modul, satuan: "unit", nilai: `${Math.round(m.modul_wp)} Wp` },
      { id: "string", jumlah: Math.ceil(modul / perString), satuan: "unit", nilai: `${perString}`, ket: "ket.string" },
      { id: "inverter", jumlah: Math.ceil(m.mwac / m.inverter_mw - 1e-9), satuan: "unit", nilai: `${m.inverter_mw} MW`, ket: "ket.inverter" },
      { id: "trafo", jumlah: Math.ceil(m.mwac / 0.9 / 60), satuan: "unit", nilai: `${Math.ceil(m.mwac / 0.9 / Math.ceil(m.mwac / 0.9 / 60))} MVA`, ket: "ket.trafo" },
      { id: "jaringan", jumlah: m.jarak, satuan: "km", nilai: `${tegangan} kV`, ket: "ket.jaringan" },
      { id: "lahan", jumlah: luasHa, satuan: "ha", nilai: null, ket: "ket.lahan" },
    ],
    produksi: { tahunan_kwh: produksi, bulanan_kwh: [] },
    capex: {
      total: capex,
      baris: [
        ...Object.entries(porsi).map(([id, p]) => ({ id, nilai: (capexAlat * p) / totPorsi, asumsi: "plts_" + id })),
        { id: "lahan", nilai: lahan, asumsi: "plts_harga_lahan" },
        { id: "jaringan", nilai: jaringan, asumsi: tegangan === 20 ? "pltmh_jaringan" : "plts_jaringan_150kv" },
      ],
    },
    opex: { total: om, baris: [{ id: "om", nilai: om, asumsi: "plts_darat_opex" }] },
    arus: u.arus,
    ukuran: u.ukuran,
    emisi: { ton_per_tahun: (produksi * A(emisi)) / 1000, asumsi: emisi },
    grafik: [
      { id: "rugi", bentuk: "air-terjun", x: ["rugi.ideal", ...air.map(([id]) => "rugi." + id)], seri: [{ id: "energi", y: [ideal / 1000, ...air.map(([, v]) => v)] }], satuan: "MWh" },
      u.grafik,
    ],
    peringatan,
  };
}
