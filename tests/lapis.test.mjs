// Klasifikasi informasi (public/inti/lapis.js) harus sama dengan gerbang yang benar-benar dijalankan server.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import worker from "../src/worker.js";
import { buatEnv, minta } from "./_bantu.mjs";

register("data:text/javascript," + encodeURIComponent(`export const resolve = (s, c, n) => n(s.startsWith("/inti/") ? new URL("../public" + s, ${JSON.stringify(import.meta.url)}).href : s, c);`));
const { DATA, halaman, LAPIS, USULAN_PUBLIK } = await import("../public/inti/lapis.js");
const kamus = JSON.parse(readFileSync(new URL("../public/i18n/id.json", import.meta.url)));
let E, tutup;
before(async () => { ({ env: E, tutup } = await buatEnv()); });
after(async () => { await tutup?.(); });

test("tiap halaman punya satu lapis, dan server menutup semua yang tidak berlapis publik untuk tamu", async () => {
  for (const x of halaman()) {
    assert.ok(LAPIS.includes(x.lapis), x.jalur);
    const r = await worker.fetch(minta(x.jalur), E, { waitUntil() {} }), terbuka = r.status === 200;
    if (x.lapis !== "publik") assert.ok(!terbuka, `${x.jalur} ditulis ${x.lapis} tetapi terbuka untuk tamu (${r.status})`);
  }
});
test("usulan publik adalah halaman yang ada dan belum publik; teks tiap jenis data tersedia", () => {
  const H = new Map(halaman().map((x) => [x.jalur, x]));
  for (const j of USULAN_PUBLIK) assert.equal(H.get(j)?.lapis, "akun", j);
  for (const d of DATA) { assert.ok(kamus["lap.d." + d.k], d.k); assert.ok(kamus["lap.l." + d.lapis], d.lapis); if (d.lapis === "publik") assert.ok(!d.pribadi, d.k + ": data orang tidak boleh publik"); }
});
