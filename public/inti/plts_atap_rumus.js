/* Rumus PLTS atap (fungsi murni, tanpa DOM; dipakai /peluang#plts-atap dan uji Node). Semua asumsi masukan berlabel Hipotesis (lihat plts_atap_hitung.json).
   Alur: tagihan / tarif = kWh per bulan; kWp = kebutuhan siang / (PVOUT x porsi pakai sendiri); industri tanpa porsi siang. Daya tersambung TIDAK memotong ukuran (Permen ESDM 2/2024; ringkasan belum dicocokkan ke naskah resmi), hanya jadi peringatan;
   penghematan = energi pakai sendiri x tarif - O&M (energi ekspor tidak dihargai); balik modal = tahun kumulatif arus kas bersih menutup capex. */

/** Daya tersambung (VA) dari nama golongan; "di atas"/"ke atas"/tanpa angka = null (daya tidak diketahui). */
export function dayaVA(golongan) {
  const s = String(golongan || "").replace(/^[^/]*\//, "");
  if (/di atas|ke atas/i.test(s)) return null;
  const m = [...s.matchAll(/([\d.]+)\s*(kVA|VA)\b/gi)].at(-1);
  if (!m) return null;
  const n = parseFloat(m[1].replace(/\./g, ""));
  return Number.isFinite(n) ? n * (/k/i.test(m[2]) ? 1000 : 1) : null;
}

/** Kelompok asumsi harga: rumah tangga memakai "rumah", selain itu "industri". */
export const kelompokAsumsi = (kelompok) => (kelompok === "rumah tangga" ? "rumah" : "industri");

const nilai = (a) => (a && typeof a === "object" ? a.nilai : a);

/** Rekening minimum pelanggan pascabayar dalam kWh per bulan: 40 jam nyala x daya tersambung (VA). Aturan PLN, belum dicocokkan ke naskah resmi. */
export const kwhMinimum = (dayaVA) => (dayaVA > 0 ? (40 * dayaVA) / 1000 : 0);

/**
 * hitungPltsAtap({ tarif, tagihan, pvout, asumsi, kelompok?, daya? })
 *  tarif   Rp/kWh (objek golongan juga boleh: { tarif_idr_per_kwh, golongan, kelompok, subsidi })
 *  minimum true = pascabayar: tagihan sesudah PLTS tidak turun di bawah rekening minimum (perlu daya). ppj persen: pajak penerangan jalan di dalam tagihan.
 *  luas m2 atap (opsional, membatasi kWp); tagihan Rp/bulan; pvout kWh/kWp/tahun; asumsi = bagian "asumsi" dari plts_atap_hitung.json.
 * Mengembalikan null bila masukan tidak valid.
 */
export function hitungPltsAtap({ tarif, tagihan, pvout, asumsi, kelompok, daya, luas, minimum = false, ppj = 0 }) {
  const g = tarif && typeof tarif === "object" ? tarif : { tarif_idr_per_kwh: tarif };
  const harga = Number(g.tarif_idr_per_kwh);
  kelompok = kelompok || g.kelompok;
  daya = daya === undefined ? dayaVA(g.golongan) : daya;
  if (!(harga > 0) || !(tagihan > 0) || !(pvout > 0) || !asumsi) return null;
  const as = asumsi[kelompokAsumsi(kelompok)], um = asumsi.umum;
  const capexKwp = nilai(as.harga_per_kwp_idr), om = nilai(as.om_persen_per_tahun) / 100, porsi = nilai(as.pakai_sendiri_persen) / 100;
  /* rumah: tanpa ekspor, yang dihemat hanya pemakaian siang (sama dengan hitung/rumus/plts-rumah.js) */
  const siang = as.porsi_siang_persen ? nilai(as.porsi_siang_persen) / 100 : 1;
  const degr = nilai(um.degradasi_persen_per_tahun) / 100, naik = nilai(um.kenaikan_tarif_persen_per_tahun) / 100, umur = nilai(um.umur_tahun);
  const inv = { tahun: nilai(um.ganti_inverter_tahun), persen: nilai(um.ganti_inverter_persen_capex) / 100 };

  const pajak = 1 + (ppj > 0 ? ppj / 100 : 0);
  const kwhBulan = tagihan / pajak / harga, kwhTahun = kwhBulan * 12;
  const minBulan = minimum ? kwhMinimum(daya) : 0, maksHemat = minBulan ? Math.max(0, kwhBulan - minBulan) * 12 : Infinity;
  const ideal = Math.ceil(((kwhTahun * siang) / (pvout * porsi)) * 10) / 10;
  const batas = daya ? daya / 1000 : null;
  const atap = luas > 0 ? luas / nilai(um.luas_per_kwp_m2) : Infinity;
  const kwp = Math.min(ideal, atap);
  const produksi = kwp * pvout;
  const capex = kwp * capexKwp, omTahun = capex * om;

  let kum = -capex, balik = null;
  for (let y = 1; y <= umur; y++) {
    const pakai = Math.min(produksi * (1 - degr) ** (y - 1) * porsi, kwhTahun * siang);
    const arus = Math.min(pakai, maksHemat) * harga * pajak * (1 + naik) ** (y - 1) - omTahun - (y === inv.tahun ? capex * inv.persen : 0);
    if (balik === null && kum + arus >= 0) balik = y - 1 + -kum / arus;
    kum += arus;
  }
  const pakai1 = Math.min(produksi * porsi, kwhTahun * siang);
  const hemat = Math.min(pakai1, maksHemat) * harga * pajak, bersih = hemat - omTahun;
  return {
    kwhBulan, kwhTahun, kwp, kwpIdeal: ideal, terbatasAtap: ideal > atap, melebihiDaya: batas !== null && kwp > batas, dayaKwp: batas,
    produksiKwhTahun: produksi, pakaiSendiriKwhTahun: pakai1, penghematanTahun: hemat, penghematanBersihTahun: bersih,
    persenTagihan: Math.min(100, (hemat / (tagihan * 12)) * 100), rekeningMinimumBulan: minBulan * harga * pajak, capex, omTahun, balikModalTahun: balik, labaBersihUmur: kum, subsidi: !!g.subsidi,
    luasM2: kwp * nilai(um.luas_per_kwp_m2),
  };
}

/** Sistem kuota RUPTL dari kode provinsi BPS. */
export const regionalDari = (kode) => { const d = Number(String(kode).slice(0, 2)); return d >= 11 && d <= 21 ? "sum" : (d >= 31 && d <= 36) || d === 51 ? "jmb" : d >= 61 && d <= 65 ? "kal" : "smpnt"; };

/** Kuota PLTS atap sistem provinsi itu untuk satu tahun (data/plts_atap.json). mw null = tidak diketahui; sisa kuota memang tidak ada di data. */
export function kuotaAtap(data, prov, tahun) {
  if (!data || !/^\d{2}$/.test(String(prov))) return null;
  const kode = regionalDari(prov), r = data.regional?.find((x) => x.kode === kode);
  if (!r) return null;
  const b = data.baris.find((x) => x.regional === kode && x.tahun === tahun);
  const s = data.sumber?.find((x) => x.id === (b?.sumber_id ?? "ruptl-2025"));
  return { wilayah: { id: r.nama, en: r.nama_en ?? r.nama, zh: r.nama_zh ?? r.nama }, tahun, mw: b?.kuota_mw ?? null, judul: s?.judul ?? null, url: s?.url ?? null };
}
