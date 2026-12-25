// Peta startup (/sektor?tab=startup): PNG hasil ekspor berisi peta dan matriks utuh; fokus tidak lepas dari dialog.
import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { BERKAS_KUE } from "./masuk-sekali.mjs";

test.skip(!process.env.E2E_SANDI, "jalankan lewat npm run uji:browser");
const kue = process.env.E2E_SANDI ? JSON.parse(readFileSync(BERKAS_KUE, "utf8")) : {};
test.beforeEach(({ page }) => page.context().addCookies(kue.anggota));

const buka = async (page, q, tunggu) => { await page.goto("/sektor?tab=startup" + q); await page.locator(tunggu).first().waitFor(); };

test("PNG peta berisi piksel peta", async ({ page }) => {
  await buka(page, "&lihat=peta", ".ps-peta svg");
  const bagian = await page.evaluate(async () => {
    const ex = document.querySelector("#pnStartup .jm-ex"), { renderPng } = await import("/inti/aksi_ex.js");
    const { canvas } = await renderPng(ex, { tema: "light" });
    // warna titik kota hanya ada di dalam SVG peta, jadi pikselnya membuktikan petanya tergambar
    const k = document.createElement("canvas").getContext("2d");
    k.fillStyle = getComputedStyle(ex.querySelector(".ps-titik")).fill; k.fillRect(0, 0, 1, 1);
    const [r, g, b] = k.getImageData(0, 0, 1, 1).data, d = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - r) + Math.abs(d[i + 1] - g) + Math.abs(d[i + 2] - b) < 8) n++;
    return n;
  });
  expect(bagian).toBeGreaterThan(100);
});

test("salinan ekspor: matriks tanpa gulir, saklar kantor tetap tersembunyi", async ({ page }) => {
  await buka(page, "&semua=1", ".ps-mat");
  const h = await page.evaluate(() => {
    const w = document.createElement("div");
    w.className = "jm-snap"; w.style.width = "1080px"; w.append(document.querySelector("#pnStartup .jm-ex").cloneNode(true)); document.body.append(w);
    const g = w.querySelector(".ps-gulir");
    return { gx: g.scrollWidth - g.clientWidth, gy: g.scrollHeight - g.clientHeight, kantor: w.querySelector("#psKantor").getClientRects().length };
  });
  expect(h.gx).toBeLessThanOrEqual(1);
  expect(h.gy).toBeLessThanOrEqual(1);
  expect(h.kantor).toBe(0);
});

test("fokus tetap di dialog saat memilih perusahaan dan kembali", async ({ page }) => {
  await buka(page, "&semua=1", ".ps-lagi");
  await page.locator(".ps-lagi").first().click();
  const butir = page.locator(".ps-dlg [data-id]").nth(1), id = await butir.getAttribute("data-id");
  await butir.click();
  await expect(page.locator("#psDlgJ")).toBeFocused();
  await page.locator(".ps-dlg [data-kembali]").click();
  await expect(page.locator(`.ps-dlg [data-id="${id}"]`)).toBeFocused();
});
