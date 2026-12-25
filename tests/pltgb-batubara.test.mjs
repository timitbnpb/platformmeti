// PLTGB (pembangkit listrik tenaga gasifikasi batu bara, Permen ESDM 12/2018) dihitung sebagai batu bara, bukan bioenergi (keputusan pemilik 25 Des 2026).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const baca = (p) => readFileSync(new URL("../public/" + p, import.meta.url), "utf8"), data = (f) => JSON.parse(baca(`data/${f}.json`)).baris ?? JSON.parse(baca(`data/${f}.json`));

test("kapasitas batu bara = PLTU/MT + PLTGB dan bioenergi = PLT Bio saja, per sistem dan nasional", () => {
  const st = data("statistik_pln"), jumlah = (rows, ...k) => rows.reduce((a, r) => a + k.reduce((s, x) => s + (r.kapasitas_terpasang_mw[x] || 0), 0), 0);
  assert.ok(jumlah(st, "PLTGB") > 0);
  for (const s of data("sistem_pln")) {
    const rows = st.filter((r) => s.provinsi.some((p) => p.kode === r.kode));
    assert.ok(Math.abs(s.kapasitas_mw.batubara - jumlah(rows, "PLTU/MT", "PLTGB")) <= 1, s.id);
    assert.ok(Math.abs(s.kapasitas_mw.bioenergi - jumlah(rows, "PLT Bio")) <= 1, s.id);
  }
  assert.equal(JSON.parse(baca("data/kinerja_pembangkit.json")).nasional.find((n) => n.id === "pltu").kapasitas_esdm_mw, jumlah(st, "PLTU/MT", "PLTGB"));
});
test("profil wilayah dan dokumen data menandai PLTGB fosil", () => {
  assert.match(baca("wilayah_profil.js"), /pltgb: \["fosil"/);
  assert.match(baca("wilayah_profil.js"), /FOSIL = \[[^\]]*"pltgb"/);
  assert.match(baca("dokumen_data.js"), /pltgb: F\(/);
});
