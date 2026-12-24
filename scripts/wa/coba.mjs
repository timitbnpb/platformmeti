#!/usr/bin/env node
// Simulator tanpa WhatsApp dan tanpa jaringan: mesin Worker dijalankan lokal atas public/data (tanpa AI).
// Pakai: node scripts/wa/coba.mjs "provinsi Riau" "agenda"   atau tanpa argumen untuk mengetik baris demi baris.
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline/promises";
import { waTanya } from "../../src/wa.js";
import { buatBot } from "./perintah.mjs";

const PUB = new URL("../../public", import.meta.url).href;
const env = {
  ASSETS: { fetch: async (r) => { try { return new Response(readFileSync(new URL(PUB + new URL(r.url).pathname))); } catch { return new Response("", { status: 404 }); } } },
  DB: { prepare: () => ({ bind: () => ({ first: async () => ({ jumlah: 1 }) }) }) },   // batas laju tidak disimulasikan
};
const rumah = mkdtempSync(join(tmpdir(), "meti-wa-"));
writeFileSync(join(rumah, "nomor.json"), '["0800000000"]');
const bot = buatBot({ rumah, tanya: (teks, dari) => waTanya(env, { teks, dari }, "https://direktori.metiires.or.id"), log: console.error });
const coba = async (t) => console.log(`> ${t}\n${await bot.jawab("0800000000", t)}\n`);

try {
  if (process.argv.length > 2) for (const t of process.argv.slice(2)) await coba(t);
  else {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    for await (const t of rl) await coba(t);
  }
} finally { rmSync(rumah, { recursive: true, force: true }); }
