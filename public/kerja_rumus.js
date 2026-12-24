/* Aturan murni /kerja (tanpa DOM, diuji tests/kerja-karier.test.mjs). */
export const JENIS = ["kerja", "magang", "vokasi", "beasiswa"];
/** Tanggal hari ini menurut WIB, "YYYY-MM-DD". */
export const hariIni = (kini = Date.now()) => new Date(kini + 7 * 3600e3).toISOString().slice(0, 10);
export const jenisLowongan = (jenjang) => (jenjang === "magang" ? "magang" : "kerja");
/** Tanggal tutup masih berlaku (tanpa tanggal = tidak diketahui sudah tutup). */
export const belumLewat = (batas, kini = hariIni()) => !batas || batas >= kini;
/** Status program: "buka" hanya bila ada tanggal tutup yang belum lewat; tanpa tanggal tidak pernah dianggap aktif. */
export function statusProgram(p, kini = hariIni()) {
  if (!p.tutup) return "tanpa";
  if (p.tutup < kini) return "tutup";
  return p.buka && p.buka > kini ? "nanti" : "buka";
}
/** Program menurut jenis dan bidang; bidang kosong = lintas bidang, ikut di semua pilihan bidang. */
export const saringProgram = (daftar, { jenis = "", bidang = "" } = {}) =>
  daftar.filter((p) => (!jenis || p.jenis === jenis) && (!bidang || !p.bidang.length || p.bidang.includes(bidang)));
/** Skema sertifikasi BNSP yang cocok dengan pola bidang -> [{ nama, url, lsp }] tanpa nama ganda (kapital diabaikan). */
export function skemaCocok(lsp, pola) {
  const re = new RegExp(pola, "i"), m = new Map();
  for (const l of lsp) for (const s of l.skema_ebt) {
    const nama = s.replace(/\s+/g, " ").trim(), k = nama.toLowerCase();
    if (!re.test(nama)) continue;
    const x = m.get(k) || { nama, url: l.sumber_url, lsp: new Set() };
    x.lsp.add(l.nama); m.set(k, x);
  }
  return [...m.values()].map((x) => ({ ...x, lsp: x.lsp.size })).sort((a, b) => b.lsp - a.lsp || a.nama.localeCompare(b.nama));
}
