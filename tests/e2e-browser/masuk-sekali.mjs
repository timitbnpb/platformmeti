// globalSetup: masuk SEKALI per akun (laju masuk dibatasi per IP, jadi jangan masuk per worker). Cookie disimpan di outputDir untuk asap.spec.mjs.
import { request } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const BERKAS_KUE = join(process.env.E2E_HASIL || join(dirname(fileURLToPath(import.meta.url)), "../../.wrangler/e2e-browser-hasil"), "kue-asap.json");

export default async function () {
  if (!process.env.E2E_SANDI) return;
  const hasil = {};
  for (const [peran, surel] of [["anggota", "anggota.contoh@example.org"], ["super", "super.contoh@example.org"]]) {
    const ctx = await request.newContext({ baseURL: process.env.E2E_DASAR });
    const r = await ctx.post("/api/masuk", { data: { surel, sandi: process.env.E2E_SANDI }, headers: { origin: process.env.E2E_DASAR, "x-pb": "1" } });
    if (!r.ok()) throw new Error(`SETUP: masuk ${peran} gagal (${r.status()})`);
    hasil[peran] = (await ctx.storageState()).cookies.filter((c) => c.name === "sesi");
    await ctx.dispose();
  }
  mkdirSync(dirname(BERKAS_KUE), { recursive: true });
  writeFileSync(BERKAS_KUE, JSON.stringify(hasil), { mode: 0o600 });
}
