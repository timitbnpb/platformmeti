// Katalog ranjau deploy (docs/perencanaan/RANJAU-DEPLOY.md): tiap baris punya penjaga yang benar-benar ada, atau lubang yang beralasan.
// Ditambah penjaga dua ranjau yang belum punya rumah: panjang baris _headers (R-18) dan letak gaya pindahan (R-21).
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { accessSync, constants, existsSync, readFileSync, readdirSync } from "node:fs";

const baca = (f) => readFileSync(f, "utf8");
const DOK = "docs/perencanaan/RANJAU-DEPLOY.md";

export function periksaKatalog(teks, ada = existsSync) {
  const sel = (b) => b.split("|").slice(1, -1).map((x) => x.trim());
  const baris = (awal) => teks.split("\n").filter((b) => b.startsWith(`| ${awal}-`)).map(sel);
  const ranjau = baris("R"), lubang = baris("L"), salah = [], dirujuk = new Set();
  const kodeL = new Set(lubang.map((l) => l[0]));
  ranjau.forEach((r, i) => {
    const [kode, , , , jaga = ""] = r;
    if (r.length !== 5 || r.some((x) => !x)) salah.push(`${kode}: lima kolom wajib terisi`);
    // kode dirujuk dari komentar kode, jadi baris baru memakai nomor berikutnya di tabel mana pun ia ditaruh
    if (ranjau.findIndex((x) => x[0] === kode) !== i || !(Number(kode.slice(2)) <= ranjau.length)) salah.push(`${kode}: nomor ganda atau terlewat`);
    const berkas = [...jaga.matchAll(/`([^`]+\.[a-z]+|\.githooks\/[\w-]+)`/g)].map((m) => m[1]);
    const l = [...jaga.matchAll(/L-\d+/g)].map((m) => m[0]);
    for (const x of l) { dirujuk.add(x); if (!kodeL.has(x)) salah.push(`${kode}: ${x} tidak ada di §6`); }
    for (const f of berkas) if (!ada(f)) salah.push(`${kode}: penjaga ${f} tidak ada`);
    if (!berkas.length && !l.length) salah.push(`${kode}: tanpa penjaga dan tanpa lubang bernomor`);
  });
  for (const l of lubang) {
    if (l.length !== 3 || l.some((x) => !x)) salah.push(`${l[0]}: alasan wajib terisi`);
    if (!dirujuk.has(l[0])) salah.push(`${l[0]}: tidak dirujuk ranjau mana pun`);
  }
  return { n: ranjau.length, salah };
}

test("tiap ranjau berpenjaga nyata atau berlubang yang beralasan", () => {
  const r = periksaKatalog(baca(DOK));
  assert.ok(r.n >= 27, `hanya ${r.n} baris terbaca`);
  assert.deepEqual(r.salah, []);
});

test("pemeriksa katalog memang menolak", () => {
  const s = (t) => periksaKatalog(t, (f) => f === "tests/ada.mjs").salah.length;
  assert.equal(s("| R-01 | a | b | c | `tests/ada.mjs` |"), 0);
  assert.equal(s("| R-01 | a | b | c | `tests/hilang.mjs` |"), 1);
  assert.equal(s("| R-01 | a | b | c | nanti saja |"), 1);
  assert.equal(s("| R-01 | a | b | c | `tests/ada.mjs` |\n| R-01 | a | b | c | `tests/ada.mjs` |"), 1, "kode ganda");
  assert.equal(s("| R-01 | a | b | c | `tests/ada.mjs` |\n| R-03 | a | b | c | `tests/ada.mjs` |"), 1, "kode terlewat");
  assert.equal(s("| R-01 | a | b | | `tests/ada.mjs` |"), 1);
  assert.equal(s("| R-01 | a | b | c | belum ada penjaga (L-1) |"), 1);
  assert.equal(s("| R-01 | a | b | c | belum ada penjaga (L-1) |\n| L-1 | x | sebab |"), 0);
});

test("R-18: tiap baris public/_headers di bawah batas 2.000 karakter Cloudflare", () => {
  assert.deepEqual(baca("public/_headers").split("\n").flatMap((b, i) => (b.length >= 2000 ? [`baris ${i + 1}: ${b.length}`] : [])), []);
});

const TANDA = "/* dipindah dari direktori.css";
const pindahanDiBawah = (css) => css.includes(TANDA) && css.slice(0, css.indexOf(TANDA)).includes("{");
test("R-21: gaya pindahan dari direktori.css berada di atas aturan modulnya", () => {
  assert.ok(pindahanDiBawah(`.a { width: 100vw }\n${TANDA} */\n.a { width: 100% }`), "pemeriksa harus menolak");
  const d = "public/direktori/", css = readdirSync(d).filter((f) => f.endsWith(".css"));
  assert.ok(css.some((f) => baca(d + f).includes(TANDA)));
  assert.deepEqual(css.filter((f) => pindahanDiBawah(baca(d + f))), []);
});

test("R-01 dan R-02: perintah turunan utuh, dan dorong memasang hook", () => {
  const s = baca("scripts/mesin/turunan.sh");
  const skrip = [...s.matchAll(/\bb ([a-z_]+)(?=[ ;\n])/g)].map((m) => m[1]).concat(s.match(/^topik="([^"]+)"/m)[1].split(" ").map((t) => "topik_" + t));
  assert.ok(skrip.length > 30);
  assert.deepEqual(skrip.filter((x) => !existsSync(`scripts/pipa/${x}.mjs`)), []);
  assert.equal(JSON.parse(baca("package.json")).scripts.turunan, "sh scripts/mesin/turunan.sh");
  assert.match(baca("scripts/agents/dorong.sh"), /git config core\.hooksPath \.githooks/);
});

test("R-02: hook punya izin jalan; tanpa itu git mengabaikannya diam-diam", { skip: process.platform === "win32" && "Windows tidak mengenal izin jalan" }, () => {
  for (const h of ["pre-push", "pindai-rahasia"]) assert.doesNotThrow(() => accessSync(`.githooks/${h}`, constants.X_OK), h);
});
test("R-02: klon ini memasang gerbang push", { skip: !existsSync(".git") && "bukan klon git" }, () => {
  assert.equal(spawnSync("git", ["config", "core.hooksPath"], { encoding: "utf8" }).stdout.trim(), ".githooks", "gerbang push tidak jalan di klon ini. Jalankan: npm run prepare");
});
