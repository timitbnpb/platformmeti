// Batas ukuran unduhan saat halaman pertama dibuka di layar ponsel, tanpa digulir. Hanya berkas dari server sendiri; ubin peta luar tidak dihitung.
// Batas hanya boleh turun. Bila gagal: muat data atau peta saat dibutuhkan (saatDekat di inti/umum.js), atau pakai versi ?ringkas.
import { test, expect } from "@playwright/test";
import { readFileSync, readdirSync } from "node:fs";
import { BERKAS_KUE } from "./masuk-sekali.mjs";

const SANDI = process.env.E2E_SANDI, BATAS_KB = 1600, MEDIAN_KB = 500;
test.skip(!SANDI, "jalankan lewat npm run uji:browser");
const LEWATI = /^(404|offline|masuk|aktivasi|ganti|kta_v|sertifikat_v|admin)/;

test("unduhan awal tiap halaman di bawah batas, tanpa kamus penuh", async ({ browser }) => {
  test.setTimeout(240000);
  const kue = JSON.parse(readFileSync(BERKAS_KUE, "utf8")).anggota, hasil = [], salah = [];
  const antre = readdirSync(new URL("../../public", import.meta.url)).filter((f) => f.endsWith(".html") && !LEWATI.test(f)).map((f) => "/" + f.replace(/(^index)?\.html$/, ""));
  const pekerja = async () => {
    for (let h; (h = antre.shift()); ) {
      const k = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" }); // konteks baru: tanpa cache
      await k.addCookies(kue);
      const p = await k.newPage(), c = await k.newCDPSession(p), url = {};
      let kb = 0;
      await c.send("Network.enable");
      c.on("Network.requestWillBeSent", (e) => { url[e.requestId] = new URL(e.request.url); });
      c.on("Network.loadingFinished", (e) => {
        const u = url[e.requestId];
        if (!u || !/^(localhost|127\.0\.0\.1)$/.test(u.hostname)) return;
        kb += e.encodedDataLength / 1024;
        if (/^\/i18n\/\w+\.json$/.test(u.pathname)) salah.push(`${h}: kamus penuh ${u.pathname}`); // ada kunci yang tidak ikut kamus halaman
      });
      await p.goto(h);
      await p.waitForLoadState("networkidle", { timeout: 12000 }).catch(() => {});
      hasil.push(kb);
      if (kb > BATAS_KB) salah.push(`${h}: ${Math.round(kb)} KB > ${BATAS_KB}`);
      await k.close();
    }
  };
  await Promise.all([pekerja(), pekerja(), pekerja(), pekerja()]);
  const median = hasil.sort((a, b) => a - b)[hasil.length >> 1];
  console.log("halaman", hasil.length, "median", Math.round(median), "KB, terbesar", Math.round(hasil.at(-1)), "KB");
  expect(salah).toEqual([]);
  expect(median).toBeLessThanOrEqual(MEDIAN_KB);
});
