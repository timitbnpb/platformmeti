/* Daftar centang tersimpan (GM-12): simpan dan hitung. Murni, tanpa DOM; penyimpan bisa disuntik untuk uji. localStorage selalu di try/catch. */
export const kunciCentang = (id) => "jm.centang." + id;
const bawaan = () => { try { return localStorage; } catch (e) { return null; } };

export function muatCentang(id, penyimpan = bawaan()) {
  try {
    const x = JSON.parse(penyimpan.getItem(kunciCentang(id)));
    return new Set(Array.isArray(x) ? x.filter((k) => typeof k === "string") : []);
  } catch (e) { return new Set(); }
}
export function simpanCentang(id, set, penyimpan = bawaan()) {
  try { penyimpan.setItem(kunciCentang(id), JSON.stringify([...set])); return true; } catch (e) { return false; }
}
/* hanya butir yang masih ada di panduan yang dihitung; sisa simpanan lama diabaikan */
export const hitungCentang = (set, butir) => ({ n: butir.filter((k) => set.has(k)).length, total: butir.length });
