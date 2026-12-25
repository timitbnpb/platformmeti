// Naskah awal redaksi (DRAF, tidak diterbitkan): bisa ditempel ke /media/tulis, bersumber bertautan, lolos pemeriksa gaya.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dariNaskah, bersihIsi, teksSah, RUBRIK } from "../public/tulisan_isi.js";
import { periksa } from "../public/inti/gaya_tulis.js";

const DIR = new URL("../docs/perencanaan/tulisan-awal/", import.meta.url);
const berkas = readdirSync(DIR).filter((f) => f.endsWith(".md"));

test("lima naskah: status draf, judul dan ringkasan sah, sumber bertautan, gaya bersih", () => {
  assert.equal(berkas.length, 5);
  for (const f of berkas) {
    const [kepala, badan] = readFileSync(new URL(f, DIR), "utf8").split("\n---\n");
    const medan = (k) => new RegExp(`^${k}: (.*)$`, "m").exec(kepala)?.[1] ?? "";
    assert.match(kepala, /^# DRAF/, f);
    assert.ok(teksSah(medan("judul"), 10, 140), f + " judul");
    assert.ok(teksSah(medan("ringkasan"), 40, 300), f + " ringkasan");
    assert.ok(RUBRIK.includes(medan("rubrik")), f + " rubrik");
    const sumber = kepala.split("sumber:\n")[1].split("\n").filter((b) => b.startsWith("- "));
    assert.ok(sumber.length > 0 && sumber.every((b) => /\| https:\/\/\S+ \| \d{4}-\d\d-\d\d$/.test(b)), f + " sumber");
    assert.ok(bersihIsi(dariNaskah(badan)), f + " isi");
    assert.deepEqual(periksa([medan("judul"), medan("ringkasan"), badan].join("\n").replace(/^## /gm, ""), "id"), [], f);
  }
});
