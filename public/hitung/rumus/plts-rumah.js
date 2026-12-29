/* PLTS atap rumah. Murni. Satuan: energi kWh, daya kWp, luas m2, uang Rp; isian dan asumsi "persen" ditulis 0..100.
   Alur: tagihan / tarif = kebutuhan kWh. kWp ideal = pemakaian siang setahun / (hasil per kWp x porsi pakai sendiri),
   dibatasi luas atap, lalu dibulatkan ke jumlah modul. Daya tersambung tidak memotong ukuran (Permen ESDM 2/2024; ringkasan belum dicocokkan
   ke naskah resmi), hanya jadi peringatan.
   Pascabayar: yang dihemat paling banyak pemakaian di atas rekening minimum (40 jam nyala x daya). PPJ (persen) ada di dalam tagihan.
   Tanpa ekspor, energi terpakai = min(produksi x porsi pakai sendiri, pemakaian x porsi siang). Baterai menyimpan kelebihan siang untuk malam. */
import { kuotaAtap, kwhMinimum } from "../../inti/plts_atap_rumus.js";
import { kunciEmisi } from "./kendaraan.js";
import { arusKas, tahunGanti } from "../uang.js";

/** Susut produksi karena arah atap: rugi tabel berlaku pada kemiringan 15 derajat, sebanding dengan kemiringan.
    Arah yang menghadap khatulistiwa (utara bagi lintang selatan) tidak rugi. */
export function faktorArah(arah, miring, lat, { timurBarat, belakang }) {
  const depan = lat <= 0 ? "utara" : "selatan";
  const rugi = arah === depan ? 0 : arah === "timur" || arah === "barat" ? timurBarat : belakang;
  return 1 - (rugi / 100) * (miring / 15);
}

/** Kuota tahun berjalan untuk sistem provinsi itu; sisa kuota tidak ada di data. */
export function ingatKuota(D, prov, tahun = new Date().getFullYear()) {
  const k = kuotaAtap(D.data.plts_atap, prov, tahun);
  return k?.mw == null ? { kunci: "ingat.kuota_tak_tahu", nilai: { tahun: String(tahun) } } : { kunci: "ingat.kuota", nilai: { wilayah: k.wilayah, tahun: String(tahun), mw: k.mw } };
}

/** Jumlah modul: cukup untuk ideal, tidak melewati batas atap. */
export function jumlahModul(idealKwp, batasKwp, wp) {
  return Math.max(0, Math.min(Math.ceil((idealKwp * 1000) / wp - 1e-9), Math.floor((batasKwp * 1000) / wp + 1e-9)));
}

export function hitung(m, D) {
  const A = (k) => D.asumsi(k).nilai;
  const titik = D.data.potensi_atlas.baris.find((p) => p.kode === m.prov)?.titik;
  const luasPerKwp = A("plts_luas_per_kwp"), porsi = m.porsi / 100, siang = m.siang / 100;
  const arah = faktorArah(m.arah, m.miring, titik?.lat ?? -6, { timurBarat: A("plts_rugi_arah_timur_barat"), belakang: A("plts_rugi_arah_belakang") });
  const perKwp = m.pvout * arah * (1 - m.bayangan / 100);
  const pajak = 1 + (m.ppj || 0) / 100;
  const kwhTahun = (m.tagihan / pajak / m.tarif) * 12;
  const minBulan = m.prabayar ? 0 : kwhMinimum(m.daya), maksHemat = minBulan ? Math.max(0, kwhTahun - minBulan * 12) : Infinity;
  const rupiahHemat = (kwh) => Math.min(kwh, maksHemat) * m.tarif * pajak;
  const ideal = (kwhTahun * siang) / (perKwp * porsi), batasAtap = m.luas / luasPerKwp;
  const modul = jumlahModul(ideal, batasAtap, m.modul_wp);
  if (!modul) return { tolak: [{ isian: "luas", kunci: "tolak.luas" }] };

  const kwp = (modul * m.modul_wp) / 1000, produksi = kwp * perKwp;
  const baterai = m.baterai ? m.baterai_kwh : 0;
  const umur = A("plts_umur"), degr = A("plts_degradasi") / 100, naik = m.naik / 100;
  const dod = baterai ? A("baterai_dod") / 100 : 0, efisiensi = baterai ? A("baterai_efisiensi") / 100 : 0;
  const prodTahun = (y) => produksi * (1 - degr) ** (y - 1);
  const terpakai = (y) => {
    const p = prodTahun(y), langsung = Math.min(p * porsi, kwhTahun * siang);
    const simpan = Math.min(baterai * dod * 365, p - langsung) * efisiensi;
    return Math.min(langsung + Math.max(0, simpan), kwhTahun);
  };
  const capexPlts = kwp * m.harga_kwp, capexBaterai = baterai * (baterai ? m.harga_baterai : 0), capex = capexPlts + capexBaterai;
  const om = capexPlts * (m.om / 100);
  const ganti = tahunGanti(A("plts_inverter_ganti_tahun"), umur).map((tahun) => ({ tahun, nilai: capexPlts * (A("plts_inverter_ganti_persen") / 100) }));
  if (baterai) for (let y = A("baterai_umur") + 1; y <= umur; y += A("baterai_umur")) ganti.push({ tahun: y, nilai: capexBaterai });
  const pinjam = m.skema === "pinjaman";
  const { arus, ukuran } = arusKas({
    capex, opexTahun: om, manfaatTahun: (y) => rupiahHemat(terpakai(y)) * (1 + naik) ** (y - 1), umur, ganti,
    skema: pinjam ? { utang: m.porsi_utang / 100, bunga: m.bunga / 100, tenor: m.tenor } : {},
    diskonto: m.diskonto / 100, kwh: terpakai,
  });
  const pakai = terpakai(1), hemat = rupiahHemat(pakai);
  const peringatan = [];
  if (modul < Math.ceil((ideal * 1000) / m.modul_wp - 1e-9)) peringatan.push({ kunci: "ingat.atap", nilai: { ideal } });
  if (kwp * 1000 > m.daya) peringatan.push({ kunci: "ingat.daya", nilai: { kwp } });
  if (minBulan) peringatan.push({ kunci: "ingat.minimum", nilai: { rp: Math.round(minBulan * m.tarif * pajak) } });
  peringatan.push(ingatKuota(D, m.prov));
  const emisi = kunciEmisi(m.prov);

  return {
    tolak: [],
    utama: [
      { id: "hemat", nilai: hemat / 12, satuan: "Rp" },
      { id: "kwp", nilai: kwp, satuan: "kWp" },
      { id: "capex", nilai: capex, satuan: "Rp" },
      { id: "balik", nilai: ukuran.balik, satuan: "tahun" },
      { id: "sesudah", nilai: m.tagihan - hemat / 12, satuan: "Rp" },
    ],
    rancangan: [
      { id: "modul", jumlah: modul, satuan: "unit", nilai: `${m.modul_wp} Wp` },
      { id: "inverter", jumlah: 1, satuan: "unit", nilai: `${Math.round((kwp / A("plts_rasio_dc_ac")) * 10) / 10} kW`, ket: "ket.inverter" },
      { id: "rangka", jumlah: kwp * luasPerKwp, satuan: "m2", nilai: null, ket: "ket.rangka" },
      { id: "proteksi", jumlah: 1, satuan: "set", nilai: null, ket: "ket.proteksi" },
      { id: "meter", jumlah: 1, satuan: "unit", nilai: null, ket: "ket.meter" },
      ...(baterai ? [{ id: "baterai", jumlah: 1, satuan: "unit", nilai: `${baterai} kWh`, ket: "ket.baterai" }] : []),
    ],
    produksi: { tahunan_kwh: produksi, bulanan_kwh: [] },
    capex: { total: capex, baris: [{ id: "plts", nilai: capexPlts, asumsi: "plts_rumah_harga_kwp" }, ...(baterai ? [{ id: "baterai", nilai: capexBaterai, asumsi: "baterai_harga_kwh" }] : [])] },
    opex: { total: om, baris: [{ id: "om", nilai: om, asumsi: "plts_rumah_om_persen" }] },
    arus,
    ukuran,
    emisi: { ton_per_tahun: (pakai * A(emisi)) / 1000, asumsi: emisi },
    grafik: [{ id: "sumber", bentuk: "donat", x: ["sumber.plts", "sumber.pln"], seri: [{ id: "listrik", y: [pakai, kwhTahun - pakai] }], satuan: "kWh" }],
    peringatan,
  };
}
