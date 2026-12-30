/* Dua aturan keanggotaan yang dipakai /saya dan beranda, supaya layar yang berbeda tidak berbeda jawaban. */

/** Tagihan iuran yang belum lunas (GET /api/iuran-tagihan). Yang belum dibayar didahulukan, lalu jatuh tempo terdekat. */
export function tagihanBuka(daftar) {
  const a = (Array.isArray(daftar) ? daftar : []).filter((x) => x.status === "terbuka" || x.status === "menunggu");
  if (!a.length) return null;
  const urut = (x) => `${x.status === "terbuka" ? 0 : 1}${x.jatuh_tempo || "9999-12-31"}`;
  const x = [...a].sort((p, q) => urut(p).localeCompare(urut(q)))[0];
  return { st: x.status === "terbuka" ? "tagihan" : "menunggu", tahun: x.tahun, nominal: x.nominal, jatuhTempo: x.jatuh_tempo || null, lain: a.length - 1 };
}

export const AMBANG_KTA_HARI = 60;
/** Selisih hari dari hariIni ("YYYY-MM-DD", bawaan WIB) ke tgl; null bila tanggalnya tidak ada. */
export const sisaHari = (tgl, hariIni = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)) => { const n = (Date.parse(tgl) - Date.parse(hariIni)) / 864e5; return tgl && Number.isFinite(n) ? Math.round(n) : null; };
/** Keadaan KTA dari baris server: tertunda, dicabut, habis, segera (tinggal AMBANG_KTA_HARI hari), atau aktif. Dihitung dari tanggal, bukan dari kolom status. */
export function statusKta(kta, hariIni) {
  const n = sisaHari(kta.berlaku_sampai, hariIni);
  return { st: kta.status === "tertunda" || kta.status === "dicabut" ? kta.status : n != null && n < 0 ? "habis" : n != null && n <= AMBANG_KTA_HARI ? "segera" : "aktif", sampai: kta.berlaku_sampai || null, sisa: n, nomor: kta.nomor_kta || null };
}
