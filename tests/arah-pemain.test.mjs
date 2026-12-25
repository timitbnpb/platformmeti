// P6 sampai P9, P15 sampai P17, P20: isian baru arah.json, peta pemain (tidak basi, hipotesis tidak dihitung), dan sota yang cocok dengan berkas asalnya.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bangun, bangunDariBerkas, kunciPihak } from "../scripts/pipa/peta_pemain.mjs";

const baca = (f) => JSON.parse(readFileSync(new URL(`../public/data/${f}.json`, import.meta.url), "utf8"));
const arah = baca("arah");

test("celah: angka kini sama dengan angka utama E-36; tanpa data = null, bukan nol", () => {
  const ak = new Map(baca("angka_kunci").angka.map((x) => [x.id, x.nilai])), c = (id) => arah.celah.find((x) => x.id === id);
  assert.equal(c("bauran-rukn").kini, ak.get("pangsa_listrik_terbarukan"));
  assert.equal(c("kapasitas").kini, ak.get("kapasitas_terbarukan") / 1000);
  for (const [id, k] of [["surya", "surya"], ["angin", "bayu"], ["hidro", "hidro"], ["panas-bumi", "panas_bumi"], ["bioenergi", "bioenergi"]]) assert.equal(c(id).kini, ak.get("kapasitas_" + k) / 1000, id);
  for (const id of ["penyimpanan", "jaringan"]) assert.equal(c(id).kini, null);
  assert.ok(arah.celah.every((x) => x.kini !== 0 && x.target > 0));
});

test("langkah: tiap langkah punya ukuran, prasyarat, dasar, dan tenggat atau alasannya", () => {
  for (const l of arah.langkah) {
    assert.ok(l.ukuran && l.s.length, l.id);
    assert.ok(l.tahun || l.alasan_tenggat?.id, `${l.id}: tanpa tenggat tanpa alasan`);
    if (!l.tahun) assert.ok(l.prasyarat?.id, l.id);
  }
});

test("sel potensi kosong punya penjelasan", () => {
  for (const b of arah.potensi) for (const k of ["potensi", "pasang", "r2034", "kendala"]) if (!b[k]) assert.ok(b.alasan?.[k]?.en, `${b.tek}.${k}`);
});

test("kolaborasi: tiap butir di tahap yang terdaftar, minimal dua pihak, bersumber, berstatus ajuan", () => {
  const k = arah.kolaborasi, fase = k.fase.map(([f]) => f);
  assert.equal(k.status, "ajuan");
  assert.deepEqual(fase, ["2026-2030", "2030-2040", "2040-2060"]);
  for (const b of k.butir) assert.ok(fase.includes(b.fase) && b.pihak.length >= 2 && b.s.every((s) => arah.sumber[s]), b.id);
});

test("peta pemain: berkas sama dengan hasil hitung (tidak basi)", () => assert.deepEqual(baca("peta_pemain"), bangunDariBerkas()));

test("peta pemain: hipotesis, proyek batal, dan regulasi tidak dihitung", () => {
  const p = (id, status) => ({ id, tek: "surya", status, mw: 10 });
  const sisi = (pid) => ({ simpul: [{ k: "org:a", j: "org", nama: "A" }, { k: "org:b", j: "org", nama: "B" }, { k: "regulasi:x", j: "regulasi", nama: "X" }],
    sisi: [{ a: "proyek:" + pid, b: "org:a", p: "pendana", t: "resmi" }, { a: "proyek:" + pid, b: "org:b", p: "pendana", t: "hipotesis" }, { a: "proyek:" + pid, b: "regulasi:x", p: "regulator", t: "resmi" }] });
  const d = bangun({ terpadu: { baris: [p("1", "rencana"), p("2", "dibatalkan")] }, organisasi: { baris: [] }, pemangku: sisi });
  const s = d.baris.find((b) => b.tek === "surya");
  assert.deepEqual([s.proyek, s.peran.pemodal.jumlah, s.peran.pemodal.mw, s.peran.regulator.jumlah, s.peran.pembeli.mw], [1, 1, 10, 0, null]);
});

test("sota: angka cocok dengan berkas asal, bersumber, yang kosong null", () => {
  const d = baca("sota_teknologi"), b = (id) => d.baris.find((x) => x.id === id);
  for (const x of d.baris) for (const y of [x.dunia, x.indonesia].filter(Boolean)) assert.ok(d.sumber[y.s[0]]?.url.startsWith("https://") && y.nilai > 0, x.id);
  const lcoe = baca("biaya_listrik").lcoe, l = (t, iso, th) => Math.round(lcoe.find((r) => r.teknologi === t && r.iso3 === iso && r.tahun === th).sen_usd_kwh * 100) / 100;
  assert.equal(b("surya-lcoe").dunia.nilai, l("surya", "WLD", 2025));
  assert.equal(b("angin-lcoe").indonesia.nilai, l("bayu-darat", "IDN", 2020));
  const pb = baca("figur_laporan_lembaga_irena").figur["lp-irn-panasbumi-negara"].hasil.baris.find((r) => r.label.id === "Indonesia");
  assert.deepEqual([b("pb-capex").indonesia.nilai, b("pb-lcoe").indonesia.nilai, b("pb-fk").indonesia.nilai], [pb.x, pb.y * 100, pb.r]);
});

test("teks baru: id dan en setara", () => {
  for (const n of ["peta_pemain", "sota", "arah"]) { const k = baca("teks_" + n); assert.deepEqual(Object.keys(k.id), Object.keys(k.en), n); }
});

test("celah kapasitas: sasaran terbarukan tanpa nuklir = jumlah sasaran per teknologi; laju historis dari sumber 2015 yang ditautkan", () => {
  const c = (id) => arah.celah.find((x) => x.id === id), tek = ["surya", "angin", "hidro", "panas-bumi", "bioenergi"];
  assert.equal(c("kapasitas").target, +tek.reduce((n, id) => n + c(id).target, 0).toFixed(2));
  assert.equal(arah.penggeser.sasaran_gw, c("kapasitas").target);
  assert.equal(arah.penggeser.butuh, +((c("kapasitas").target - c("kapasitas").kini) / 9).toFixed(2));
  const ap = new Map(baca("analisis_proyeksi").total);
  assert.equal(arah.penggeser.historis, +((ap.get(2024) - ap.get(2015)) / 9000).toFixed(2));
  for (const id of ["kapasitas", ...tek]) assert.ok(c(id).s.includes("stat20"), id);
  for (const id of ["bauran-rukn", "bauran-ruptl"]) assert.match(c(id).butuh.id, /nuklir/);
});

test("peta pemain: dua ejaan satu perusahaan dihitung sekali", () => {
  for (const b of baca("peta_pemain").baris) for (const [r, p] of Object.entries(b.peran)) {
    const k = p.pihak.map((x) => kunciPihak(x.nama));
    assert.equal(new Set(k).size, k.length, `${b.tek}.${r}`);
  }
  assert.equal(kunciPihak("PT Pertamina Geothermal Energy Tbk"), kunciPihak("Pertamina Geothermal Energy"));
  assert.equal(kunciPihak("PT PLN (Persero)"), kunciPihak("PLN"));
});
