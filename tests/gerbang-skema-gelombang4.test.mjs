// G45-001: tiap migrasi bernomor 0045 ke atas wajib punya berkas uji skema tests/skema-<nomor>.test.mjs (RENCANA-UJI gelombang-4 §2, §6).
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const AKAR = join(dirname(fileURLToPath(import.meta.url)), "..");
const AMBANG = 45;

/** Murni: migrasi >= 0045 yang tidak punya uji skema bernomor sama. */
export function tanpaUjiSkema(migrasi, ujis) {
  return migrasi.filter((m) => {
    const no = /^(\d{4})_/.exec(m)?.[1];
    return no && Number(no) >= AMBANG && !ujis.includes(`skema-${no}.test.mjs`);
  });
}

test("tiap migrasi 0045+ punya uji skema bernomor sama", () => {
  const migrasi = readdirSync(join(AKAR, "migrations")).filter((f) => f.endsWith(".sql"));
  const ujis = readdirSync(join(AKAR, "tests")).filter((f) => f.startsWith("skema-"));
  assert.deepEqual(tanpaUjiSkema(migrasi, ujis), [], "migrasi tanpa tests/skema-<nomor>.test.mjs");
});

test("fixture jahat: migrasi tanpa uji skema terdeteksi (merah)", () => {
  assert.deepEqual(tanpaUjiSkema(["0044_ics_versi.sql", "0099_jahat.sql"], ["skema-0045.test.mjs"]), ["0099_jahat.sql"]);
  assert.deepEqual(tanpaUjiSkema(["0045_x.sql"], []), ["0045_x.sql"]);
  assert.deepEqual(tanpaUjiSkema(["0045_x.sql"], ["skema-0045.test.mjs"]), []);
});
