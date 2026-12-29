/* Tautan ke /investasi#model dengan semua isian terbawa, supaya angkanya sama dengan alat asal. model_keuangan.js membaca kunci yang sama. */
export const KUNCI_MODEL = ["mw", "capexUsdKw", "opexUsdKwThn", "kurs", "fk", "degr", "umur", "susut", "tarif", "tarifTahun2", "tarifGanti", "eskTarif", "eskOpex", "porsiBayar", "sewaRpKwp", "recRpMwh", "karbonRpT", "utang", "bunga", "tenor", "pajak", "libur", "ppnPorsi", "diskonto", "gantiTahun", "gantiPersen", "tjPorsi", "tjTahun"];

export function tautanModel(tek, v) {
  const q = new URLSearchParams({ tek });
  for (const k of KUNCI_MODEL) q.set(k, String(v[k] ?? (k === "porsiBayar" ? 100 : 0)));
  return `/investasi?${q}#model`;
}
