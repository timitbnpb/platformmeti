/* Rumus murni alat D01 sampai D06: tanpa DOM, diuji dengan hitungan tangan di tests/alat-buku.test.mjs.
   Masukan kosong, negatif, atau tak masuk akal menghasilkan null, tidak pernah 0 karangan. Persen ditulis 0 sampai 100. */
import { irr, anuitas, npv } from "./model_keuangan_rumus.js";
import { UMUR_MAKS } from "./alat_rumus.js";

const ada = (...x) => x.every((v) => typeof v === "number" && Number.isFinite(v) && v >= 0);
const lebih0 = (...x) => ada(...x) && x.every((v) => v > 0);
const persen = (...x) => ada(...x) && x.every((v) => v <= 100);

/** Batas faktor daya: di bawahnya kVArh ditagih (tarif PLN B-3 dan I-3). */
export const FD_AMBANG = 0.85;
/** kVArh bebas denda per kWh = tan(arccos 0,85), sekitar 0,62. */
export const KVARH_BEBAS = Math.tan(Math.acos(FD_AMBANG));

/** Faktor daya rata-rata dan kVArh yang ditagih dari energi aktif dan reaktif sebulan. */
export function dayaReaktif(kwh, kvarh) {
  if (!ada(kwh, kvarh) || !(kwh + kvarh > 0)) return null;
  return { fd: kwh / Math.hypot(kwh, kvarh), lebih: Math.max(0, kvarh - KVARH_BEBAS * kwh) };
}

/** Faktor daya sebelum dan sesudah PLTS. PLTS dianggap hanya memasok energi aktif (kWh), jadi kVArh dari PLN tetap. */
export function faktorDaya({ kwh, kvarh, plts, tarif }) {
  if (!ada(kwh, kvarh, plts, tarif)) return null;
  const a = dayaReaktif(kwh, kvarh), b = dayaReaktif(Math.max(0, kwh - plts), kvarh);
  return a && b && { sebelum: a, sesudah: b, biayaSebelum: a.lebih * tarif, biayaSesudah: b.lebih * tarif };
}

/** Tagihan energi B-3 atau I-3 sebulan, tanpa pajak daerah dan rekening minimum. PLTS siang hanya mengurangi LWBP. */
export function tagihanWaktu({ wbp, lwbp, k, tarif, kvarh, tarifKvarh, plts }) {
  if (!ada(wbp, lwbp, tarif, kvarh, tarifKvarh, plts) || !lebih0(k)) return null;
  const hitung = (siang) => {
    const puncak = wbp * k * tarif, luar = siang * tarif, kwh = wbp + siang;
    const r = dayaReaktif(kwh, kvarh), lebih = r ? r.lebih : 0, reaktif = lebih * tarifKvarh;
    return { puncak, luar, reaktif, lebih, fd: r ? r.fd : null, total: puncak + luar + reaktif };
  };
  const tanpa = hitung(lwbp), dengan = hitung(Math.max(0, lwbp - plts));
  return { tanpa, dengan, hemat: tanpa.total - dengan.total, pltsLebih: Math.max(0, plts - lwbp) };
}

/** PJBL: harga dua tahap (tahun 1 sampai 10, lalu tahun 11 dst). Arus proyek sebelum pajak, tanpa degradasi dan eskalasi. Harga sen USD/kWh. */
export function pjbl({ mw, fk, awal, lanjut, capex, opex, kontrak, utang, bunga, tenor, kurs }) {
  if (!lebih0(mw, fk, awal, lanjut, capex, kurs) || !ada(opex, bunga) || !persen(fk, utang) || !lebih0(kontrak, tenor) || kontrak > UMUR_MAKS || tenor > kontrak) return null;
  const n = Math.round(kontrak), m = Math.round(tenor);
  if (!n || !m) return null;
  const kwh = mw * 1000 * 8760 * (fk / 100), modal = mw * 1000 * capex * kurs, om = mw * 1000 * opex * kurs;
  const bersih = (t) => kwh * ((t <= 10 ? awal : lanjut) / 100) * kurs - om;
  const arus = [-modal, ...Array.from({ length: n }, (_, i) => bersih(i + 1))];
  const pinjaman = modal * (utang / 100), cicilan = anuitas(pinjaman, bunga / 100, m), i = irr(arus);
  const dscr = cicilan > 0 ? Math.min(...arus.slice(1, m + 1).map((x) => x / cicilan)) : null;
  return { modal, kwh, om, pendapatan: bersih(1) + om, pendapatanLanjut: bersih(11) + om, cicilan: cicilan || null, dscr, irr: i == null ? null : i * 100, npv: npv(bunga / 100, arus) };
}

/** PLTS dan baterai desa dari beban produktif. beban: { kw, siang, malam } jam per hari. pvout kWh/kWp/tahun; sisanya persen. */
export function desaBeban({ beban, kk, kwhKk, rumahMalam, pvout, hari, dod, effs, effb }) {
  if (!ada(kk, kwhKk, hari) || !lebih0(pvout, dod, effs, effb) || !persen(rumahMalam, dod, effs, effb)) return null;
  if (!beban.every((b) => ada(b.kw, b.siang, b.malam) && b.siang + b.malam <= 24)) return null;
  const rumah = kk * kwhKk;
  const harian = rumah + beban.reduce((s, b) => s + b.kw * (b.siang + b.malam), 0);
  const malam = rumah * (rumahMalam / 100) + beban.reduce((s, b) => s + b.kw * b.malam, 0);
  if (!(harian > 0)) return null;
  /* energi malam lewat baterai, jadi panel harus menutup rugi baterai */
  const kwp = (harian - malam + malam / (effb / 100)) / ((pvout / 365) * (effs / 100));
  return { rumah, produktif: harian - rumah, harian, malam, kwp, baterai: (malam * hari) / ((dod / 100) * (effb / 100)) };
}

/** Tenaga kerja: konstruksi = orang-tahun per MW, om = pekerja tetap per MW, dikali pengali wilayah. */
export function tenagaKerja({ mw, konstruksi, om, pengali, tahunOm }) {
  if (!ada(mw, konstruksi, om, tahunOm) || !lebih0(pengali)) return null;
  const bangun = mw * konstruksi * pengali, tetap = mw * om * pengali;
  return { bangun, tetap, omTahun: tetap * tahunOm, total: bangun + tetap * tahunOm };
}

/** Modul impor. harga dan ongkos (kirim dan asuransi) dalam USD. PPN dan PPh impor dihitung dari nilai impor (CIF + bea masuk).
    Selama ada tarif kosong, hanya nilai CIF yang terisi: tarif kosong tidak dianggap 0. */
export function sampaiLokasi({ harga, ongkos, kurs, bm, ppn, pph, lokal, kwp }) {
  if (!lebih0(harga, kurs) || !ada(ongkos)) return null;
  const cif = (harga + ongkos) * kurs;
  if (![bm, ppn, pph].every((x) => persen(x)) || !ada(lokal)) return { cif, lengkap: false };
  const bea = cif * (bm / 100), nilai = cif + bea, nPpn = nilai * (ppn / 100), nPph = nilai * (pph / 100), total = nilai + nPpn + nPph + lokal;
  return { cif, lengkap: true, bea, nilai, ppn: nPpn, pph: nPph, lokal, total, perWp: kwp > 0 ? total / (kwp * 1000) : null };
}
