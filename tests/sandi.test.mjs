// sandi.js (JM-B02): PBKDF2-SHA256, garam 16 byte, waktu tetap. S5 menjalankannya DI workerd (bukan hanya Node).
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { unstable_dev } from "wrangler";
import { hashSandi, cocokSandi, hashPalsu, sandiSah, perluRehash, ITERASI_TARGET } from "../src/sandi.js";
import { samaTetap } from "../src/util.js";

const SRC = join(dirname(fileURLToPath(import.meta.url)), "..", "src");

test("S1 hash: bentuk cocok kolom D1 (hash 64 hex, garam 32 hex, iterasi >= 100000)", async () => {
  const h = await hashSandi("sandi-panjang-benar");
  assert.match(h.hash, /^[0-9a-f]{64}$/);
  assert.match(h.garam, /^[0-9a-f]{32}$/);
  assert.ok(h.iterasi >= 100000);
  assert.notEqual(h.hash, "sandi-panjang-benar");
});

test("S2 bukan sha256(garam+sandi) dan garam acak per hash", async () => {
  const a = await hashSandi("sandi-panjang-benar"), b = await hashSandi("sandi-panjang-benar");
  assert.notEqual(a.garam, b.garam);
  assert.notEqual(a.hash, b.hash);
  const { createHash } = await import("node:crypto");
  assert.notEqual(a.hash, createHash("sha256").update(a.garam + "sandi-panjang-benar").digest("hex"));
});

test("S3 cocokSandi: benar true, salah false, iterasi lain false", async () => {
  const h = await hashSandi("sandi-panjang-benar");
  assert.equal(await cocokSandi("sandi-panjang-benar", h.hash, h.garam, h.iterasi), true);
  assert.equal(await cocokSandi("sandi-panjang-salah", h.hash, h.garam, h.iterasi), false);
  assert.equal(await cocokSandi("sandi-panjang-benar", h.hash, h.garam, h.iterasi + 1), false);
  assert.equal(await cocokSandi("sandi-panjang-benar", "", h.garam, h.iterasi), false);
});

test("S4 perbandingan waktu tetap: samaTetap tanpa keluar awal, panjang beda false", () => {
  assert.equal(samaTetap("abc", "abc"), true);
  assert.equal(samaTetap("abc", "abd"), false);
  assert.equal(samaTetap("abc", "abcd"), false);
  assert.equal(samaTetap("", ""), true);
  // Dihitung, bukan diukur dengan jam (rasio waktu berayun 0,38 sampai 2,5 di CI dan Mac sibuk): tiap byte kedua sisi harus dibaca, di mana pun bedanya. Keluar awal = bacaan lebih sedikit.
  const Asli = globalThis.TextEncoder; let baca = 0;
  const hitung = (x, y) => { baca = 0; const h = samaTetap(x, y); return [h, baca]; };
  globalThis.TextEncoder = class { encode(s) { return new Proxy(new Asli().encode(s), { get(t, k) { if (typeof k === "string" && /^\d+$/.test(k)) baca++; return t[k]; } }); } };
  try {
    const A = "a".repeat(64);
    assert.deepEqual(hitung(A, A), [true, 128], "sama: 64 byte x 2 sisi");
    for (const i of [0, 1, 31, 62, 63]) assert.deepEqual(hitung(A, A.slice(0, i) + "b" + A.slice(i + 1)), [false, 128], `beda di byte ${i}: semua byte tetap dibaca`);
    assert.deepEqual(hitung(A, "b"), [false, 128], "panjang beda: tetap sepanjang yang terpanjang");
  } finally { globalThis.TextEncoder = Asli; }
});

test("S4b hashPalsu menghitung PBKDF2 penuh (bukan jalan pintas)", async () => {
  const t = performance.now();
  await hashPalsu("apa-saja-12345");
  const palsu = performance.now() - t;
  const t2 = performance.now();
  await hashSandi("apa-saja-12345");
  assert.ok(palsu > (performance.now() - t2) * 0.3, "hashPalsu terlalu cepat");
});

test("S6 kebijakan sandi 12 sampai 128, bukan surel", () => {
  assert.equal(sandiSah("pendek", "a@b.id"), false);
  assert.equal(sandiSah("x".repeat(12), "a@b.id"), true);
  assert.equal(sandiSah("x".repeat(129), "a@b.id"), false);
  assert.equal(sandiSah("Orang@Contoh.ID", "orang@contoh.id"), false);
  assert.equal(sandiSah(12345678901234, "a@b.id"), false);
  assert.equal(perluRehash(100000), ITERASI_TARGET > 100000);
});

test("S5 di workerd: 210.000 iterasi diterima, hash-verifikasi bulat, bukan-cocok ditolak", { timeout: 120000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), "jm-sandi-"));
  const skrip = join(dir, "w.mjs");
  writeFileSync(skrip, `
    import { hashSandi, cocokSandi } from ${JSON.stringify(join(SRC, "sandi.js"))};
    export default { async fetch() {
      const h = await hashSandi("sandi-panjang-benar");
      return Response.json({ iterasi: h.iterasi, benar: await cocokSandi("sandi-panjang-benar", h.hash, h.garam, h.iterasi),
        salah: await cocokSandi("sandi-panjang-salah", h.hash, h.garam, h.iterasi) });
    } };`);
  const w = await unstable_dev(skrip, { local: true, logLevel: "error", compatibilityDate: "2026-11-01", experimental: { disableExperimentalWarning: true } });
  try {
    const r = await (await w.fetch("/")).json();
    assert.equal(r.benar, true);
    assert.equal(r.salah, false);
    assert.ok(r.iterasi >= 100000 && r.iterasi <= ITERASI_TARGET);
    console.log("# workerd iterasi diterima:", r.iterasi);
  } finally { await w.stop(); rmSync(dir, { recursive: true, force: true }); }
});

test("S4c hashPalsu tidak melempar saat runtime menolak iterasi di atas 100000 (surel tak dikenal harus 401, bukan 500)", async (t) => {
  const asli = crypto.subtle.deriveBits.bind(crypto.subtle);
  const dipakai = [];
  t.mock.method(crypto.subtle, "deriveBits", async (algo, kunci, panjang) => {
    dipakai.push(algo.iterations);
    if (algo.iterations > 100000) throw new DOMException("Pbkdf2 failed", "NotSupportedError");
    return asli(algo, kunci, panjang);
  });
  const segar = await import("../src/sandi.js?batas-produksi");
  await assert.doesNotReject(segar.hashPalsu("apa-saja-12345"));
  assert.deepEqual(dipakai, [210000, 100000]);
  assert.equal(segar.iterasiAktif(), 100000);
});
