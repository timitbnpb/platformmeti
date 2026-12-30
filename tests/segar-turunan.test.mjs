// Turunan yang tertinggal dari sumbernya (docs/perencanaan/RANJAU-DEPLOY.md R-26). Satu uji untuk semua pembangun di data/rangkai.json,
// termasuk yang tidak punya uji kesegaran sendiri. Putaran penuh hanya di CI: lebih dari seratus proses, beberapa menit di Mac 8 GB yang sibuk.
import test from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

const J = (f) => JSON.parse(readFileSync(f, "utf8"));
const lari = (d, T, ...a) => spawnSync(process.execPath, ["scripts/mesin/turunan.mjs", ...a], { cwd: d, env: { ...process.env, TANGGAL_BANGUN: T }, encoding: "utf8", maxBuffer: 64e6 });

/* repo mini: "a" menyalin sumber, "b" membaca hasil "a" tetapi dijalankan lebih dulu, "c" hanya mengganti cap tanggal, "x" butuh internet */
function mini(ganti = {}) {
  const d = mkdtempSync(join(tmpdir(), "turunan-")), tulis = (f, s) => { mkdirSync(dirname(join(d, f)), { recursive: true }); writeFileSync(join(d, f), s); };
  tulis("scripts/mesin/turunan.mjs", readFileSync("scripts/mesin/turunan.mjs", "utf8"));
  const p = (dari, ke, k) => `import fs from "node:fs"; const h = new Date().toISOString().slice(0, 10); fs.writeFileSync("public/data/${ke}.json", JSON.stringify({ dibangun_pada: h, ${k}: JSON.parse(fs.readFileSync("${dari}", "utf8")).${k} }));`;
  const isi = { "s/a.mjs": p("data/sumber.json", "a", "n"), "s/b.mjs": p("public/data/a.json", "b", "n"), "s/c.mjs": p("data/tetap.json", "c", "n"), "s/x.mjs": "process.exit(9);",
    "data/sumber.json": '{"n":2}', "data/tetap.json": '{"n":7}', "public/data/a.json": '{"dibangun_pada":"2026-01-01","n":1}', "public/data/b.json": '{"dibangun_pada":"2026-01-01","n":1}',
    "public/data/c.json": '{"dibangun_pada":"2026-01-01","n":7}', "public/kalender.ics": "", ...ganti };
  for (const [f, s] of Object.entries(isi)) tulis(f, s);
  tulis("data/rangkai.json", JSON.stringify({ langkah: [{ id: "bangun", skrip: [{ skrip: "s/b.mjs" }, { skrip: "s/a.mjs" }, { skrip: "s/c.mjs" }, { skrip: "s/x.mjs", butuh: "internet" }] }, { id: "potret", skrip: [{ skrip: "s/x.mjs" }] }] }));
  return { d, baca: (f) => J(join(d, "public/data", f)) };
}

test("turunan: diulang sampai stabil, cap tanggal saja dikembalikan, langkah berinternet dilewati, jam dibekukan", () => {
  const m = mini(), r = lari(m.d, "2026-02-03");
  assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /2 berkas berubah isinya\.\n {2}public\/data\/a\.json\n {2}public\/data\/b\.json\n$/);
  assert.deepEqual(m.baca("b.json"), { dibangun_pada: "2026-02-03", n: 2 }); assert.deepEqual(m.baca("c.json"), { dibangun_pada: "2026-01-01", n: 7 });
  assert.equal(lari(m.d, "2026-02-04", "--cek").status, 0, "sesudah dibangun, tidak ada lagi yang tertinggal");
  // tanggal data yang kebetulan sama dengan hari bangun bukan cap: perubahannya dilaporkan
  const t = mini({ "s/c.mjs": 'import fs from "node:fs"; fs.writeFileSync("public/data/c.json", JSON.stringify({ dibangun_pada: "2026-01-01", n: 7, sumber: { tanggal: "2026-02-03" } }));', "public/data/c.json": '{"dibangun_pada":"2026-01-01","n":7,"sumber":{"tanggal":"2025-12-01"}}' });
  assert.match(lari(t.d, "2026-02-03").stdout, /public\/data\/c\.json/);
});
test("turunan: cap yang diwarisi dari sumber ikut berubah; cap dari jam pembangunnya tidak, termasuk yang ditulis langkah panen sebelum turunan", () => {
  // "c" tanpa jam: isinya tetap 7, capnya cap "a". Bila capnya dikembalikan, uji yang membandingkan c.json dengan pembangunnya merah.
  const waris = { "s/c.mjs": 'import fs from "node:fs"; const TANGGAL = /x/; const a = JSON.parse(fs.readFileSync("public/data/a.json", "utf8")); fs.writeFileSync("public/data/c.json", JSON.stringify({ dibangun_pada: a.dibangun_pada, n: 7 }));' };
  const m = mini(waris); assert.equal(lari(m.d, "2026-02-03").status, 0);
  assert.deepEqual(m.baca("c.json"), { dibangun_pada: "2026-02-03", n: 7 }); assert.equal(lari(m.d, "2026-02-04", "--cek").status, 0, "sumbernya tidak berubah: tidak ada cap baru");
  const p = mini(), git = (...a) => spawnSync("git", ["-c", "user.name=u", "-c", "user.email=u@example.org", ...a], { cwd: p.d, encoding: "utf8" });
  git("init", "-q"); git("add", "-A"); assert.equal(git("commit", "-qm", "awal").status, 0);
  writeFileSync(join(p.d, "public/data/c.json"), '{"dibangun_pada":"2026-02-03","n":7}');
  assert.equal(lari(p.d, "2026-02-03").status, 0); assert.deepEqual(p.baca("c.json"), { dibangun_pada: "2026-01-01", n: 7 });
});
test("turunan DITOLAK: --cek menyebut berkas yang tertinggal; pembangun yang gagal dan tanggal salah menghentikan putaran", () => {
  const r = lari(mini().d, "2026-02-03", "--cek"); assert.equal(r.status, 1); assert.match(r.stdout, /public\/data\/a\.json/);
  const g = lari(mini({ "s/c.mjs": 'console.error("sumber hilang"); process.exit(3);' }).d, "2026-02-03"); assert.equal(g.status, 1); assert.match(g.stderr, /sumber hilang[\s\S]*Berhenti di s\/c\.mjs/);
  assert.equal(lari(mini().d, "besok").status, 1);
  const h = lari(mini({ "s/c.mjs": 'import fs from "node:fs"; fs.rmSync("public/data/c.json", { force: true });' }).d, "2026-02-03", "--cek"); assert.equal(h.status, 1); assert.match(h.stdout, /public\/data\/c\.json/, "berkas yang hilang disebut");
});
test("langkah yang dilewati turunan beralasan tetap", () => {
  const semua = J("data/rangkai.json").langkah.flatMap((l) => l.skrip);
  assert.deepEqual([...new Set(semua.filter((k) => k.butuh).map((k) => k.butuh))].sort(), ["git", "internet", "mentah"]);
});

// D25: berita digabung otomatis tanpa turunannya (hanya BERITA_BOLEH), jadi berkas ini boleh menunggu PR data berikutnya. Berlaku hanya bila berita.json memang lebih baru dari bangun penuh terakhir.
const KABAR = /^public\/data\/(angka_bicara|apa_baru_data|beranda|beranda_rinci|cari\/berita|indeks|analisis_siap|investasi|katalog_data|kesegaran|kesegaran_publik|konsistensi|lokasi_hijau|perizinan_provinsi|program_analisis|rapor\/[0-9T-]+|ringkas|isu|kuadran|ringkasan_eksekutif|target_realisasi|topik\/(dasar-[a-z-]+|indeks))\.json$/;
test("R-26: tidak ada turunan yang tertinggal dari sumbernya", { skip: !process.env.CI && "hanya di CI; di komputer sendiri: npm run turunan", timeout: 900e3 }, () => {
  const d = mkdtempSync(join(tmpdir(), "segar-")), T = J("public/data/kesegaran.json").dibangun_pada;
  const kabarBaru = J("public/data/katalog_data.json").berkas.find((b) => b.berkas === "berita.json").ukuran !== statSync("public/data/berita.json").size;
  try {
    cpSync(".", d, { recursive: true, filter: (f) => !/^(node_modules|\.git|\.wrangler|\.claude|dist)(\/|$)/.test(f) }); symlinkSync(resolve("node_modules"), join(d, "node_modules"), "dir");
    const r = lari(d, T, "--cek"), tertinggal = [...r.stdout.matchAll(/^ {2}(\S+)$/gm)].map((m) => m[1]).filter((f) => !(kabarBaru && KABAR.test(f)));
    assert.match(r.stdout, /berkas berubah isinya/, r.stderr); assert.deepEqual(tertinggal, [], "Jalankan npm run turunan, tinjau selisihnya, lalu commit.");
  } finally { rmSync(d, { recursive: true, force: true }); }
});
