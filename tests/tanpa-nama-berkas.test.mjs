// Teks layar tidak menyebut nama berkas kode atau data ("proyek.json"); yang ditulis nama datanya. Kecuali kes.* (papan admin).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
const RE = /[\w/-]+\.(json|mjs|js)\b/;
test("kamus dan teks halaman bebas nama berkas", () => {
  const salah = [];
  for (const b of ["id", "en", "zh"]) for (const [k, v] of Object.entries(JSON.parse(readFileSync(`public/i18n/${b}.json`, "utf8")))) if (!k.startsWith("kes.") && RE.test(v)) salah.push(`${b}:${k}`);
  const jalan = (o, asal) => { if (typeof o === "string") { if (RE.test(o)) salah.push(asal); } else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) jalan(v, asal + "." + k); };
  for (const f of readdirSync("public/data").filter((x) => /^teks_.*\.json$/.test(x))) jalan(JSON.parse(readFileSync("public/data/" + f, "utf8")), f);
  assert.deepEqual(salah, []);
});
