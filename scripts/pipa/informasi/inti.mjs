/* Alat bersama pembangun "Seribu informasi". Satu butir = tanya + jawab satu kalimat berangka + satu gambar.
   Angka di kalimat HANYA lewat f(nilai, desimal) (tercatat di fakta); ketikan angka di templat ditolak uji kontrak. */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const AKAR = fileURLToPath(new URL("../../../", import.meta.url));
export const baca = (p) => JSON.parse(readFileSync(AKAR + p, "utf8"));
export const data = (n) => baca(`public/data/${n}.json`);
export const panen = (n) => baca(`data/informasi/${n}.json`);

export class Gugur extends Error {}
export const gugur = (alasan) => { throw new Gugur(alasan); };

/** dwibahasa: B("surya","solar") */
export const B = (id, en = id) => ({ id, en });
export const bulat = (v, d = 0) => (Number.isFinite(v) ? Math.round(v * 10 ** d) / 10 ** d : gugur("nilai bukan angka"));
export const jumlah = (a) => a.reduce((s, v) => s + (v || 0), 0);
export const median = (a) => { const s = a.filter(Number.isFinite).toSorted((x, y) => x - y), n = s.length; return n ? (s[(n - 1) >> 1] + s[n >> 1]) / 2 : gugur("median dari daftar kosong"); };
export const urut = (a, k = (x) => x.v) => a.toSorted((x, y) => k(y) - k(x));
export const kelompok = (a, k) => a.reduce((m, x) => { const kk = k(x); (m.get(kk) || m.set(kk, []).get(kk)).push(x); return m; }, new Map());
export const minimal = (a, n = 3, apa = "titik") => (a.length >= n ? a : gugur(`hanya ${a.length} ${apa}, butuh ${n}`));

const FMT = (lok) => (v, d = 0) => new Intl.NumberFormat(lok, { minimumFractionDigits: 0, maximumFractionDigits: d }).format(v);
const F = { id: FMT("id-ID"), en: FMT("en-US") };

/** jawab: (f, en) => kalimat. Dipanggil dua kali (id, en). */
export function kalimat(jawab) {
  const fakta = [], out = {};
  for (const l of ["id", "en"]) out[l] = jawab((v, d = 0) => { if (!Number.isFinite(v)) gugur("angka jawaban kosong"); if (l === "id") fakta.push(bulat(v, d)); return F[l](v, d); }, l === "en");
  return { jawab: out, fakta };
}

export const NEGARA = { IDN: B("Indonesia"), VNM: B("Vietnam"), THA: B("Thailand"), MYS: B("Malaysia"), PHL: B("Filipina", "Philippines"), SGP: B("Singapura", "Singapore"), MMR: B("Myanmar"), KHM: B("Kamboja", "Cambodia"), LAO: B("Laos"), BRN: B("Brunei") };
export const TEK = { solar: B("Surya", "Solar"), surya: B("Surya", "Solar"), wind: B("Bayu", "Wind"), bayu: B("Bayu", "Wind"), hydropower: B("Air", "Hydro"), hidro: B("Air", "Hydro"), geothermal: B("Panas bumi", "Geothermal"), "panas-bumi": B("Panas bumi", "Geothermal"), coal: B("Batu bara", "Coal"), bioenergi: B("Bioenergi", "Bioenergy") };
