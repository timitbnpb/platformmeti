// Data indeks perizinan dan keandalan: bentuk, rentang, dan celah jujur (tidak dikarang).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const j = (f) => JSON.parse(readFileSync(new URL("../public/data/" + f, import.meta.url), "utf8"));

test("perizinan: 38 provinsi, skor 0-100 atau null, komponen kosong dikeluarkan", () => {
  const d = j("perizinan_provinsi.json");
  assert.equal(d.baris.length, 38);
  assert.equal(d.hipotesis, true);
  for (const r of d.baris) {
    assert.ok(r.skor === null || (r.skor >= 0 && r.skor <= 100), r.nama);
    assert.equal(r.komponen.oss.skor, null);
    if (r.skor === null) assert.equal(r.peringkat, undefined);
  }
});
test("keandalan: 16 sistem, RM 10 tahun, tren 2015-2024, tanpa SAIDI per UID", () => {
  const d = j("keandalan.json");
  assert.equal(d.sistem.length, 16);
  for (const s of d.sistem) { assert.equal(s.rm_persen.length, 10); assert.equal(s.beban_puncak_neto_mw.length, 10); }
  assert.deepEqual(d.tren_nasional.map((x) => x.tahun), [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024]);
  assert.equal(d.tren_nasional.at(-1).saidi_jam, 5.34);
  assert.ok(d.celah.some((c) => /UID/.test(c)));
});

test("RUED: perizinan dan paket pemda sama dengan rued.json; tanpa catatan = null, bukan nol", () => {
  const ada = new Set(j("rued.json").baris.map((r) => r.kode));
  for (const r of j("perizinan_provinsi.json").baris) {
    if (ada.has(r.kode)) assert.ok(r.komponen.rued.skor > 0, r.nama);
    else assert.equal(r.komponen.rued.skor, null, r.nama);
    if (!r.komponen.perda.nilai.n) assert.equal(r.komponen.perda.skor, null, r.nama);
  }
  for (const p of j("paket_pemda.json").provinsi) {
    assert.equal(!!p.rued, ada.has(p.kode), p.nama);
    assert.equal(p.indeks.komponen.find((c) => c.k === "rued_ada").norm, p.rued ? 1 : null, p.nama);
  }
});

test("label RUED tidak memakai 'Tercapai' untuk pangsa kapasitas vs target bauran", () => {
  for (const bhs of ["id", "en"]) {
    const t = JSON.parse(readFileSync(new URL(`../public/i18n/${bhs}.json`, import.meta.url), "utf8"));
    for (const s of ["tercapai", "di-jalur", "tertinggal"]) assert.match(t["wp.cap.st." + s], /kapasitas|capacity/i);
    assert.match(j("teks_pemda.json")[bhs]["st.tercapai"], /kapasitas|capacity/i);
  }
});

// paket pemda dan indeks perizinan harus dibangun ulang tiap daftar RUED berubah
test("RUED di perizinan dan paket pemda sama dengan rued.json", () => {
  const rued = new Map(j("rued.json").baris.map((r) => [r.kode, r.perda]));
  const izin = j("perizinan_provinsi.json").baris.filter((r) => r.komponen.rued.nilai).map((r) => [r.kode, r.komponen.rued.nilai.perda]);
  const pemda = j("paket_pemda.json").provinsi.filter((r) => r.rued).map((r) => [r.kode, r.rued.perda]);
  for (const d of [izin, pemda]) assert.deepEqual(new Map(d.sort()), new Map([...rued].sort()));
});
