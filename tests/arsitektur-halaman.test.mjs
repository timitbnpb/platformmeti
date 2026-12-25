// Tabel halaman di ARSITEKTUR-INFORMASI.md harus sama dengan public/inti/peta_situs.js.
// Bangun ulang: TULIS=1 node --test tests/arsitektur-halaman.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { SEMUA, kodeHal } from "../public/inti/peta_situs.js";

const DOK = new URL("../docs/perencanaan/ARSITEKTUR-INFORMASI.md", import.meta.url), id = JSON.parse(readFileSync(new URL("../public/i18n/id.json", import.meta.url), "utf8"));
const AWAL = "<!-- tabel-halaman:awal -->", AKHIR = "<!-- tabel-halaman:akhir -->";
const tabel = () => ["| Kelompok | Subkelompok | Jalur | Halaman | Di menu | Tanpa login |", "| --- | --- | --- | --- | --- | --- |",
  ...SEMUA.map((x) => `| ${id["ps.g." + x.grup]} | ${id["ps.s." + x.sub]} | \`${x.jalur}\` | ${id["ps.h." + kodeHal(x.jalur)]} | ${x.menu ? "ya" : "tidak"} | ${x.publik ? "ya" : "tidak"} |`)].join("\n");

test("tabel halaman tidak basi", () => {
  let s = readFileSync(DOK, "utf8");
  const isi = `${AWAL}\n${tabel()}\n${AKHIR}`;
  if (process.env.TULIS) { s = s.replace(new RegExp(`${AWAL}[\\s\\S]*${AKHIR}`), () => isi); writeFileSync(DOK, s); }
  assert.ok(s.includes(isi), "tabel halaman basi: jalankan TULIS=1 node --test tests/arsitektur-halaman.test.mjs");
});
