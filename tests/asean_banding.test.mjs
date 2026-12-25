import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pilihan, sel } from "../public/asean_banding_hitung.js";

const baca = (f) => JSON.parse(readFileSync(new URL("../public/data/" + f, import.meta.url)));
const data = Object.fromEntries(Object.entries({ negara: "negara_pembanding", lelang: "lelang_dunia", pabrik: "pabrik_dunia", dagang: "kebijakan_dagang" }).map(([k, f]) => [k, baca(`global/${f}.json`)]));
const ada = data.negara.baris.map((b) => b.iso2);

test("pilihan dari URL: 2 sampai 4, Indonesia selalu ikut, masukan salah dibuang", () => {
  assert.deepEqual(pilihan("vn,th", ada), ["ID", "VN", "TH"]);
  assert.deepEqual(pilihan("VN,TH,MY,CN,IN", ada), ["ID", "VN", "TH", "MY"]);
  assert.deepEqual(pilihan("ID,ID,XX,<b>", ada), ["ID", "VN", "MY"]);
  assert.deepEqual(pilihan(null, ada), ["ID", "VN", "MY"]);
  assert.deepEqual(pilihan("CN,CN", ada), ["ID", "CN"]);
});

test("sel: angka bertahun dan bersumber; kosong tetap kosong", () => {
  for (const iso of ada) {
    const s = sel(data, iso);
    for (const k of ["ebt", "pangsaKap", "bauranEbt"]) assert.ok(s[k].th && s[k].sumber.url && s[k].sumber.tanggal, `${iso} ${k}`);
  }
  const id = sel(data, "ID");
  assert.equal(id.ebt.v, data.negara.baris[0].kapasitas_mw.total_ebt["2025"]);
  assert.equal(id.ebt.th, 2025);
  assert.ok(id.pangsaKap.est);
  assert.deepEqual(id.target, []);
  assert.ok(id.dagang.length >= 3 && id.dagang.every((x) => x.status === "final" && x.sumber.url));
  assert.equal(sel(data, "PH").investasi, null);
  assert.equal(sel(data, "XX"), null);
});

test("kamus teks_asean_banding: kunci id sama dengan en, semua jenis dan status berlabel", () => {
  const k = baca("teks_asean_banding.json");
  assert.deepEqual(Object.keys(k.id), Object.keys(k.en));
  for (const x of data.dagang.baris) assert.ok(k.id["jenis." + x.jenis], x.jenis);
  for (const x of data.pabrik.baris) assert.ok(k.id["pabrik." + x.status], x.status);
});

/* ---------- grafik paket asean-rantai ---------- */
import { deret, ruedBanding, bauranAsean, imporTren, perTahun, perKepakaran, puncakTahun } from "../public/asean_banding_hitung.js";

test("deret: tahun kosong null bukan nol; negara tak dikenal diabaikan", () => {
  const d = deret(data, ["ID", "XX", "SA"], "bayu_darat");
  assert.deepEqual(d.seri.map((s) => s.iso), ["ID", "SA"]);
  assert.equal(d.seri[1].v[d.tahun.indexOf(2010)], null);
  assert.equal(d.seri[0].v.at(-1), data.negara.baris[0].kapasitas_mw.bayu_darat["2025"]);
  assert.deepEqual(deret(data, ["XX"], "total_ebt"), { tahun: [], seri: [] });
  assert.deepEqual(deret(data, ["ID"], "tak_ada").seri[0].v, []);
});

test("ruedBanding: hanya yang berangka dua-duanya; sama dengan rued_capaian.json", () => {
  const r = ruedBanding(baca("target_realisasi.json").rued), asli = baca("rued_capaian.json").baris;
  assert.equal(r.rows.length, asli.filter((x) => x.target_2025_persen != null && x.realisasi_persen != null).length);
  assert.deepEqual([r.rows.length, r.total, r.tanpaTarget, r.capai], [26, 29, 3, 10]);
  assert.equal(r.tanpaReal, 0);
  assert.equal(new Set(r.rows.map((x) => x.kode)).size, r.rows.length);
  for (const urut of [[null, 14], [14, null]]) assert.equal(ruedBanding(urut.map((target) => ({ kode: "65", target, realisasi: 1.6 }))).rows[0].target, 14);
  assert.equal(ruedBanding([{ target: null, realisasi: 5 }, { target: "10", realisasi: 5 }]).rows.length, 0);
});

test("bauranAsean: 10 negara urut batu bara, sumber kosong tidak diisi nol", () => {
  const r = bauranAsean(baca("asean_energi.json").baris);
  assert.equal(r.length, 10);
  assert.equal(r[0].iso3, "IDN");
  assert.ok(!r.find((x) => x.iso3 === "VNM").bagian.some((b) => b.k === "ebt_lain_termasuk_panas_bumi"));
  for (const x of r) assert.ok(Math.abs(x.bagian.reduce((a, b) => a + b.v, 0) - 100) < 0.2, x.iso3);
  assert.deepEqual(bauranAsean([{ iso3: "X" }]), []);
});

test("intensitas karbon: 10 dari 10, Indonesia 680 di urutan kedua tertinggi", () => {
  const r = baca("asean_energi.json").baris.map((n) => [n.iso3, n.intensitas_karbon_gco2_kwh.nilai]).sort((a, b) => b[1] - a[1]);
  assert.equal(r.length, 10);
  assert.equal(r.findIndex((x) => x[0] === "IDN"), 1);
  assert.equal(Math.round(r[1][1]), 680);
});

test("imporTren: 4 seri x 11 tahun; mitra tak ada = null", () => {
  const th = baca("dagang_komponen.json").tahunan;
  for (const k of ["surya", "baterai", "angin", "inverter"]) assert.equal(imporTren(th, k).filter((x) => x.pangsa != null).length, 11, k);
  assert.equal(imporTren(th, "surya", -1)[0].pangsa, null);
  assert.deepEqual(imporTren(th, "tak-ada"), []);
});

test("pustaka: kolom tahun + sebelum 2000 = seluruh yang bertanggal; kepakaran sesuai data", () => {
  const b = baca("pustaka.json").baris, t2 = perTahun(b);
  assert.equal(t2.sebelum + t2.kolom.reduce((a, x) => a + x.n, 0), b.filter((d) => /^\d{4}/.test(String(d.tanggal ?? ""))).length);
  assert.ok(b.length >= 520);
  assert.equal(t2.kolom[0].th, 2000);
  assert.equal(perKepakaran(b)[0].n, b.filter((d) => d.kepakaran.includes(perKepakaran(b)[0].k)).length);
  assert.deepEqual(perTahun([{ tanggal: "" }, {}]), { kolom: [], sebelum: 0, bertanggal: 0, total: 2 });
});

test("puncakTahun: tahun seri disebut semua; kosong tidak punya puncak", () => {
  assert.deepEqual(puncakTahun(perTahun(baca("pustaka.json").baris).kolom), { n: 47, th: [2025] });
  assert.deepEqual(puncakTahun([]), { n: 0, th: [] });
  assert.deepEqual(puncakTahun([{ th: 2000, n: 0 }]), { n: 0, th: [] });
});
