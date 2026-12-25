// Jenis tiap energi dan reaktor mikro: turunan sama dengan sumbernya, sambungan ke model 3D benar, dan data salah DITOLAK.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TIGA_D, barisBiaya, jawab, keluaran, periksaJenis, periksaMikro } from "../scripts/pipa/jenis_energi.mjs";

const baca = (f) => JSON.parse(readFileSync(new URL("../" + f, import.meta.url), "utf8"));
const salin = (o) => structuredClone(o);
const J = baca("data/energi/jenis_energi.json"), M = baca("data/energi/reaktor_mikro.json");

test("public/data sama dengan keluaran pipa", () => {
  for (const [f, isi] of Object.entries(keluaran())) assert.deepEqual(baca("public/data/" + f), JSON.parse(JSON.stringify(isi)), f);
});

test("tiap jenis bermodel 3D surya dan angin tersambung tepat sekali, dan isinya terisi", () => {
  const tiga = baca("public/data/jenis_pembangkit.json").keluarga.filter((f) => ["surya", "angin"].includes(f.id)).flatMap((f) => f.jenis.map((j) => j.id));
  assert.deepEqual(Object.values(TIGA_D).sort(), tiga.sort());
  const alat = new Set(baca("public/data/alat.json").baris.map((a) => a.id));
  for (const f of J.keluarga) for (const j of f.jenis) for (const m of j.model_3d || []) assert.ok(alat.has(m), `${j.id}: ${m}`);
  for (const f of J.keluarga) for (const j of baca(`public/data/jenis_energi/${f.id}.json`).jenis.filter((x) => x.id !== "rotor-mendatar")) // payung rotor mendatar, tanpa model sendiri
    for (const k of ["cocok_untuk", "bagian_utama", "kelebihan", "batas"]) assert.ok(j[k], `${j.id}: ${k} kosong`);
});

test("data jenis yang salah ditolak", () => {
  const rusak = (ubah) => { const d = salin(J); ubah(d.keluarga[0].jenis[0], d); return () => periksaJenis(d); };
  assert.doesNotThrow(() => periksaJenis(J));
  assert.throws(rusak((j) => { j.biaya[0].sumber = []; }), /tanpa sumber/);
  assert.throws(rusak((j) => { j.biaya[0].sumber = ["tidak-ada"]; }), /tanpa sumber/);
  assert.throws(rusak((j) => { delete j.biaya[0].tahun; }), /tahun/);
  assert.throws(rusak((j) => { j.biaya[0].rendah = j.biaya[0].tinggi + 1; }), /terbalik/);
  assert.throws(rusak((j) => { j.faktor_kapasitas = { nilai: null }; }), /tanpa alasan/);
  assert.throws(rusak((_, d) => { d.sumber.tdc.url = "http://x"; }), /sumber tdc/);
  assert.throws(rusak((j) => { j.arti.id = "a \u2014 b"; }), /em dash/);
});

test("data reaktor mikro yang salah ditolak", () => {
  const rusak = (ubah) => { const d = salin(M); ubah(d); return () => periksaMikro(d); };
  assert.doesNotThrow(() => periksaMikro(M));
  assert.throws(rusak((d) => { delete d.definisi.batas_mwe.sumber; }), /tanpa sumber/);
  assert.throws(rusak((d) => { d.definisi.batas_mwe.sumber.url = ""; }), /alamat/);
  assert.throws(rusak((d) => { delete d.izin.lama.alasan; }), /tanpa alasan/);
  assert.throws(rusak((d) => { d.biaya.status = "resmi"; }), /EST/);
});

test("pembanding hanya memuat angka setara, tanpa batang ganda, dan jawabannya bermakna", () => {
  for (const f of J.keluarga) {
    const d = baca(`public/data/jenis_energi/${f.id}.json`), b = d.biaya.baris;
    assert.ok(!b.length || b.length > 1, `${f.id}: satu batang`);
    assert.ok(b.every((r) => !r.sumber.includes("s-irena-2024") && !r.sumber.includes("s-atap-hitung")), `${f.id}: angka tidak setara`);
    assert.equal(new Set(b.map((r) => JSON.stringify([r.a, r.t, r.b, r.tahun, r.sumber]))).size, b.length, `${f.id}: batang ganda`);
    const angkaJawab = d.jawab.id.match(/\([\d.,]+ USD/g) ?? [];
    assert.equal(new Set(angkaJawab).size, angkaJawab.length, `${f.id}: ${d.jawab.id}`);
  }
  assert.deepEqual(baca("public/data/jenis_energi/hidrogen.json").biaya.baris, [], "biaya produksi bukan modal");
});

test("jawaban dengan angka sama atau satu baris tidak menyebut terendah dan tertinggi", () => {
  const r = (t, n) => ({ t, nama: { id: n, en: n } }), f = { jenis: [1, 2] };
  for (const baris of [[r(470, "A"), r(470, "B")], [r(470, "A")]]) assert.doesNotMatch(jawab(f, { satuan: "USD/kWh", baris }).id, /terendah|tertinggi/);
  const biaya = (satuan, t) => [{ nilai: t, rendah: t - 1, tinggi: t + 1, satuan, tahun: 2023, sumber: ["tdc"] }];
  const jenis = (satuan) => ["A", "B"].map((n, i) => ({ id: n, nama: { id: n, en: n }, biaya: biaya(satuan, 5 + i) }));
  assert.equal(barisBiaya(jenis("USD/kW")).baris.length, 2);
  assert.equal(barisBiaya(jenis("USD/kg")).baris.length, 0);
});

test("kunci sumber di dalam teks ditolak", () => {
  const d = salin(J);
  d.keluarga[0].jenis[0].catatan = { id: "angka (tdc 2023)", en: "figure (tdc 2023)" };
  assert.throws(() => periksaJenis(d), /kunci sumber/);
});
