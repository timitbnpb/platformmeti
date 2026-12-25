/* Hitungan grafik wilayah dan proyek (tertaut.js), data nyata dan masukan salah. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { pathToFileURL, fileURLToPath } from "node:url";

const PUBLIK = fileURLToPath(new URL("../public", import.meta.url));
registerHooks({ resolve: (s, c, lanjut) => lanjut(s.startsWith("/") && !s.startsWith(PUBLIK) && s.endsWith(".js") ? pathToFileURL(PUBLIK + s).href : s, c) });
const el = () => ({ addEventListener() {}, setAttribute() {}, append() {}, classList: { add() {} }, style: {}, dataset: {} });
globalThis.document = { body: el(), head: el(), documentElement: { lang: "id", dataset: {} }, addEventListener() {}, querySelectorAll: () => [], querySelector: () => null, getElementById: () => null, createElement: el };
globalThis.window = globalThis;
globalThis.addEventListener = () => {};
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
globalThis.MutationObserver = class { observe() {} };
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.location = { search: "", pathname: "/", hash: "", origin: "" };
const M = await import("../public/tertaut.js");
const data = (n) => JSON.parse(readFileSync(PUBLIK + "/data/" + n + ".json", "utf8"));
const jumlah = (a) => a.reduce((x, y) => x + y, 0);

test("kapasitas per orang: 38 baris, acuan = total MW dibagi total penduduk", () => {
  const b = data("kelistrikan").baris, r = M.kapasitasPerOrang(b);
  assert.equal(r.rows.length, 38);
  assert.equal(r.acuan, (jumlah(b.map((x) => x.kapasitas_terpasang_mw)) * 1e6) / jumlah(b.map((x) => x.penduduk)));
  const s = M.kapasitasPerOrang([{ provinsi: "A", kapasitas_terpasang_mw: 1, penduduk: 0 }, { provinsi: "B", penduduk: 5 }]);
  assert.deepEqual([s.rows.length, s.acuan, s.kosong], [0, null, ["A", "B"]]);
});

test("bauran EBT: tiap provinsi berjumlah 100% dan total cocok terpasang_mw", () => {
  const b = data("wilayah").baris, r = M.bauranEbt(b);
  assert.equal(r.rows.length + r.kosong.length, 38);
  for (const x of r.rows) {
    assert.ok(Math.abs(jumlah(x.bagian.map((y) => y.persen)) - 100) < 1e-6, x.nama);
    assert.ok(Math.abs(x.total - b.find((p) => p.kode === x.kode).terpasang_mw.nilai) < 0.5, x.nama);
  }
  assert.deepEqual(M.bauranEbt([{ nama: "K", per_teknologi_mw: { hidro: -3, surya: "9" } }]), { rows: [], kosong: ["K"] });
});

test("RUPTL per tahun: total tahunan = total provinsi, penyimpanan tidak ikut", () => {
  const b = data("ruptl").baris, r = M.ruptlPerTahun(b, "Aceh");
  const harap = jumlah(b.filter((x) => x.provinsi === "Aceh" && x.teknologi !== "penyimpanan").map((x) => x.kapasitas_mw));
  assert.ok(Math.abs(r.total - harap) < 1e-6);
  assert.ok(Math.abs(jumlah(r.tahun.flatMap((x) => Object.values(x.nilai))) - harap) < 1e-6);
  assert.ok(r.tahun.length >= 4 && !r.tek.includes("penyimpanan"));
  assert.ok(M.ruptlPerTahun(b, "DKI Jakarta").tahun.length < 4);
  assert.equal(M.ruptlPerTahun(b, "Tidak Ada").n, 0);
  assert.equal(M.ruptlPerTahun(b, null).n, 0);
});

test("status desa: provinsi tanpa baris tidak menghasilkan bagian", () => {
  const d = data("desa_energi"), s = M.statusDesa(d, "11");
  assert.ok(Math.abs(jumlah(s.prov.bagian.map((x) => x.persen)) - 100) < 1e-6);
  assert.ok(Math.abs(jumlah(s.nas.bagian.map((x) => x.persen)) - 100) < 1e-6);
  assert.equal(M.statusDesa(d, "31"), null);
  assert.equal(M.statusDesa(null, "11"), null);
});

test("kelas MW: hanya MW dan minimal 10 proyek setekno", () => {
  const b = data("proyek").baris, p = b.find((x) => x.teknologi === "hidro" && x.kapasitas?.[0]?.satuan === "MW"), r = M.kelasMw(b, p.id);
  assert.equal(jumlah(r.items.map((x) => x.v)), r.total);
  assert.equal(r.items.filter((x) => x.sorot).length, 1);
  assert.equal(M.kelasMw(b, b.find((x) => /ton/.test(x.kapasitas?.[0]?.satuan)).id), null);
  const n = b.find((x) => x.teknologi === "nuklir");
  assert.equal(M.kelasMw(b, n.id), null);
  assert.equal(M.kelasMw(b, "tak-ada"), null);
  assert.equal(M.kelasMw([{ id: "a", teknologi: "x" }], "a"), null);
  assert.notEqual(M.pasanganProyek(b, p.id), p.id);
  assert.equal(M.pasanganProyek(b, "tak-ada"), null);
});

test("komitmen proyek: 47 butir di 42 proyek, tanpa baris ganda dengan pembiayaan luar", () => {
  const d = data("pendanaan").pendanaan, L = data("global/pembiayaan_luar"), by = new Map(L.baris.map((x) => [x.id, x]));
  const ids = [...new Set(d.filter((x) => x.proyek_id).map((x) => x.proyek_id))];
  assert.equal(ids.length, 42); // PLTU Suralaya (wb_P003835) dikeluarkan dari pendanaan
  assert.equal(jumlah(ids.map((i) => M.komitmenProyek(d, i, (L.per_proyek[i] || []).map((x) => by.get(x))).length)), 47);
  assert.deepEqual(M.komitmenProyek(d, undefined), []);
  const c = { proyek_id: "p", pemberi: "ADB", tahun: 2020, nilai_usd: 5e6, url: "https://a" };
  assert.equal(M.komitmenProyek([c], "p", [{ pemberi: "adb", tahun: 2020, nilai_usd_juta: 5 }]).length, 0);
  assert.equal(M.komitmenProyek([c], "p", [{ sumber_url: "https://a" }]).length, 0);
  assert.equal(M.komitmenProyek([c], "p", [{ pemberi: "ADB", tahun: 2021, nilai_usd_juta: 5 }]).length, 1);
});

test("muat profil organisasi: semua berkas diminta sebelum await pertama", () => {
  const s = readFileSync(PUBLIK + "/tertaut.js", "utf8"), badan = s.slice(s.indexOf("export async function bagianOrg"), s.indexOf("export async function bagianProyek"));
  const awal = badan.slice(0, badan.indexOf("await ")), daftar = new Set([...awal.matchAll(/"([\w/]+)"/g)].map((m) => m[1]));
  for (const m of badan.matchAll(/ambil\("([\w/]+)"\)/g)) assert.ok(daftar.has(m[1]), m[1]);
  for (const m of badan.matchAll(/\[([^\]]*)\]\.map\(ambil\)/g)) for (const n of m[1].matchAll(/"([\w/]+)"/g)) assert.ok(daftar.has(n[1]), n[1]);
});

test("tahun per orang ditulis rentang; lebar segmen 100% tidak pernah melebihi 100", () => {
  const k = data("kelistrikan").baris;
  assert.equal(M.rentangTahun(k, "penduduk_tahun"), "2023-2026");
  assert.equal(M.rentangTahun(k, "kapasitas_tahun"), "2024");
  assert.equal(M.rentangTahun([{ t: null }, { t: "2025" }], "t"), "-");
  const lebar = (a) => jumlah(a.map((v) => Number(M.lantai2(v).toFixed(2))));
  for (const x of M.bauranEbt(data("wilayah").baris).rows) assert.ok(lebar(x.bagian.map((b) => b.persen)) <= 100 + 1e-9, x.nama);
  const d = data("desa_energi");
  for (const p of data("wilayah").baris) {
    const s = M.statusDesa(d, p.kode); if (!s) continue;
    for (const o of [s.prov, s.nas]) assert.ok(lebar(o.bagian.map((b) => b.persen)) <= 100 + 1e-9, p.nama);
  }
});
