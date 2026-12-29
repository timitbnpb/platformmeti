// Gerbang dorong cepat (pemilik 25 Des 2026: "biar dia bisa push deploy cepat"), pola dari Sistem Pabrik. Menjaga: pencatat mencatat yang dibaca tiap uji,
// pemilih menjalankan uji yang terdampak dan jatuh ke PENUH bila ragu, rahasia ditolak, dan dorong.sh menolak keadaan yang berbahaya.
import {test} from "node:test";
import assert from "node:assert/strict";
import {existsSync, mkdtempSync, writeFileSync, mkdirSync, readFileSync, symlinkSync} from "node:fs";
import {spawnSync, execFileSync} from "node:child_process";
// hook pre-push menjalankan uji dengan GIT_DIR dan kawan-kawan menunjuk repo utama; repo mini di bawah harus memakai .git miliknya sendiri
for (const k of Object.keys(process.env)) if (k.startsWith("GIT_")) delete process.env[k];
import {tmpdir} from "node:os";
import {dirname, join} from "node:path";
import {pilih, gabung} from "../scripts/agents/uji-pilih.mjs";

const e = (baca = [], x = {}) => ({baca, dir: [], pdir: [], daftar: false, git: false, gagal: 0, ...x});
const M = f => ({s: "M", f}), A = f => ({s: "A", f});

test("pilih: hanya uji yang membaca berkas yang berubah", () => {
  const peta = {"t/a.test.mjs": e(["src/a.js"]), "t/b.test.mjs": e(["src/b.js"])};
  const r = pilih(Object.keys(peta), [M("src/a.js")], peta);
  assert.equal(r.penuh, null); assert.deepEqual(r.uji, ["t/a.test.mjs"]);
});

test("pilih: uji tanpa catatan, uji yang berubah, inti 60 hari, dan pemakai git selalu jalan", () => {
  const kini = Date.now();
  const peta = {"t/lama.test.mjs": e([], {gagal: kini - 3 * 864e5}), "t/basi.test.mjs": e([], {gagal: kini - 90 * 864e5}), "t/git.test.mjs": e([], {git: true}), "t/ubah.test.mjs": e([])};
  const r = pilih([...Object.keys(peta), "t/baru.test.mjs"], [M("t/ubah.test.mjs")], peta, kini);
  assert.deepEqual(r.uji.sort(), ["t/baru.test.mjs", "t/git.test.mjs", "t/lama.test.mjs", "t/ubah.test.mjs"]);
});

test("pilih: berkas baru di folder yang didaftar, skrip anak sefolder, dan git ls-files", () => {
  const peta = {"t/dir.test.mjs": e([], {dir: ["public/x"]}), "t/py.test.mjs": e([], {pdir: ["scripts/y"]}), "t/ls.test.mjs": e([], {daftar: true})};
  assert.deepEqual(pilih(Object.keys(peta), [M("public/x/a.js")], peta).uji, [], "ubah isi berkas saja: pendaftar folder tidak terdampak");
  assert.deepEqual(pilih(Object.keys(peta), [A("public/x/baru.js")], peta).uji.sort(), ["t/dir.test.mjs", "t/ls.test.mjs"]);
  assert.deepEqual(pilih(Object.keys(peta), [M("scripts/y/lain.py")], peta).uji, ["t/py.test.mjs"]);
});

test("pilih: PENUH bila diff tak terbaca, terlalu besar, atau pemicu besar berubah", () => {
  const s = ["t/a.test.mjs"], peta = {"t/a.test.mjs": e()};
  assert.ok(pilih(s, null, peta).penuh);
  assert.ok(pilih(s, Array.from({length: 301}, (_, i) => M(`x${i}`)), peta).penuh);
  for (const f of ["package.json", "package-lock.json", ".githooks/pre-push", "scripts/agents/uji-pilih.mjs", "scripts/agents/uji-jejak.mjs"]) assert.ok(pilih(s, [M(f)], peta).penuh, f);
});

test("gabung: entri diganti utuh dari proses utama + anak; catatan tanpa proses utama tidak menimpa", () => {
  const peta = {"t/a.test.mjs": e(["lama.js"]), "t/b.test.mjs": e(["tetap.js"])};
  gabung(peta, [{uji: "t/a.test.mjs", utama: true, gagal: false, baca: ["x.js"], dir: [], pdir: []}, {uji: "t/a.test.mjs", utama: false, gagal: false, baca: ["y.py"], dir: [], pdir: ["s"], git: true},
    {uji: "t/b.test.mjs", utama: false, baca: ["anak.js"], dir: [], pdir: []}], 1000);
  assert.deepEqual(peta["t/a.test.mjs"].baca, ["x.js", "y.py"]); assert.equal(peta["t/a.test.mjs"].git, true);
  assert.deepEqual(peta["t/b.test.mjs"].baca, ["tetap.js"]);
  gabung(peta, [{uji: "t/a.test.mjs", utama: true, gagal: true, baca: [], dir: [], pdir: []}], 2000);
  assert.equal(peta["t/a.test.mjs"].gagal, 2000);
});

test("uji-pilih + uji-jejak: repo mini, peta tercatat lalu hanya uji terdampak yang jalan", () => {
  const d = mkdtempSync(join(tmpdir(), "pilih-"));
  const git = (...a) => execFileSync("git", a, {cwd: d, encoding: "utf8"}).trim();
  mkdirSync(join(d, "scripts/agents"), {recursive: true}); mkdirSync(join(d, "t")); mkdirSync(join(d, "src")); mkdirSync(join(d, "data"));
  for (const f of ["uji-pilih.mjs", "uji-jejak.mjs"]) writeFileSync(join(d, "scripts/agents", f), readFileSync(join("scripts/agents", f)));
  writeFileSync(join(d, "package.json"), JSON.stringify({scripts: {"uji:x": "node --test --test-concurrency=1 t/*.test.mjs"}}));
  writeFileSync(join(d, "src/a.js"), "export const a = 1;\n"); writeFileSync(join(d, "data/b.json"), "{}"); writeFileSync(join(d, "src/c.txt"), "c");
  writeFileSync(join(d, "t/a.test.mjs"), 'import {test} from "node:test"; import {a} from "../src/a.js"; test("a", () => {});\n');
  writeFileSync(join(d, "t/b.test.mjs"), 'import {test} from "node:test"; import {readFileSync} from "node:fs"; test("b", () => { JSON.parse(readFileSync(new URL("../data/b.json", import.meta.url), "utf8")); });\n');
  writeFileSync(join(d, "t/c.test.mjs"), 'import {test} from "node:test"; import {execFileSync} from "node:child_process"; test("c", () => { execFileSync("cat", ["src/c.txt"]); });\n');
  git("init", "-q"); git("config", "user.email", "a@b.c"); git("config", "user.name", "x"); git("add", "."); git("commit", "-qm", "awal");
  const peta = join(d, "peta.json"), jalan = (...a) => spawnSync("node", ["scripts/agents/uji-pilih.mjs", "uji:x", ...a, "--peta", peta], {cwd: d, encoding: "utf8"});
  const r0 = jalan(); assert.equal(r0.status, 0, r0.stdout + r0.stderr); assert.match(r0.stdout, /PENUH/);
  const p = JSON.parse(readFileSync(peta, "utf8"));
  assert.ok(p["t/a.test.mjs"].baca.includes("src/a.js"), JSON.stringify(p));
  assert.ok(p["t/b.test.mjs"].baca.includes("data/b.json"), JSON.stringify(p));
  assert.ok(p["t/c.test.mjs"].baca.includes("src/c.txt"), JSON.stringify(p));
  const awal = git("rev-parse", "HEAD");
  writeFileSync(join(d, "data/b.json"), '{"x":1}'); git("commit", "-qam", "data");
  const r1 = jalan("--dasar", awal, "--sampai", "HEAD");
  assert.equal(r1.status, 0, r1.stdout + r1.stderr);
  assert.match(r1.stdout, /1 dari 3 uji terdampak/); assert.match(r1.stdout, /t\/b\.test\.mjs: membaca data\/b\.json/);
});

test("pre-push: memindai rahasia, memakai pemilih uji di salinan clone, tanpa worktree dan branch", () => {
  const h = readFileSync(new URL("../.githooks/pre-push", import.meta.url), "utf8").replace(/^#.*$/gm, "");
  assert.match(h, /pindai-rahasia/); assert.match(h, /uji-pilih\.mjs/); assert.match(h, /git clone -q --shared/); assert.doesNotMatch(h, /worktree|checkout -b|git branch/);
  assert.match(JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).scripts.prepare, /core\.hooksPath \.githooks/);
});

/* repo mini: "github" telanjang, "lain" (sesi lain), dan "saya"; wrangler, gh, dan curl palsu supaya produksi tidak tersentuh */
function mini() {
  const d = mkdtempSync(join(tmpdir(), "dorong-")), env = {...process.env, PATH: join(d, "bin") + ":" + process.env.PATH, GIT_AUTHOR_NAME: "x", GIT_AUTHOR_EMAIL: "a@b.c", GIT_COMMITTER_NAME: "x", GIT_COMMITTER_EMAIL: "a@b.c", BUILDS: "success", KODE: "200", TUNGGU: ""};
  const git = (di, ...a) => execFileSync("git", a, {cwd: join(d, di), encoding: "utf8", env, stdio: ["ignore", "pipe", "pipe"]}).trim();
  mkdirSync(join(d, "bin")); mkdirSync(join(d, "saya/scripts/agents"), {recursive: true}); mkdirSync(join(d, "saya/migrations"));
  const palsu = (f, isi) => writeFileSync(join(d, "bin", f), "#!/bin/sh\n" + isi + "\n", {mode: 0o755});
  palsu("gh", 'echo "2020-01-01T00:00:00Z failure"; echo "$(date -u +%Y-%m-%dT%H:%M:%SZ) $BUILDS"'); // baris pertama = build cabang yang gagal sebelum push ini
  palsu("curl", 'printf %s "$KODE"'); palsu("sleep", ":");
  writeFileSync(join(d, "saya/scripts/agents/dorong.sh"), readFileSync(new URL("../scripts/agents/dorong.sh", import.meta.url)));
  writeFileSync(join(d, "saya/a.txt"), "1\n"); writeFileSync(join(d, "saya/.gitignore"), "node_modules\n");
  const w = join(d, "saya/node_modules/wrangler/bin"); mkdirSync(w, {recursive: true});
  writeFileSync(join(w, "wrangler.js"), 'require("fs").appendFileSync(process.env.LOG, process.argv.slice(2).join(" ") + "\\n"); console.log(process.env.TUNGGU);');
  env.LOG = join(d, "log"); writeFileSync(env.LOG, "");
  execFileSync("git", ["init", "-q", "--bare", "-b", "main", join(d, "github")], {env}); git("saya", "init", "-q", "-b", "main"); git("saya", "add", "."); git("saya", "commit", "-qm", "awal");
  git("saya", "remote", "add", "origin", join(d, "github")); git("saya", "push", "-q", "origin", "main"); execFileSync("git", ["clone", "-q", join(d, "github"), join(d, "lain")], {env});
  const tulis = (di, f, isi) => { writeFileSync(join(d, di, f), isi); git(di, "add", "."); git(di, "commit", "-qm", f); };
  return {git, tulis, log: () => readFileSync(env.LOG, "utf8"), jalan: (x = {}, ...a) => { const r = spawnSync("sh", ["scripts/agents/dorong.sh", ...a], {cwd: join(d, "saya"), encoding: "utf8", env: {...env, ...x}}); return {status: r.status, teks: r.stdout + r.stderr}; }};
}
test("dorong: main yang tertinggal digabung dulu, terdorong, menunggu tayang, dan situs diperiksa", () => {
  const m = mini(); m.tulis("lain", "b.txt", "2"); m.git("lain", "push", "-q", "origin", "main"); m.tulis("saya", "c.txt", "3");
  const r = m.jalan(); assert.equal(r.status, 0, r.teks); assert.match(r.teks, /Digabung dulu[\s\S]*Situs sehat/);
  assert.equal(m.git("saya", "rev-parse", "HEAD"), m.git("github", "rev-parse", "main")); assert.equal(m.log(), "", "Workers Builds yang menerbitkan, bukan wrangler");
});
test("dorong DITOLAK: bentrok (folder kerja utuh), cabang selain main, dan migrasi yang belum diterapkan", () => {
  const m = mini(), awal = m.git("github", "rev-parse", "main"); m.git("saya", "checkout", "-qb", "lain"); assert.equal(m.jalan().status, 1); m.git("saya", "checkout", "-q", "main");
  m.tulis("saya", "migrations/0099_x.sql", "select 1;"); let r = m.jalan({TUNGGU: "0099_x.sql"}); assert.equal(r.status, 1); assert.match(r.teks, /belum diterapkan[\s\S]*0099_x\.sql/); assert.equal(m.git("github", "rev-parse", "main"), awal);
  assert.equal(m.jalan({}, "periksa").status, 0); assert.equal(m.git("github", "rev-parse", "main"), awal, "periksa tidak boleh mendorong");
  m.tulis("lain", "a.txt", "lain\n"); m.git("lain", "push", "-q", "origin", "main"); m.tulis("saya", "a.txt", "saya\n"); const h = m.git("saya", "rev-parse", "HEAD");
  r = m.jalan(); assert.equal(r.status, 1); assert.match(r.teks, /Bentrok di:\s+a\.txt/); assert.equal(m.git("saya", "rev-parse", "HEAD"), h); assert.equal(m.git("saya", "status", "--porcelain"), "");
});
test("dorong: build gagal dilaporkan gagal; situs 5xx sesudah tayang dikembalikan ke versi sebelumnya", () => {
  let m = mini(); m.tulis("saya", "c.txt", "3"); let r = m.jalan({BUILDS: "failure"}); assert.equal(r.status, 1); assert.match(r.teks, /Workers Builds: failure/); assert.equal(m.log(), "");
  m = mini(); m.tulis("saya", "c.txt", "3"); r = m.jalan({KODE: "503"}); assert.equal(r.status, 1); assert.match(m.log(), /^rollback -y/);
});
test("pindai-rahasia: kunci di commit menolak push tanpa mencetak isinya", () => {
  const m = mini(), k = "gh" + "p_" + "a1B2".repeat(9), f = new URL("../.githooks/pindai-rahasia", import.meta.url).pathname; m.tulis("saya", "d.txt", k);
  const cwd = m.git("saya", "rev-parse", "--show-toplevel"), r = spawnSync("sh", [f, "origin/main"], {cwd, encoding: "utf8"});
  assert.equal(r.status, 1); assert.match(r.stdout, /d\.txt/); assert.ok(!r.stdout.includes(k));
  assert.equal(spawnSync("sh", [f, "HEAD"], {cwd}).status, 0);
});

/* hook sungguhan di repo mini: tanpa uji-pilih ia jatuh ke `npm run uji`, yang di sini hanya mencatat bahwa ia jalan */
function berhook() {
  const m = mini(), di = m.git("saya", "rev-parse", "--show-toplevel"), umum = join(di, ".git");
  mkdirSync(join(di, ".githooks"));
  for (const f of ["pre-push", "pindai-rahasia"]) writeFileSync(join(di, ".githooks", f), readFileSync(new URL(`../.githooks/${f}`, import.meta.url)), {mode: 0o755});
  m.tulis("saya", "package.json", JSON.stringify({scripts: {uji: "echo '# pass 1'"}})); m.git("saya", "config", "core.hooksPath", ".githooks");
  return {...m, di, umum, dorong: (x = {}) => { const r = spawnSync("git", ["push", "origin", "main"], {cwd: di, encoding: "utf8", timeout: 60e3, env: {...process.env, ...x}}); return {status: r.status, teks: r.stdout + r.stderr}; }};
}
test("dorong: uji yang gagal tidak diulang; jaringan putus dicoba sekali lagi tanpa menguji ulang", () => {
  const m = berhook(), n = join(m.umum, "hitung"), kali = () => (existsSync(n) ? readFileSync(n, "utf8").length : 0), uji = (k) => m.tulis("saya", "package.json", JSON.stringify({scripts: {uji: `printf x >> '${n}'; exit ${k}`}}));
  uji(1); let r = m.jalan(); assert.equal(r.status, 1, r.teks); assert.equal(kali(), 1, "uji yang gagal dijalankan dua kali"); assert.doesNotMatch(r.teks, /HTTP\/1\.1/);
  const h = join(m.git("github", "rev-parse", "--absolute-git-dir"), "hooks"); mkdirSync(h, {recursive: true}); writeFileSync(join(h, "pre-receive"), "#!/bin/sh\n[ -f ulang ] || { touch ulang; exit 1; }\n", {mode: 0o755});
  uji(0); r = m.jalan(); assert.equal(r.status, 0, r.teks); assert.match(r.teks, /HTTP\/1\.1[\s\S]*Situs sehat/); assert.equal(kali(), 2, "uji yang sudah lolos diulang");
});
const mati = () => { const r = spawnSync("sh", ["-c", "echo $$"], {encoding: "utf8"}); return r.stdout.trim(); };
test("pre-push: uji jalan sebelum push, dan kunci milik proses yang sudah mati diambil alih tanpa menunggu", () => {
  const m = berhook(), kunci = join(m.umum, "uji-push.kunci"); mkdirSync(kunci);
  writeFileSync(join(kunci, "waktu"), String(Math.floor(Date.now() / 1000))); writeFileSync(join(kunci, "pid"), mati());
  const r = m.dorong(); assert.equal(r.status, 0, r.teks); assert.match(r.teks, /Menguji commit ini sebelum didorong[\s\S]*# pass 1/); assert.doesNotMatch(r.teks, /menunggu giliran/);
  assert.equal(m.git("saya", "rev-parse", "HEAD"), m.git("github", "rev-parse", "main")); assert.ok(!existsSync(kunci), "kunci dilepas sesudah selesai");
});
test("pre-push DITOLAK: uji gagal tidak pernah sampai ke GitHub", () => {
  const m = berhook(), awal = m.git("github", "rev-parse", "main"); m.tulis("saya", "package.json", JSON.stringify({scripts: {uji: "echo 'not ok 1 - sengaja'; exit 1"}}));
  const r = m.dorong(); assert.notEqual(r.status, 0); assert.match(r.teks, /not ok 1 - sengaja[\s\S]*Push dibatalkan: uji gagal/); assert.equal(m.git("github", "rev-parse", "main"), awal);
});
test("pre-push: hook yang berubah selagi push jalan tidak menggeser sisa skripnya", () => {
  const m = berhook(), hook = join(m.di, ".githooks/pre-push"), sisip = "xx-bukan-perintah\n".repeat(400);
  m.tulis("saya", "ubah.cjs", 'const f = process.env.HOOK, fs = require("fs"); fs.writeFileSync(f, process.env.SISIP + fs.readFileSync(f, "utf8"));');
  m.tulis("saya", "package.json", JSON.stringify({scripts: {uji: "node ubah.cjs"}}));
  const r = m.dorong({HOOK: hook, SISIP: sisip}); assert.equal(r.status, 0, r.teks); assert.doesNotMatch(r.teks, /not found|syntax error/);
  assert.match(readFileSync(hook, "utf8"), /^xx-bukan-perintah/, "hook memang berubah di tengah push");
});
test("pre-push dari aplikasi tanpa node di PATH: dicari lewat shell pemakai; tidak ketemu = ditolak dengan pesan yang jelas", () => {
  const m = berhook(), d = mkdtempSync(join(tmpdir(), "shell-")), awal = m.git("github", "rev-parse", "main"), hook = join(m.di, ".githooks/pre-push");
  // hanya bagian pencari node yang diuji: PATH kosong, shell pemakai diganti skrip yang menjawab folder node (atau tidak menjawab)
  const cari = readFileSync(hook, "utf8").split("\nsh \"$(dirname")[0].replace(/^\{$/m, "") + '\necho "ketemu $(command -v node)"\n', tail = execFileSync("sh", ["-c", "command -v tail"], {encoding: "utf8"}).trim();
  mkdirSync(join(d, "bin")); symlinkSync(tail, join(d, "bin/tail")); writeFileSync(join(d, "ada"), `#!/bin/sh\necho pembuka .zshrc\necho ${dirname(process.execPath)}\n`, {mode: 0o755}); writeFileSync(join(d, "nihil"), "#!/bin/sh\nexit 1\n", {mode: 0o755});
  const jalan = (sh) => spawnSync("/bin/sh", ["-c", cari], {cwd: m.di, encoding: "utf8", env: {PATH: join(d, "bin"), SHELL: join(d, sh)}});
  const ya = jalan("ada"); assert.equal(ya.status, 0, ya.stderr); assert.match(ya.stdout, /^ketemu .*node/m);
  const tidak = jalan("nihil"); assert.equal(tidak.status, 1); assert.match(tidak.stderr, /node tidak ditemukan/); assert.equal(m.git("github", "rev-parse", "main"), awal);
});
