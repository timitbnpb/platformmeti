/** Tanggal acuan (YYYY-MM-DD) digeser hari kalender; arah "mundur" mengurangi. Isian tidak sah = "". */
export function geserHari(tgl, hari, arah = "maju") {
  if (!/^\d{4}-\d\d-\d\d$/.test(tgl || "") || !Number.isInteger(hari)) return "";
  const d = new Date(tgl + "T00:00:00Z");
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== tgl) return "";
  d.setUTCDate(d.getUTCDate() + (arah === "mundur" ? -hari : hari));
  return d.toISOString().slice(0, 10);
}
