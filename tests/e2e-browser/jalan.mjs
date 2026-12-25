#!/usr/bin/env node
// Uji e2e BROWSER (Playwright + Chromium) terhadap Worker LOKAL sungguhan: wrangler dev --local, D1 lokal dimigrasi + seed fiktif.
// Tidak ikut `npm run uji` (node --test tidak menangkap *.spec.mjs). Jalankan: npm run uji:browser
// Tidak menyentuh D1/R2 remote. Sandi, IP_SALT, TOTP_RAHASIA, dan KOTAK_RAHASIA acak per proses, tidak dicetak, tidak ditulis ke repo.
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { createServer } from "node:net";
import { mkdirSync, rmSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const AKAR = join(dirname(fileURLToPath(import.meta.url)), "../..");
const sh = (args) => spawnSync("npx", args, { cwd: AKAR, encoding: "utf8", maxBuffer: 64 << 20 }); // wrangler mencetak ulang tabel semua migrasi untuk tiap migrasi: 74 berkas sudah lewat 1 MB bawaan
const wajib = (r, apa) => {
  if (r.status !== 0) { console.error(`SETUP GAGAL (${apa}${r.error ? ", " + r.error.code : ""}), bukan asersi uji:\n${r.stdout ?? ""}${r.stderr ?? ""}`); process.exit(2); }
};
const bebas = () => new Promise((ok) => {
  const s = createServer().listen(0, "127.0.0.1", () => { const p = s.address().port; s.close(() => ok(p)); });
});
const q = (s) => `'${String(s).replaceAll("'", "''")}'`;

const SANDI = randomBytes(12).toString("hex");
const kerja = mkdtempSync(join(tmpdir(), "jm-e2e-"));
const NEGARA = process.env.E2E_NEGARA || join(kerja, "negara"), HASIL = join(AKAR, `.wrangler/e2e-browser-hasil/${process.pid}`); // per proses: dua jalan bersamaan tidak saling menghapus D1 dan kue
mkdirSync(NEGARA, { recursive: true });

wajib(sh(["wrangler", "d1", "migrations", "apply", "jaringan-meti", "--local", "--persist-to", NEGARA]), "migrasi D1 lokal");

// seed fiktif (scripts/mesin/seed_lokal.mjs: example.org, "(contoh)") + satu akun anggota fiktif untuk uji peran
const { bangunSql } = await import(pathToFileURL(join(AKAR, "scripts/mesin/seed_lokal.mjs")).href);
const { hashSandi } = await import(pathToFileURL(join(AKAR, "src/sandi.js")).href);
const h = await hashSandi(SANDI);
const sql = (await bangunSql({ sandi: SANDI })) +
  `INSERT OR IGNORE INTO akun (surel,nama,peran,status,garam,sandi,iterasi,bahasa) VALUES ('anggota.contoh@example.org','Anggota Lokal (contoh)','anggota','aktif',${q(h.garam)},${q(h.hash)},${h.iterasi},'id');\n` +
  // akun tersendiri untuk totp.spec.mjs: mengaktifkan masuk dua langkah di akun anggota/super akan mematahkan masuk-sekali.mjs dan alur.spec.mjs
  `INSERT OR IGNORE INTO akun (surel,nama,peran,status,garam,sandi,iterasi,bahasa) VALUES ('totp.contoh@example.org','Dua Langkah Lokal (contoh)','anggota','aktif',${q(h.garam)},${q(h.hash)},${h.iterasi},'id');\n`;
const berkasSql = join(kerja, "seed.sql");
writeFileSync(berkasSql, sql, { mode: 0o600 });
wajib(sh(["wrangler", "d1", "execute", "jaringan-meti", "--local", "--persist-to", NEGARA, "--file", berkasSql]), "seed D1 lokal");

// Potret direktori (R2 lokal): /api/direktori/potret/* membaca R2, bukan D1. 30 organisasi fiktif (> 24 per halaman) supaya paginasi punya halaman 2.
const orgs = Array.from({ length: 30 }, (_, i) => {
  const n = String(i + 1).padStart(2, "0");
  return { id: `contoh-${n}`, nama: `Lembaga Energi Contoh ${n} (contoh)`, kategori: { kode: "swasta" }, situs: `https://contoh-${n}.example.org`, lokasi: { provinsi: "DKI Jakarta", kota: "Jakarta" }, diperiksa: "2026-12-01" };
});
const potret = { organisasi: { baris: orgs, dibangun_pada: "2026-12-01" }, orang: { baris: [], dibangun_pada: "2026-12-01" }, ringkas: { dibangun_pada: "2026-12-01" } };
for (const [benda, isi] of Object.entries(potret)) {
  const f = join(kerja, `${benda}.json`);
  writeFileSync(f, JSON.stringify(isi));
  wajib(sh(["wrangler", "r2", "object", "put", `jaringan-meti/potret/publik/${benda}.json`, "--local", "--persist-to", NEGARA, "--file", f, "--content-type", "application/json"]), `R2 lokal ${benda}`);
}

const envBerkas = join(kerja, "env");
writeFileSync(envBerkas, `IP_SALT=${randomBytes(24).toString("hex")}\nTOTP_RAHASIA=${randomBytes(24).toString("hex")}\nKOTAK_RAHASIA=${randomBytes(24).toString("hex")}\n`, { mode: 0o600 });
const port = await bebas();
const pekerja = spawn("npx", ["wrangler", "dev", "--local", "--port", String(port), "--persist-to", NEGARA, "--env-file", envBerkas, "--log-level", "warn"], {
  cwd: AKAR, stdio: ["ignore", "inherit", "inherit"], detached: true,
  // tanpa pengawas berkas: di macOS wrangler membuka satu berkas per aset (sampai 9.600), tiga server bersamaan menghabiskan jatah sistem
  env: { ...process.env, CHOKIDAR_USEPOLLING: "1", CHOKIDAR_INTERVAL: "86400000" },
});
const tutup = () => { try { process.kill(-pekerja.pid, "SIGTERM"); } catch {} rmSync(kerja, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); };
process.on("SIGINT", () => { tutup(); process.exit(130); });

const dasar = `http://127.0.0.1:${port}`;
let siap = false;
for (let i = 0; i < 480 && !siap; i++) {
  try { siap = (await fetch(dasar + "/masuk")).ok; } catch {}
  if (!siap) await new Promise((r) => setTimeout(r, 500));
}
if (!siap) { console.error("SETUP GAGAL (wrangler dev tidak siap dalam 240 dtk), bukan asersi uji"); tutup(); process.exit(2); }

const uji = spawnSync("npx", ["playwright", "test", "-c", "tests/e2e-browser/playwright.config.mjs", ...process.argv.slice(2)], {
  cwd: AKAR, stdio: "inherit", env: { ...process.env, E2E_DASAR: dasar, E2E_SANDI: SANDI, E2E_HASIL: HASIL },
});
tutup();
if (uji.status === 0) rmSync(HASIL, { recursive: true, force: true }); // yang gagal ditinggal untuk diperiksa
process.exit(uji.status ?? 1);
