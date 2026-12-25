// Uji alur /jalan-uruguay: dua ukuran (listrik lawan seluruh energi) tampil sejak layar pertama, enam tab terbuka,
// penggeser model mengubah hasil dan tab Dampak mengikutinya, klaim yang diperdebatkan tampil berpasangan. Jalankan lewat npm run uji:browser.
import { test, expect } from "@playwright/test";
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { BERKAS_KUE } from "./masuk-sekali.mjs";

const SANDI = process.env.E2E_SANDI;
test.skip(!SANDI, "jalankan lewat npm run uji:browser");
const DATA = join(dirname(fileURLToPath(import.meta.url)), "../../public/data/uruguay");
const ada = (f) => existsSync(join(DATA, f));
const kue = SANDI ? JSON.parse(readFileSync(BERKAS_KUE, "utf8")) : {};
test.beforeEach(async ({ page }) => { await page.context().addCookies(kue.anggota); });

test("jalan-uruguay: layar pertama memisahkan listrik dari seluruh energi, lalu enam tab terbuka", async ({ page }) => {
  test.skip(!ada("uruguay.json"), "data uruguay belum terbit");
  const galat = [];
  page.on("pageerror", (e) => galat.push(e.message));
  await page.goto("/jalan-uruguay");
  await expect(page.locator(".jm-kh-lead")).toContainText("bukan seluruh energinya");
  await expect(page.locator("#jruUkur .jru-ukur div")).toHaveCount(4);
  await expect(page.locator("#jruTab [role=tab]")).toHaveCount(6);
  await expect(page.locator("#ngGf svg.jm-gf")).toBeVisible();
  await expect(page.locator("#jru-negara details.kjp-lipat")).toHaveCount(11);
  await page.click('[data-negara="kosta-rika"] > summary');
  await expect(page.locator('[data-negara="kosta-rika"]')).toContainText("termal");
  await expect(page.locator('[data-negara="kosta-rika"] .kjp-tonggak li').first()).toBeVisible();
  await expect(page.locator("#jru-lintas .pnr-terap")).toHaveCount(11);
  if (process.env.E2E_FOTO) await page.screenshot({ path: process.env.E2E_FOTO + "/jru-negara.png", fullPage: true });
  await page.click("#tab-cerita");
  await expect(page.locator("#jruGfBauran svg").first()).toBeVisible();
  await expect(page.locator("#jru-biaya .jru-klaim-sisi")).toHaveCount(2);
  const bauran = JSON.parse(readFileSync(join(DATA, "uruguay.json"), "utf8")).bauran;
  await page.click("#jruGfBauran summary");
  await expect(page.locator("#jruGfBauran tbody tr")).toHaveCount(bauran.length);
  await page.click("#tab-tiru");
  await page.click("#ngUru > summary");
  await expect(page.locator("#jru-pelajaran .pnr-terap").first()).toBeVisible();
  for (const [k, sel] of [["dana", "#jru-dana .jru-peta tbody tr"], ["pihak", '.jru-bidang a[href^="#pihak-"]']]) {
    await page.click("#tab-" + k);
    await expect(page.locator(sel).first()).toBeVisible();
  }
  await page.locator('.jru-bidang a[href^="#pihak-"]').first().click();
  await expect(page.locator(".jru-pihak details[open]")).toHaveCount(1);
  expect(galat).toEqual([]);
});

test("jalan-uruguay: penggeser mengubah hasil model, tab Dampak mengikuti, dan bawaan bisa dipulihkan", async ({ page }) => {
  test.skip(!ada("model.json") || !ada("dampak.json"), "masukan model belum terbit");
  await page.goto("/jalan-uruguay#hitung");
  const dana = page.locator("#jruHasil div").nth(5).locator("b");
  await expect(dana).not.toBeEmpty();
  const awal = await dana.textContent();
  await expect(page.locator("#jruKap svg").first()).toBeVisible();
  await expect(page.locator("#jruHari svg").first()).toBeVisible();
  await expect(page.locator("#jruSistem [data-sistem]")).toHaveCount(6);
  await page.locator("#jrg-porsi").evaluate((el) => { el.value = "60"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  await expect(page.locator("#jrgo-porsi")).toHaveText("60%");
  await expect(dana).not.toHaveText(awal);
  await page.locator("#jruSistem [data-sistem]").first().click();
  await expect(page.locator("#jruSistem [aria-pressed=true]")).toHaveCount(1);
  await page.click("#tab-dampak");
  await expect(page.locator("#jru-ganti .jru-ukur-utama b").first()).toHaveText("60%");
  await expect(page.locator("#jru-hemat .jru-investasi")).toBeVisible();
  await expect(page.locator("#jru-pisah .pnr-terap").first()).toBeVisible();
  await page.click("#tab-hitung");
  await page.click('[data-jru="reset"]');
  await expect(dana).toHaveText(awal);
});
