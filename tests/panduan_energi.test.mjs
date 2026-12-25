// Panduan interaktif per energi (K-3): bentuk data, rujukan, dan hitungan cek kelayakan lewat mesin /hitung.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { bangun, SUMBER } from "../scripts/pipa/panduan_energi.mjs";
import { buatD, nilaiAwal, jalankan } from "../public/hitung/nalar.js";

const P = new URL("../public/", import.meta.url);
const J = (f) => JSON.parse(readFileSync(new URL("data/" + f, P), "utf8"));
const d = J("panduan_energi.json"), asumsi = J("hitung_asumsi.json"), umum = J("hitung/_umum.json");
const ikonSvg = readFileSync(new URL("img/ikon.svg", P), "utf8");

test("berkas terbit sama dengan pembangun; delapan energi sesuai K-3", () => {
  assert.deepEqual(d, bangun());
  assert.deepEqual(d.energi.map((e) => e.id), ["surya", "angin", "air", "panas-bumi", "bioenergi", "laut", "hibrida", "penyimpanan"]);
});

test("tiap energi punya tujuh bagian, dua bahasa, dan rujukan yang dikenal", () => {
  const idSumber = new Set(SUMBER.map((s) => s.id)), reg = new Set(d.regulasi.map((r) => r.id));
  for (const e of d.energi) {
    assert.ok(ikonSvg.includes(`id="i-${e.ikon}"`), e.ikon);
    assert.ok(existsSync(new URL(e.halaman.slice(1) + ".html", P)), e.halaman);
    const bagian = { syarat: e.cek.syarat, data: e.data, langkah: e.langkah, risiko: e.risiko, pemeliharaan: e.pemeliharaan };
    for (const [nama, butir] of Object.entries(bagian)) assert.ok(butir.length >= 2, `${e.id} ${nama}`);
    assert.ok(e.izin.jenis || e.izin.butir.length, e.id + " izin");
    assert.ok(e.biaya.asumsi.length || e.biaya.butir.length, e.id + " biaya");
    assert.ok(e.cek.rumus.id && e.cek.rumus.en, e.id + " rumus");
    for (const x of [...Object.values(bagian).flat(), ...e.izin.butir, ...e.biaya.butir]) {
      assert.ok(x.t.id && x.t.en, e.id);
      assert.ok(x.s.length, "tanpa rujukan: " + x.t.id);
      for (const [s] of x.s) {
        const [jenis, sisa] = s.split(":");
        if (jenis === "reg") assert.ok(reg.has(sisa), s);
        else if (jenis === "alat") assert.ok(umum.id[`alat.${sisa}.nama`], s);
        else if (jenis !== "laut") assert.ok(idSumber.has(s), s);
      }
      assert.ok(!/[\u2013\u2014\u00b7\u2192]|\bEBT\b/.test(x.t.id + x.t.en), x.t.id);
    }
    for (const { kunci } of e.biaya.asumsi) { const a = asumsi.asumsi[kunci]; assert.ok(a && a.sumber_id && a.tanggal, `${e.id} ${kunci}: sumber dan tahun`); }
    for (const a of e.cek.alat) assert.ok(existsSync(new URL(`hitung/alat/${a}.js`, P)), a);
  }
});

test("sumber: tanpa antaranews, url https atau buku tanpa url, ada tahun", () => {
  for (const s of d.sumber) {
    assert.ok(s.tahun >= 2020, s.id);
    assert.ok(s.url === null || (/^https:\/\//.test(s.url) && !/antaranews/.test(s.url)), s.id);
  }
});

test("cek kelayakan: tiap alat menghasilkan angka dari isian awal, dan asumsi yang dibaca punya sumber", async () => {
  for (const e of d.energi) for (const id of e.cek.alat) {
    const { alat } = await import(new URL(`hitung/alat/${id}.js`, P));
    const data = {};
    for (const n of new Set([...(alat.data || []), "potensi_atlas"])) data[n] = J(n + ".json");
    const dibaca = new Set();
    const { m } = nilaiAwal(alat, buatD(data, asumsi));
    const h = jalankan(alat, m, buatD(data, asumsi, { catat: dibaca }));
    assert.deepEqual(h.tolak, [], id);
    assert.ok(h.utama.length >= 3, id);
    assert.ok(alat.isian.some((i) => i.ringkas), id + ": isian ringkas");
    const idSumber = new Set(asumsi.sumber.map((s) => s.id));
    for (const k of dibaca) assert.ok(idSumber.has(asumsi.asumsi[k].sumber_id), `${id}: asumsi ${k}`);
  }
});

test("pemeriksaan kalkulator surya tercatat dengan rujukan", () => {
  assert.equal(d.periksa_surya.butir.length, 5);
  for (const x of d.periksa_surya.butir) assert.ok(x.s.length && x.t.id && x.t.en);
});

test("halaman tiap energi menaut ke panduannya", () => {
  const tautan = readFileSync(new URL("hitung_tautan.js", P), "utf8");
  for (const e of d.energi) {
    assert.ok(tautan.includes(`"${e.halaman}": "${e.id}"`), e.halaman);
    assert.ok(readFileSync(new URL(e.halaman.slice(1) + ".html", P), "utf8").includes("/hitung_tautan.js"), e.halaman);
  }
});
