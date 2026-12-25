// Ruang analisis: katalog lengkap tiga bahasa, tiap entri punya fungsi hitung murni yang jalan dengan data asli.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { rumah } from "../public/inti/peta_situs.js";

const R = new URL("../public/", import.meta.url);
const baca = (f) => JSON.parse(fs.readFileSync(new URL("data/" + f, R)));
const K = baca("ruang_analisis.json").baris;
const GRUP = ["teknologi", "wilayah", "proyek", "kebijakan", "pelaku", "data", "kabar", "meti"];
const BENTUK = ["batang", "kolom", "tumpuk", "garis", "sebar", "panas", "dumbbell", "tabel", "peta"];
const modul = Object.fromEntries(await Promise.all(GRUP.map(async (g) => [g, (await import(new URL(`analisis/${g}.js`, R))).hitung])));
const data = (a) => Object.fromEntries(a.sumber.map((f) => [f, baca(f)]));
/* angka satu baris menurut bentuknya */
const angkaBaris = (a, h, r) => ({ sebar: [r.x, r.y], dumbbell: [r.a, r.b], tabel: h.kolom && [r[h.kolom[0].k]], tumpuk: h.seri?.map((s) => r[s.k] ?? 0), garis: h.seri?.map((s) => r[s.k]) })[a.bentuk] ?? [r.v];
const tanpaNaN = (x, jalur) => {
  if (typeof x === "number") assert.ok(Number.isFinite(x), jalur);
  else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) tanpaNaN(v, `${jalur}.${k}`);
  else assert.notEqual(x, undefined, jalur);
};

test("katalog: id unik, enam per grup, lengkap tiga bahasa, sumber dan tautan nyata", () => {
  assert.equal(new Set(K.map((a) => a.id)).size, K.length);
  for (const g of GRUP) assert.ok(K.filter((a) => a.grup === g).length >= 6, g);
  for (const a of K) {
    assert.match(a.id, /^[a-z0-9-]+$/);
    assert.ok(GRUP.includes(a.grup) && BENTUK.includes(a.bentuk), a.id);
    assert.ok(["resmi", "turunan", "hipotesis"].includes(a.bukti), a.id);
    for (const k of ["judul", "tanya", "satuan", "inti", "satuanNilai"]) if (a[k] || k !== "satuanNilai") for (const l of ["id", "en", "zh"]) assert.ok(a[k]?.[l], `${a.id}.${k}.${l}`);
    assert.ok(a.metode.id && a.metode.en, a.id);
    assert.doesNotMatch(JSON.stringify(a), /[\u2014\u2013\u00b7]|\bEBET\b|\p{Extended_Pictographic}/u, a.id);
    assert.ok(a.sumber.length, a.id);
    for (const f of a.sumber) assert.ok(fs.existsSync(new URL("data/" + f, R)), `${a.id}: ${f}`);
    assert.ok(a.tautan.length, a.id);
    for (const j of a.tautan) assert.equal(rumah(j)?.jalur, j, `${a.id}: ${j}`);
  }
});

test("tiap entri punya fungsi, dan tiap fungsi punya entri", () => {
  for (const a of K) assert.equal(typeof modul[a.grup][a.id], "function", a.id);
  for (const g of GRUP) for (const id of Object.keys(modul[g])) assert.ok(K.some((a) => a.id === id && a.grup === g), `${g}.${id}`);
});

for (const a of K) test(`data asli: ${a.id}`, () => {
  const d = data(a);
  /* bawaan, lalu setiap nilai pilihan tetap */
  const uji = [{}, ...(a.pilihan ?? []).flatMap((p) => (Array.isArray(p.opsi) ? p.opsi.map(([v]) => ({ [p.k]: v })) : [{ [p.k]: "32" }]))];
  for (const [i, param] of uji.entries()) {
    const h = modul[a.grup][a.id](d, param);
    tanpaNaN(h, a.id);
    assert.ok(Number.isFinite(h.ringkas.nilai), a.id);
    const sah = h.baris.filter((r) => angkaBaris(a, h, r).every(Number.isFinite));
    assert.equal(sah.length, h.baris.length, `${a.id}: baris tanpa angka`);
    if (!i) assert.ok(sah.length >= 3, `${a.id}: ${sah.length} baris`);
    if (a.bentuk === "sebar") assert.ok(h.sumbu?.x && h.sumbu?.y, a.id);
    if (a.bentuk === "dumbbell") assert.ok(h.kepA && h.kepB, a.id);
    for (const r of h.baris) assert.ok(r.label, a.id);
  }
});

/* ---------- nilai, dengan data kecil buatan ---------- */
const B = (judul, bahasa = "id") => ({ judul, bahasa, wilayah: [] });
const P = (tek, mw, lain = {}) => ({ tek, mw, status: "rencana", ...lain });
const nil = (h, label, k = "v") => h.baris.find((r) => (r.label?.id ?? r.label) === label)?.[k];

test("target batas maksimum tidak dihitung sebagai capaian", () => {
  const t = (id, capaianPersen, arah) => ({ nama: { id, en: id }, capaianPersen, arah });
  const h = modul.kebijakan["target-capaian"]({ "target_realisasi.json": { target: [t("emisi", 149, "turun"), t("b50", 100), t("plts", 2)] } });
  assert.deepEqual(h.baris.map((r) => r.v), [100, 2]);
  assert.equal(h.ringkas.nilai, 51);
});

test("Biosolar dan solar subsidi bukan surya, hidrogen bukan hidro", () => {
  const judul = [B("Konsumsi Biosolar subsidi naik"), B("Harga Solar industri turun"), B("Antre solar di SPBU"), B("PLTS terapung diresmikan"), B("Biosolar supply", "en"), B("Solar surge in Asia", "en"), B("Peta jalan hidrogen"), B("Ada angin segar dari AS"), B("PLTA baru")];
  const h = modul.kabar["perhatian-teknologi"]({ "berita.json": { baris: judul }, "proyek_terpadu.json": { baris: [P("surya", 900)] } });
  assert.equal(nil(h, "Surya", "x"), 2);
  assert.equal(nil(h, "Hidro", "x"), 1);
  assert.equal(nil(h, "Bayu", "x"), 0);
});

test("tersepi = paling sedikit disebut, bukan MW per sebutan tertinggi", () => {
  /* surya: MW per sebutan jauh lebih besar, tetapi hidro lebih jarang disebut; nuklir di bawah 500 MW */
  const pr = [P("surya", 30000), P("hidro", 2000), P("nuklir", 250)];
  const kabar = modul.kabar["perhatian-teknologi"]({ "berita.json": { baris: [B("PLTS a"), B("PLTS b"), B("PLTA c")] }, "proyek_terpadu.json": { baris: pr } });
  assert.deepEqual([kabar.ringkas.nama.id, kabar.ringkas.nilai], ["Hidro", 2]);
  const meti = modul.meti["perhatian-meti"]({ "siaran_pers.json": { baris: [{ topik: ["surya", "surya", "hidro"] }] }, "proyek_terpadu.json": { baris: pr } });
  assert.deepEqual([meti.ringkas.nama.id, meti.ringkas.nilai], ["Hidro", 2]);
});

test("dana multinegara dipisah dari angka Indonesia", () => {
  const d = (nama, pemberi, nilai_usd) => ({ nama, pemberi, nilai_usd, tahun: 2020, porsi_energi_persen: 50 });
  const h = modul.pelaku["dana-tahunan"]({ "pendanaan_internasional.json": { baris: [d("ASEAN Green Facility", "Green Climate Fund", 8e6), d("Climate Investor One", "Green Climate Fund", 4e6), d("Indonesia Geothermal", "Green Climate Fund", 2e6), d("Sumatra Grid", "ADB", 6e6)] } });
  assert.deepEqual([h.baris[0].indonesia, h.baris[0].multi, h.ringkas.nilai], [4, 6, 4]);
  const n = modul.pelaku["pendana-negara"]({ "pendanaan.json": { negara: [{ negara: "A", rincian: [{ kejadian: "Climate Investment Funds CIF-ACT", usd: 9e6 }, { kejadian: "Hydro", usd: 1e6 }] }] } });
  assert.equal(n.baris[0].v, 1);
});

test("potensi: mikrohidro dan kelompok PLTA digabung, kosong bukan 0", () => {
  const h = (mw, lain = {}) => ({ mw, ...lain });
  const prov = (kode, potensi, terpasang = {}) => ({ kode, nama: kode, potensi, terpasang });
  const baris = [
    prov("13", { surya: h(1000), hidro: h(null, { kelompok_mw: 600, kelompok: ["13", "14"] }), mikrohidro: h(100) }, { hidro: h(80) }),
    prov("14", { surya: h(1000), hidro: h(null, { kelompok_mw: 600, kelompok: ["13", "14"] }), mikrohidro: h(100) }),
    prov("95", { surya: h(null), hidro: h(null) }),
  ];
  const d = { "peluang.json": { baris }, "proyek_terpadu.json": { baris: [] } };
  const nas = modul.teknologi["potensi-terpakai"](d);
  assert.equal(nil(nas, "Hidro", "pot"), 0.8);
  assert.equal(nil(nas, "Hidro"), 10);
  assert.equal(nil(modul.teknologi["potensi-terpakai"](d, { provinsi: "13" }), "Hidro"), undefined);
  assert.deepEqual(modul.wilayah["kaya-miskin-proyek"](d).baris.map((r) => [r.label, r.x]), [["13", 1.1], ["14", 1.1]]);
});

test("umur data dihitung terhadap hari ini", () => {
  const h = modul.data.kesegaran({ "kesegaran.json": { dibangun_pada: "2026-11-08", dataset: [{ kunci: "a", umur: 0, dibangun: "2026-11-01" }] } }, { kini: "2026-11-11" });
  assert.equal(h.ringkas.nilai, 10);
});

test("kelengkapan diurut dari yang paling bolong", () => {
  const h = modul.data["kelengkapan-provinsi"]({ "indeks.json": { provinsi: [{ kode: "1", nama: "a", kelengkapan: 0.9 }, { kode: "2", nama: "b", kelengkapan: 0.5 }] } });
  assert.deepEqual(h.baris.map((r) => r.label), ["b", "a"]);
});

test("ESDM angka utama, IRENA pembanding", () => {
  const h = modul.teknologi["esdm-irena"](data(K.find((a) => a.id === "esdm-irena")));
  const k = baca("angka_kunci.json").angka.find((x) => x.id === "kapasitas_terbarukan");
  assert.equal(h.ringkas.nilai, k.nilai / 1000);
  assert.match(h.kepA.id, /^ESDM /);
});
