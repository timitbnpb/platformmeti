/* Rumus murni /atlas (tanpa DOM), dipakai atlas.js dan tests/atlas.test.mjs. D = /data/atlas.json; st = {u, prov, kab}. */

/** Baris peta/tabel: nasional = provinsi (atau 514 kabupaten bila ukurannya hanya tingkat kabupaten); di dalam provinsi = kabupaten.
    Kabupaten hanya memakai nilainya sendiri: kosong tetap null, tidak diisi nilai provinsi. */
export function barisTampil(D, st) {
  const u = D.ukuran.find((x) => x.id === st.u);
  const sumber = st.prov ? D.kab.filter((b) => b.prov === st.prov) : u.tingkat.includes("prov") ? D.prov : D.kab;
  return sumber.map((x) => ({ kode: x.kode, nama: x.nama, lat: x.lat ?? null, lng: x.lng ?? null, asal: x.asal, v: x.v[st.u] ?? null }));
}

export const median = (a) => { const s = a.toSorted((x, y) => x - y), n = s.length; return n ? (s[(n - 1) >> 1] + s[n >> 1]) / 2 : null; };

/** Satu angka besar: nilai wilayah terpilih, nilai resmi provinsi, atau jumlah/median baris yang berdata. */
export function ringkas(D, st) {
  const u = D.ukuran.find((x) => x.id === st.u);
  if (st.kab) return { v: D.kab.find((b) => b.kode === st.kab)?.v[st.u] ?? null, jenis: "wilayah", n: 1 };
  if (st.prov && u.tingkat.includes("prov")) return { v: D.prov.find((p) => p.kode === st.prov)?.v[st.u] ?? null, jenis: "wilayah", n: 1 };
  const a = barisTampil(D, st).map((r) => r.v).filter((v) => v !== null);
  if (!a.length) return { v: null, jenis: "wilayah", n: 0 };
  return u.agregat === "jumlah" ? { v: a.reduce((x, y) => x + y, 0), jenis: "jumlah", n: a.length } : { v: median(a), jenis: "median", n: a.length };
}

/** Kelas warna 0..4 menurut kuantil nilai yang ada. */
export function kelasKuantil(nilai) {
  const s = nilai.filter((v) => v !== null).sort((a, b) => a - b);
  const batas = [0.2, 0.4, 0.6, 0.8].map((f) => s[Math.floor(f * s.length)]);
  return (v) => batas.filter((b) => v >= b && b > s[0]).length;
}

/** Kotak [[x0, y0], [x1, y1]] satu provinsi berikut titik [lng, lat] kabupatennya (pulau kecil bisa tidak ada di garis provinsi), diberi tepi dan dilebarkan agar tinggi/lebar 0,4 sampai 0,75. */
export function kotakPeta(g, titik = []) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of [...(g.type === "Polygon" ? [g.coordinates] : g.coordinates).flatMap((poli) => poli[0]), ...titik]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  let w = (x1 - x0) * 1.08 + 0.2, h = (y1 - y0) * 1.08 + 0.2;
  if (h / w < 0.4) h = w * 0.4;
  if (h / w > 0.75) w = h / 0.75;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  return [[cx - w / 2, cy - h / 2], [cx + w / 2, cy + h / 2]];
}

/** Proyeksi yang sama dengan jalurPerProvinsi (inti/peta_indonesia.js). */
export const proyeksi = (w, h, [[x0, y0], [x1, y1]]) => (lng, lat) => [((lng - x0) / (x1 - x0)) * w, ((y1 - lat) / (y1 - y0)) * h];

/** Titik {x, y} terdekat dari (px, py) dalam radius maks; di luar itu null. Area sentuh titik peta tanpa lingkaran yang saling menutupi. */
export function terdekat(titik, px, py, maks) {
  let hasil = null, jarak = maks;
  for (const t of titik) { const j = Math.hypot(t.x - px, t.y - py); if (j <= jarak) { hasil = t; jarak = j; } }
  return hasil;
}

/** Kode provinsi dari kode wilayah. Bukan awalan kode: 34 kab/kota di Papua masih berawalan provinsi induknya. */
export const provDari = (D, kode) => (kode.length === 2 ? kode : D.kab.find((b) => b.kode === kode)?.prov ?? null);
