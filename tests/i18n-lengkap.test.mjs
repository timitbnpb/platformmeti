// Nomor 110 dan 149: tidak ada kunci Indonesia yang belum diterjemahkan ke Mandarin atau Inggris. Menghapus satu kunci zh menggagalkan uji ini.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const baca = (b) => JSON.parse(readFileSync(new URL(`../public/i18n/${b}.json`, import.meta.url), "utf8"));
const id = baca("id");
export const belumAda = (kamus) => Object.keys(id).filter((k) => !(k in kamus) || (kamus[k] === "" && id[k] !== ""));

for (const b of ["zh", "en"]) test(`tiap kunci id.json ada di ${b}.json`, () => assert.deepEqual(belumAda(baca(b)), []));
test("gerbang menolak kamus yang kehilangan satu kunci atau mengosongkannya", () => {
  const zh = baca("zh"), k = Object.keys(id).find((x) => id[x]);
  delete zh[k]; assert.deepEqual(belumAda(zh), [k]);
  zh[k] = ""; assert.deepEqual(belumAda(zh), [k]);
});
