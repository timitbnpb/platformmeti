import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const j = (f) => JSON.parse(readFileSync("public/data/" + f, "utf8"));

test("sumber_katalog memuat tiap sumber berjudul dan ber-URL https di public/data", () => {
  const ada = new Set(j("sumber_katalog.json").baris.map((b) => b.url + "|" + b.judul));
  const hilang = [];
  for (const f of readdirSync("public/data").filter((x) => x.endsWith(".json") && x !== "sumber_katalog.json")) {
    const d = j(f);
    for (const x of [d.sumber, d.meta?.sumber].flatMap((s) => (s && typeof s === "object" ? Object.values(s) : [])))
      if (x?.judul && /^https:\/\//.test(x.url || "") && !/^antara\b|antaranews\.com/i.test(`${x.penerbit || ""}`) && !/antaranews\.com/i.test(x.url) && !ada.has(x.url + "|" + x.judul)) hilang.push(f + ": " + x.judul);
  }
  assert.deepEqual(hilang, [], "jalankan node scripts/pipa/katalog_sumber.mjs");
});
