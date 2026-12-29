/* Tagihan iuran yang belum lunas (GET /api/iuran-tagihan), dipakai /saya dan beranda. Yang belum dibayar didahulukan, lalu jatuh tempo terdekat. */
export function tagihanBuka(daftar) {
  const a = (Array.isArray(daftar) ? daftar : []).filter((x) => x.status === "terbuka" || x.status === "menunggu");
  if (!a.length) return null;
  const urut = (x) => `${x.status === "terbuka" ? 0 : 1}${x.jatuh_tempo || "9999-12-31"}`;
  const x = [...a].sort((p, q) => urut(p).localeCompare(urut(q)))[0];
  return { st: x.status === "terbuka" ? "tagihan" : "menunggu", tahun: x.tahun, nominal: x.nominal, jatuhTempo: x.jatuh_tempo || null, lain: a.length - 1 };
}
