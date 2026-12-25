/* Biaya pasang /investasi memakai katalog teknologi ESDM (hitung_asumsi), dan skenario bea AS memuat sel. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CAPEX_ID, idModel } from "../public/inti/investasi_rumus.js";
import { nilaiEkspor } from "../public/rg3_skenario_hitung.js";

const J = (f) => JSON.parse(readFileSync(new URL("../public/data/" + f, import.meta.url)));
const A = J("hitung_asumsi.json").asumsi, D = J("investasi.json");

test("tiap proyek bermodel memakai biaya pasang katalog ESDM dan IRR ada di dalam rentangnya", () => {
  const baris = D.baris.filter((b) => !b.model.galat);
  assert.ok(baris.length > 100);
  for (const b of baris) {
    const k = CAPEX_ID[idModel(b.tek, b.mw, b.nama)], [rendah, tinggi] = b.model.irr_rentang;
    assert.equal(b.model.capex_usd_kw, A[k].nilai, b.id);
    assert.ok(rendah < b.model.irr && b.model.irr < tinggi, b.id);
  }
});
test("angka IRENA hanya jadi pembanding bernama", () => {
  const s = D.metode.capex.find((c) => c.id === "surya-utilitas");
  assert.equal(s.nilai, A.plts_darat_capex.nilai);
  assert.deepEqual(s.pembanding.map((p) => p.usd), [691, 1133]);
  assert.ok(D.metode.capex.every((c) => c.rendah <= c.nilai && c.nilai <= c.tinggi && c.pembanding.every((p) => p.nama && p.usd > 0)));
});
test("ekspor ke AS = modul + sel pada tahun yang sama; sel tahun lain tidak ikut", () => {
  const m = [{ tahun: 2025, usd_as: 10 }];
  assert.deepEqual(nilaiEkspor({ ekspor_surya_ke_as: m, ekspor_sel_ke_as: [{ tahun: 2025, usd_as: 5 }] }), { tahun: 2025, usd: 15, modul: 10, sel: 5 });
  assert.deepEqual(nilaiEkspor({ ekspor_surya_ke_as: m, ekspor_sel_ke_as: [{ tahun: 2024, usd_as: 5 }] }), { tahun: 2025, usd: 10, modul: 10, sel: null });
});
