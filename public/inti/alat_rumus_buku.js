/* Rumus murni alat D01 sampai D06: tanpa DOM, diuji dengan hitungan tangan di tests/alat-buku.test.mjs.
   Masukan kosong, negatif, atau tak masuk akal menghasilkan null, tidak pernah 0 karangan. Persen ditulis 0 sampai 100. */
import { hitungModel } from "./model_keuangan_rumus.js";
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

/** PJBL: harga dua tahap (tahun 1 sampai 10, lalu tahun 11 dst) dalam sen USD/kWh, dihitung oleh model keuangan (/investasi#model) yang sama,
    termasuk penurunan produksi dan pajak badan. v = isian model (satuan antarmuka) untuk tautan; NPV didiskonto memakai bunga. */
export function pjbl({ mw, fk, awal, lanjut, capex, opex, kontrak, utang, bunga, tenor, kurs, degr = 0, pajak = 0 }) {
  if (!lebih0(mw, fk, awal, lanjut, capex, kurs) || !ada(opex, bunga) || !persen(fk, utang, degr, pajak) || !lebih0(kontrak, tenor) || kontrak > UMUR_MAKS || tenor > kontrak) return null;
  const n = Math.round(kontrak), m = Math.round(tenor);
  if (!n || !m) return null;
  const v = { mw, capexUsdKw: capex, opexUsdKwThn: opex, kurs, fk, degr, umur: n, susut: n, tarif: (awal / 100) * kurs, tarifTahun2: (lanjut / 100) * kurs, tarifGanti: 11, porsiBayar: 100, utang, bunga, tenor: m, pajak, diskonto: bunga };
  const { baris, ringkas: r } = hitungModel({ ...v, fk: fk / 100, degr: degr / 100, porsiBayar: 1, utang: utang / 100, bunga: bunga / 100, pajak: pajak / 100, diskonto: bunga / 100 });
  const persen100 = (x) => (x == null ? null : x * 100);
  return { v, modal: r.capex, kwh: r.energiTahun1, om: mw * 1000 * opex * kurs, pendapatan: baris[1].pendapatan, pendapatanLanjut: baris[11]?.pendapatan ?? 0, cicilan: baris[1].cicilan || null, dscr: r.dscrMin, irr: persen100(r.irrProyek), irrEkuitas: persen100(r.irrEkuitas), npv: r.npvProyek };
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
