/* Rumus murni Kotak alat (/alat): tanpa DOM, dipakai layar dan tests/alat.test.mjs.
   Hanya berisi hitungan yang belum ada di inti lain; selebihnya meneruskan ke mesin yang sudah ada.
   Masukan tak sah (kosong, negatif, bukan angka) menghasilkan null, tidak pernah 0 karangan. */
import { lcoe, keRpKwh, dayaMikrohidro, fkBayu, anginHub, ALFA_GESER, JAM_TAHUN } from "./kelayakan_rumus.js";
import { npv, irr, balikModal, anuitas } from "./model_keuangan_rumus.js";
import { kwpPanel } from "./panel.js";

const ada = (...x) => x.every((v) => typeof v === "number" && Number.isFinite(v) && v >= 0);
const lebih0 = (...x) => ada(...x) && x.every((v) => v > 0);

export { kwpPanel };

/** PLTS + baterai di luar jaringan. effSistem (rugi baterai dan pengendali) dan effBaterai pecahan; dod pecahan; pvout kWh/kWp/tahun. */
export function offGrid({ kwhHari, pvout, hari, dod, effSistem, effBaterai }) {
  if (!lebih0(kwhHari, pvout, dod, effSistem, effBaterai) || !ada(hari)) return null;
  return { kwp: kwpPanel(kwhHari, pvout, effSistem), kwhBaterai: (kwhHari * hari) / (dod * effBaterai) };
}

/** Batas atas MW dari teks kapasitas lampiran ("s.d. 1 MW", ">1-3 MW", ">100 MW", "semua"). */
export const batasAtas = (teks) => { const m = /(?:s\.d\.\s*|-)([\d.,]+)\s*MW/.exec(teks); return m ? parseFloat(m[1].replace(",", ".")) : Infinity; };
export const barisPatokan = (baris, tek, varian, mw) => {
  const ls = baris.filter((b) => b.kelompok === "tarif" && b.teknologi === tek && b.varian === varian).sort((a, b) => batasAtas(a.kapasitas) - batasAtas(b.kapasitas));
  return lebih0(mw) ? ls.find((b) => mw <= batasAtas(b.kapasitas)) || null : null;
};
/** Harga patokan (sen USD/kWh). Tahun 1-10: dasar x F x pengali; harga tetap (pakai_faktor_f = false) dipakai apa adanya. Tahun 11+ sudah memuat pengali. */
export function hargaPatokan(baris, F) {
  if (!baris || (baris.pakai_faktor_f && !lebih0(F))) return null;
  const awal = baris.pakai_faktor_f ? baris.thn_1_10_dasar * F * (baris.pengali ?? 1) : baris.thn_1_10_dasar;
  return { awal, lanjut: baris.thn_11_dst ?? null };
}

/** Umur proyek di atas ini ditolak: dipakai sebagai panjang deret arus kas, jadi angka besar membekukan layar. */
export const UMUR_MAKS = 100;
/** LCOE cepat: capex USD/kW, opex USD/kW/tahun, fk dan wacc persen. */
export function lcoeCepat({ capex, opex, fk, umur, wacc, kurs }) {
  if (!lebih0(capex, fk, umur, kurs) || umur > UMUR_MAKS || !ada(opex, wacc) || fk > 100) return null;
  const kwhPerKw = 8760 * (fk / 100), sen = lcoe({ capex, opex, umur, wacc: wacc / 100, kwhPerKw });
  return { sen, rp: keRpKwh(sen, kurs), kwhPerKw };
}

/** Satuan energi dalam GJ. TOE = 41,868 GJ (IEA); MMBTU = 1,055056 GJ; SBM (BOE) = 5,8 MMBTU. */
export const SATUAN_GJ = { GJ: 1, MWh: 3.6, GWh: 3600, MMBTU: 1.055056, SBM: 5.8 * 1.055056, TOE: 41.868 };
export const konversi = (nilai, dari, ke) => (ada(nilai) && SATUAN_GJ[dari] && SATUAN_GJ[ke] ? (nilai * SATUAN_GJ[dari]) / SATUAN_GJ[ke] : null);

/** Biaya jalan per bulan: bensin lawan listrik. rugi = persen energi hilang saat mengisi. */
export function biayaKendaraan({ km, kmPerLiter, bensin, kwh100, tarif, rugi = 0 }) {
  if (!ada(km, bensin, tarif, rugi) || !lebih0(kmPerLiter, kwh100) || rugi >= 100) return null;
  const liter = km / kmPerLiter, kwh = (km / 100) * kwh100 / (1 - rugi / 100);
  return { liter, kwh, bbm: liter * bensin, listrik: kwh * tarif, hemat: liter * bensin - kwh * tarif };
}

/** Kelayakan stasiun pengisian (tanpa pajak dan utang). opexPersen dan diskonto dalam persen; capex per unit. */
export function spklu({ unit, capex, sesi, kwhSesi, jual, beli, opexPersen, umur, diskonto }) {
  if (!lebih0(unit, capex, umur) || umur > UMUR_MAKS || !ada(sesi, kwhSesi, jual, beli, opexPersen, diskonto)) return null;
  const modal = unit * capex, kwh = unit * sesi * kwhSesi * 365, margin = kwh * (jual - beli), om = modal * (opexPersen / 100);
  const arus = [-modal, ...Array(Math.round(umur)).fill(margin - om)];
  return { modal, kwh, margin, om, bersih: margin - om, npv: npv(diskonto / 100, arus), irr: irr(arus), balik: balikModal(arus) };
}

/** Biogas dari ternak. gasPerEkor m3/hari; metana dan eff persen; 35,8 MJ per m3 metana dan 47,3 MJ per kg elpiji (nilai kalor bawah). */
export function biogasTernak({ ekor, gasPerEkor, metana, eff }) {
  if (!ada(ekor, gasPerEkor, metana, eff) || metana > 100 || eff > 100) return null;
  const m3 = ekor * gasPerEkor, mj = m3 * (metana / 100) * 35.8, kwhHari = (mj / 3.6) * (eff / 100);
  return { m3, kwhHari, kw: kwhHari / 24, lpgKg: mj / 47.3 };
}
/** Biogas dari limbah cair sawit (POME). tph = ton TBS per jam; gjPerM3 = energi biogas per m3 POME. */
export function biogasPome({ tph, jam, hari, pomePerTbs, gjPerM3, eff }) {
  if (!ada(tph, jam, hari, pomePerTbs, gjPerM3, eff) || jam > 24 || hari > 366 || eff > 100) return null;
  const pome = tph * jam * pomePerTbs, kwhHari = ((pome * gjPerM3 * 1000) / 3.6) * (eff / 100);
  return { pome, kwhHari, kw: kwhHari / 24, mwhTahun: (kwhHari * hari) / 1000 };
}

/** Mikrohidro. debit m3/s, head m, eta dan fk persen. */
export function mikrohidro({ debit, head, eta, fk }) {
  if (!ada(debit, head, eta, fk) || eta > 100 || fk > 100) return null;
  const kw = dayaMikrohidro(debit, head, eta / 100);
  return { kw, mwh: (kw * JAM_TAHUN * (fk / 100)) / 1000 };
}
/** Turbin angin: kecepatan rata-rata pada tinggi ukur dibawa ke tinggi hub, lalu kurva daya generik x Weibull k=2. */
export function turbinAngin({ mw, v, ukur, hub, rugi }) {
  if (!ada(mw, v, rugi) || !lebih0(ukur, hub) || rugi >= 100) return null;
  const vHub = anginHub(v * (50 / ukur) ** ALFA_GESER, hub), k = fkBayu(vHub, { rugi: rugi / 100 });
  return { vHub, fk: k * 100, mwh: mw * JAM_TAHUN * k };
}
/** Biomassa cofiring; persen = porsi energi masukan PLTU. lhv GJ per ton. */
export function cofiring({ mw, fk, eff, persen, lhv }) {
  if (!ada(mw, fk, persen) || !lebih0(eff, lhv) || fk > 100 || eff > 100 || persen > 100) return null;
  const mwh = mw * JAM_TAHUN * (fk / 100), ton = (((mwh * 3.6) / (eff / 100)) * (persen / 100)) / lhv;
  return { mwh, ton, tonHari: ton / 365 };
}
/** PLTS darat: jumlah panel, lahan, produksi. */
export function lahanPlts({ mwp, wp, haPerMwp, pvout }) {
  if (!ada(mwp, haPerMwp) || !lebih0(wp, pvout)) return null;
  return { panel: Math.ceil((mwp * 1e6) / wp), ha: mwp * haPerMwp, mwh: mwp * pvout };
}
/** Biaya lindung nilai; pokok turun rata tiap tahun, premi dikenakan pada saldo awal tahun. premi dan porsi persen. */
export function lindungNilai({ pinjaman, tenor, premi, porsi, kurs }) {
  if (!ada(pinjaman, premi, porsi) || !lebih0(tenor, kurs) || porsi > 100) return null;
  const n = Math.round(tenor);
  if (!n) return null;
  const setahun = pinjaman * (porsi / 100) * (premi / 100) * kurs, total = (setahun * (n + 1)) / 2;
  return { total, pertama: setahun, rata: total / n };
}
/** Utang maksimum dari arus kas tersedia (CFADS) dan DSCR sasaran; bunga persen. */
export function utangMaks({ cfads, dscr, bunga, tenor, utang }) {
  if (!ada(cfads, bunga) || !lebih0(dscr, tenor)) return null;
  const r = bunga / 100, n = Math.round(tenor);
  if (!n) return null;
  const cicilanMaks = cfads / dscr, maks = r ? (cicilanMaks * (1 - (1 + r) ** -n)) / r : cicilanMaks * n;
  const cicilan = ada(utang) ? anuitas(utang, r, n) : null;
  return { maks, cicilanMaks, cicilan, dscrUtang: cicilan > 0 ? cfads / cicilan : null };
}
/** TKDN gabungan berbobot nilai. Baris tanpa nilai dan tanpa persen dilewati; terisi sebelah = belum lengkap. */
export function tkdnGabung(baris) {
  const isi = baris.filter((b) => b.nilai != null || b.persen != null);
  if (!isi.length || !isi.every((b) => ada(b.nilai, b.persen) && b.persen <= 100)) return null;
  const total = isi.reduce((s, b) => s + b.nilai, 0), dalam = isi.reduce((s, b) => s + (b.nilai * b.persen) / 100, 0);
  return total > 0 ? { total, dalam, persen: (dalam / total) * 100 } : null;
}
/** 1 REC = 1 MWh. harga Rp per REC. */
export function kebutuhanRec({ mwh, target, sendiri, harga }) {
  if (!ada(mwh, target, sendiri, harga) || target > 100) return null;
  const perlu = (mwh * target) / 100, rec = Math.ceil(Math.max(0, perlu - sendiri));
  return { perlu, rec, biaya: rec * harga };
}
/** Batu bara: nilai kalor (GJ/ton) dan faktor emisi diisi pemanggil dari hitung_asumsi.json (argumen kalor dan efBatubara).
    Faktor emisi IPCC 2006 (tCO2/TJ) dan isi energi GJ per satuan pakai (liter solar, ton batu bara, MMBTU gas). Solar 43,0 GJ/t dengan massa jenis asumsi 0,84 kg/liter. */
export const BAHAN_BAKAR = { solar: { ef: 74.1, gj: 0.0361 }, batubara: {}, gas: { ef: 56.1, gj: 1.055056 } };
export function emisiProduk({ produksi, listrik, bersih, fe, bahan, pakai, proses, kalor, efBatubara }) {
  if (!lebih0(produksi) || !ada(listrik, bersih, fe, pakai, proses) || !BAHAN_BAKAR[bahan]) return null;
  const b = bahan === "batubara" ? { gj: kalor, ef: efBatubara } : BAHAN_BAKAR[bahan];
  if (!lebih0(b.gj, b.ef)) return null;
  const dariListrik = Math.max(0, listrik - bersih) * fe, dariBakar = (pakai * b.gj * b.ef) / 1000;
  const total = dariListrik + dariBakar + proses;
  return { dariListrik, dariBakar, total, perTon: total / produksi };
}
/** Target daerah dalam energi (sektor listrik saja): porsi target (energi primer RUED) dipakai sebagai porsi listrik yang dibangkitkan.
    beban GWh = penjualan tahun dasar; porsi dan cf = { surya, hidro, ... } (bobot bauran; cf persen). MW = GWh tambahan / (8760 x cf). */
export function targetDaerah({ persen, tahun, dasar, beban, ebtAwal, tumbuh, rugi, porsi, cf }) {
  if (!ada(persen, tahun, dasar, beban, ebtAwal, tumbuh, rugi) || persen > 100 || ebtAwal > 100 || rugi >= 100 || !(tahun > dasar)) return null;
  const sisaTahun = tahun - dasar, kini = beban / (1 - rugi / 100), akhir = kini * (1 + tumbuh / 100) ** sisaTahun;
  const lama = (ebtAwal / 100) * kini, target = (akhir * persen) / 100, baru = Math.max(0, target - lama);
  const dipakai = Object.keys(porsi).filter((k) => porsi[k] > 0), bobot = dipakai.reduce((s, k) => s + porsi[k], 0);
  if (!(bobot > 0) || !dipakai.every((k) => ada(porsi[k], cf[k]) && cf[k] > 0 && cf[k] <= 100)) return null;
  const tek = dipakai.map((id) => { const gwh = (baru * porsi[id]) / bobot; return { id, mwh: gwh * 1000, mw: (gwh * 1000) / (8760 * (cf[id] / 100)) }; });
  const mw = tek.reduce((s, x) => s + x.mw, 0);
  return { akhirMwh: akhir * 1000, targetMwh: target * 1000, lamaMwh: lama * 1000, tambahMwh: baru * 1000, tek, mw, perTahun: mw / sisaTahun, sisaTahun };
}

/** Kredit karbon setahun sesudah biaya. biaya (USD): sekali { dokumen, tinjau, registrasi } dibagi umur; akun per tahun; verifikator + kinerja
    tiap periode verifikasi; terbit per kredit. Tanpa diskonto dan pajak. impasMw null = harga tidak menutup biaya terbit. */
export function karbonBersih({ mw, fk, fe, harga, umur, kurs, periode, buffer = 0, biaya }) {
  if (!lebih0(mw, fk, fe, harga, umur, kurs, periode) || !ada(buffer, ...Object.values(biaya))) return null;
  const perMw = (8760 * fk * fe * (1 - buffer / 100)) / 100, kredit = mw * perMw;
  const tetap = (biaya.akun + (biaya.verifikator + biaya.kinerja) / periode + (biaya.dokumen + biaya.tinjau + biaya.registrasi) / umur) * kurs;
  const margin = harga - biaya.terbit * kurs, kotor = kredit * harga;
  return { kotor, biaya: tetap + kredit * biaya.terbit * kurs, bersih: kredit * margin - tetap, impasMw: margin > 0 ? tetap / (perMw * margin) : null };
}
