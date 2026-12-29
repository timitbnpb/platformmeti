// Lisensi per berkas data (dipakai katalog_data.mjs). Inventaris: docs/serah-terima/LISENSI-DATA.md. Tidak memutuskan izin: yang belum jelas ditandai.
import { LISENSI_GEM, OSM, TERBUKA } from '../../public/data_unduh.js';

const PERLU_IZIN = [
  [`Global Energy Monitor: ${LISENSI_GEM}`, /globalenergymonitor\.org|gem\.wiki|Global Energy Monitor/i],
  ["IRENA: nonkomersial dengan atribusi", /irena\.org|\bIRENA(STAT)?\b/],
  ["UN Comtrade: penyebaran ulang data mentah perlu langganan", /comtrade/i],
  ["1001startup.id: panen massal", /1001startup/i],
];
const lisensiSumber = (s) => (typeof s?.lisensi === "string" && s.lisensi) || TERBUKA.find(([re]) => re.test(JSON.stringify(s)))?.[1] || null;
/** d = isi berkas, teks = berkas mentah. -> {lisensi, izin: null | "perlu" | "belum_dicek"}; lisensi null hanya bila belum dicek. */
export function lisensiBerkas(d, teks = JSON.stringify(d)) {
  const perlu = PERLU_IZIN.filter(([, re]) => re.test(teks)).map(([n]) => n);
  const wajib = [[/openstreetmap\.org|OpenStreetMap/, OSM], [/ember-energy\.org/, TERBUKA[1][1]]].filter(([re]) => re.test(teks)).map(([, l]) => l); // atribusi wajib walau berkas campuran
  const gabung = (a) => [...new Set(a)].join("; ");
  if (perlu.length) return { lisensi: gabung([...perlu, ...wajib]), izin: "perlu" };
  const m = d && !Array.isArray(d) ? d : {};
  const tulis = m.lisensi ?? m.meta?.lisensi ?? m.sumber?.lisensi;
  if (typeof tulis === "string" && tulis) return { lisensi: tulis, izin: null };
  const s = m.sumber ?? m.meta?.sumber ?? m.sumber_data;
  const daftar = s == null ? [] : Array.isArray(s) ? s : typeof s === "object" && !("url" in s) ? Object.values(s) : [s];
  const per = daftar.map(lisensiSumber);
  if (per.length && per.every(Boolean)) return { lisensi: gabung([...per, ...wajib]), izin: null };
  return { lisensi: wajib.length ? gabung(wajib) : null, izin: "belum_dicek" };
}

