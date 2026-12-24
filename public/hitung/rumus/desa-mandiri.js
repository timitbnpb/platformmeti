/* Listrik desa hibrida (PLTS + baterai + diesel). Murni. Satuan: energi kWh, daya kW/kWp, BBM liter, uang Rp; "persen" 0..100.
   Simulasi 24 jam untuk hari rata-rata tiap bulan, urutan: PLTS, baterai, diesel, lalu padam. Selang 1 jam, jadi kW = kWh.
   Hipotesis (ditulis juga di teks peringatan): bentuk beban harian BEBAN di bawah; surya berbentuk setengah sinus 06.00-18.00;
   beban produktif jam 08.00-16.00; genset tidak diturunkan di bawah 30% daya; bahan bakar genset linear terhadap beban
   (25% dari konsumsi beban penuh tetap terbakar saat genset menyala, sisanya sebanding keluaran).
   Susut modul: disimulasikan tahun pertama dan tahun terakhir, tahun di antaranya diinterpolasi. */
import { arusKas } from "../uang.js";

export const BEBAN = {
  malam: [2, 2, 2, 2, 3, 5, 5, 3, 2, 2, 2, 3, 3, 2, 2, 2, 3, 6, 10, 11, 10, 8, 5, 3],
  merata: Array(24).fill(1),
};
export const HARI = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const MIN_GENSET = 0.3, BEBAN_KOSONG = 0.25;
const jumlah = (a) => a.reduce((s, x) => s + x, 0);
const bentukSurya = () => {
  const b = Array.from({ length: 24 }, (_, h) => (h >= 6 && h < 18 ? Math.sin((Math.PI * (h - 5.5)) / 12) : 0)), t = jumlah(b);
  return b.map((x) => x / t);
};

/** Liter per jam: genset berdaya `kw` mengeluarkan `p` kW; sfc = liter/kWh pada beban penuh. */
export const bbmJam = (p, kw, sfc) => (p > 0 ? sfc * (BEBAN_KOSONG * kw + (1 - BEBAN_KOSONG) * p) : 0);

/** Beban 24 jam (kW): rumah mengikuti bentuk harian, produktif rata pada 08.00-16.00. */
export function bebanHarian(kwhRumah, kwhProduktif, profil) {
  const b = BEBAN[profil] ?? BEBAN.malam, t = jumlah(b); // profil tak dikenal ditolak periksa(), tetapi isian awal genset sudah membacanya
  return b.map((x, h) => (kwhRumah * x) / t + (h >= 8 && h < 16 ? kwhProduktif / 8 : 0));
}

/** Puncak beban desa (kW), dipakai untuk inverter, genset acuan, dan isian awal genset. */
export const puncakBeban = (m) => Math.max(...bebanHarian(m.rumah * m.beban_rumah, m.produktif, m.profil), m.rumah * m.puncak_rumah + m.produktif / 8);

/** Satu hari, diulang 4 kali supaya isi baterai stabil; hari terakhir dicatat.
    pv dan beban: 24 angka kW. pakai = energi baterai yang boleh dipakai (kWh), eff = efisiensi pulang-pergi (pecahan), pcs = daya inverter baterai. */
export function simulasiHari({ pv, beban, pakai, eff, pcs, genset, sfc }) {
  const e = Math.sqrt(eff);
  let isi = 0, isiG = 0, jam; // isiG = bagian isi baterai yang berasal dari genset
  for (let ulang = 0; ulang < 4; ulang++) {
    jam = beban.map((l, h) => {
      const langsung = Math.min(pv[h], l);
      let sisaPv = pv[h] - langsung, kurang = l - langsung, lepas = 0;
      const muat = () => (pakai - isi) / e;
      const simpan = Math.min(sisaPv, muat(), pcs);
      isi += simpan * e;
      sisaPv -= simpan;
      lepas = Math.min(kurang, isi * e, pcs);
      const lepasG = isi > 0 ? (lepas * isiG) / isi : 0;
      isiG -= lepasG / e;
      isi -= lepas / e;
      kurang -= lepas;
      let diesel = 0, keluar = 0;
      if (kurang > 1e-9 && genset > 0) {
        keluar = Math.min(genset, Math.max(kurang, MIN_GENSET * genset));
        diesel = Math.min(keluar, kurang);
        const isiDiesel = Math.max(0, Math.min(keluar - diesel, muat(), pcs - simpan)) * e;
        isi += isiDiesel;
        isiG += isiDiesel;
        kurang -= diesel;
      }
      return { beban: l, plts: pv[h], langsung, lepas, lepasG, diesel, padam: Math.max(0, kurang), buang: sisaPv, bbm: bbmJam(keluar, genset, sfc), keluar };
    });
  }
  return jam;
}

export function hitung(m, D) {
  const A = (k) => D.asumsi(k).nilai;
  const kurs = A("kurs_rp_usd"), dod = A("baterai_dod") / 100, eff = A("baterai_efisiensi") / 100, sfc = A("pltd_sfc");
  const kwhRumah = m.rumah * m.beban_rumah, kwhHari = kwhRumah + m.produktif;
  const beban = bebanHarian(kwhRumah, m.produktif, m.profil);
  const puncak = puncakBeban(m);
  const psh = m.pvout / 365;
  const kwp = Math.ceil(((m.ukuran_surya / 100) * kwhHari) / psh - 1e-9);
  const pakaiKwh = (m.baterai_jam * kwhHari) / 24, batKwh = Math.ceil(pakaiKwh / dod - 1e-9);
  const pcs = batKwh ? Math.ceil(puncak - 1e-9) : 0;
  const surya = bentukSurya(), acuanKw = Math.ceil(puncak - 1e-9), umur = A("plts_umur");
  const setahunSim = (susut) => {
    const bulan = m.surya_bulan.map((f) => simulasiHari({ pv: surya.map((s) => s * kwp * psh * (f / 100) * susut), beban, pakai: batKwh * dod, eff, pcs, genset: m.diesel_kw, sfc }));
    const setahun = (k) => bulan.reduce((s, jam, b) => s + HARI[b] * jumlah(jam.map((x) => x[k])), 0);
    const t = Object.fromEntries(["padam", "diesel", "lepas", "lepasG", "langsung", "bbm", "keluar"].map((k) => [k, setahun(k)]));
    return { ...t, bulan, dilayani: 365 * kwhHari - t.padam };
  };
  const awal = setahunSim(1), akhir = setahunSim(Math.max(0, 1 - (A("plts_degradasi") / 100) * (umur - 1)));
  const tahunKe = (k, y) => awal[k] + ((akhir[k] - awal[k]) * (y - 1)) / Math.max(1, umur - 1);
  const { bulan, padam, diesel, lepas, lepasG, langsung, bbm, dilayani } = awal;
  const jamPadam = bulan.reduce((s, jam, b) => s + HARI[b] * jam.filter((x) => x.padam > 1e-6).length, 0);
  const bbmAcuan = 365 * jumlah(beban.map((l) => bbmJam(Math.min(acuanKw, Math.max(l, MIN_GENSET * acuanKw)), acuanKw, sfc)));

  const capexBaris = [
    { id: "plts", nilai: kwp * m.harga_plts, asumsi: "plts_rumah_harga_kwp" },
    { id: "baterai", nilai: batKwh * m.harga_baterai, asumsi: "baterai_harga_kwh" },
    { id: "inverter", nilai: pcs * A("bess_daya") * kurs, asumsi: "bess_daya" },
    { id: "diesel", nilai: m.diesel_ada ? 0 : m.diesel_kw * A("pltd_capex") * kurs, asumsi: "pltd_capex" },
    { id: "jaringan", nilai: m.jaringan_km * A("desa_jaringan"), asumsi: "desa_jaringan" },
  ];
  const nilaiCapex = Object.fromEntries(capexBaris.map((b) => [b.id, b.nilai]));
  const capex = jumlah(capexBaris.map((b) => b.nilai));
  const harga = m.harga_solar;
  const omDiesel = (kw, kwh) => (kw / 1000) * A("pltd_opex") * kurs + (kwh / 1000) * A("pltd_opex_variabel") * kurs;
  const operator = m.operator * 12, persenOm = A("plts_rumah_om_persen") / 100;
  const opexBaris = [
    { id: "bbm", nilai: bbm * harga, asumsi: "pltd_sfc" },
    { id: "om_diesel", nilai: omDiesel(m.diesel_kw, awal.keluar), asumsi: "pltd_opex" },
    { id: "om_surya", nilai: (nilaiCapex.plts + nilaiCapex.jaringan) * persenOm, asumsi: "plts_rumah_om_persen" },
    { id: "om_baterai", nilai: (pcs / 1000) * A("bess_opex") * kurs, asumsi: "bess_opex" },
    { id: "operator", nilai: operator },
  ];
  const opex = jumlah(opexBaris.map((b) => b.nilai)), tetap = opex - bbm * harga - omDiesel(m.diesel_kw, awal.keluar);

  const naik = m.naik_bbm / 100;
  const siklus = batKwh ? lepas / Math.sqrt(eff) / (batKwh * dod) : 0;
  const umurBat = Math.max(1, Math.floor(Math.min(A("baterai_umur"), siklus ? A("bess_siklus") / siklus : Infinity)));
  const ganti = [];
  if (batKwh) for (let y = umurBat + 1; y <= umur; y += umurBat) ganti.push({ tahun: y, nilai: nilaiCapex.baterai });
  if (pcs) ganti.push({ tahun: A("plts_inverter_ganti_tahun"), nilai: nilaiCapex.inverter });
  // acuan: desa yang sama dilayani diesel saja sepanjang hari
  const acuanTetap = omDiesel(acuanKw, 365 * kwhHari) + operator;
  // iuran disetarakan per rumah: beban produktif membayar tarif per kWh yang sama
  const rumahSetara = (y) => (m.rumah * tahunKe("dilayani", y)) / (365 * kwhRumah);
  const biayaTahun = (y) => tahunKe("bbm", y) * harga * (1 + naik) ** (y - 1) + omDiesel(m.diesel_kw, tahunKe("keluar", y)) + tetap;
  const kas = arusKas({
    capex, umur, ganti, diskonto: m.diskonto / 100, kwh: (y) => tahunKe("dilayani", y),
    opexTahun: biayaTahun,
    manfaatTahun: m.dasar === "iuran" ? (y) => rumahSetara(y) * m.iuran * 12 : (y) => bbmAcuan * harga * (1 + naik) ** (y - 1) + acuanTetap,
    skema: { hibah: m.hibah / 100, utang: Math.min(m.porsi_utang, 100 - m.hibah) / 100, bunga: m.bunga / 100, tenor: m.tenor },
  });
  // iuran impas: nilai kini semua biaya yang ditanggung desa dibagi nilai kini pembayaran iuran
  const r = m.diskonto / 100;
  const pv = (f) => Array.from({ length: umur }, (_, i) => f(i + 1) / (1 + r) ** (i + 1)).reduce((s, x) => s + x, 0);
  const impas = (capex * (1 - m.hibah / 100) + pv((y) => biayaTahun(y) + jumlah(ganti.filter((g) => g.tahun === y).map((g) => g.nilai)))) / pv((y) => rumahSetara(y) * 12);

  const total = dilayani + padam, ebt = total ? (100 * (langsung + lepas - lepasG)) / total : 0;
  const terburuk = m.surya_bulan.indexOf(Math.min(...m.surya_bulan));
  const jamX = Array.from({ length: 24 }, (_, h) => String(h));
  const peringatan = [{ kunci: "ingat.profil", nilai: {} }, { kunci: "ingat.acuan", nilai: {} }];
  if (m.produktif > 0) peringatan.push({ kunci: "ingat.produktif", nilai: {} });
  if (jamPadam) peringatan.push({ kunci: "ingat.padam", nilai: { jam: jamPadam, kwh: Math.round(padam) } });
  if (impas > m.iuran) peringatan.push({ kunci: "ingat.iuran", nilai: {} });
  if (!m.diesel_kw) peringatan.push({ kunci: "ingat.tanpa_diesel", nilai: {} });

  return {
    tolak: [],
    utama: [
      { id: "ebt", nilai: ebt, satuan: "%" },
      { id: "padam", nilai: jamPadam, satuan: "jam" },
      { id: "capex", nilai: capex, satuan: "Rp" },
      { id: "bbm_hemat", nilai: bbmAcuan - bbm, satuan: "liter" },
      { id: "iuran_impas", nilai: impas, satuan: "Rp" },
    ],
    rancangan: [
      { id: "plts", jumlah: kwp, satuan: "kWp", nilai: null, ket: "ket.plts" },
      { id: "modul", jumlah: Math.ceil((kwp * 1000) / A("plts_modul_wp")), satuan: "unit", nilai: `${A("plts_modul_wp")} Wp`, ket: "ket.modul" },
      { id: "lahan", jumlah: kwp * A("plts_luas_per_kwp"), satuan: "m2", nilai: null, ket: "ket.lahan" },
      { id: "baterai", jumlah: batKwh, satuan: "kWh", nilai: "LFP", ket: "ket.baterai" },
      { id: "inverter", jumlah: pcs, satuan: "kW", nilai: null, ket: "ket.inverter" },
      { id: "diesel", jumlah: m.diesel_kw, satuan: "kW", nilai: null, ket: m.diesel_ada ? "ket.diesel_ada" : "ket.diesel_baru" },
      { id: "jaringan", jumlah: m.jaringan_km, satuan: "km", nilai: null, ket: "ket.jaringan" },
      { id: "meter", jumlah: m.rumah, satuan: "unit", nilai: null, ket: "ket.meter" },
    ],
    produksi: { tahunan_kwh: dilayani, bulanan_kwh: [] },
    capex: { total: capex, baris: capexBaris },
    opex: { total: opex, baris: opexBaris },
    arus: kas.arus,
    ukuran: kas.ukuran,
    emisi: { ton_per_tahun: ((bbmAcuan - bbm) * A("faktor_emisi_solar")) / 1000, asumsi: "faktor_emisi_solar" },
    grafik: [
      { id: "sehari", bentuk: "garis", x: jamX, satuan: "kW", seri: ["beban", "plts", "lepas", "diesel", "padam"].map((id) => ({ id, y: bulan[terburuk].map((j) => j[id]) })) },
      // asal listrik: isian genset yang keluar lewat baterai dihitung sebagai diesel
      { id: "bulan", bentuk: "tumpuk", x: HARI.map((_, i) => "bulan." + (i + 1)), satuan: "kWh", seri: ["langsung", "lepas", "diesel", "padam"].map((id) => ({ id, y: bulan.map((jam, b) => HARI[b] * jumlah(jam.map((x) => (id === "lepas" ? x.lepas - x.lepasG : id === "diesel" ? x.diesel + x.lepasG : x[id])))) })) },
      { id: "bbm", bentuk: "batang", x: ["kasus.diesel", "kasus.hibrida"], satuan: "liter", seri: [{ id: "bbm", y: [bbmAcuan, bbm] }] },
    ],
    peringatan,
  };
}
