/* PLTP. Murni. Satuan: daya MW, suhu derajat C, biaya sumur juta USD, uang Rp. Tahun 0 = mulai operasi (COD).
   Sumur produksi = ceil(MW / MW per sumur), dibor ceil(itu / rasio sukses pengembangan). Injeksi = rasio x sumur produksi.
   Uap turun `laju_turun` persen per tahun; bila di bawah target, satu sumur tambahan (biaya / sukses operasi) dibor.
   Peluang sumber daya terbukti = peluang lapangan x (1 - (1 - sukses eksplorasi)^sumur eksplorasi): sumur satu lapangan tidak saling bebas.
   NPV tertimbang risiko = p x max(NPV, -eksplorasi) - (1 - p) x eksplorasi: lapangan terbukti tetapi rugi besar tidak diteruskan.
   Bunga masa bangun hanya untuk bagian pinjaman, dengan bunga pinjaman. NPV dinilai pada tahun mulai operasi. */
import { arusKas } from "../uang.js";
import { tarifPatokan } from "./pltmh.js";
import { kunciEmisi } from "./kendaraan.js";

export const teknologiUap = (suhu) => (suhu < 180 ? "binari" : "flash");
export const peluangTerbukti = (sukses, sumur) => 1 - (1 - sukses) ** sumur;
export const npvRisiko = (p, npvProyek, eksplorasi) => p * Math.max(npvProyek, -eksplorasi) - (1 - p) * eksplorasi;
export function sumurAwal({ mw, mwSumur, suksesPeng, rasioInjeksi }) {
  const produksi = Math.ceil(mw / mwSumur - 1e-9), injeksi = Math.ceil(produksi * rasioInjeksi - 1e-9);
  return { produksi, injeksi, borProduksi: Math.ceil(produksi / suksesPeng - 1e-9), borInjeksi: Math.ceil(injeksi / suksesPeng - 1e-9) };
}
/** Kapasitas uap tiap tahun dan sumur tambahan yang dibor. */
export function jadwalMakeup({ mw, mwSumur, laju, umur, awal }) {
  let uap = awal * mwSumur;
  return Array.from({ length: umur }, () => {
    uap *= 1 - laju;
    let baru = 0;
    while (uap < mw - 1e-9) { uap += mwSumur; baru++; }
    return { uap, baru };
  });
}

export function hitung(m, D) {
  const A = (k) => D.asumsi(k).nilai;
  const prov = D.data.peluang.baris.find((b) => b.kode === m.prov);
  const potensi = prov?.potensi?.panas_bumi?.mw ?? 0;
  if (!(potensi > 0)) return { tolak: [{ isian: "prov", kunci: "tolak.potensi_nol" }] };
  if (m.kapasitas > potensi) return { tolak: [{ isian: "kapasitas", kunci: "tolak.potensi", param: { maks: potensi } }] };
  const mw = m.kapasitas, kurs = A("kurs_rp_usd");
  const s = sumurAwal({ mw, mwSumur: m.mw_sumur, suksesPeng: m.sukses_peng / 100, rasioInjeksi: m.rasio_injeksi });
  const sumurRp = m.biaya_sumur * 1e6 * kurs, nEks = Math.round(m.sumur_eks);
  const eksplorasi = m.bor_negara ? 0 : nEks * sumurRp;
  const porsiBor = A("pltp_porsi_bor") / 100, permukaan = m.capex * (1 - porsiBor) * mw * 1000 * kurs, porsiPipa = A("pltp_porsi_pipa_uap") / 100;
  const baris = [
    { id: "eksplorasi", nilai: eksplorasi, asumsi: "pltp_biaya_sumur" },
    { id: "produksi", nilai: s.borProduksi * sumurRp, asumsi: "pltp_biaya_sumur" },
    { id: "injeksi", nilai: s.borInjeksi * sumurRp, asumsi: "pltp_biaya_sumur" },
    { id: "pipa_uap", nilai: permukaan * porsiPipa, asumsi: "pltp_porsi_pipa_uap" },
    { id: "pembangkit", nilai: permukaan * (1 - porsiPipa), asumsi: "pltp_capex" },
  ];
  const diskonto = m.diskonto / 100, lama = m.tahun_cod;
  const pinjam = m.skema === "pinjaman";
  if (pinjam) baris.push({ id: "bunga_konstruksi", nilai: baris.reduce((a, b) => a + b.nilai, 0) * (m.porsi_utang / 100) * ((1 + m.bunga / 100) ** (lama / 2) - 1) });
  const capex = baris.reduce((a, b) => a + b.nilai, 0);
  const umur = Math.min(30, A("pltp_umur")), fk = m.fk / 100;
  const produksi = mw * 1000 * 8760 * fk;
  const jadwal = jadwalMakeup({ mw, mwSumur: m.mw_sumur, laju: m.laju_turun / 100, umur, awal: s.produksi });
  const sumurTambah = jadwal.reduce((a, b) => a + b.baru, 0);
  const biayaTambah = sumurRp / (m.sukses_op / 100);
  const ganti = jadwal.map((j, i) => ({ tahun: i + 1, nilai: j.baru * biayaTambah })).filter((g) => g.nilai > 0);
  const om = A("pltp_opex") * mw * kurs, variabel = A("pltp_opex_variabel") * (produksi / 1000) * kurs;
  const patok = m.tarif_mode === "patokan", tarif = patok ? tarifPatokan(D, "panas_bumi", mw, m.prov) : () => m.tarif;
  const { arus, ukuran } = arusKas({
    capex, opexTahun: om + variabel, manfaatTahun: (y) => produksi * tarif(y), umur, ganti,
    skema: pinjam ? { utang: m.porsi_utang / 100, bunga: m.bunga / 100, tenor: m.tenor } : {},
    pajak: { tarif: A("pajak_badan") / 100 }, diskonto, kwh: produksi,
  });
  const p = (m.peluang_lapangan / 100) * peluangTerbukti(m.sukses_eks / 100, nEks);
  const tertimbang = npvRisiko(p, ukuran.npv, eksplorasi);
  const peringatan = [{ kunci: "ingat.risiko", nilai: { p: p * 100, npv: tertimbang / 1e9 } }, { kunci: "ingat.waktu", nilai: { n: lama } }];
  if (ukuran.npv < -eksplorasi) peringatan.push({ kunci: "ingat.tidak_diteruskan", nilai: {} });
  if (mw / potensi > 0.5) peringatan.push({ kunci: "ingat.potensi", nilai: { mw: potensi } });
  if (m.suhu < 150) peringatan.push({ kunci: "ingat.suhu", nilai: {} });

  if (patok) peringatan.push({ kunci: "ingat.patokan", nilai: {} });

  const emisi = kunciEmisi(m.prov);
  return {
    tolak: [],
    utama: [
      { id: "produksi", nilai: produksi, satuan: "kWh" },
      { id: "capex", nilai: capex, satuan: "Rp" },
      { id: "peluang", nilai: p * 100, satuan: "%" },
      { id: "npv_risiko", nilai: tertimbang, satuan: "Rp" },
      { id: "balik", nilai: ukuran.balik, satuan: "tahun" },
    ],
    rancangan: [
      { id: "teknologi", jumlah: mw, satuan: "MW", nilai: "teknologi." + teknologiUap(m.suhu), ket: "ket.teknologi" },
      { id: "eksplorasi", jumlah: nEks, satuan: "sumur", nilai: null, ket: m.bor_negara ? "ket.bor_negara" : "ket.eksplorasi" },
      { id: "produksi", jumlah: s.borProduksi, satuan: "sumur", nilai: null, ket: "ket.produksi" },
      { id: "injeksi", jumlah: s.borInjeksi, satuan: "sumur", nilai: null, ket: "ket.injeksi" },
      { id: "tambahan", jumlah: sumurTambah, satuan: "sumur", nilai: null, ket: "ket.tambahan" },
      { id: "cod", jumlah: lama, satuan: "tahun", nilai: null, ket: "ket.cod" },
    ],
    produksi: { tahunan_kwh: produksi, bulanan_kwh: [] },
    capex: { total: capex, baris },
    opex: { total: om + variabel, baris: [{ id: "om", nilai: om, asumsi: "pltp_opex" }, { id: "variabel", nilai: variabel, asumsi: "pltp_opex_variabel" }] },
    arus,
    ukuran,
    emisi: { ton_per_tahun: (produksi * A(emisi)) / 1000, asumsi: emisi },
    grafik: [
      { id: "uap", bentuk: "garis", x: jadwal.map((_, i) => String(i + 1)), seri: [{ id: "uap", y: jadwal.map((j) => j.uap) }, { id: "target", y: jadwal.map(() => mw) }], satuan: "MW" },
      { id: "sumur", bentuk: "kolom", x: ["rancang.eksplorasi", "rancang.produksi", "rancang.injeksi", "rancang.tambahan"], seri: [{ id: "sumur", y: [nEks, s.borProduksi, s.borInjeksi, sumurTambah] }], satuan: "sumur" },
      { id: "capex", bentuk: "donat", x: baris.map((b) => "biaya." + b.id), seri: [{ id: "biaya", y: baris.map((b) => b.nilai) }], satuan: "Rp" },
    ],
    peringatan,
  };
}
