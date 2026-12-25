// Pemasang isian: hanya kolom kosong, wajib bersumber, aman diulang.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { pasang, buangBaris } from "../scripts/pipa/pelengkap.mjs";

test("isian hanya mengisi yang kosong, menolak yang tanpa sumber, dan aman diulang", () => {
  const d = { baris: [{ id: "a", nama: "PT A", situs: "https://lama.id", kota: "" }] };
  const p = { baris: [{ id: "a", isi: { situs: "https://baru.id", kota: "Medan", tahun: 1990, deskripsi: "x" }, sumber: { situs: "https://s.id/1", kota: "https://s.id/2", deskripsi: "bukan-url" } }, { id: "z", isi: {}, sumber: {} }] };
  assert.deepEqual(pasang(d, p), { terpasang: 1, hilang: ["z"] });
  assert.equal(d.baris[0].situs, "https://lama.id"); assert.equal(d.baris[0].kota, "Medan"); assert.equal(d.baris[0].tahun, undefined);
  assert.equal(pasang(d, p).terpasang, 0);
  p.baris[0].ganti = ["situs"]; pasang(d, p); assert.equal(d.baris[0].situs, "https://baru.id");
});

test("berkas data/pelengkap sah: sumber http, tanpa Antara, tanpa ponsel atau surel pribadi", () => {
  const dir = new URL("../data/pelengkap/", import.meta.url);
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) {
    const teks = fs.readFileSync(new URL(f, dir), "utf8"), p = JSON.parse(teks);
    assert.ok(fs.existsSync(new URL("../public/data/" + p.berkas, import.meta.url)), f);
    assert.doesNotMatch(teks, /antaranews\.com|@(gmail|yahoo|hotmail|outlook)\.|\+62\s?8\d|\b08\d{2}[ -]?\d{4}/i, f);
    for (const b of p.baris) for (const k of Object.keys(b.isi || {})) assert.match(String(b.sumber?.[k]), /^https?:\/\//, `${f} ${b.id} ${k}`);
  }
});

test('tautkan menyambung lembaga bernama persis sama, melewati nama ganda dan id yang sudah ada', async () => {
  const { tautkan } = await import('../scripts/pipa/pelengkap.mjs');
  const org = [{ id: 'a', nama: 'PT Surya Terang Tbk' }, { id: 'b', nama: 'Bayu Jaya' }, { id: 'c', nama: 'PT Bayu Jaya' }];
  const baris = [{ n: 'Surya Terang (Persero)' }, { n: 'Bayu Jaya' }, { n: 'PT Surya Terang', o: 'x' }, { n: 'Surya Terang Abadi' }];
  assert.equal(tautkan(baris, org, 'n', 'o'), 1);
  assert.deepEqual(baris.map((b) => b.o), ['a', undefined, 'x', undefined]);
});

test('hapus mengosongkan kolom keliru hanya bila ada sumbernya', () => {
  const d = [{ id: 'a', situs: 'https://salah.id', tenant: ['x'], kota: 'Medan' }];
  const p = { baris: [{ id: 'a', hapus: ['situs', 'tenant', 'kota'], sumber: { situs: 'https://s.id/1', tenant: 'https://s.id/2' } }] };
  assert.equal(pasang(d, p).terpasang, 2);
  assert.deepEqual(d[0], { id: 'a', situs: null, tenant: [], kota: 'Medan' });
  assert.equal(pasang(d, p).terpasang, 0);
});

test('buang mengeluarkan baris dan rujukannya, hanya bila bersumber', () => {
  const d = { jumlah: 3, baris: [{ id: 'a', anggota: ['b', 'c'] }, { id: 'b' }, { id: 'c' }] };
  assert.equal(buangBaris(d, { baris: [{ id: 'b', buang: 'salah panen', sumber: { buang: 'https://s.id/x' } }, { id: 'c', buang: 'tanpa sumber' }] }), 2);
  assert.deepEqual(d, { jumlah: 2, baris: [{ id: 'a', anggota: ['c'] }, { id: 'c' }] });
});
