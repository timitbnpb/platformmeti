/* PLTS atap rumah. Murni. Satuan: energi kWh, daya kWp, luas m2, uang Rp; isian dan asumsi "persen" ditulis 0..100.
   Alur: tagihan / tarif = kebutuhan kWh. kWp ideal = kebutuhan setahun / (hasil per kWp x porsi pakai sendiri),
   dibatasi daya tersambung (Permen ESDM 2/2024: paling tinggi 100%) dan luas atap, lalu dibulatkan ke jumlah modul.
   Energi yang tidak dipakai sendiri tidak dihargai (tanpa ekspor). Baterai menyimpan kelebihan siang untuk malam. */
import { arusKas, tahunGanti } from "../uang.js";

/** Susut produksi karena arah atap: rugi tabel berlaku pada kemiringan 15 derajat, sebanding dengan kemiringan.
    Arah yang menghadap khatulistiwa (utara bagi lintang selatan) tidak rugi. */
export function faktorArah(arah, miring, lat, { timurBarat, belakang }) {
  const depan = lat <= 0 ? "utara" : "selatan";
  const rugi = arah === depan ? 0 : arah === "timur" || arah === "barat" ? timurBarat : belakang;
  return 1 - (rugi / 100) * (miring / 15);
}

/** Jumlah modul: cukup untuk ideal, tidak melewati batas daya maupun atap. */
export function jumlahModul(idealKwp, batasKwp, wp) {
  return Math.max(0, Math.min(Math.ceil((idealKwp * 1000) / wp - 1e-9), Math.floor((batasKwp * 1000) / wp + 1e-9)));
}

export function hitung(m, D) {
  const A = (k) => D.asumsi(k).nilai;
  const titik = D.data.potensi_atlas.baris.find((p) => p.kode === m.prov)?.titik;
  const luasPerKwp = A("plts_luas_per_kwp"), porsi = m.porsi / 100;
  const arah = faktorArah(m.arah, m.miring, titik?.lat ?? -6, { timurBarat: A("plts_rugi_arah_timur_barat"), belakang: A("plts_rugi_arah_belakang") });
  const perKwp = m.pvout * arah * (1 - m.bayangan / 100);
  const kwhTahun = (m.tagihan / m.tarif) * 12;
  const ideal = kwhTahun / (perKwp * porsi), batasDaya = m.daya / 1000, batasAtap = m.luas / luasPerKwp;
  const modul = jumlahModul(ideal, Math.min(batasDaya, batasAtap), m.modul_wp);
  if (!modul) return { tolak: [batasAtap <= batasDaya ? { isian: "luas", kunci: "tolak.luas" } : { isian: "daya", kunci: "tolak.daya" }] };

  const kwp = (modul * m.modul_wp) / 1000, produksi = kwp * perKwp;
  const baterai = m.baterai ? m.baterai_kwh : 0;
  const umur = A("plts_umur"), degr = A("plts_degradasi") / 100, naik = m.naik / 100;
  const dod = baterai ? A("baterai_dod") / 100 : 0, efisiensi = baterai ? A("baterai_efisiensi") / 100 : 0;
  const prodTahun = (y) => produksi * (1 - degr) ** (y - 1);
  const terpakai = (y) => {
    const p = prodTahun(y), langsung = Math.min(p * porsi, kwhTahun);
    const simpan = Math.min(baterai * dod * 365, p - langsung) * efisiensi;
    return Math.min(langsung + Math.max(0, simpan), kwhTahun);
  };
  const capexPlts = kwp * m.harga_kwp, capexBaterai = baterai * (baterai ? m.harga_baterai : 0), capex = capexPlts + capexBaterai;
  const om = capexPlts * (m.om / 100);
  const ganti = tahunGanti(A("plts_inverter_ganti_tahun"), umur).map((tahun) => ({ tahun, nilai: capexPlts * (A("plts_inverter_ganti_persen") / 100) }));
  if (baterai) for (let y = A("baterai_umur") + 1; y <= umur; y += A("baterai_umur")) ganti.push({ tahun: y, nilai: capexBaterai });
  const pinjam = m.skema === "pinjaman";
  const { arus, ukuran } = arusKas({
    capex, opexTahun: om, manfaatTahun: (y) => terpakai(y) * m.tarif * (1 + naik) ** (y - 1), umur, ganti,
    skema: pinjam ? { utang: m.porsi_utang / 100, bunga: m.bunga / 100, tenor: m.tenor } : {},
    diskonto: m.diskonto / 100, kwh: terpakai,
  });
  const pakai = terpakai(1), hemat = pakai * m.tarif;
  const peringatan = [];
  if (modul < Math.ceil((ideal * 1000) / m.modul_wp - 1e-9)) peringatan.push({ kunci: batasAtap <= batasDaya ? "ingat.atap" : "ingat.daya", nilai: { ideal } });
  peringatan.push({ kunci: "ingat.kuota", nilai: {} });

  return {
    tolak: [],
    utama: [
      { id: "hemat", nilai: hemat / 12, satuan: "Rp" },
      { id: "kwp", nilai: kwp, satuan: "kWp" },
      { id: "capex", nilai: capex, satuan: "Rp" },
      { id: "balik", nilai: ukuran.balik, satuan: "tahun" },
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
    emisi: { ton_per_tahun: (pakai * A("faktor_emisi_grid")) / 1000, asumsi: "faktor_emisi_grid" },
    grafik: [{ id: "sumber", bentuk: "donat", x: ["sumber.plts", "sumber.pln"], seri: [{ id: "listrik", y: [pakai, kwhTahun - pakai] }], satuan: "kWh" }],
    peringatan,
  };
}
