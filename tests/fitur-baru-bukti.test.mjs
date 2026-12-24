// FITUR-BARU-200.md: tiap fitur platform B25 sampai B80 menunjuk berkas bukti yang benar-benar ada; B01 sampai B24 ada di registri alat.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { ALAT } from "../public/alat/registri.js";

const baris = readFileSync("docs/perencanaan/FITUR-BARU-200.md", "utf8").split("\n").filter((l) => /^\| B\d+ \|/.test(l)).map((l) => l.split("|").slice(1, -1).map((x) => x.trim()));

test("80 fitur platform: nomor lengkap dan tiap bukti ada", () => {
  assert.deepEqual(baris.map((b) => b[0]), Array.from({ length: 80 }, (_, i) => "B" + String(i + 1).padStart(2, "0")));
  for (const [id, , bukti] of baris.slice(24)) {
    const berkas = [...bukti.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
    assert.ok(berkas.length, id + " tanpa bukti");
    for (const f of berkas) assert.ok(existsSync(f), `${id}: ${f} tidak ada`);
  }
  const alat = new Set(ALAT.map((a) => a.id));
  assert.deepEqual(baris.slice(0, 24).map((b) => b[0]).filter((id) => !alat.has(id)), []);
});
