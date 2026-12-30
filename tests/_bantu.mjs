// Bantu uji bersama: D1 LOKAL NYATA (Miniflare/workerd), bukan mock.
// buatEnv() -> { env, tutup } (via wrangler getPlatformProxy) dengan env.DB berisi semua migrations/*.sql yang sudah diterapkan.
import { getPlatformProxy } from "wrangler";
import { Pool } from "undici";
import { constants, cpSync, existsSync, readdirSync, readFileSync, mkdtempSync, renameSync, writeFileSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const AKAR = join(dirname(fileURLToPath(import.meta.url)), "..");

// Tiap permintaan ke D1 lokal memakai sambungan baru. Bawaannya dipakai ulang, dan di laptop yang macet lebih dari 5 detik workerd sudah menutupnya
// lebih dulu, lalu uji gagal acak: "fetch failed", ECONNRESET (RANJAU-DEPLOY.md R-29).
const kirim = Pool.prototype.dispatch;
Pool.prototype.dispatch = function (o, h) { return kirim.call(this, { ...o, reset: true }, h); };

// D1.exec() memecah per baris, jadi pecah sendiri: akhiri pernyataan di ";" paling ujung baris,
// kecuali di dalam badan TRIGGER (sampai baris "END;").
export function pecahSql(sql) {
  const hasil = [];
  let buf = "";
  for (const mentah of sql.split("\n")) {
    const baris = mentah.replace(/--.*$/, "").trimEnd();
    if (!baris.trim()) continue;
    buf += (buf ? "\n" : "") + baris;
    const trigger = /CREATE\s+TRIGGER/i.test(buf);
    if (baris.endsWith(";") && (!trigger || /\bEND;$/i.test(baris))) {
      hasil.push(buf);
      buf = "";
    }
  }
  if (buf.trim()) hasil.push(buf);
  return hasil;
}

export async function terapkanMigrasi(db) {
  const dir = join(AKAR, "migrations");
  const berkas = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
  for (const f of berkas) {
    const s = pecahSql(readFileSync(join(dir, f), "utf8"));
    if (s.length) await db.batch(s.map((x) => db.prepare(x)));   // satu berkas satu transaksi, sama dengan penerapan di produksi
  }
  return berkas;
}

async function bukaBasis(dir) {
  const cfg = join(dir, "wrangler.jsonc");
  writeFileSync(cfg, JSON.stringify({
    name: "uji", main: "x.js", compatibility_date: "2026-11-01",
    d1_databases: [{ binding: "DB", database_name: "uji", database_id: "00000000-0000-0000-0000-000000000000" }],
  }));
  return getPlatformProxy({ configPath: cfg, persist: { path: join(dir, "state") } });
}

// Basis yang sudah dimigrasi dibuat sekali lalu disalin tiap uji (RANJAU-DEPLOY.md R-29). Namanya memuat isi migrations/, versi alat, dan hari,
// jadi migrasi yang berubah selalu dijalankan ulang dan jam pada baris bawaannya tidak pernah lebih tua dari sehari.
async function basisJadi() {
  const m = join(AKAR, "migrations"), h = createHash("sha256").update(readFileSync(join(AKAR, "package-lock.json")));
  for (const f of readdirSync(m).filter((x) => x.endsWith(".sql")).sort()) h.update(f).update(readFileSync(join(m, f)));
  const jadi = join(tmpdir(), `jm-basis-${new Date().toISOString().slice(0, 10)}-${h.digest("hex").slice(0, 16)}`);
  if (existsSync(jadi)) return jadi;
  const kerja = mkdtempSync(join(tmpdir(), "jm-basis-kerja-")), p = await bukaBasis(kerja);
  try { await terapkanMigrasi(p.env.DB); } finally { await p.dispose(); }
  try { renameSync(kerja, jadi); } catch { rmSync(kerja, { recursive: true, force: true }); }   // proses uji lain lebih dulu selesai: pakai miliknya
  return jadi;
}

export async function buatEnv({ migrasi = true, tambahan = {} } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "jm-uji-"));
  if (migrasi) cpSync(join(await basisJadi(), "state"), join(dir, "state"), { recursive: true, mode: constants.COPYFILE_FICLONE });
  const proxy = await bukaBasis(dir);
  const DB = proxy.env.DB;
  const env = {
    DB,
    IP_SALT: "garam-uji-tetap",
    D1_BATAS_MS: 60_000,   // mesin padat: D1 lokal yang lambat bukan D1 mati; pemutusnya diuji sendiri di tahan-gangguan.test.mjs
    ASSETS: { fetch: async (req) => new Response("aset:" + new URL(req.url).pathname, { status: 200 }) },
    ...tambahan,
  };
  return { env, tutup: async () => { await proxy.dispose(); rmSync(dir, { recursive: true, force: true }); } };
}

// Permintaan buatan. Origin default sama-situs; kirim { origin: null } untuk menghapusnya.
export function minta(jalur, { metode = "GET", badan, cookie, origin = "https://uji.test", ip = "203.0.113.7", header = {} } = {}) {
  const h = { ...header };
  if (badan !== undefined) h["content-type"] = "application/json";
  if (cookie) h.cookie = cookie;
  if (origin) h.origin = origin;
  if (ip) h["cf-connecting-ip"] = ip;
  if (metode !== "GET" && metode !== "HEAD") h["x-pb"] = h["x-pb"] ?? "1";
  return new Request("https://uji.test" + jalur, {
    method: metode,
    headers: h,
    body: badan === undefined ? undefined : typeof badan === "string" ? badan : JSON.stringify(badan),
  });
}

export const ambilCookie = (res, nama = "sesi") => {
  const s = res.headers.getSetCookie?.() ?? [res.headers.get("set-cookie")];
  const c = s.find((x) => x && x.startsWith(nama + "="));
  return c ? c.split(";")[0] : null;
};

// Sesi palsu untuk uji bermock tanpa D1: seluruh situs di balik login, jadi permintaan butuh cookie sah.
// DB palsu hanya menjawab bacaSesi (satu .first()); jangan dipakai bila uji menyentuh D1 lain.
export const COOKIE_PALSU = "sesi=" + "a".repeat(64);
export const DB_SESI_PALSU = { prepare: () => ({ bind: () => ({ first: async () => ({ id: 1, surel: "x@uji.test", nama: "Uji", peran: "anggota", cakupan_prov: null, bahasa: "id", status: "aktif", wajib_ganti: 0, sampai: 9999999999 }) }) }) };
