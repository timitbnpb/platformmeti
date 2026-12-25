/* Status proyek dan hitungan grafik /proyek. Murni (tanpa DOM).
   Entri Bank Dunia (id wb_) tanpa teknologi adalah program pinjaman, bukan proyek berkapasitas (sama dengan proyek_terpadu.mjs):
   statusnya "pembiayaan", tidak masuk hitungan beroperasi atau konstruksi. */
export const pembiayaan = (p) => /^wb_/.test(p?.id || "") && !p.teknologi;
export const statusProyek = (p) => (pembiayaan(p) ? "pembiayaan" : p?.status?.[0]?.nilai || "tidak-diketahui");

export const TAHAP_TUMPUK = ["rencana", "konstruksi", "beroperasi"];

/** Jumlah proyek per teknologi x status. Tiap baris {tek, st} dihitung tepat sekali:
    segmen + lain (izin, pendanaan, ditunda, dibatalkan, pembiayaan) + tanpaStatus + tanpaTek = rows.length. */
export function statusPerTek(rows) {
  const per = new Map();
  let lain = 0, tanpaStatus = 0, tanpaTek = 0;
  for (const r of rows) {
    if (!r.tek) tanpaTek++;
    else if (!r.st || r.st === "tidak-diketahui") tanpaStatus++;
    else if (!TAHAP_TUMPUK.includes(r.st)) lain++;
    else {
      const b = per.get(r.tek) || per.set(r.tek, { tek: r.tek, rencana: 0, konstruksi: 0, beroperasi: 0, total: 0 }).get(r.tek);
      b[r.st]++; b.total++;
    }
  }
  return { baris: [...per.values()].sort((a, b) => b.total - a.total || a.tek.localeCompare(b.tek)), lain, tanpaStatus, tanpaTek };
}

/** MW target COD per tahun per teknologi untuk proyek belum beroperasi (tanpa yang dibatalkan dan pembiayaan).
    rows {tek, st, cod, mw}; mw dari mwProyek (selain MW = null, tidak dijumlah). m = proyek belum beroperasi, n = yang ber-COD dan ber-MW. */
export function mwPerCod(rows, tahunIni) {
  const per = new Map();
  let n = 0, m = 0;
  for (const r of rows) {
    if (["beroperasi", "dibatalkan", "pembiayaan"].includes(r.st)) continue;
    m++;
    if (!Number.isInteger(r.cod) || !Number.isFinite(r.mw)) continue;
    n++;
    const c = per.get(r.cod) || per.set(r.cod, { tahun: r.cod, total: 0, lewat: r.cod < tahunIni, tek: {} }).get(r.cod), k = r.tek || "lain";
    c.total += r.mw; c.tek[k] = (c.tek[k] || 0) + r.mw;
  }
  return { tahun: [...per.values()].sort((a, b) => a.tahun - b.tahun), n, m };
}
