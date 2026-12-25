// /alat-3d/<id> di Chrome nyata: ganti bahasa selagi 3D dimuat tidak boleh memasang adegan ke halaman lama. Mesin 3D diganti tiruan lambat.
import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { bukaPeramban, cariChrome } from "../scripts/mesin/_peramban.mjs";

const PUB = new URL("../public", import.meta.url).pathname;
const TIRUAN = `export async function pasangAdegan(wadah) {
  await new Promise((r) => setTimeout(r, 800));
  const kanvas = document.createElement("canvas"); wadah.append(kanvas);
  const n = () => {};
  window.__selesai = true;
  return { kanvas, sorot: n, urai: n, sudut: n, cahaya: n, aliran: n, buang() { window.__dibuang = true; kanvas.remove(); } };
}`;
const TIPE = { html: "text/html", js: "text/javascript", json: "application/json", css: "text/css", webp: "image/webp", svg: "image/svg+xml" };

test("ganti bahasa saat 3D dimuat: adegan lama dibuang, kontrol halaman baru tetap tertutup", { skip: !cariChrome() && "Chrome tidak ada" }, async (tc) => {
  const server = http.createServer((q, r) => {
    let p = new URL(q.url, "http://x").pathname;
    const kirim = (isi, tipe) => r.writeHead(200, { "content-type": tipe }).end(isi);
    if (p === "/alat-3d/mesin3d.js") return kirim(TIRUAN, TIPE.js);
    if (p.startsWith("/api/")) return kirim('{"masuk":false}', TIPE.json);
    if (/^\/alat-3d\/[a-z0-9-]+$/.test(p)) p = "/alat-3d.html";
    if (!existsSync(PUB + p) || !statSync(PUB + p).isFile()) return r.writeHead(404).end();
    kirim(readFileSync(PUB + p), TIPE[p.split(".").pop()] ?? "application/octet-stream");
  }).listen(0, "127.0.0.1");
  await new Promise((ok) => server.on("listening", ok));
  const P = await bukaPeramban();
  tc.after(async () => { await P.tutup(); server.close(); });
  const T = await P.tab();
  await T.buka(`http://127.0.0.1:${server.address().port}/alat-3d/genset`, { tunggu: "[data-aksi=putar]" });
  await T.klik("[data-aksi=putar]");
  await T.eval(`document.dispatchEvent(new CustomEvent("jm:bahasa"))`);
  await T.tungguFungsi("window.__selesai === true");
  await T.eval("new Promise((r) => setTimeout(r, 100))");
  assert.deepEqual(await T.eval(`({ dibuang: !!window.__dibuang, kanvas: document.querySelectorAll("#layar canvas").length,
    kontrol: !document.getElementById("kontrol").hidden, global: !!window.__alat3d })`), { dibuang: true, kanvas: 0, kontrol: false, global: false });
});
