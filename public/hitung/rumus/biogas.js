/* Biogas dari kotoran sapi, POME, atau limbah cair. Murni. Satuan: bahan ton atau m3 per hari, gas m3 per hari,
   digester m3, daya kW, energi kWh per tahun, LPG kg, uang Rp; isian "persen" 0..100.
   Metana = bahan x hasil metana. Digester = lumpur per hari x waktu tinggal / porsi isi.
   Listrik = metana x nilai kalor / 3,6 x efisiensi mesin. LPG setara memakai efisiensi kedua kompor. */
import { arusKas } from "../uang.js";
import { tabelDariData } from "../../inti/kelayakan_rumus.js";

/** Harga patokan Perpres 112/2022 bioenergi (peluang.json), Rp/kWh menurut tahun operasi. jenis: PLTBm | PLTBg. */
export function tarifBio(D, jenis, mw, prov) {
  const tingkat = D.data.peluang.harga_patokan.teknologi.bioenergi.tingkat.filter((t) => t.jenis === jenis);
  const t = tingkat[tabelDariData(tingkat).findIndex(([batas]) => mw <= batas)];
  const F = D.data.peluang.baris.find((b) => b.kode === prov)?.faktor_lokasi?.F ?? 1;
  const kurs = D.asumsi("kurs_rp_usd").nilai;
  return (tahun) => ((tahun <= 10 ? t.koef_1_10 * F : t.tahun_11_dst) * kurs) / 100;
}

/** Skema bayar dari isian bersama. */
export const skemaDari = (m) => ({ hibah: (m.hibah || 0) / 100, ...(m.skema === "pinjaman" ? { utang: m.porsi_utang / 100, bunga: m.bunga / 100, tenor: m.tenor } : {}) });

export const jumlahBaris = (baris) => baris.reduce((s, b) => s + b.nilai, 0);

export const volumeDigester = (lumpurM3Hari, hari, porsiIsi) => (lumpurM3Hari * hari) / porsiIsi;

/** kg LPG yang panas bergunanya sama dengan m3 metana. */
export const setaraLpg = (ch4, mjPerM3, effBiogas, lpgKwhPerKg, effLpg) => ((ch4 * mjPerM3) / 3.6) * effBiogas / (lpgKwhPerKg * effLpg);

export function hitung(m, D) {
  const A = (k) => D.asumsi(k).nilai;
  const kurs = A("kurs_rp_usd"), frak = A("biogas_fraksi_metana"), mj = A("metana_nilai_kalor");
  const sapi = m.bahan === "sapi", listrik = m.pakai === "listrik", jual = listrik && m.jual === "pln";
  let ch4, lumpur, bahanTon;
  if (sapi) {
    bahanTon = ((m.ekor * A("kotoran_sapi")) / 1000) * (A("kotoran_terkumpul") / 100);
    ch4 = bahanTon * A("biogas_metana_kotoran");
    lumpur = bahanTon * (1 + A("digester_air_kotoran"));
  } else if (m.bahan === "pome") {
    bahanTon = m.tbs_jam * m.jam_olah * A("pome_per_tbs");
    ch4 = bahanTon * A("biogas_pome") * frak;
    lumpur = bahanTon;
  } else {
    bahanTon = m.limbah_ton;
    ch4 = bahanTon * m.hasil_limbah;
    lumpur = bahanTon;
  }
  const hari = m.hari;
  if (!(ch4 > 0)) return { tolak: [{ isian: sapi ? "ekor" : m.bahan === "pome" ? "tbs_jam" : "limbah_ton", kunci: "tolak.bahan" }] };
  const gas = ch4 / frak, volume = volumeDigester(lumpur, m.retensi, A("digester_porsi_isi"));

  const eff = A(sapi ? "genset_biogas_efisiensi" : "pltbg_efisiensi");
  const kwhHari = (ch4 * mj * eff) / 3.6, daya = listrik ? kwhHari / m.jam_genset : 0, produksi = listrik ? kwhHari * hari : 0;
  const lpgTersedia = setaraLpg(ch4, mj, A("kompor_biogas_efisiensi"), A("nilai_kalor_lpg"), A("kompor_lpg_efisiensi")) * hari;
  const lpgPakai = listrik ? 0 : Math.min(lpgTersedia, m.lpg_bulan * 12);

  const baris = [];
  const digesterSendiri = sapi || !listrik;
  if (digesterSendiri) baris.push({ id: "digester", nilai: volume * m.harga_digester, asumsi: sapi ? "digester_rumah_capex" : "laguna_capex" });
  let genset = 0;
  if (listrik && sapi) {
    genset = daya * A("genset_biogas_harga");
    baris.push({ id: "genset", nilai: genset, asumsi: "genset_biogas_harga" }, { id: "saring", nilai: daya * A("saring_biogas_harga"), asumsi: "saring_biogas_harga" });
  } else if (listrik) baris.push({ id: "pltbg", nilai: daya * A("pltbg_capex") * kurs, asumsi: "pltbg_capex" });
  else baris.push({ id: "pipa_kompor", nilai: A("pipa_kompor_harga"), asumsi: "pipa_kompor_harga" });
  if (jual) baris.push({ id: "jaringan", nilai: m.jalur * A("desa_jaringan"), asumsi: "desa_jaringan" });
  const capex = jumlahBaris(baris);

  const opexBaris = digesterSendiri
    ? [{ id: "om", nilai: capex * (A("digester_om") / 100), asumsi: "digester_om" }]
    : [{ id: "om", nilai: (daya / 1000) * A("pltbg_opex") * kurs, asumsi: "pltbg_opex" }];
  const opex = jumlahBaris(opexBaris);

  const umur = !listrik ? A("digester_rumah_umur") : jual ? Math.min(A("pltbg_umur"), D.data.peluang.harga_patokan.teknologi.bioenergi.tahun_maks.PLTBg) : A("pltbg_umur");
  const terjual = produksi * (jual || !listrik ? 1 : m.porsi / 100);
  const tarif = jual ? tarifBio(D, "PLTBg", daya / 1000, m.prov) : (y) => m.tarif * (1 + A("kenaikan_tarif") / 100) ** (y - 1);
  const pupukKg = m.pupuk ? bahanTon * A("bioslurry_porsi") * hari * 1000 : 0, pupuk = pupukKg * A("pupuk_bioslurry_harga");
  const energiRp = (y) => (listrik ? terjual * tarif(y) : lpgPakai * m.harga_lpg);
  const ganti = [];
  if (genset) for (let y = A("genset_biogas_umur") + 1; y <= umur; y += A("genset_biogas_umur")) ganti.push({ tahun: y, nilai: genset });
  // kubah sapi yang umurnya habis sebelum proyek selesai dibangun lagi
  if (sapi) for (let y = A("digester_rumah_umur") + 1; y <= umur; y += A("digester_rumah_umur")) ganti.push({ tahun: y, nilai: baris[0].nilai });
  const { arus, ukuran } = arusKas({
    capex, opexTahun: opex, manfaatTahun: (y) => energiRp(y) + pupuk, umur, ganti,
    skema: skemaDari(m), pajak: jual ? { tarif: A("pajak_badan") / 100 } : null, diskonto: m.diskonto / 100, kwh: listrik ? terjual : null,
  });

  const peringatan = [{ kunci: "ingat.hasil", nilai: {} }];
  if (jual) peringatan.push({ kunci: "ingat.patokan", nilai: {} });
  if (listrik && !sapi && daya < 500) peringatan.push({ kunci: "ingat.kecil", nilai: { kw: daya } });
  if (!listrik && lpgTersedia > m.lpg_bulan * 12) peringatan.push({ kunci: "ingat.lebih", nilai: { persen: (1 - lpgPakai / lpgTersedia) * 100 } });
  if (m.pupuk) peringatan.push({ kunci: "ingat.pupuk", nilai: {} });

  return {
    tolak: [],
    utama: [
      listrik ? { id: "daya", nilai: daya, satuan: "kW" } : { id: "lpg", nilai: lpgPakai / 12, satuan: "kg" },
      { id: "volume", nilai: volume, satuan: "m3" },
      { id: "capex", nilai: capex, satuan: "Rp" },
      { id: "balik", nilai: ukuran.balik, satuan: "tahun" },
    ],
    rancangan: [
      { id: "bahan", jumlah: bahanTon, satuan: "ton/hari", nilai: "pilihan.bahan." + m.bahan },
      { id: "gas", jumlah: gas, satuan: "m3/hari", nilai: null, ket: "ket.gas" },
      { id: "metana", jumlah: ch4, satuan: "m3/hari", nilai: null },
      { id: "digester", jumlah: volume, satuan: "m3", nilai: sapi ? "rancang.kubah" : "rancang.laguna", ket: "ket.digester" },
      ...(listrik ? [{ id: "genset", jumlah: daya, satuan: "kW", nilai: null, ket: "ket.genset" }, { id: "saring", jumlah: 1, satuan: "set", nilai: null, ket: "ket.saring" }]
        : [{ id: "kompor", jumlah: 1, satuan: "set", nilai: null, ket: "ket.kompor" }]),
    ],
    produksi: { tahunan_kwh: listrik ? produksi : null, bulanan_kwh: [] },
    capex: { total: capex, baris },
    opex: { total: opex, baris: opexBaris },
    arus,
    ukuran,
    emisi: listrik
      ? { ton_per_tahun: (terjual * A("faktor_emisi_grid")) / 1000, asumsi: "faktor_emisi_grid" }
      : { ton_per_tahun: (lpgPakai * A("faktor_emisi_lpg")) / 1000, asumsi: "faktor_emisi_lpg" },
    grafik: [
      listrik
        ? { id: "listrik", bentuk: "kolom", x: ["seri.hasil_gas", "seri.dipakai"], seri: [{ id: "listrik", y: [produksi, terjual] }], satuan: "kWh" }
        : { id: "lpg", bentuk: "kolom", x: ["seri.hasil_gas", "seri.kebutuhan", "seri.dipakai"], seri: [{ id: "lpg", y: [lpgTersedia, m.lpg_bulan * 12, lpgPakai] }], satuan: "kg" },
      { id: "setahun", bentuk: "kolom", x: ["seri.energi", "seri.pupuk", "seri.rawat"], seri: [{ id: "rupiah", y: [energiRp(1), pupuk, opex] }], satuan: "Rp" },
      { id: "capex", bentuk: "donat", x: baris.map((b) => "biaya." + b.id), seri: [{ id: "biaya", y: baris.map((b) => b.nilai) }], satuan: "Rp" },
    ],
    peringatan,
  };
}
