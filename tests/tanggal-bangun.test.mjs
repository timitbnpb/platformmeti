// Skrip berjadwal menerima tanggal dari rangkai.mjs lewat TANGGAL_BANGUN; tanggal tetap di kode membuat potret mingguan tampak basi.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const modul = fileURLToPath(new URL("../scripts/pipa/_panen_umum.mjs", import.meta.url));
const tanggal = (env, ...arg) => execFileSync(process.execPath, ["--input-type=module", "-e", `process.stdout.write((await import(${JSON.stringify(modul)})).TANGGAL)`, "--", ...arg], { env: { ...process.env, TANGGAL_BANGUN: "", ...env }, encoding: "utf8" });
test("TANGGAL: argumen menang, lalu TANGGAL_BANGUN", () => {
  assert.equal(tanggal({ TANGGAL_BANGUN: "2027-01-04" }), "2027-01-04");
  assert.equal(tanggal({ TANGGAL_BANGUN: "2027-01-04" }, "--tanggal=2027-02-01"), "2027-02-01");
});
