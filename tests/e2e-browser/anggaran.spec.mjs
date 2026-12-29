// Anggaran kinerja di browser: jumlah permintaan dan byte muatan awal (asal sendiri, sampai jaringan tenang) tidak boleh membengkak.
// Ambang = angka terukur 25 Des 2026 + 10% (Worker lokal, byte di kabel sesudah kompresi); hanya boleh diturunkan. Padanan ukuran berkas: tests/anggaran-kinerja.test.mjs.
// Cetak angka sekarang: E2E_UKUR=1 npm run uji:browser -- anggaran.spec.mjs
import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { BERKAS_KUE } from "./masuk-sekali.mjs";

test.skip(!process.env.E2E_SANDI, "jalankan lewat npm run uji:browser");
const kue = process.env.E2E_SANDI ? JSON.parse(readFileSync(BERKAS_KUE, "utf8")) : {};

/** Catat permintaan asal sendiri yang selesai: [{ jalur, byte }] (byte = ukuran di kabel menurut CDP). */
async function catat(page) {
  const cdp = await page.context().newCDPSession(page), url = new Map(), selesai = [];
  await cdp.send("Network.enable");
  cdp.on("Network.requestWillBeSent", (e) => url.set(e.requestId, e.request.url));
  cdp.on("Network.loadingFinished", (e) => { const u = new URL(url.get(e.requestId) || "x:/"); if (u.origin === process.env.E2E_DASAR) selesai.push({ jalur: u.pathname, byte: e.encodedDataLength }); });
  return selesai;
}
const jumlah = (a) => a.reduce((n, x) => n + x.byte, 0);
const tenang = (page) => page.waitForLoadState("networkidle").catch(() => {});

// [jalur, masuk?, maks permintaan, maks byte]
const AWAL = [
  ["/masuk", false, 35, 350_000], // terukur 29 Des 2026: 337.600 B lewat Chrome lokal (REKOMENDASI-150 97: foto 480, tanda METI kecil); sebelumnya 906.186 B
  ["/", true, 81, 439_000], // terukur 73 permintaan, 398.613 B
  ["/direktori", true, 105, 1_205_000], // terukur 100 permintaan, 1.094.801 B (riset.json 419 KB baru diunduh saat tabnya dibuka)
  ["/risiko", true, 101, 918_000], // terukur 92 permintaan, 833.937 B (organisasi.json menunggu tabel didekati)
];
for (const [jalur, masuk, maksN, maksB] of AWAL) {
  test(`muatan awal ${jalur}`, async ({ page }) => {
    if (masuk) await page.context().addCookies(kue.anggota);
    const s = await catat(page);
    expect((await page.goto(jalur, { waitUntil: "load" })).status()).toBe(200);
    await tenang(page);
    if (process.env.E2E_UKUR) console.log(`UKUR ${jalur}: ${s.length} permintaan, ${jumlah(s)} B`);
    expect(s.length, "penjaga: pencatat menangkap permintaan").toBeGreaterThan(3);
    expect(s.length, `jumlah permintaan ${jalur}`).toBeLessThanOrEqual(maksN);
    expect(jumlah(s), `byte muatan awal ${jalur}`).toBeLessThanOrEqual(maksB);
  });
}

test("kamus istilah: tautan langsung hanya mengunduh indeks + satu potongan, bukan istilah.json utuh", async ({ page }) => {
  await page.context().addCookies(kue.anggota);
  const s = await catat(page);
  await page.goto("/panduan#istilah-ruptl", { waitUntil: "load" });
  await expect(page.locator("#ruptl.jm-is-sorot .jm-is-arti")).toContainText(/\S{3}/);
  await tenang(page);
  const data = s.filter((x) => x.jalur.startsWith("/data/istilah"));
  if (process.env.E2E_UKUR) console.log(`UKUR istilah: ${data.map((x) => x.jalur.slice(14) + "=" + x.byte).join(" ")} jumlah ${jumlah(data)} B`);
  expect(data.map((x) => x.jalur)).not.toContain("/data/istilah.json");
  expect(data.filter((x) => /\/p-\d+\.json$/.test(x.jalur)).length, "potongan rincian").toBe(1);
  expect(jumlah(data), "byte data kamus").toBeLessThanOrEqual(51_000) /* terukur 46.411 B; istilah.json utuh 300.179 B gzip */;
  // klik halaman berikut: chrome paginasi berubah seketika, kartu menyusul; interaksi di bawah 200 ms (INP)
  const lama = await page.evaluate(() => new Promise((ok) => {
    new PerformanceObserver((l) => ok(Math.max(...l.getEntries().map((e) => e.duration)))).observe({ type: "event", durationThreshold: 16, buffered: false });
    setTimeout(() => ok(0), 1500); // tanpa entri = di bawah 16 ms
    document.querySelector("#isPag button[data-hal]:not([aria-current])").click();
  }));
  expect(lama, "durasi interaksi klik paginasi (ms)").toBeLessThan(200);
});

test("kembaran: kartu gardu hanya mengunduh satu ember fakta, bukan objek-fakta.json utuh", async ({ page }) => {
  await page.context().addCookies(kue.anggota);
  const s = await catat(page);
  await page.goto("/jaringan?tab=peta&fokus=gi_r17905075", { waitUntil: "load" });
  await expect(page.locator(".kj-semua table tr").first()).toBeAttached({ timeout: 20000 });
  await tenang(page);
  const k = s.filter((x) => x.jalur.startsWith("/data/kembaran/"));
  if (process.env.E2E_UKUR) console.log(`UKUR kembaran: ${k.map((x) => x.jalur.slice(15) + "=" + x.byte).join(" ")}`);
  expect(k.map((x) => x.jalur)).not.toContain("/data/kembaran/objek-fakta.json");
  expect(k.map((x) => x.jalur)).not.toContain("/data/kembaran/objek-inti.json");
  const fakta = k.filter((x) => x.jalur.startsWith("/data/kembaran/fakta/"));
  expect(fakta.map((x) => x.jalur)).toEqual(["/data/kembaran/fakta/gi-5.json"]);
  expect(jumlah(fakta), "byte fakta kartu").toBeLessThanOrEqual(5_700) /* terukur 5.161 B; objek-fakta.json utuh 146.309 B gzip */;
});
