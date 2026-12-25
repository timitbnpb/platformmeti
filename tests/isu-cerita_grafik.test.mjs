// Hitungan grafik paket isu-cerita (/isu, /dpr-energi, /program, /siaran-pers) dan tautan panel /cerita, dengan data nyata dan masukan salah.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { perTahun, temaBukti, BUKTI, kursiProv, statusProgram, uraiHash, hitungCerita, SUMBER } from "../public/cerita_hitung.js";

const J = (f) => JSON.parse(readFileSync(new URL("../public/" + f, import.meta.url), "utf8"));
const jml = (a) => a.reduce((t, v) => t + v, 0);

test("kolom per tahun berjumlah sama dengan barisnya, tahun kosong nol", () => {
  const ev = J("data/isu.json").baris.flatMap((i) => i.linimasa), sp = J("data/siaran_pers.json").baris;
  for (const a of [ev, sp]) {
    const p = perTahun(a);
    assert.equal(jml(p.map((x) => x.n)), a.length);
    assert.equal(p.length, p.at(-1).tahun - p[0].tahun + 1);
  }
  assert.deepEqual(perTahun([{ tanggal: "2020" }, { tanggal: "2022-03" }, { tanggal: "kemarin" }, {}]).map((x) => x.n), [1, 0, 1]);
  assert.deepEqual(perTahun(undefined), []);
});

test("segmen bukti tiap tema berjumlah sama dengan angka tema", () => {
  const isu = J("data/isu.json").baris, r = temaBukti(isu);
  assert.equal(jml(r.map((x) => x.total)), isu.length);
  for (const x of r) assert.equal(jml(BUKTI.map((k) => x[k])), x.total, x.tema);
  assert.equal(temaBukti([{ tema: "a", bukti: "rumor" }])[0].lain, 1);
  assert.deepEqual(temaBukti(null), []);
});

test("23 provinsi bernilai, total 45 kursi", () => {
  const m = kursiProv(J("data/dpr_energi.json").anggota);
  assert.equal(m.size, 23);
  assert.equal(jml([...m.values()]), 45);
  assert.equal(kursiProv([{ kode_provinsi: null }, {}]).size, 0);
});

test("status proyek program nasional: 5 berbatang, B50 dan E20 kosong", () => {
  const r = statusProgram(J("data/program.json").baris);
  assert.deepEqual(r.filter((x) => !x.total).map((x) => x.id), ["b50", "e20"]);
  assert.equal(r.filter((x) => x.total).length, 5);
  for (const x of r.filter((y) => y.total)) assert.ok(Math.abs(jml(x.bagian.map((b) => b.persen)) - 100) < 1e-6, x.id);
  for (const p of J("data/program.json").baris) assert.equal(r.find((x) => x.id === p.id).total, p.jumlah_proyek, p.id);
  assert.deepEqual(statusProgram([{ id: "x" }])[0].bagian, []);
});

test("hash /cerita: slug atau panel tak dikenal tidak membuat galat", () => {
  const c = J("data/cerita.json").cerita;
  assert.equal(uraiHash("#emisi/modul", c).panel, "modul");
  assert.equal(uraiHash("#emisi", c).panel, null);
  assert.equal(uraiHash("#emisi/tidak-ada", c).c.slug, "emisi");
  for (const h of ["#isi", "#tidak-ada/modul", "#%E0%A4%A", "", null]) assert.equal(uraiHash(h, c), null, String(h));
});

test("cerita emisi: panel tanpa data tidak dibuat", () => {
  const s = Object.fromEntries(Object.entries(SUMBER).map(([k, f]) => [k, J("data/" + f)]));
  const emisi = () => hitungCerita(s, "2026-12-25").cerita.find((c) => c.slug === "emisi").panel.map((p) => p.id);
  assert.deepEqual(emisi(), ["total", "batubara", "modul"]);
  s.harga = { ...s.harga, deret: s.harga.deret.filter((d) => d.id !== "modul") };
  assert.deepEqual(emisi(), ["total", "batubara"]);
  s.ember = { ...s.ember, baris: s.ember.baris.filter((b) => !b.agregat) };
  assert.deepEqual(emisi(), []);
  assert.throws(() => hitungCerita({ ...s, ember: {} }, "2026-12-25"), /ember/);
});
