// inti/unit_muat.js: CSV menjadi baris muatan program kerja, AD dan ART, catatan pasal, dan kewajiban (SURAT-ANGGOTA-UNIT.md §3 muat massal).
// Murni: tanpa DOM, impor relatif saja, diuji tests/unit-muat-csv.test.mjs. Server tetap memeriksa tiap baris.
import { uraiCsv } from "../admin_isian_csv.js";
import { UNIT } from "./unit.js";

const bilangan = (v) => (/^\d+$/.test(v) ? Number(v) : v);
/* jenis -> kolom CSV dan cara merakit satu baris dari sel (o = kolom -> teks, sel kosong sudah dibuang; unit(v) = kode unit dari kode atau namanya) */
export const MUAT = {
  proker: { kolom: ["unit", "judul", "target", "ukuran", "mulai", "selesai"], rakit: (o, unit) => ({ ...o, ...(o.unit ? { unit: unit(o.unit) } : {}) }) },
  adart: { kolom: ["bagian", "pasal", "isi", "bab", "judul", "urut"], rakit: (o) => ({ ...o, ...(o.bagian ? { bagian: o.bagian.toUpperCase() } : {}), ...(o.pasal ? { pasal: bilangan(o.pasal) } : {}), ...(o.urut ? { urut: bilangan(o.urut) } : {}) }) },
  catatan: { kolom: ["judul", "uraian", "pasal"], rakit: (o) => ({ ...o, ...(o.pasal ? { pasal: o.pasal.split("|").map((x) => x.trim()).filter(Boolean) } : {}) }) },
  kewajiban: { kolom: ["kode", "judul", "dasar", "tanggal", "selesai", "bukti", "batas", "tiap", "bulan", "hari", "lewat_hari"],
    rakit: ({ batas, tiap, bulan, hari, lewat_hari: lewat, ...o }) => ({ ...o, ...(batas || tiap ? { aturan: batas ? { batas } : { tiap, ...(bulan ? { bulan: bilangan(bulan) } : {}), ...(hari ? { hari: bilangan(hari) } : {}), ...(lewat ? { lewat_hari: bilangan(lewat) } : {}) } } : {}) }) },
};
/** Teks CSV -> { baris, asing }. Kepala kolom tidak peka huruf besar; kolom tak dikenal dilaporkan dan tidak dikirim. namaUnit(kode) = nama tampil unit (boleh dipakai di kolom unit). */
export function barisMuat(jenis, teks, namaUnit = () => "") {
  const [kepala = [], ...isi] = uraiCsv(teks), m = MUAT[jenis], nama = kepala.map((k) => k.trim().toLowerCase());
  const unit = (v) => UNIT.find((u) => u.kode === v.toLowerCase() || namaUnit(u.kode).toLowerCase() === v.toLowerCase())?.kode ?? v;
  return { asing: nama.filter((k) => k && !m.kolom.includes(k)), baris: isi.map((sel) => m.rakit(Object.fromEntries(nama.map((k, i) => [k, (sel[i] ?? "").trim()]).filter(([k, v]) => m.kolom.includes(k) && v !== "")), unit)) };
}
