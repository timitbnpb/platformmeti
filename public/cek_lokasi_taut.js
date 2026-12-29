/* Tautan /cek-lokasi ke alat /hitung, tanpa impor (dipakai juga radar_rumus.js di muatan awal /radar). */
/** Alat /hitung per teknologi. */
export const ALAT_TEK = { surya: ["plts-darat", "pltb", "plts-usaha", "plts-rumah"], bayu: ["pltb"], hidro: ["pltmh"], "panas-bumi": ["pltp"], bioenergi: ["biomassa", "biogas"] };

/** Tautan kalkulator dengan isian titik ini. PVOUT hanya ke alat berisian pvout (bukan gti); jarak jaringan hanya ke PLTS darat. */
export function tautanHitung({ prov, pvout, km, tek = "surya" }) {
  const ada = (x, min, maks) => Number.isFinite(x) && x >= min && x <= maks;
  const p = ada(pvout, 800, 2200) ? { pvout: String(Math.round(pvout)) } : {};
  const isi = { "plts-darat": ada(km, 0, 100) ? { jarak: String(Math.round(km * 10) / 10) } : {}, "plts-usaha": p, "plts-rumah": p };
  return ALAT_TEK[tek].map((alat) => ({ alat, href: `/hitung#${alat}?${new URLSearchParams({ prov, ...isi[alat] })}` }));
}
