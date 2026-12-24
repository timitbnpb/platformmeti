// PWA di peramban nyata terhadap Worker lokal (G45-1604, verifikasi D19): service worker dan manifest di balik sesi.
// Menegaskan: tanpa sesi /sw.js, manifest, dan /offline.html dialihkan ke /masuk sehingga pemasangan ditolak peramban;
// dengan sesi terpasang; cache hanya berisi kerangka (tanpa /api/, tanpa halaman bertoken); navigasi offline jatuh ke /offline.html;
// pembaruan tanpa sesi gagal dan service worker lama tetap dipakai; /masuk tanpa sesi dan keluar akun membersihkan perangkat.
import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { BERKAS_KUE } from "./masuk-sekali.mjs";

test.skip(!process.env.E2E_SANDI, "jalankan lewat npm run uji:browser");
const kue = process.env.E2E_SANDI ? JSON.parse(readFileSync(BERKAS_KUE, "utf8")) : {};
const BOLEH = /^\/(offline|offline\.js|kta_dompet\.js|tema\.js|i18n\.js|img\/(ikon[^/]*|logo-meti-tanda\.png)|(inti|i18n|fonts)\/[^/]+)$/;

const isiCache = (page) => page.evaluate(async () => {
  const o = [];
  for (const n of await caches.keys()) for (const r of await (await caches.open(n)).keys()) o.push(new URL(r.url).pathname);
  return o;
});
const swSiap = (page) => page.evaluate(async () => {
  await navigator.serviceWorker.ready;
  if (!navigator.serviceWorker.controller) await new Promise((ok) => navigator.serviceWorker.addEventListener("controllerchange", ok, { once: true }));
  return true;
});

test("tanpa sesi: /sw.js, manifest, dan /offline.html dialihkan ke /masuk; pemasangan service worker ditolak", async ({ page }) => {
  for (const j of ["/sw.js", "/manifest.webmanifest", "/offline.html"]) {
    const r = await page.request.get(j, { maxRedirects: 0 });
    expect(r.status(), j).toBe(302);
    expect(r.headers().location, j).toMatch(/^\/masuk\?ke=/);
  }
  await page.goto("/masuk");
  const galat = await page.evaluate(() => navigator.serviceWorker.register("/sw.js").then(() => null, (e) => e.name));
  expect(galat, "skrip di balik pengalihan tidak boleh terpasang").toBeTruthy();
  expect(await page.evaluate(() => navigator.serviceWorker.getRegistrations().then((r) => r.length))).toBe(0);
});

test("dengan sesi: terpasang, cache hanya kerangka, offline, pembaruan tanpa sesi ditolak, bersih saat sesi habis dan saat keluar", async ({ page, context }) => {
  await context.addCookies(kue.anggota);
  await page.goto("/kta");
  await swSiap(page);
  await expect(page.locator('link[rel="manifest"][href="/manifest.webmanifest"][crossorigin="use-credentials"]')).toBeAttached();
  expect(await page.evaluate(() => fetch("/manifest.webmanifest", { credentials: "include" }).then((r) => r.ok && !r.redirected && r.json()).then((m) => m.id))).toBe("/");

  // halaman biasa (memanggil /api/*) dan halaman bertoken: tidak satu pun boleh tersimpan
  await page.goto("/direktori"); await page.waitForLoadState("networkidle").catch(() => {});
  await page.goto("/kta/v/1.00000000000000000000000000000000"); await page.waitForLoadState("networkidle").catch(() => {});
  await page.goto("/daftar/lacak"); await page.waitForLoadState("networkidle").catch(() => {});
  const isi = await isiCache(page);
  expect(isi).toContain("/offline");
  expect(isi.filter((p) => !BOLEH.test(p)), "isi cache di luar daftar putih").toEqual([]);

  // sesi habis: pemeriksaan pembaruan ditolak (302), service worker lama tetap aktif dan tetap melayani offline
  await context.clearCookies();
  // pembaruan yang masih berjalan sejak sebelum kuki dihapus digabung peramban dengan panggilan pertama, jadi ditunggu sampai permintaan baru
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.ready.then((r) => r.update().then(() => "ok", () => "ditolak").then((h) => [h, !!r.active])))).toEqual(["ditolak", true]);
  await context.addCookies(kue.anggota);

  // offline: navigasi gagal jatuh ke halaman offline
  await context.setOffline(true);
  await page.goto("/regulasi");
  await expect(page.locator("#judul")).toHaveText("Anda sedang offline");
  await expect(page.locator("#ofKta")).toBeHidden();

  // sambungan kembali: halaman offline memuat ulang sendiri ke tujuan semula
  await context.setOffline(false);
  await expect(page.locator("#panelDaftar")).toBeAttached();

  // Pembaruan DENGAN sesi (versi baru, pemberitahuan, Muat ulang) tidak diuji di sini: Playwright tidak bisa mencegat skrip service worker,
  // dan mengubah public/sw.js dari dalam uji berisiko meninggalkan berkas kotor. Diverifikasi manual pada G45-1604 (catatan tiket).

  // daring tanpa sesi: gerbang D19 tetap berlaku lewat service worker, dan /masuk membersihkan perangkat (sesi habis atau akun berganti)
  await context.clearCookies();
  // kepala.js boleh lebih dulu memuat ulang halaman karena melihat sesi berubah, dan itu membatalkan goto; tujuannya tetap wajib /masuk
  await page.goto("/regulasi").catch((e) => { if (!/ERR_ABORTED|interrupted/.test(e.message)) throw e; });
  await expect(page).toHaveURL(/\/masuk\?ke=%2Fregulasi$/);
  await expect.poll(() => page.evaluate(async () => [(await caches.keys()).length, (await navigator.serviceWorker.getRegistrations()).length])).toEqual([0, 0]);
  await context.addCookies(kue.anggota);
  await page.goto("/kta");
  await swSiap(page);

  // keluar akun: perangkat dibersihkan SEBELUM /api/keluar (rute dicegat supaya sesi bersama uji lain tidak ditutup)
  let saatKeluar = null;
  await context.route("**/api/keluar", async (rute) => {
    saatKeluar = await page.evaluate(async () => [(await caches.keys()).length, (await navigator.serviceWorker.getRegistrations()).length]);
    await rute.fulfill({ status: 200, contentType: "application/json", body: "{}" });
  });
  await page.locator("#akunBtn").click();
  await page.locator("#keluar").click();
  await expect(page).toHaveURL(/\/masuk\?keluar=1$/);
  expect(saatKeluar, "cache dan service worker sudah kosong saat /api/keluar dipanggil").toEqual([0, 0]);
});
