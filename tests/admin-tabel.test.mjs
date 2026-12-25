// Rumus tabel admin (public/admin_tabel_rumus.js): cari tahan salah ketik, pil, saran, urut tiga keadaan, alamat, CSV.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cocok, saringBaris, faset, saranNilai, urutkan, putarUrut, bacaUrl, tulisUrl, csvSel, csvIsi } from "../public/admin_tabel_rumus.js";

const kolom = [
  { k: "nama", judul: "Nama" },
  { k: "status", judul: "Status", saring: true, label: (v) => ({ aktif: "Aktif", mati: "Nonaktif" })[v] },
  { k: "tahun", judul: "Iuran", saring: true, faset: (r) => r.tahun },
  { k: "n", judul: "N" },
  { k: "rahasia", judul: "R", cari: false },
];
const baris = [
  { nama: "Budi Santoso", status: "aktif", tahun: ["2024", "2025"], n: 3, rahasia: "kunci" },
  { nama: "Sarí Dewi", status: "aktif", tahun: [], n: null, rahasia: "" },
  { nama: "Agus", status: "mati", tahun: ["2025"], n: 1, rahasia: "" },
];
const nama = (b) => b.map((r) => r.nama);
const st = (x = {}) => ({ q: "", pil: [], urut: null, hal: 1, ...x });

test("cari: tak peka huruf dan diakritik, salah ketik kecil lolos, yang jauh ditolak", () => {
  for (const q of ["BUDI", "santsoo", "snatoso", "budi santo"]) assert.ok(cocok("Budi Santoso", q), q);
  assert.ok(cocok("Sarí Dewi", "sari"));
  for (const q of ["budy x", "bambang", "bdu", "snt"]) assert.ok(!cocok("Budi Santoso", q), q);
  assert.ok(!cocok("tahun 2024", "2025"), "angka tidak disamakan");
  assert.deepEqual(nama(saringBaris(baris, kolom, st({ q: "kunci" }))), [], "kolom cari:false tidak dicari");
  assert.deepEqual(nama(saringBaris(baris, kolom, st({ q: "nonaktif" }))), ["Agus"], "label nilai ikut dicari");
});

test("pil: satu kolom ATAU, antar kolom DAN; faset mengabaikan saringan kolomnya sendiri", () => {
  const s = st({ pil: [["status", "aktif"], ["tahun", "2025"]] });
  assert.deepEqual(nama(saringBaris(baris, kolom, s)), ["Budi Santoso"]);
  assert.deepEqual(nama(saringBaris(baris, kolom, st({ pil: [["status", "aktif"], ["status", "mati"]] }))).length, 3);
  assert.deepEqual(faset(baris, kolom[1], kolom, s), [["aktif", 1], ["mati", 1]]);
  assert.equal(saringBaris(baris, kolom, st({ pil: [["ngawur", "x"]] })).length, 3, "kolom tak dikenal dari alamat diabaikan");
});

test("saran nilai berhitung, tanpa yang sudah jadi pil", () => {
  assert.deepEqual(saranNilai(baris, kolom, st(), "aktif").map((x) => `${x.judul}: ${x.label} (${x.n})`), ["Status: Aktif (2)", "Status: Nonaktif (1)"]);
  assert.deepEqual(saranNilai(baris, kolom, st({ pil: [["status", "aktif"]] }), "aktif").map((x) => x.v), ["mati"]);
  assert.deepEqual(saranNilai(baris, kolom, st(), "  "), []);
});

test("urut: naik, turun, lepas; kosong selalu di bawah", () => {
  const k = kolom[3];
  assert.deepEqual(nama(urutkan(baris, k, 1)), ["Agus", "Budi Santoso", "Sarí Dewi"]);
  assert.deepEqual(nama(urutkan(baris, k, -1)), ["Budi Santoso", "Agus", "Sarí Dewi"]);
  const a = putarUrut(null, "n"), b = putarUrut(a, "n");
  assert.deepEqual([a, b, putarUrut(b, "n"), putarUrut(b, "nama")], [{ k: "n", arah: 1 }, { k: "n", arah: -1 }, null, { k: "nama", arah: 1 }]);
});

test("alamat: bolak-balik utuh, parameter lain dipertahankan, bawaan yang dilepas tidak kembali", () => {
  const bawaan = st({ pil: [["status", "aktif"]], urut: { k: "n", arah: -1 } });
  assert.equal(tulisUrl("?tab=surel", bawaan, bawaan), "?tab=surel");
  const s = st({ q: "a&b", pil: [["status", "mati"], ["jenis", "x:y"]], urut: { k: "nama", arah: 1 }, hal: 3 });
  assert.deepEqual(bacaUrl(tulisUrl("?tab=surel", s, bawaan), bawaan), s);
  const lepas = st({ urut: null });
  assert.deepEqual(bacaUrl(tulisUrl("?tab=surel", lepas, bawaan), bawaan), lepas);
  assert.equal(bacaUrl("?h=-4", bawaan).hal, 1);
});

test("CSV: awalan rumus dinetralkan, kutip digandakan", () => {
  for (const v of ["=1+1", "+62", "-5", "@x", "\t=1"]) assert.ok(csvSel(v).startsWith("\"'"), v);
  assert.equal(csvSel('a"b'), '"a""b"');
  assert.equal(csvIsi(["a"], [["=HYPERLINK(1)"]]), "\"a\"\r\n\"'=HYPERLINK(1)\"");
});

test("kelas bilah cari tidak dipakai ulang oleh stylesheet lain di /admin (dulu .jm-tk bentrok dengan kartu)", () => {
  const baca = (f) => readFileSync(new URL("../public/" + f, import.meta.url), "utf8");
  const kelas = baca("admin_tabel.js").match(/<div class="([\w-]+)" role="search">/)[1];
  const lembar = [...baca("admin.html").matchAll(/<link rel="stylesheet" href="\/([^"?]+)/g)].map((m) => m[1]).filter((f) => f !== "admin_tabel.css");
  assert.ok(lembar.includes("inti/jm.css"));
  const re = new RegExp(`\\.${kelas}(?![\\w-])`);
  for (const f of lembar) assert.ok(!re.test(baca(f)), `.${kelas} juga bergaya di ${f}`);
});
