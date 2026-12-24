/* Gambar diam /alat-3d: render model yang sama dengan halaman di Chromium, simpan WebP 640x480 ke public/alat-3d/gambar/<id>.webp.
   Pakai: node scripts/pipa/alat_gambar.mjs [--tinjau <dir>]   (--tinjau menyimpan juga PNG 4 sudut x 2 cahaya; --hanya a,b membatasi alatnya) */
import { chromium } from "@playwright/test";
import { createServer } from "node:http";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, extname, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const PUB = join(fileURLToPath(new URL("../..", import.meta.url)), "public");
const tinjau = process.argv.includes("--tinjau") ? process.argv[process.argv.indexOf("--tinjau") + 1] : null;
const TIPE = { ".js": "text/javascript", ".json": "application/json" };
const server = createServer((req, res) => {
  const jalur = normalize(new URL(req.url, "http://x").pathname);
  if (jalur === "/") return res.writeHead(200, { "content-type": "text/html" }).end("<!doctype html><meta charset=utf-8>");
  try { const isi = readFileSync(join(PUB, jalur)); res.writeHead(200, { "content-type": TIPE[extname(jalur)] || "application/octet-stream" }).end(isi); }
  catch { res.writeHead(404).end(); }
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const peramban = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--use-angle=default", "--ignore-gpu-blocklist"] });
const hal = await peramban.newPage({ viewport: { width: 800, height: 600 } });
await hal.goto(`http://127.0.0.1:${server.address().port}/`);
mkdirSync(join(PUB, "alat-3d/gambar"), { recursive: true });
if (tinjau) mkdirSync(tinjau, { recursive: true });
const dariUrl = (u) => Buffer.from(u.split(",")[1], "base64");

const hanya = process.argv.includes("--hanya") ? process.argv[process.argv.indexOf("--hanya") + 1].split(",") : null;
const sorotData = (id) => { try { return JSON.parse(readFileSync(join(PUB, `data/alat/${id}.json`), "utf8")).cara[1].sorot; } catch { return []; } };
const baris = (f) => JSON.parse(readFileSync(join(PUB, "data", f), "utf8")).baris;
const denah = new Map(baris("alat_denah.json").map((d) => ["denah/" + d.id, d]));
mkdirSync(join(PUB, "alat-3d/gambar/denah"), { recursive: true });
if (tinjau) mkdirSync(join(tinjau, "denah"), { recursive: true });
for (const id of hanya ?? [...baris("alat.json").map((a) => a.id), ...denah.keys()]) {
  const h = await hal.evaluate(async ([id, semua, sorot, d]) => {
    const { pasangAdegan, SUDUT, CAHAYA } = await import("/alat-3d/mesin3d.js");
    const wadah = document.body.appendChild(document.createElement("div"));
    wadah.setAttribute("style", "width:640px;height:480px;background:#eef3f1");
    let buat;
    if (d) {
      const { susun } = await import("/alat-3d/denah3d.js"), model = {};
      for (const x of d.simpul) if (x.alat) model[x.alat] = (await import(`/alat-3d/model/${x.alat}.js`)).buat;
      // gambar diam tanpa label aliran (bahasanya berganti); nomor simpul tetap
      buat = (THREE, b) => { const h = susun(THREE, b, d, model, () => ""); for (const o of [...h.akar.children]) if (o.isSprite) h.akar.remove(o); return h; };
    }
    const mulai = performance.now(), a = await pasangAdegan(wadah, id, { buat });
    await new Promise((ok) => setTimeout(ok, 100));
    const angka = { ...a.ukur(), muatMs: Math.round(performance.now() - mulai) };
    const gambar = a.potret(), tinjauan = [];
    if (semua) {
      for (const c of CAHAYA) for (const s of SUDUT) { a.cahaya(c); a.sudut(s); tinjauan.push([`${s}-${c}`, a.potret("image/png")]); }
      a.cahaya("siang"); a.sudut("miring"); a.urai(1); tinjauan.push(["urai", a.potret("image/png")]);
      angka.urai = a.ukur();
      a.urai(0); a.sorot(sorot);
      tinjauan.push(["sorot", a.potret("image/png")]);
    }
    a.buang(); wadah.remove();
    return { angka, gambar, tinjauan };
  }, [id, !!tinjau, denah.has(id) ? [denah.get(id).simpul[1].k] : sorotData(id), denah.get(id) ?? null]);
  const webp = dariUrl(h.gambar);
  writeFileSync(join(PUB, "alat-3d/gambar", id + ".webp"), webp);
  for (const [n, u] of h.tinjauan) writeFileSync(join(tinjau, `${id}-${n}.png`), dariUrl(u));
  console.log(id, JSON.stringify(h.angka), "webp", webp.length, "B");
}
await peramban.close();
server.close();
