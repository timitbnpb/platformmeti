// Rumus uang proyek (docs/perencanaan/uang-proyek/ALGORITMA.md): kurs tahun sumber, lingkup, satuan, ambang contoh, dan proyek serupa.
import test from "node:test";
import assert from "node:assert/strict";
import { biayaPerMw, keUsd, keSen, kuantil, ringkasBiaya, proyekSerupa } from "../public/inti/uang_rumus.js";

const KURS = { 2015: 13389, 2025: 16500 };

test("rupiah memakai kurs tahun nilainya; tahun tidak diketahui tidak dihitung", () => {
  assert.equal(keUsd(13389e6, "IDR", 2015, KURS), 1e6);
  assert.notEqual(keUsd(13389e6, "IDR", 2025, KURS), 1e6);
  assert.equal(keUsd(13389e6, "IDR", null, KURS), null);
  assert.equal(keUsd(5e6, "USD", null, KURS), 5e6);
  assert.equal(biayaPerMw({ nilai: 1e12, satuan: "IDR", tahun: null, mw: 50, satuan_mw: "MW", lingkup: "seluruh" }, KURS).keadaan, "tahun-tidak-jelas");
  assert.equal(keSen(1650, "Rp/kWh", 2025, KURS), 10);
});

test("lingkup tidak jelas dan ton per hari tidak dibagi", () => {
  const karaha = { nilai: 2e8, satuan: "USD", mw: 18.16, satuan_mw: "MW", lingkup: "tidak-jelas" };
  assert.deepEqual(biayaPerMw(karaha, KURS), { usd: 2e8, usd_per_mw: null, keadaan: "lingkup-tidak-jelas" });
  assert.equal(biayaPerMw({ ...karaha, mw: 30, lingkup: "unit" }, KURS, 6.042e6).keadaan, "terhitung");
  assert.equal(biayaPerMw({ nilai: 1e8, satuan: "USD", mw: 1500, satuan_mw: "ton/hari", lingkup: "seluruh" }, KURS).keadaan, "satuan-bukan-mw");
  assert.equal(biayaPerMw({ nilai: 1e8, satuan: "USD", mw: 0, satuan_mw: "MW", lingkup: "seluruh" }, KURS).usd_per_mw, null);
});

test("biaya yang memuat baterai tidak dibagi MW surya", () => {
  assert.equal(biayaPerMw({ nilai: 2e9, satuan: "USD", mw: 2200, satuan_mw: "MWp", lingkup: "seluruh", campur: "baterai" }, KURS).keadaan, "termasuk-baterai");
});

test("angka di luar tiga kali acuan ditandai, bukan dibuang", () => {
  const d = { nilai: 4e8, satuan: "USD", mw: 20, satuan_mw: "MW", lingkup: "seluruh" };
  const r = biayaPerMw(d, KURS, 6e6);
  assert.equal(r.keadaan, "perlu-periksa");
  assert.equal(r.usd_per_mw, 2e7);
});

test("nilai tengah baru ada mulai 5 contoh; MWp dan MW terpisah; baris bertanda tidak ikut", () => {
  const b = (v, satuan_mw = "MW", keadaan = "terhitung") => ({ tek: "surya", usd_per_mw: v, satuan_mw, keadaan });
  const empat = [1, 2, 3, 4].map((v) => b(v));
  assert.deepEqual(ringkasBiaya([...empat, b(5, "MWp"), b(900, "MW", "perlu-periksa")]).map((x) => [x.satuan, x.jumlah, x.tengah]), [["MW", 4, null], ["MWp", 1, null]]);
  const r = ringkasBiaya([...empat, b(10, "MWac")])[0];
  assert.deepEqual([r.jumlah, r.bawah, r.tengah, r.atas], [5, 2, 3, 4]);
  assert.equal(kuantil([], 0.5), null);
});

test("proyek serupa: teknologi dan ukuran sebanding, yang terdekat lebih dulu", () => {
  const p = { id: "a", tek: "surya", mw: 50, prov_kode: "32", tahun: 2024 };
  const x = (id, mw, prov_kode, tahun, tek = "surya") => ({ id, tek, mw, prov_kode, tahun });
  const r = proyekSerupa(p, [p, x("jauh", 50, "73", 2024), x("pulau", 60, "35", 2015), x("sama", 40, "32", 2010), x("besar", 101, "32", 2024), x("lain", 50, "32", 2024, "bayu"), x("jauh2", 50, "73", 2020)]);
  assert.deepEqual(r.map((q) => q.id), ["sama", "pulau", "jauh", "jauh2"]);
  assert.deepEqual(proyekSerupa({ ...p, mw: null }, [p]), []);
});
