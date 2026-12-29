/* Rumus murni alat lanjutan (/alat C01 sampai C12): tanpa DOM, diuji dengan hitungan tangan di tests/alat-lanjut.test.mjs.
   Masukan kosong, negatif, atau tak masuk akal menghasilkan null, tidak pernah 0 karangan. Persen ditulis 0 sampai 100. */
import { npv } from "./model_keuangan_rumus.js";
import { UMUR_MAKS, kwpPanel } from "./alat_rumus.js";

const ada = (...x) => x.every((v) => typeof v === "number" && Number.isFinite(v) && v >= 0);
const lebih0 = (...x) => ada(...x) && x.every((v) => v > 0);
const persen = (...x) => ada(...x) && x.every((v) => v <= 100);
/* umur jadi panjang deret: dibatasi supaya angka besar tidak membekukan layar */
const tahunSah = (n) => lebih0(n) && n <= UMUR_MAKS && Math.round(n) > 0;

/** Faktor CBAM: bagian tolok ukur yang masih diberi jatah gratis. Direktif 2003/87/EC Pasal 10a(1a), diubah Direktif (EU) 2023/959. */
export const FAKTOR_CBAM = { 2026: 0.975, 2027: 0.95, 2028: 0.9, 2029: 0.775, 2030: 0.515, 2031: 0.39, 2032: 0.265, 2033: 0.14, 2034: 0 };
/** Kenaikan nilai baku per tahun (persen), Peraturan Pelaksanaan (EU) 2025/2621: pupuk 1; barang lain 10, 20, lalu 30. */
export const naikanBaku = (tahun, pupuk) => (pupuk ? 1 : tahun <= 2026 ? 10 : tahun === 2027 ? 20 : 30);
/** Biaya CBAM untuk satu nilai emisi per ton. Yang dibayar = emisi dikurangi tolok ukur x faktor CBAM (Peraturan Pelaksanaan (EU) 2025/2620; faktor koreksi lintas sektor 100%). */
export function cbam({ ton, emisi, tolok, tahun, harga, kurs }) {
  const faktor = FAKTOR_CBAM[tahun];
  if (faktor == null || !ada(ton, emisi, tolok, harga) || !lebih0(kurs)) return null;
  const jatah = tolok * faktor, bayar = Math.max(0, emisi - jatah), sertifikat = bayar * ton, eur = sertifikat * harga;
  return { jatah, bayar, sertifikat, eur, rp: eur * kurs, porsi: emisi > 0 ? (bayar / emisi) * 100 : null };
}

/** Cakupan 2: mwh setahun, plts dan rec dalam MWh, fe tCO2/MWh. REC hanya mengurangi angka berbasis pasar. */
export function cakupan2({ mwh, plts, rec, fe }) {
  if (!ada(mwh, plts, rec, fe)) return null;
  const beli = Math.max(0, mwh - plts), sisa = Math.max(0, beli - rec);
  return { beli, sisa, lokasi: beli * fe, pasar: sisa * fe, recLebih: Math.max(0, rec - beli) };
}

const produksiTahun = (kwp, pvout, susut, t) => kwp * pvout * (1 - susut / 100) ** (t - 1);

/** PPA lawan beli sendiri selama masa kontrak. tarif boleh kosong: hasilnya tarif impas saja. */
export function ppaBeli({ kwp, pvout, tarif, naik, harga, om, susut, tenor, diskonto, inverterTahun, inverterPersen }) {
  if (!lebih0(kwp, pvout, harga) || !ada(naik, diskonto, inverterTahun) || !persen(om, susut, inverterPersen) || !tahunSah(tenor)) return null;
  const n = Math.round(tenor), d = diskonto / 100, modal = kwp * harga;
  let beli = modal, bobot = 0;
  for (let t = 1; t <= n; t++) {
    const f = (1 + d) ** -t;
    beli += (modal * (om / 100) + (t === Math.round(inverterTahun) ? modal * (inverterPersen / 100) : 0)) * f;
    bobot += produksiTahun(kwp, pvout, susut, t) * (1 + naik / 100) ** (t - 1) * f;
  }
  if (!(bobot > 0)) return null;
  const ppa = ada(tarif) ? tarif * bobot : null;
  return { modal, beli, ppa, impas: beli / bobot, selisih: ppa == null ? null : ppa - beli };
}

/** Biaya memiliki PLTS selama umur pakai, dalam rupiah tetap (riil). porsi = produksi yang dipakai sendiri. */
export function milikPlts({ kwp, pvout, harga, om, susut, porsi, tarif, umur, diskonto, inverterTahun, inverterPersen, baterai, hargaBaterai, bateraiTahun }) {
  if (!lebih0(kwp, pvout, harga, porsi) || !ada(tarif, diskonto, inverterTahun, baterai) || !persen(om, susut, porsi, inverterPersen) || !tahunSah(umur)) return null;
  if (baterai > 0 && !lebih0(hargaBaterai, bateraiTahun)) return null;
  const n = Math.round(umur), d = diskonto / 100, surya = kwp * harga, bat = baterai > 0 ? baterai * hargaBaterai : 0;
  const gantiTiap = (t, tiap) => Math.round(tiap) > 0 && t < n && t % Math.round(tiap) === 0;
  let rawat = 0, ganti = 0, kwh = 0, kwhKini = 0;
  const arus = [-(surya + bat)];
  for (let t = 1; t <= n; t++) {
    const pakai = produksiTahun(kwp, pvout, susut, t) * (porsi / 100), o = surya * (om / 100);
    const g = (gantiTiap(t, inverterTahun) ? surya * (inverterPersen / 100) : 0) + (bat && gantiTiap(t, bateraiTahun) ? bat : 0);
    rawat += o; ganti += g; kwh += pakai; kwhKini += pakai / (1 + d) ** t;
    arus.push(pakai * tarif - o - g);
  }
  if (!(kwhKini > 0)) return null;
  const hemat = npv(d, arus), biayaKini = kwhKini * tarif - hemat;
  return { modal: surya + bat, rawat, ganti, total: surya + bat + rawat + ganti, kwh, perKwh: biayaKini / kwhKini, npv: hemat, balik: balikTetap(arus, d) };
}
/** Tahun modal kembali memakai nilai kini; dihitung dari saat terakhir saldo naik ke positif, sebab penggantian alat bisa membuatnya negatif lagi. */
export function balikTetap(arus, d) {
  let saldo = 0, balik = null;
  arus.forEach((x, t) => {
    const kini = x / (1 + d) ** t, lama = saldo;
    saldo += kini;
    if (saldo < 0) balik = null;
    else if (balik == null) balik = kini > 0 ? t - 1 + -lama / kini : t;
  });
  return balik;
}

/** Baterai cadangan untuk beban penting. Kapasitas inverter = beban x (1 + cadangan). */
export function cadangan({ beban, jam, dod, effb, lebih }) {
  if (!ada(beban, jam, lebih) || !lebih0(dod, effb) || !persen(dod, effb)) return null;
  const pakai = beban * jam, kwh = pakai / ((dod / 100) * (effb / 100));
  return { pakai, kwh, rugi: pakai / (effb / 100) - pakai, inverter: beban * (1 + lebih / 100) };
}

/** Baterai mengisi di LWBP dan melepas di WBP. eff = pulang pergi; harga Rp per kWh kapasitas. */
export function geserPuncak({ kwh, dod, siklus, eff, lwbp, k, harga, om, umur }) {
  if (!lebih0(kwh, dod, siklus, eff, harga) || !persen(dod, eff, om) || !ada(lwbp, k) || siklus > 1000 || !tahunSah(umur)) return null;
  const lepas = kwh * (dod / 100) * siklus, isi = lepas / (eff / 100), modal = kwh * harga, rawat = modal * (om / 100);
  const kotor = lepas * lwbp * k - isi * lwbp, bersih = kotor - rawat;
  return { lepas, isi, modal, rawat, kotor, bersih, balik: bersih > 0 ? modal / bersih : null, selisihImpas: (modal / Math.round(umur) + rawat) / lepas };
}

/** Selang cuci optimal: biaya cuci C dan kehilangan rata-rata V x s x T / 2 per hari, minimum di T = akar(2C / (V x s)). laju persen per hari. */
export function cuciPanel({ kwp, pvout, tarif, laju, biayaKwp }) {
  if (!lebih0(kwp, pvout, tarif, laju, biayaKwp) || laju > 100) return null;
  const nilaiHari = ((kwp * pvout) / 365) * tarif, s = laju / 100, cuci = kwp * biayaKwp;
  const selang = Math.sqrt((2 * cuci) / (nilaiHari * s));
  return { nilaiHari, cuci, selang, kali: 365 / selang, turun: Math.min(100, selang * laju), biayaTahun: (365 * cuci) / selang, hilangTahun: (365 * nilaiHari * s * selang) / 2 };
}

/** Rasio performa: produksi nyata dibagi produksi ideal (kWp x iradiasi kWh/m2 pada 1 kW/m2). */
export function rasioPerforma({ kwh, kwp, iradiasi, baik, periksa }) {
  if (!ada(kwh) || !lebih0(kwp, iradiasi)) return null;
  const ideal = kwp * iradiasi, pr = (kwh / ideal) * 100;
  const nilai = pr > 100 ? "tinggi" : !ada(baik, periksa) || periksa > baik ? null : pr >= baik ? "baik" : pr >= periksa ? "cukup" : "rendah";
  return { ideal, pr, hasilKwp: kwh / kwp, nilai, hilang: ada(baik) ? Math.max(0, (ideal * baik) / 100 - kwh) : null };
}

/** Rasio DC/AC dan panjang string. turunV = penurunan Voc persen per derajat; tmin boleh di bawah nol. */
export function rasioDcAc({ panel, wp, ac, voc, turunV, tmin, vmaks }) {
  if (!lebih0(panel, wp, ac, voc, vmaks) || !ada(turunV) || typeof tmin !== "number" || !Number.isFinite(tmin)) return null;
  const dc = (panel * wp) / 1000, vocDingin = voc * (1 + (turunV / 100) * (25 - tmin));
  if (!(vocDingin > 0)) return null;
  const maks = Math.floor(vmaks / vocDingin + 1e-9);
  return { dc, rasio: dc / ac, vocDingin, maks, string: maks > 0 ? Math.ceil(panel / maks) : null };
}

/** Iuran listrik desa per bulan. ringan = jumlah KK yang membayar porsi persen dari iuran penuh; tunggak = persen iuran tak tertagih. */
export function iuranDesa({ operator, rawat, baterai, umurBat, kk, ringan, porsi, tunggak }) {
  if (!ada(operator, rawat, baterai, ringan) || !lebih0(umurBat, kk) || !persen(porsi, tunggak) || ringan > kk || tunggak >= 100) return null;
  const cadangan = baterai / (umurBat * 12), total = operator + rawat + cadangan, setara = kk - ringan + (ringan * porsi) / 100;
  if (!(setara > 0)) return null;
  const penuh = total / (setara * (1 - tunggak / 100));
  return { cadangan, total, penuh, ringan: (penuh * porsi) / 100, rata: total / kk, tagihan: penuh * setara };
}

/** Pompa air tenaga surya. debit m3/hari; energi = 9,81 x debit x head / 3600 / efisiensi. */
export function pompaSurya({ debit, head, eta, psh, effs, hari, sfc, solar }) {
  if (!ada(debit, head, hari, sfc, solar) || !lebih0(eta, psh, effs) || !persen(eta, effs) || psh > 24 || hari > 366) return null;
  const kwhHari = (9.81 * debit * head) / 3600 / (eta / 100), liter = kwhHari * hari * sfc;
  return { kwhHari, kwp: kwpPanel(kwhHari, psh * 365, effs / 100), kw: kwhHari / psh, liter, hemat: liter * solar };
}

/** Penawaran vendor: tiap penawaran { harga, kwp }. Kosong seluruhnya dilewati; terisi sebelah = null. */
export function bandingVendor(daftar, { pvout, susut, umur, om, rendah, tinggi }) {
  if (!lebih0(pvout) || !persen(susut, om) || !tahunSah(umur)) return null;
  const isi = daftar.map((x, i) => ({ ...x, i })).filter((x) => x.harga != null || x.kwp != null);
  if (!isi.length || !isi.every((x) => lebih0(x.harga, x.kwp))) return null;
  const n = Math.round(umur);
  const baris = isi.map(({ harga, kwp, i }) => {
    let kwh = 0;
    for (let t = 1; t <= n; t++) kwh += produksiTahun(kwp, pvout, susut, t);
    const perKwp = harga / kwp;
    return { i, perKwp, perKwh: (harga * (1 + (om / 100) * n)) / kwh, tanda: ada(rendah) && perKwp < rendah ? "rendah" : ada(tinggi) && perKwp > tinggi ? "tinggi" : null };
  });
  return { baris, terbaik: baris.reduce((a, b) => (b.perKwh < a.perKwh ? b : a)) };
}
