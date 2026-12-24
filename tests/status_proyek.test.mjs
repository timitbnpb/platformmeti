// Status proyek (pembiayaan bukan proyek beroperasi) dan hitungan dua grafik /proyek atas data nyata.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { pembiayaan, statusProyek, statusPerTek, mwPerCod } from "../public/inti/status_proyek.js";
import { mwProyek } from "../public/inti/mw.js";

const teks = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");
const P = JSON.parse(teks("public/data/proyek.json")).baris;
const baris = P.map((p) => {
  const cods = (p.cod_target || []).map((x) => x.nilai).filter(Number.isFinite);
  return { tek: p.teknologi || "", st: statusProyek(p), mw: mwProyek(p), cod: cods.length ? Math.min(...cods) : null };
});

test("data nyata: 33 entri Closed tanpa teknologi dan kapasitas tidak masuk hitungan beroperasi", () => {
  const tutup = P.filter((p) => pembiayaan(p) && !p.kapasitas?.length && p.status?.[0]?.nilai === "beroperasi");
  assert.equal(tutup.length, 33);
  for (const p of tutup) assert.equal(statusProyek(p), "pembiayaan");
  assert.equal(baris.filter((r) => r.st === "beroperasi").length, P.filter((p) => p.status?.[0]?.nilai === "beroperasi").length - 33);
  assert.equal(pembiayaan({ id: "wb_X", teknologi: "surya" }), false);
  assert.equal(statusProyek({ id: "pj_1" }), "tidak-diketahui");
  assert.match(teks("scripts/panen/panen_lanjutan.mjs"), /Closed: null/);
});

test("batang status per teknologi: segmen + yang tidak digambar = jumlah baris", () => {
  for (const rows of [baris, baris.filter((r) => r.tek === "surya"), []]) {
    const d = statusPerTek(rows);
    assert.equal(d.baris.reduce((s, b) => s + b.rencana + b.konstruksi + b.beroperasi, 0) + d.lain + d.tanpaStatus + d.tanpaTek, rows.length);
    for (const b of d.baris) assert.equal(b.total, b.rencana + b.konstruksi + b.beroperasi);
  }
  const d = statusPerTek([{ tek: "", st: "rencana" }, { tek: "surya" }, { tek: "surya", st: "izin" }]);
  assert.deepEqual([d.baris.length, d.tanpaTek, d.tanpaStatus, d.lain], [0, 1, 1, 1]);
});

test("kolom MW per tahun COD: hanya MW proyek belum beroperasi, cakupan n dari m", () => {
  const d = mwPerCod(baris, 2026);
  const sah = baris.filter((r) => !["beroperasi", "dibatalkan", "pembiayaan"].includes(r.st));
  assert.equal(d.m, sah.length);
  assert.equal(d.n, sah.filter((r) => Number.isInteger(r.cod) && r.mw !== null).length);
  assert.ok(d.n > 0 && d.n < d.m, "penjaga: ada yang tercakup dan ada yang tidak");
  assert.equal(Math.round(d.tahun.reduce((s, c) => s + c.total, 0)), Math.round(sah.filter((r) => Number.isInteger(r.cod)).reduce((s, r) => s + (r.mw ?? 0), 0)));
  assert.ok(d.tahun.every((c) => c.lewat === c.tahun < 2026));
  assert.deepEqual(mwPerCod([{ st: "rencana", cod: 2030, mw: null }, { st: "rencana", cod: "2030", mw: 5 }, { st: "beroperasi", cod: 2030, mw: 5 }], 2026), { tahun: [], n: 0, m: 2 });
});

test("tiga tautan menunjuk sasaran yang ada", () => {
  const bawah = teks("public/beranda_bawah.js");
  assert.match(bawah, /kartu\("\/proyek#exTelat"/);
  assert.match(bawah, /kartu\("\/metode"/);
  assert.doesNotMatch(bawah, /#terlambat|tentang#metode/);
  assert.match(teks("public/proyek.html"), /id="exTelat"/);
  assert.match(teks("public/proyek.js"), /location\.hash === "#exTelat"/);
  assert.ok(existsSync(new URL("../public/metode.html", import.meta.url)));
  assert.match(teks("public/rapor.js"), /href="\/regulasi\?id=\$\{esc\(encodeURIComponent\(x\.id\)\)\}"/);
  assert.match(teks("public/regulasi.js"), /p\.get\("id"\)/);
});
