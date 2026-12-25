import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { tertautOrg, medanP19, persenLengkap } from "../public/o_rapor.js";

const d = (n) => JSON.parse(readFileSync(new URL(`../public/data/${n}.json`, import.meta.url), "utf8"));

test("organisasi kosong: semua medan P19 belum ada, 0%", () => {
  const b = medanP19({ id: "x", nama: "PT X" }, tertautOrg({ id: "x", nama: "PT X" }, {}));
  assert.equal(persenLengkap(b), 0);
  assert.equal(b.length, 19);
});

test("TKDN milik organisasi lain tidak ikut; id mengalahkan nama", () => {
  const tkdn = { baris: [{ pabrikan_org_id: "lain", pabrikan: "PT X", tkdn_persen: 50 }, { pabrikan_org_id: null, pabrikan: "PT. X", tkdn_persen: 40 }, { pabrikan: "PT XY", tkdn_persen: 90 }] };
  const x = tertautOrg({ id: "x", nama: "PT X" }, { tkdn });
  assert.equal(x.sert.length, 1);
  assert.equal(x.tkdnMaks, 40);
});

test("data repo: rapor menghitung sertifikat TKDN dari berkas terbitan", () => {
  const tkdn = d("tkdn_produk"), org = d("organisasi").baris;
  const id = tkdn.baris.find((b) => b.pabrikan_org_id).pabrikan_org_id;
  const o = org.find((x) => x.id === id);
  const b = medanP19(o, tertautOrg(o, { tkdn, penyedia: d("penyedia_teknologi"), terpadu: d("proyek_terpadu") }));
  assert.ok(b.find((m) => m.k === "tkdn").ada);
});

test("tiap medan rapor punya teks id, en, zh", () => {
  const k = medanP19({ id: "x", nama: "x" }, tertautOrg({ id: "x", nama: "x" }, {})).map((m) => "p19.m." + m.k);
  for (const l of ["id", "en", "zh"]) { const j = JSON.parse(readFileSync(new URL(`../public/i18n/${l}.json`, import.meta.url), "utf8")); assert.deepEqual(k.filter((x) => !j[x]), []); }
});
