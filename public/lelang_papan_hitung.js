/* Aturan murni papan tender (tanpa DOM, diuji tests/papan_tender.test.mjs). K-9: tender lewat batas pindah ke arsip dengan sendirinya. */
/** Tanggal hari ini menurut WIB, "YYYY-MM-DD". */
export const hariIni = (kini = Date.now()) => new Date(kini + 7 * 3600e3).toISOString().slice(0, 10);
/** "arsip" bila batas waktu sudah lewat, "nanti" bila belum dibuka, selain itu "terbuka". Tanpa batas waktu tidak pernah dianggap lewat. */
export function statusTender(b, kini = hariIni()) {
  if (b.tenggat && b.tenggat < kini) return "arsip";
  if (b.rencana || (b.buka && b.buka > kini)) return "nanti";
  return "terbuka";
}
/** Sisa hari sampai batas waktu (0 = hari ini), null bila tanpa batas waktu. */
export const sisaHari = (b, kini = hariIni()) => (b.tenggat ? Math.round((Date.parse(b.tenggat) - Date.parse(kini)) / 864e5) : null);
/** Pisah menjadi papan (terbuka dan segera dibuka, batas terdekat dulu, tanpa batas di akhir) dan arsip (batas terbaru dulu). */
export function pisahTender(baris, kini = hariIni()) {
  const papan = [], arsip = [];
  for (const b of baris) (statusTender(b, kini) === "arsip" ? arsip : papan).push(b);
  papan.sort((a, z) => (a.tenggat || "9999").localeCompare(z.tenggat || "9999") || (a.buka || "").localeCompare(z.buka || "") || a.id.localeCompare(z.id));
  arsip.sort((a, z) => z.tenggat.localeCompare(a.tenggat) || a.id.localeCompare(z.id));
  return { papan, arsip };
}
