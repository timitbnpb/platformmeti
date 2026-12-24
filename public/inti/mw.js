/* Kapasitas proyek dalam MW untuk dijumlahkan: angka terhingga bersatuan MW atau MWp. ton/hari, teks ("25-40"), dan kosong = null.
   Tampilan per baris tetap memakai satuan aslinya. */
export function mwProyek(p) {
  const k = p?.kapasitas?.[0];
  return k && Number.isFinite(k.nilai) && (k.satuan === "MW" || k.satuan === "MWp") ? k.nilai : null;
}
