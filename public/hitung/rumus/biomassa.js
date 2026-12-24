/* PLTBm dan co-firing. Murni. Satuan: daya MW, energi MWh per tahun (kWh pada keluaran), bahan ton basah, nilai kalor GJ/ton, uang Rp.
   Nilai kalor dikoreksi kadar air: LHV(w) = LHV kering x (1 - w) - 2,44 w (panas uap air 2,44 GJ/ton).
   Bahan setahun = energi x 3,6 / (efisiensi x LHV). Pasokan kurang = produksi turun, bukan diabaikan. */
import { arusKas } from "../uang.js";
import { tarifBio, skemaDari, jumlahBaris } from "./biogas.js";

export const UAP_AIR = 2.44;
/** Nilai kalor pada kadar air w, dari nilai lhv0 pada kadar air w0 (pecahan). */
export const lhvBasah = (lhv0, w0, w) => ((lhv0 + UAP_AIR * w0) / (1 - w0)) * (1 - w) - UAP_AIR * w;

export function hitung(m, D) {
  const A = (k) => D.asumsi(k).nilai;
  const kurs = A("kurs_rp_usd"), co = m.mode === "cofiring";
  const lhv = lhvBasah(A("lhv_" + m.bahan), A("kadar_air_" + m.bahan) / 100, m.kadar_air / 100);
  if (!(lhv > 1)) return { tolak: [{ isian: "kadar_air", kunci: "tolak.basah" }] };
  const fk = m.fk / 100, eta = m.efisiensi / 100;
  const mwBio = co ? (m.pltu_mw * m.porsi_cofiring) / 100 : m.daya_mw;
  const mwhMau = mwBio * 8760 * fk, perlu = (mwhMau * 3.6) / (eta * lhv);
  const porsiPasok = Math.min(1, m.pasokan / perlu), ton = perlu * porsiPasok, mwh = mwhMau * porsiPasok;
  const gj = ton * lhv, kwh = mwh * 1000;
  const tonHari = ton / (365 * fk), stokTon = tonHari * m.stok_hari;
  const luas = stokTon / (A("bahan_kerapatan") * A("tumpukan_tinggi"));
  const truk = Math.ceil(tonHari / A("biomassa_truk_muatan"));
  const hargaTiba = m.harga_bahan + m.jarak * m.angkut;

  const bahanRp = ton * m.harga_bahan, angkutRp = ton * m.jarak * m.angkut;
  const gudang = { id: "gudang", nilai: luas * A("gudang_biaya"), asumsi: "gudang_biaya" };
  let baris, opexBaris;
  if (co) {
    baris = [{ id: "cofiring", nilai: m.pltu_mw * 1000 * A("cofiring_capex") * (m.porsi_cofiring / A("cofiring_porsi_acuan")) * kurs, asumsi: "cofiring_capex" }, gudang];
    opexBaris = [];
  } else {
    const total = mwBio * 1000 * A("pltbm_capex") * kurs;
    const bagi = ["boiler", "turbin", "penanganan", "listrik"].map((k) => ({ id: k, nilai: (total * A("pltbm_porsi_" + k)) / 100, asumsi: "pltbm_porsi_" + k }));
    baris = [...bagi, { id: "sipil", nilai: total - jumlahBaris(bagi), asumsi: "pltbm_capex" }, gudang, { id: "jaringan", nilai: m.jalur * A("desa_jaringan"), asumsi: "desa_jaringan" }];
    opexBaris = [
      { id: "om", nilai: mwBio * A("pltbm_opex") * kurs, asumsi: "pltbm_opex" },
      { id: "variabel", nilai: mwh * A("pltbm_opex_variabel") * kurs, asumsi: "pltbm_opex_variabel" },
    ];
  }
  baris.push({ id: "cadangan", nilai: (jumlahBaris(baris) * m.cadangan) / 100 });
  opexBaris.push({ id: "bahan", nilai: bahanRp, asumsi: "harga_biomassa_" + m.bahan }, { id: "angkut", nilai: angkutRp, asumsi: "angkut_biomassa" });
  const capex = jumlahBaris(baris), opex = jumlahBaris(opexBaris);

  const umur = co ? Math.round(m.sisa_umur) : Math.min(A("pltbm_umur"), D.data.peluang.harga_patokan.teknologi.bioenergi.tahun_maks.PLTBm);
  const batubaraTon = co ? gj / A("nilai_kalor_batubara") : 0;
  const karbon = co && m.karbon ? ((gj * A("faktor_emisi_batubara")) / 1000) * A("harga_karbon_idx") : 0;
  const tarif = co ? null : tarifBio(D, "PLTBm", mwBio, m.prov);
  const manfaat = co ? () => batubaraTon * m.harga_batubara * kurs + karbon : (y) => kwh * tarif(y);
  const { arus, ukuran } = arusKas({
    capex, opexTahun: opex, manfaatTahun: manfaat, umur, skema: skemaDari(m),
    pajak: { tarif: m.pajak / 100 }, diskonto: m.diskonto / 100, kwh: co ? null : kwh,
  });

  const peringatan = [{ kunci: "ingat.pasok", nilai: {} }];
  if (porsiPasok < 1) peringatan.push({ kunci: "ingat.kurang", nilai: { persen: porsiPasok * 100, perlu: Math.round(perlu) } });
  if (manfaat(1) < opex) peringatan.push({ kunci: "ingat.rugi", nilai: {} });
  if (!co && mwBio < 3) peringatan.push({ kunci: "ingat.kecil", nilai: { mw: mwBio } });
  if (co && m.porsi_cofiring > 10) peringatan.push({ kunci: "ingat.porsi", nilai: {} });
  if (m.jarak > 100) peringatan.push({ kunci: "ingat.jauh", nilai: {} });

  const jarak = [10, 25, 50, 75, 100, 150, 200];
  const perKwh = (j) => ((m.harga_bahan + j * m.angkut) * ton) / kwh;
  const nilaiKwh = manfaat(1) / kwh;
  return {
    tolak: [],
    utama: [
      { id: "daya", nilai: mwBio, satuan: "MW" },
      { id: "bahan", nilai: ton, satuan: "ton/tahun" },
      { id: "capex", nilai: capex, satuan: "Rp" },
      { id: "balik", nilai: ukuran.balik, satuan: "tahun" },
    ],
    rancangan: [
      { id: "lhv", jumlah: lhv, satuan: "GJ/ton", nilai: "pilihan.bahan." + m.bahan, ket: "ket.lhv" },
      { id: "harian", jumlah: tonHari, satuan: "ton/hari", nilai: null },
      { id: "truk", jumlah: truk, satuan: "rit/hari", nilai: `${A("biomassa_truk_muatan")} ton`, ket: "ket.truk" },
      { id: "stok", jumlah: stokTon, satuan: "ton", nilai: null, ket: "ket.stok" },
      { id: "gudang", jumlah: luas, satuan: "m2", nilai: null, ket: "ket.gudang" },
      ...(co ? [{ id: "batubara", jumlah: batubaraTon, satuan: "ton/tahun", nilai: null }, { id: "umpan", jumlah: 1, satuan: "set", nilai: null, ket: "ket.umpan" }]
        : [{ id: "boiler", jumlah: ((mwBio / eta) * A("boiler_pltbm_efisiensi") * 3.6) / A("uap_entalpi"), satuan: "ton uap/jam", nilai: null, ket: "ket.boiler" }, { id: "turbin", jumlah: 1, satuan: "unit", nilai: `${Math.round(mwBio * 100) / 100} MW`, ket: "ket.turbin" }]),
    ],
    produksi: { tahunan_kwh: kwh, bulanan_kwh: [] },
    capex: { total: capex, baris },
    opex: { total: opex, baris: opexBaris },
    arus,
    ukuran,
    emisi: co
      ? { ton_per_tahun: (gj * A("faktor_emisi_batubara")) / 1000, asumsi: "faktor_emisi_batubara" }
      : { ton_per_tahun: mwh * A("faktor_emisi_grid"), asumsi: "faktor_emisi_grid" },
    grafik: [
      { id: "jarak", bentuk: "garis", x: jarak.map((j) => j + " km"), seri: [{ id: "biaya_bahan", y: jarak.map(perKwh) }, { id: "nilai_listrik", y: jarak.map(() => nilaiKwh) }], satuan: "Rp/kWh" },
      { id: "pasok", bentuk: "kolom", x: ["seri.tersedia", "seri.kebutuhan"], seri: [{ id: "bahan", y: [m.pasokan, perlu] }], satuan: "ton" },
      { id: "capex", bentuk: "donat", x: baris.map((b) => "biaya." + b.id), seri: [{ id: "biaya", y: baris.map((b) => b.nilai) }], satuan: "Rp" },
    ],
    peringatan,
    tiba: hargaTiba,
  };
}
