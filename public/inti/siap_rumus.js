/* Peringkat kesiapan provinsi (E-19). Komponen dan skor 0-100 dari indeks.json (scripts/pipa/indeks.mjs); di sini hanya
   pembobotan ulang dan kepekaan peringkat. Komponen kosong dikeluarkan: menurunkan keyakinan, bukan nilai. */
export const MIN_YAKIN = 0.6;

export function skorBobot(komponen, bobot) {
  let atas = 0, ada = 0, semua = 0;
  for (const [id, b] of Object.entries(bobot)) {
    semua += b;
    const s = komponen[id]?.skor;
    if (s == null || !(b > 0)) continue;
    atas += b * s; ada += b;
  }
  return { skor: ada ? atas / ada : null, yakin: semua ? ada / semua : 0 };
}
/** Urut menurut skor; provinsi dengan keyakinan di bawah MIN_YAKIN tidak diberi peringkat. */
export function peringkat(baris, bobot) {
  const a = baris.map((p) => ({ kode: p.kode, nama: p.nama, ...skorBobot(p.komponen, bobot) }))
    .map((p) => ({ ...p, layak: p.skor != null && p.yakin >= MIN_YAKIN - 1e-9 }))
    .toSorted((x, y) => y.layak - x.layak || (y.skor ?? -1) - (x.skor ?? -1) || x.kode.localeCompare(y.kode));
  return a.map((p, i) => ({ ...p, peringkat: p.layak ? i + 1 : null }));
}
export function acak(benih) { // mulberry32
  let a = benih >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Rentang peringkat tiap provinsi pada n bobot acak (seragam di simpleks) berbenih tetap: { kode: [terbaik, median, terburuk] }. */
export function kepekaan(baris, idKomponen, n = 500, benih = 2026) {
  const r = acak(benih), catat = new Map(baris.map((p) => [p.kode, []]));
  for (let i = 0; i < n; i++) {
    const bobot = Object.fromEntries(idKomponen.map((id) => [id, -Math.log(1 - r())]));
    for (const p of peringkat(baris, bobot)) if (p.peringkat) catat.get(p.kode).push(p.peringkat);
  }
  return Object.fromEntries([...catat].map(([k, a]) => { a.sort((x, y) => x - y); return [k, a.length ? [a[0], a[Math.floor(a.length / 2)], a.at(-1)] : null]; }));
}
