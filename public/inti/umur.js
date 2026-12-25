// Umur data dihitung dari tanggal hari ini (WIB), bukan dari tanggal berkas dibangun. Murni, tanpa DOM.
export const hariIni = (kini = Date.now()) => new Date(kini + 7 * 3600e3).toISOString().slice(0, 10);
/** Hari sejak `tgl` (YYYY-MM-DD...); null bila tanggal kosong atau tidak sah. */
export function umurHari(tgl, kini = Date.now()) {
  const n = Math.round((Date.parse(hariIni(kini)) - Date.parse(String(tgl || "").slice(0, 10))) / 864e5);
  return Number.isFinite(n) ? Math.max(0, n) : null;
}
/** Peringatan di atas isi bila data lebih tua dari `batas` hari; dipasang sekali sebelum `el`. */
export function pasangBasi(el, tgl, teks, batas = 14, kini = Date.now()) {
  if (!el) return;
  const n = umurHari(tgl, kini);
  let p = el.previousElementSibling;
  if (!p?.classList.contains("jm-basi")) { p = el.ownerDocument.createElement("p"); p.className = "jm-bantu jm-basi"; p.setAttribute("role", "note"); el.before(p); }
  p.hidden = !(n > batas);
  p.textContent = p.hidden ? "" : teks(n);
}
