/* PLTS atap usaha dan pabrik. Murni. Satuan: energi kWh, daya kWp (modul) dan kW (inverter), luas m2, uang Rp; persen ditulis 0..100.
   Alur: pemakaian per bulan dibagi ke 24 jam (jam 07 sampai 16 memuat porsi "siang"), produksi surya berbentuk sinus jam 06 sampai 18.
   Terpakai sendiri = jumlah per jam min(produksi, beban), dipisah hari kerja dan hari libur. Tanpa ekspor (Permen ESDM 2/2024).
   kWp = puncak beban siang yang bisa diserap x target, dibatasi daya tersambung dan luas atap, dibulatkan ke jumlah modul.
   Skema: tunai, pinjaman, sewa (cicilan tetap selama kontrak lalu milik sendiri), ppa (bayar per kWh selama kontrak lalu milik sendiri). */
import { arusKas, jadwalUtang, tahunGanti } from "../uang.js";
import { jumlahModul } from "./plts-rumah.js";
import { kunciEmisi } from "./kendaraan.js";

export const SKEMA = ["tunai", "pinjaman", "sewa", "ppa"];
const jumlah = (a) => a.reduce((s, x) => s + x, 0);

/** 24 porsi produksi surya (jumlah 1), jam 06 sampai 17. */
export const bentukSurya = () => {
  const b = Array.from({ length: 24 }, (_, j) => (j >= 6 && j < 18 ? Math.sin((Math.PI * (j - 5.5)) / 12) : 0));
  const t = jumlah(b);
  return b.map((x) => x / t);
};
/** 24 porsi beban (jumlah 1): porsi siang rata di jam 07 sampai 16, sisanya rata di 14 jam lain. */
export const bentukBeban = (siang) => Array.from({ length: 24 }, (_, j) => (j >= 7 && j < 17 ? siang / 100 / 10 : (1 - siang / 100) / 14));

/** Energi terpakai setahun dari produksi setahun. libur = beban hari libur terhadap hari kerja (persen). */
export function terpakaiSetahun(produksi, kwhTahun, { siang, hari, libur }) {
  const nKerja = (365 * hari) / 7, nLibur = 365 - nKerja;
  const lk = kwhTahun / (nKerja + (libur / 100) * nLibur), pv = produksi / 365;
  const s = bentukSurya(), b = bentukBeban(siang);
  const sehari = (faktor) => jumlah(s.map((x, j) => Math.min(x * pv, b[j] * lk * faktor)));
  return { terpakai: nKerja * sehari(1) + nLibur * sehari(libur / 100), bebanKerja: b.map((x) => x * lk), suryaHari: s.map((x) => x * pv) };
}

/** Ukuran sistem: kWp ideal menurut beban siang, lalu jumlah modul setelah dibatasi daya tersambung dan atap. */
export function ukuranSistem(m, luasPerKwp) {
  const kwhTahun = m.pakai_bulan * 12, perKwp = m.pvout * (1 - m.bayangan / 100);
  const lk = kwhTahun / ((365 * m.hari) / 7 + (m.libur / 100) * (365 - (365 * m.hari) / 7));
  // kWp yang produksi jam puncaknya pas sama dengan beban jam itu pada hari kerja
  const ideal = (Math.min(...bentukBeban(m.siang).slice(11, 13)) * lk) / ((perKwp / 365) * Math.max(...bentukSurya())) * (m.target / 100);
  const batasDaya = m.daya, batasAtap = m.luas / luasPerKwp;
  return { ideal, batasDaya, batasAtap, perKwp, modul: jumlahModul(ideal, Math.min(batasDaya, batasAtap), m.modul_wp) };
}

export function hitung(m, D) {
  const A = (k) => D.asumsi(k).nilai;
  const kwhTahun = m.pakai_bulan * 12, luasPerKwp = A("plts_luas_per_kwp");
  const { ideal, batasDaya, batasAtap, perKwp, modul } = ukuranSistem(m, luasPerKwp);
  if (!modul) return { tolak: [{ isian: "luas", kunci: "tolak.luas" }] };

  const kwp = (modul * m.modul_wp) / 1000, produksi = kwp * perKwp;
  const umur = Math.round(A("plts_umur")), degr = A("plts_degradasi") / 100, naik = m.naik / 100;
  const prodTahun = (y) => produksi * (1 - degr) ** (y - 1);
  const pakaiCache = [];
  const terpakai = (y) => (pakaiCache[y] ??= terpakaiSetahun(prodTahun(y), kwhTahun, m).terpakai);
  const tarif = (y) => m.tarif * (1 + naik) ** (y - 1);

  const capex = kwp * m.harga_kwp, om = capex * (m.om / 100);
  const porsi = { modul_inverter: A("plts_modul_inverter"), struktur_kabel: A("plts_struktur_kabel"), pemasangan: A("plts_pemasangan") };
  const totPorsi = jumlah(Object.values(porsi));
  const gantiThn = Math.round(A("plts_inverter_ganti_tahun")), gantiNilai = capex * (A("plts_inverter_ganti_persen") / 100);
  const k = Math.min(Math.round(m.kontrak), umur);
  const sewa = jadwalUtang(capex, m.margin_sewa / 100, k, k)[0].cicilan;
  const ppa = (y) => m.tarif * (1 - m.diskon_ppa / 100) * (1 + naik) ** (y - 1) * terpakai(y);

  const olah = (skema) => {
    const pihak3 = skema === "sewa" || skema === "ppa";
    const bayar = skema === "sewa" ? () => sewa : ppa;
    return arusKas({
      capex: pihak3 ? 0 : capex,
      opexTahun: pihak3 ? (y) => (y <= k ? bayar(y) : om) : om,
      manfaatTahun: (y) => terpakai(y) * tarif(y),
      umur,
      ganti: tahunGanti(gantiThn, umur).filter((y) => !pihak3 || y > k).map((tahun) => ({ tahun, nilai: gantiNilai })),
      skema: skema === "pinjaman" ? { utang: m.porsi_utang / 100, bunga: m.bunga / 100, tenor: m.tenor } : {},
      pajak: { tarif: m.pajak / 100, susut: A("plts_susut_pajak") },
      diskonto: m.diskonto / 100, kwh: terpakai,
    });
  };
  const semua = Object.fromEntries(SKEMA.map((x) => [x, olah(x)]));
  const { arus, ukuran } = semua[m.skema];
  // tagihan PLN tanpa PLTS selama umur sistem; dikurangi arus kas bersih = total biaya listrik tiap skema
  const tanpa = jumlah(Array.from({ length: umur }, (_, i) => kwhTahun * tarif(i + 1)));
  const pihak3 = m.skema === "sewa" || m.skema === "ppa";
  const th1 = terpakaiSetahun(produksi, kwhTahun, m), pakai = th1.terpakai;
  const opex1 = m.skema === "sewa" ? sewa : m.skema === "ppa" ? ppa(1) : om;

  const perString = Math.floor(A("plts_tegangan_maks") / (A("plts_modul_voc") * 1.05));
  const kwAc = kwp / A("plts_rasio_dc_ac"), luas = kwp * luasPerKwp;
  const peringatan = [{ kunci: "ingat.kuota", nilai: {} }];
  if (modul < Math.ceil((ideal * 1000) / m.modul_wp - 1e-9)) peringatan.unshift({ kunci: batasAtap <= batasDaya ? "ingat.atap" : "ingat.daya", nilai: { ideal } });
  if (pakai / produksi < 0.85) peringatan.push({ kunci: "ingat.buang", nilai: { persen: (1 - pakai / produksi) * 100 } });

  // arus modal sendiri tahun 1 negatif: cicilan pinjaman atau sewa lebih besar dari penghematan
  if (m.skema !== "tunai" && arus.ekuitas[1] < 0) peringatan.unshift({ kunci: "ingat.cicilan", nilai: { kurang: Math.round(-arus.ekuitas[1] / 12) } });
  const emisi = kunciEmisi(m.prov);

  return {
    tolak: [],
    utama: [
      { id: "hemat", nilai: (pakai * m.tarif - opex1) / 12, satuan: "Rp" },
      { id: "kwp", nilai: kwp, satuan: "kWp" },
      { id: "nilai_sistem", nilai: capex, satuan: "Rp" },
      { id: "terpakai", nilai: (pakai / produksi) * 100, satuan: "%" },
      { id: "balik", nilai: ukuran.balik, satuan: "tahun" },
    ],
    rancangan: [
      { id: "modul", jumlah: modul, satuan: "unit", nilai: `${Math.round(m.modul_wp)} Wp` },
      { id: "string", jumlah: Math.ceil(modul / perString), satuan: "unit", nilai: `${Math.min(perString, modul)}`, ket: "ket.string" },
      { id: "inverter", jumlah: Math.max(1, Math.ceil(kwAc / m.inverter_kw)), satuan: "unit", nilai: `${Math.round(m.inverter_kw)} kW`, ket: "ket.inverter" },
      { id: "rangka", jumlah: luas, satuan: "m2", nilai: null, ket: "ket.rangka" },
      { id: "beban_atap", jumlah: (luas * A("plts_berat_atap")) / 1000, satuan: "ton", nilai: null, ket: "ket.beban_atap" },
      { id: "proteksi", jumlah: 1, satuan: "set", nilai: null, ket: "ket.proteksi" },
    ],
    produksi: { tahunan_kwh: produksi, bulanan_kwh: [] },
    capex: {
      total: pihak3 ? 0 : capex,
      baris: pihak3 ? [] : Object.entries(porsi).map(([id, p]) => ({ id, nilai: (capex * p) / totPorsi, asumsi: "plts_" + id })),
    },
    opex: { total: opex1, baris: [{ id: m.skema === "sewa" ? "sewa" : m.skema === "ppa" ? "ppa" : "om", nilai: opex1, asumsi: null }] },
    arus,
    ukuran,
    nilaiSistem: capex,
    emisi: { ton_per_tahun: (pakai * A(emisi)) / 1000, asumsi: emisi },
    grafik: [
      { id: "hari", bentuk: "garis", x: Array.from({ length: 24 }, (_, j) => String(j)), seri: [{ id: "beban", y: th1.bebanKerja }, { id: "surya", y: th1.suryaHari }], satuan: "kW" },
      { id: "skema", bentuk: "batang", x: ["banding.tanpa", ...SKEMA.map((x) => "pilihan.skema." + x)], seri: [{ id: "biaya", y: [tanpa, ...SKEMA.map((x) => tanpa - semua[x].arus.kumulatif[umur])] }], satuan: "Rp" },
    ],
    peringatan,
  };
}
