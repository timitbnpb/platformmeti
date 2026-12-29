// Pemeriksa tautan luar dan workflow pantau/tautan. Tanpa jaringan: ambil, jam, dan tidur disuntikkan.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { kumpulkan, ambilNyata, bagi, tunggu, periksaHost, nomorMinggu, PER_HOST, JEDA } from "../scripts/mesin/periksa_tautan.mjs";
import { UA } from "../scripts/pipa/_panen_sopan.mjs";

test("kumpulkan: hanya URL http luar, ekor tanda baca dibuang", () => {
  const p = kumpulkan({ a: ["lihat https://a.go.id/x.", "https://en.wikipedia.org/wiki/A_(b)"], b: { c: "http://localhost/x https://direktori.metiires.or.id/ https://t.example/{z} bukan-url" } }, "f.json");
  assert.deepEqual([...p.keys()], ["https://a.go.id/x", "https://en.wikipedia.org/wiki/A_(b)"]);
});

test("kumpulkan: IP literal, localhost, titik di ujung, dan userinfo ditolak", () => {
  const buruk = ["http://127.0.0.1/x", "http://10.0.0.5:8080/x", "http://169.254.169.254/latest", "http://2130706433/", "http://0x7f.0.0.1/", "http://[::1]/x", "http://[::ffff:1.2.3.4]/x", "http://localhost/x", "http://app.localhost/x", "http://localhost./x", "https://a.go.id./x", "https://u:p@a.go.id/x", "https://u@a.go.id/x"];
  assert.deepEqual([...kumpulkan(buruk, "f.json").keys()], []);
});

test("pengalihan tidak diikuti dan dicatat dialihkan, bukan mati", async (t) => {
  const minta = [];
  t.mock.method(globalThis, "fetch", async (u, o) => { minta.push([u, o.redirect]); return new Response(null, u.endsWith("/a") ? { status: 301, headers: { location: "https://lain.go.id/" } } : { status: 200 }); });
  const r = await periksaHost(["https://s.go.id/a"], { ambil: ambilNyata, tidur: async () => {} });
  assert.deepEqual(r, [{ url: "https://s.go.id/a", status: 301, hasil: "dialihkan", tujuan: "https://lain.go.id/" }]);
  assert.deepEqual(minta, [["https://s.go.id/robots.txt", "follow"], ["https://s.go.id/a", "manual"]]);
});

test("bagi: tiap host maksimal PER_HOST per minggu dan seluruh URL dapat giliran", () => {
  const urls = [...Array.from({ length: 7 }, (_, i) => `https://besar.go.id/${i}`), "https://kecil.go.id/a"];
  const minggu = [0, 1, 2].map((m) => bagi(urls, m, 3));
  for (const m of minggu) { assert.ok(m.get("besar.go.id").length <= 3); assert.equal(m.get("kecil.go.id").length, 1); }
  assert.equal(new Set(minggu.flatMap((m) => m.get("besar.go.id"))).size, 7);
  assert.ok(PER_HOST <= 300 && JEDA >= 2000);
  assert.equal(nomorMinggu(new Date("2026-12-28")) - nomorMinggu(new Date("2026-12-22")), 1);
});

test("jeda: sisa waktu sampai 2 detik sejak permintaan terakhir", () => {
  assert.equal(tunggu(1000, -Infinity), 0);
  assert.equal(tunggu(1500, 1000), 1500);
  assert.equal(tunggu(9000, 1000), 0);
});

function dunia(balas) {
  let jam = 0;
  const panggil = [];
  return { panggil, kini: () => jam, tidur: async (ms) => { jam += ms; }, ambil: async (u) => { panggil.push([u, jam]); const b = balas(new URL(u).pathname); if (b instanceof Error) throw b; return { status: b[0], teks: async () => b[1] || "" }; } };
}
const u = (...p) => p.map((x) => "https://s.go.id/" + x);

test("periksaHost: jeda >= 2 dtk, robots dihormati, mati dan gagal dilaporkan", async () => {
  const d = dunia((p) => (p === "/robots.txt" ? [200, "User-agent: *\nDisallow: /privat"] : p === "/mati" ? [404] : p === "/putus" ? new Error("x") : [200]));
  const r = await periksaHost(u("ok", "mati", "privat", "putus"), d);
  assert.deepEqual(r.map((x) => x.hasil), ["hidup", "mati", "robots", "gagal"]);
  assert.ok(d.panggil.every(([, t], i) => !i || t - d.panggil[i - 1][1] >= 2000));
  assert.ok(!d.panggil.some(([x]) => x.endsWith("/privat")));
});

test("periksaHost: 403 atau 429 menghentikan host itu", async () => {
  for (const kode of [403, 429]) {
    const d = dunia((p) => (p === "/b" ? [kode] : [200]));
    const r = await periksaHost(u("a", "b", "c"), d);
    assert.deepEqual(r.map((x) => x.hasil), ["hidup", "ditolak", "dilewati"]);
    assert.equal(d.panggil.length, 3); // robots, a, b
  }
  const d = dunia(() => [403]);
  assert.deepEqual((await periksaHost(u("a"), d)).map((x) => x.hasil), ["dilewati"]);
  assert.equal(d.panggil.length, 1);
});

test("UA jujur METI tanpa surel pribadi", () => { assert.match(UA, /^METI/); assert.doesNotMatch(UA, /@/); });

const wf = (n) => readFileSync(new URL(`../.github/workflows/${n}`, import.meta.url), "utf8");
function cekWorkflow(y) {
  const s = [];
  if (!/^permissions:( \{\}|\n {2}contents: read)\n/m.test(y)) s.push("permissions bukan minimum");
  if (!/timeout-minutes: \d+/.test(y)) s.push("tanpa timeout");
  for (const m of y.matchAll(/uses: (\S+)/g)) if (!/@[0-9a-f]{40}$/.test(m[1])) s.push("action tidak dipin " + m[1]);
  if (/^\s*(contents|actions|issues|pull-requests): write/m.test(y)) s.push("izin tulis");
  return s;
}
test("workflow pantau dan tautan: minimum, dipin, terjadwal", () => {
  assert.ok(readdirSync(new URL("../.github/workflows/", import.meta.url)).length >= 2);
  assert.deepEqual(cekWorkflow("permissions:\n  contents: write\nuses: a/b@v4\n"), ["permissions bukan minimum", "tanpa timeout", "action tidak dipin a/b@v4", "izin tulis"]);
  const p = wf("pantau.yml"), t = wf("tautan.yml");
  assert.deepEqual([...cekWorkflow(p), ...cekWorkflow(t)], []);
  assert.match(p, /workflows: \["panen-harian"\]/);
  assert.doesNotMatch(p, /uses:/); // tanpa checkout atau action apa pun
  for (const x of ["/masuk 200", "/api/status 200", "/ 200", "/direktori 302"]) assert.ok(p.includes(`"${x}"`), x);
  assert.match(t, /workflows: \["panen-mingguan"\]/);
  for (const x of [p, t]) assert.doesNotMatch(x, /cron:/, "jatah cron dijaga t-bot-workflow");
  assert.match(t, /upload-artifact/);
});
