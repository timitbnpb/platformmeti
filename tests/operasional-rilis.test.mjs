// Gerbang operasional: rilis dan cadangan mati secara bawaan, tanpa artefak/cache, aksi dipin; run_worker_first array; pulih menolak produksi.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const baca = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const WF = { rilis: baca(".github/workflows/rilis.yml"), cadangan: baca(".github/workflows/cadangan-d1.yml"), uji: baca(".github/workflows/uji.yml") };

test("O1 semua aksi workflow dipin ke SHA", () => {
  for (const [n, t] of Object.entries(WF)) for (const l of t.split("\n").filter((x) => /\buses:/.test(x))) assert.match(l, /@[0-9a-f]{40}\b/, n + ": " + l);
});
test("O2 rilis dan cadangan hanya jalan bila sakelar 'true'; tiap job bergerbang", () => {
  assert.equal((WF.rilis.match(/vars\.RILIS_AKTIF == 'true'/g) || []).length, 2);
  assert.match(WF.cadangan, /vars\.CADANGAN_AKTIF == 'true'/);
  assert.match(WF.rilis, /needs: uji/);
  assert.match(WF.rilis, /npx wrangler deploy/);
  assert.match(WF.rilis, /npm run uji:live/);
});
test("O3 cadangan: repo publik, tanpa artefak/cache, izin baca saja", () => {
  assert.doesNotMatch(WF.cadangan, /upload-artifact|actions\/cache/);
  assert.match(WF.cadangan, /^permissions:\n  contents: read\n/m);
  assert.doesNotMatch(WF.cadangan, /cat |echo .*sql/);
  assert.match(WF.cadangan, /rm -f/);
});
test("O4 uji.yml: concurrency dan timeout", () => {
  assert.match(WF.uji, /^concurrency:/m);
  assert.match(WF.uji, /timeout-minutes: 20/);
});
test("O5 wrangler.jsonc: run_worker_first array dengan negasi publik, binding versi", () => {
  const w = baca("wrangler.jsonc");
  assert.match(w, /"run_worker_first": \["\/\*", "!\/fonts\/\*", "!\/inti\/\*", "!\/i18n\/\*"\]/);   // /a/* lewat Worker: 404 di sana harus no-store, bukan tersimpan setahun
  assert.match(w, /"version_metadata": \{ "binding": "CF_VERSION_METADATA" \}/);
});
test("O6 _headers: js/css akar punya cache 300 dan /inti, /vendor tidak menggandakan", () => {
  const h = baca("public/_headers");
  for (const j of ["/\\*\\.js", "/\\*\\.css"]) assert.match(h, new RegExp("\\n" + j + "\\n  Cache-Control: public, max-age=300, must-revalidate\\n"));
  assert.match(h, /\/inti\/\*\n  ! Cache-Control\n/);
  assert.match(h, /\/vendor\/\*\n  ! Cache-Control\n/);
});
test("O7 pulih_d1 menolak target produksi dan kunci tanpa pola", () => {
  const j = (...a) => spawnSync(process.execPath, ["scripts/mesin/pulih_d1.mjs", ...a], { encoding: "utf8" });
  const a = j("--db=jaringan-meti", "--kunci=d1/x.sql.gz");
  assert.equal(a.status, 1); assert.match(a.stderr, /DITOLAK/);
  const b = j("--kunci=../x");
  assert.equal(b.status, 1); assert.match(b.stderr, /wajib/);
});
test("O6 uji.yml: bagian paralel memakai daftar berkas yang sama dengan npm run uji dan tidak melewatkan berkas", () => {
  const n = /bagian: \[([\d, ]+)\]/.exec(WF.uji)[1].split(",").map(Number), perintah = /run: (node --test .*)$/m.exec(WF.uji)[1];
  assert.deepEqual(n, n.map((_, i) => i + 1));
  assert.equal(perintah.replace(` --test-shard=\${{ matrix.bagian }}/${n.length}`, ""), JSON.parse(baca("package.json")).scripts.uji);
  assert.doesNotMatch(WF.uji, /^\s+needs:/m, "uji peramban tidak menunggu");
  // jumlah berkas: gabungan semua bagian = semua berkas, masing-masing sekali (dijalankan sungguhan atas 11 berkas tiruan)
  const d = mkdtempSync(join(tmpdir(), "meti-shard-"));
  try {
    for (let i = 0; i < 11; i++) writeFileSync(join(d, `b${i}.test.mjs`), `import { test } from "node:test";\ntest("berkas-${i}", () => {});\n`);
    const env = { ...process.env }; delete env.NODE_TEST_CONTEXT;
    const jalan = n.flatMap((i) => [...spawnSync(process.execPath, ["--test", "--test-reporter=tap", `--test-shard=${i}/${n.length}`, ...Array.from({ length: 11 }, (_, k) => `b${k}.test.mjs`)], { cwd: d, env, encoding: "utf8" }).stdout.matchAll(/^# Subtest: (berkas-\d+)$/gm)].map((m) => m[1]));
    assert.deepEqual(jalan.sort(), Array.from({ length: 11 }, (_, i) => `berkas-${i}`).sort());
  } finally { rmSync(d, { recursive: true, force: true }); }
});
