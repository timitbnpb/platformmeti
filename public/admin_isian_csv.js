/* CSV untuk isian banyak sekaligus (docs/perencanaan/SISTEM-ISIAN.md I-8). Murni: tanpa DOM, impor relatif saja, diuji tests/admin-isian-csv.test.mjs.
   Kolom = nama medan spek, ditambah _sasaran (id entri yang dibetulkan; kosong = entri baru), _sumber_url, dan _catatan.
   Berawalan garis bawah karena beberapa spek punya medan "sasaran" dan "catatan" sendiri. Nilai ganda dipisah tanda | di dalam satu sel. */
import { csvIsi } from "./admin_tabel_rumus.js";

export const MAKS_BARIS = 200; // sama dengan MAKS_MASSAL di src/isian.js
export const KOLOM_LUAR = ["_sasaran", "_sumber_url", "_catatan"];
const medanCsv = (spek) => spek.medan.filter((m) => m.jenis !== "gambar");

/** Teks CSV menjadi baris sel. Pemisah koma atau titik koma (ditebak dari baris pertama), kutip ganda, baris baru di dalam kutip, CRLF, dan BOM. Baris kosong dibuang. */
export function uraiCsv(teks) {
  const s = teks.replace(/^\uFEFF/, "");
  let kutip = false, koma = 0, titikKoma = 0;
  for (const c of s) { // pemisah: yang lebih banyak di baris pertama, di luar kutip
    if (c === '"') kutip = !kutip;
    else if (!kutip && (c === "\n" || c === "\r")) break;
    else if (!kutip) { if (c === ",") koma++; else if (c === ";") titikKoma++; }
  }
  const pisah = titikKoma > koma ? ";" : ",", baris = [];
  let sel = "", b = [];
  const tutupBaris = () => { b.push(sel); sel = ""; if (b.some((x) => x.trim() !== "")) baris.push(b); b = []; };
  kutip = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (kutip) {
      if (c !== '"') sel += c;
      else if (s[i + 1] === '"') { sel += '"'; i++; }
      else kutip = false;
    } else if (c === '"' && sel === "") kutip = true;
    else if (c === pisah) { b.push(sel); sel = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && s[i + 1] === "\n") i++; tutupBaris(); }
    else sel += c;
  }
  if (sel !== "" || b.length) tutupBaris();
  return baris;
}

/** Templat unduhan: satu baris kepala. Sel berawalan = + - @ dinetralkan csvSel; BOM supaya Excel membaca UTF-8. */
export const templatCsv = (spek) => "\uFEFF" + csvIsi([...KOLOM_LUAR.slice(0, 1), ...medanCsv(spek).map((m) => m.nama), ...KOLOM_LUAR.slice(1)], []) + "\r\n";

/** Kolom kepala yang tidak dikenal atau ganda: [{ medan, kode: "asing" | "ganda" }]. */
export function periksaKepala(spek, kepala) {
  const kenal = new Set([...KOLOM_LUAR, ...medanCsv(spek).map((m) => m.nama)]), lihat = new Set(), galat = [];
  for (const k of kepala.map((x) => x.trim())) {
    if (!kenal.has(k)) galat.push({ medan: k.slice(0, 40), kode: "asing" });
    else if (lihat.has(k)) galat.push({ medan: k, kode: "ganda" });
    lihat.add(k);
  }
  return galat;
}

const BENAR = /^(ya|y|true|1|benar)$/i, SALAH = /^(tidak|t|false|0|salah)$/i;
// Excel menambah ' di depan sel yang dinetralkan; angka desimal berkoma dari Excel berbahasa Indonesia
const bersih = (v) => v.trim().replace(/^'(?=[=+\-@])/, "");
function nilaiSel(m, v) {
  if (m.jenis === "angka") return /^-?\d+,\d+$/.test(v) ? v.replace(",", ".") : v;
  if (m.jenis === "banyak") return v.split("|").map((x) => x.trim()).filter(Boolean);
  if (m.jenis === "daftar") return v.split(/[|\n]/).map((x) => x.trim()).filter(Boolean);
  if (m.jenis === "cek") return BENAR.test(v) ? true : SALAH.test(v) ? false : v;
  return v;
}
/** Satu baris CSV menjadi usulan { cara, sasaran?, isi, sumber_url, catatan? } untuk POST /api/isian/massal; sel kosong dilewati. */
export function barisIsian(spek, kepala, sel) {
  const medan = new Map(medanCsv(spek).map((m) => [m.nama, m])), isi = {}, luar = {};
  kepala.forEach((k, i) => {
    const nama = k.trim(), v = bersih(sel[i] ?? "");
    if (v === "") return;
    if (KOLOM_LUAR.includes(nama)) luar[nama] = v;
    else if (medan.has(nama)) isi[nama] = nilaiSel(medan.get(nama), v);
  });
  return { cara: luar._sasaran ? "ubah" : "baru", ...(luar._sasaran && { sasaran: luar._sasaran }), isi, sumber_url: luar._sumber_url ?? "", ...(luar._catatan && { catatan: luar._catatan }) };
}
