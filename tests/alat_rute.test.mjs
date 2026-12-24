// /alat-3d/<id> di Worker: judul dari data/alat.json; id tak dikenal 404; tamu dialihkan ke /masuk.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import worker, { halamanAlat } from "../src/worker.js";

const PUB = new URL("../public", import.meta.url).pathname;
const ASSETS = {
  async fetch(req) {
    let p = new URL(req.url).pathname;
    if (!/\.\w+$/.test(p)) p += ".html";
    return existsSync(PUB + p) ? new Response(readFileSync(PUB + p), { headers: { "content-type": p.endsWith(".html") ? "text/html" : "application/json" } }) : new Response("", { status: 404 });
  },
};

test("tamu tidak bisa membuka /alat-3d/<id>", async () => {
  const r = await worker.fetch(new Request("https://x.test/alat-3d/modul-surya"), { ASSETS }, {});
  assert.equal(r.status, 302);
  assert.match(r.headers.get("location"), /^\/masuk\?ke=/);
});

const buka = (id) => { const url = new URL("https://x.test/alat-3d/" + id); return halamanAlat(new Request(url), { ASSETS }, url, id); };
test("/alat-3d/<id>: judul dari data, id tak dikenal 404", async () => {
  const r = await buka("trafo-distribusi");
  assert.equal(r.status, 200);
  assert.match(await r.text(), /<title>Trafo distribusi \| Direktori METI<\/title>/);
  assert.equal((await buka("tidak-ada")).status, 404);
  assert.equal((await buka("constructor")).status, 404);
});

test("/alat-3d/denah/<id>: judul dari data, id tak dikenal 404, tamu dialihkan", async () => {
  const bukaDenah = (id) => { const url = new URL("https://x.test/alat-3d/denah/" + id); return halamanAlat(new Request(url), { ASSETS }, url, id, "alat_denah"); };
  const r = await bukaDenah("pltp");
  assert.equal(r.status, 200);
  assert.match(await r.text(), /<title>PLTP \(panas bumi\) \| Direktori METI<\/title>/);
  assert.equal((await bukaDenah("modul-surya")).status, 404);
  const tamu = await worker.fetch(new Request("https://x.test/alat-3d/denah/pltp"), { ASSETS }, {});
  assert.equal(tamu.status, 302);
});
