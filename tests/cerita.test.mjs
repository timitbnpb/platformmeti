// Gerbang /cerita: angka beku sama dengan hitung ulang dari sumber, tiap kalimat terisi, masukan salah ditolak.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { bangun } from "../scripts/pipa/cerita_bangun.mjs";
import { hitungCerita, CERITA, SUMBER, perTahun, poolSiaran, saringAnggota, kursiProv } from "../public/cerita_hitung.js";

const baca = (f) => readFileSync(new URL("../public/" + f, import.meta.url), "utf8");
const J = (f) => JSON.parse(baca("data/" + f));
const d = J("cerita.json"), T = J("teks_cerita.json");
const panel = (slug, id) => d.cerita.find((c) => c.slug === slug).panel.find((p) => p.id === id);
const sumber = () => Object.fromEntries(Object.entries(SUMBER).map(([k, f]) => [k, J(f)]));

test("cerita.json sama dengan hitung ulang dari sumber (tidak basi)", () => assert.deepEqual(d, bangun(d.dibangun_pada)));

test("angka kunci dihitung sendiri dari berkas sumber", () => {
  const w = J("wilayah.json").baris, jumlah = (a) => a.reduce((t, v) => t + (v || 0), 0);
  const pot = jumlah(w.map((p) => p.potensi_panas_bumi?.nilai)), pasang = jumlah(w.map((p) => p.per_teknologi_mw?.["panas-bumi"]));
  assert.equal(panel("potensi", "terpakai").p.persen[0], Math.round((pasang / pot) * 10000) / 100);
  assert.equal(panel("potensi", "potensi").p.v[0], Math.max(...w.map((p) => p.potensi_panas_bumi.nilai)));
  const modul = J("rantai_pasok.json").teknologi.find((x) => x.id === "surya").komponen.find((k) => k.id === "modul").pemasok;
  assert.equal(panel("surya", "pabrik").p.gwp[0], Math.round(jumlah(modul.map((p) => p.mwp)) / 10) / 100);
  assert.equal(panel("surya", "pabrik").p.n[0], modul.length);
  const t = J("target_realisasi.json").target;
  assert.equal(panel("target", "primer").p.v[0], t.find((x) => x.id === "ken-2025-lama").seri.at(-1).v);
  assert.equal(panel("jetp", "dana").p.v[0], t.find((x) => x.id === "jetp-dana").seri.at(-1).v);
  assert.equal(panel("jetp", "porto").p.n[0], J("jetp_cipp.json").baris.length);
  assert.equal(panel("seabad", "regulasi").p.n[0], J("sejarah.json").peristiwa.filter((e) => e.kat === "regulasi").length);
});

test("enam cerita; tiap panel berkalimat angka, bergrafik, bersumber bertanggal", () => {
  assert.deepEqual(d.cerita.map((c) => c.slug), ["seabad", "target", "potensi", "jetp", "surya", "emisi"]);
  for (const c of d.cerita) {
    for (const k of ["judul", "hook", "cara"]) assert.ok(T.id[`${c.slug}.${k}`], `${c.slug}.${k}`);
    assert.ok(existsSync(new URL(`../public${c.rumah.split("?")[0]}.html`, import.meta.url)), c.rumah);
    assert.ok(baca("img/ikon.svg").includes(`id="i-${c.ikon}"`), c.ikon);
    for (const p of c.panel) {
      const k = `${c.slug}.${p.id}`;
      assert.ok(T.id[k + ".g"], k + ".g");
      assert.ok(p.grafik.baris.length, k);
      assert.ok(p.sumber.length && p.sumber.every((s) => s.sumber && /^\d{4}-\d{2}/.test(s.tanggal)), k + " sumber");
      for (const bhs of ["id", "en"]) for (const [, n] of T[bhs][k].matchAll(/\{(\w+)\}/g)) assert.ok(n in p.p, `${bhs} ${k}: {${n}}`);
      for (const b of p.grafik.baris) for (const x of [b.l?.k, b.teks?.k].filter(Boolean)) assert.ok(T.id[x], x);
    }
  }
});

test("teks id dan en berkunci sama, tanpa em dash dan titik tengah", () => {
  assert.deepEqual(Object.keys(T.id), Object.keys(T.en));
  for (const f of ["cerita.js", "cerita.css", "cerita.html", "cerita_hitung.js", "data/teks_cerita.json"]) assert.ok(!/[\u2013\u2014\u00b7]/.test(baca(f)), f);
  const js = baca("cerita.js") + baca("cerita.html");
  for (const [, k] of js.matchAll(/(?:tt\(|data-k=)"([a-z][\w.]+)"/g)) assert.ok(T.id[k], k);
});

test("masukan salah ditolak, data hilang tidak menjadi panel karangan", () => {
  assert.throws(() => hitungCerita({}, "2026-12-25"), /sejarah/);
  assert.throws(() => hitungCerita({ ...sumber(), wilayah: { baris: "x" } }, "2026-12-25"), /wilayah/);
  assert.throws(() => hitungCerita({ ...sumber(), rantai: { teknologi: [{ id: "bayu" }], sumber: [] } }, "2026-12-25"), /surya/);
  assert.throws(() => hitungCerita(sumber(), "kemarin"), /dibekukan/);
  const s = sumber();
  for (const p of s.wilayah.baris) p.potensi_panas_bumi = { nilai: null };
  const potensi = hitungCerita(s, "2026-12-25").cerita.find((c) => c.slug === "potensi").panel;
  assert.deepEqual(potensi.map((p) => p.id), ["terpasang"]);
  assert.equal(CERITA.length, 6);
});

test("siaran pers: tiap kolom tahun berisi di daftar, gabungan segmen = tinggi kolom", () => {
  const { baris } = JSON.parse(readFileSync(new URL("../public/data/siaran_pers.json", import.meta.url)));
  for (const { tahun, n } of perTahun(baris)) {
    const isi = ["siaran_pers", "liputan_kegiatan"].map((j) => poolSiaran(baris, j, String(tahun)).filter((r) => r.tanggal.startsWith(String(tahun))));
    assert.equal(new Set(isi.flat()).size, n, String(tahun));
    if (n) assert.ok(isi.every((l) => l.length || !baris.some((r) => r.jenis === "liputan_media" && r.tanggal.startsWith(String(tahun)))), String(tahun));
  }
  assert.ok(poolSiaran(baris, "siaran_pers", "").every((r) => r.jenis === "siaran_pers"), "tanpa tahun, media tidak ikut");
  assert.deepEqual(poolSiaran(null, "siaran_pers", "2026"), []);
});

test("DPR: saringan fraksi dan provinsi bersama, hasil kosong mungkin", () => {
  const { anggota, fraksi } = JSON.parse(readFileSync(new URL("../public/data/dpr_energi.json", import.meta.url)));
  for (const [p, n] of kursiProv(anggota)) {
    assert.equal(saringAnggota(anggota, "semua", p).length, n);
    assert.equal(fraksi.reduce((a, f) => a + saringAnggota(anggota, f.id, p).length, 0), n);
  }
  assert.ok([...kursiProv(anggota).keys()].some((p) => fraksi.some((f) => !saringAnggota(anggota, f.id, p).length)));
  assert.deepEqual(saringAnggota(anggota, "tidak-ada", ""), []);
});
