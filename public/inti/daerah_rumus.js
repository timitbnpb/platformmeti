/* Dasar data energi provinsi, murni. Dipakai /hitung#bauran-daerah dan /alat?a=B24. */
export const TEK = ["surya", "hidro", "bumi", "bayu", "bio"];
const EBT_PLN = ["PLTA", "PLTM", "PLTMH", "PLTP", "PLTS", "PLTB", "PLTBm", "PLTBg", "PLTSa"];
const RUPTL_TEK = { surya: "surya", hidro: "hidro", bayu: "bayu", "panas-bumi": "bumi", bioenergi: "bio", "biomassa-sampah": "bio" };

/** Penjualan PLN provinsi (GWh). Wilayah PLN gabungan dibagi menurut jumlah rumah tangga berlistrik (turunan). */
export function bebanDasar(kode, { statistik_pln, kelistrikan }) {
  const k = kelistrikan.baris.find((b) => b.kode === kode);
  if (k?.penjualan_pln_gwh != null) return { gwh: k.penjualan_pln_gwh, dibagi: false };
  const ids = statistik_pln.baris.find((b) => b.kode === kode).wilayah_pln;
  const gwh = ids.reduce((s, id) => {
    const w = statistik_pln.wilayah_pln.find((x) => x.id === id);
    const rt = (nama) => kelistrikan.baris.find((b) => b.provinsi === nama)?.rumah_tangga_berlistrik_jumlah ?? 0;
    const total = w.provinsi.reduce((a, p) => a + rt(p), 0);
    return s + (total ? (w.penjualan_gwh * rt(k.provinsi)) / total : w.penjualan_gwh / w.provinsi.length);
  }, 0);
  return { gwh, dibagi: true };
}

/** Porsi energi EBT pada produksi PLN dan beli IPP di provinsi (persen). */
export function ebtAwal(kode, { statistik_pln }) {
  const p = statistik_pln.baris.find((b) => b.kode === kode).produksi_pln_gwh;
  return p.total > 0 ? Math.min(100, (EBT_PLN.reduce((s, k) => s + (p[k] || 0), 0) / p.total) * 100) : 0;
}

/** MW EBT yang tercantum di RUPTL untuk provinsi, per teknologi. */
export function ruptlMw(provinsi, { ruptl }) {
  const mw = Object.fromEntries(TEK.map((t) => [t, 0]));
  for (const b of ruptl.baris) if (b.provinsi === provinsi && RUPTL_TEK[b.teknologi]) mw[RUPTL_TEK[b.teknologi]] += b.kapasitas_mw || 0;
  return mw;
}

