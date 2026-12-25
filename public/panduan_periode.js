/* Periode pendaftaran PLTS atap berikutnya (Pasal 14 Permen ESDM 2/2024: Januari atau Juli), dihitung dari hari ini. */
const LOKAL = { id: "id-ID", en: "en-GB", zh: "zh-CN" };
export function periodePlts(kini = new Date(), bahasa = "id") {
  const b = kini.getMonth(); // Januari dan Juli sedang berjalan masih dihitung
  const d = b === 0 ? new Date(kini.getFullYear(), 0) : b <= 6 ? new Date(kini.getFullYear(), 6) : new Date(kini.getFullYear() + 1, 0);
  return new Intl.DateTimeFormat(LOKAL[bahasa] || LOKAL.id, { month: "long", year: "numeric" }).format(d);
}
