// Uji alur Potensi Indonesia (E-49): /potensi (papan dunia, rincian sumber daya, saringan anggapan, banding negara, peta dan analisis provinsi, agenda),
// lapisan koroplet berpemilih di /peta, panel analisis di profil /wilayah, dan bagian berbasis alam di /bioenergi. Jalankan lewat npm run uji:browser.
import { test, expect } from "@playwright/test";
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { BERKAS_KUE } from "./masuk-sekali.mjs";

const SANDI = process.env.E2E_SANDI;
test.skip(!SANDI, "jalankan lewat npm run uji:browser");
const DATA = join(dirname(fileURLToPath(import.meta.url)), "../../public/data/potensi");
const ada = (f) => existsSync(join(DATA, f));
const baca = (f) => JSON.parse(readFileSync(join(DATA, f), "utf8"));
const kue = SANDI ? JSON.parse(readFileSync(BERKAS_KUE, "utf8")) : {};
test.beforeEach(async ({ page }) => { await page.context().addCookies(kue.anggota); });

test("potensi: neraca menjawab dengan rentang, peta provinsi, dan 12 garap dulu", async ({ page }) => {
  test.skip(!ada("neraca.json"), "neraca belum dibangun");
  const n = baca("neraca.json"), galat = [];
  page.on("pageerror", (e) => galat.push(e.message));
  await page.goto("/potensi");
  await expect(page.locator("#ptn-nr .ptn-ringkas").first()).toContainText("antara 15.995 dan 33.175 MW");
  await expect(page.locator("#ptnNrGf svg.jm-gf")).toBeVisible();
  await expect(page.locator("#ptnNrSisa svg.jm-gf")).toBeVisible();
  await expect(page.locator("#ptnNrPeta .inf-pv")).toHaveCount(38);
  await expect(page.locator("#ptn-nr-prio .kjp-mengapa li")).toHaveCount(n.prioritas.garap_dulu.length);
  await expect(page.locator("#ptn-nr-biaya details.kjp-lipat")).toHaveCount(n.nasional.length);
  if (process.env.E2E_FOTO) await page.screenshot({ path: process.env.E2E_FOTO + "/ptn-neraca.png", fullPage: true });
  expect(galat).toEqual([]);
});

test("potensi: papan dunia, rincian sumber daya berganti, anggapan bisa disaring", async ({ page }) => {
  test.skip(!ada("dunia.json"), "data potensi belum dibangun");
  const d = baca("dunia.json"), klaim = d.sumber_daya.flatMap((s) => s.klaim);
  await page.goto("/potensi");
  await expect(page.locator("#ptnTab [role=tab]")).toHaveCount(6);
  await page.click("#tab-dunia");
  await expect(page.locator("#ptn-papan tbody tr")).toHaveCount(d.sumber_daya.length);
  await expect(page.locator("#ptnGfNegara svg.jm-gf")).toBeVisible();
  await page.click(`[data-sd="${d.sumber_daya[1].id}"]`);
  await expect(page).toHaveURL(new RegExp("sd=" + d.sumber_daya[1].id));
  await expect(page.locator("#ptn-rinci .jm-ex-j")).toHaveText(d.sumber_daya[1].nama.id);
  await page.click('[data-vonis="keliru"]');
  await expect(page.locator("#ptnKlaim .jm-pil")).toHaveText(Array(Math.min(6, klaim.filter((k) => k.nilai === "keliru").length)).fill("Keliru"));
});

test("potensi: banding negara, peta dengan analisis provinsi, dan agenda per pihak", async ({ page }) => {
  test.skip(!["banding.json", "lapisan.json", "provinsi.json"].every(ada), "data potensi belum dibangun");
  const b = baca("banding.json"), berisi = (x) => Object.values(x.nilai).some((v) => v != null), l = baca("lapisan.json").lapisan.filter(berisi);
  await page.goto("/potensi#banding");
  await expect(page.locator("#ptnGfInd svg.jm-gf")).toBeVisible();
  await expect(page.locator("#ptn-pelajaran .ptn-kisi > *")).toHaveCount(b.pelajaran.length);
  await page.goto("/potensi?prov=35");
  await expect(page.locator("#tab-peta")).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#ptnPeta .inf-pv")).toHaveCount(38);
  await expect(page.locator("#ptn-prov .ptn-kolom")).toHaveCount(3);
  await expect(page.locator("#ptn-matriks thead th")).toHaveCount(l.filter((x) => x.kelompok === l[0].kelompok).length + 2);
  await page.locator('#ptnPeta .inf-pv[data-kode="11"]').click();
  await expect(page).toHaveURL(/prov=11/);
  await expect(page.locator("#ptn-prov .jm-ex-j")).toContainText("Aceh");
  await page.click("#tab-pihak");
  await expect(page.locator("#ptnAgenda .ptn-kolom")).toHaveCount(b.agenda.length);
  await page.click('[data-gol="daerah"]');
  await expect(page.locator("#ptnAgenda .ptn-kolom")).toHaveCount(b.agenda.filter((a) => a.pihak === "pemda").length);
});

test("peta, wilayah, bioenergi: lapisan berpemilih, panel provinsi, dan bagian berbasis alam", async ({ page }) => {
  test.skip(!["lapisan.json", "provinsi.json", "berbasis_alam.json"].every(ada), "data potensi belum dibangun");
  const l = baca("lapisan.json").lapisan.filter((x) => Object.values(x.nilai).some((v) => v != null)), n = baca("berbasis_alam.json");
  await page.goto("/peta?l=potensi");
  await expect(page.locator("#pnSd option")).toHaveCount(l.length);
  await page.selectOption("#pnSd", l[1].id);
  await expect(page).toHaveURL(new RegExp("sd=" + l[1].id));
  await expect(page.locator('[data-l="potensi"]')).toHaveAttribute("aria-pressed", "true");
  await page.goto("/wilayah?prov=35");
  await expect(page.locator("#potensi-indonesia .ptn-kolom")).toHaveCount(3, { timeout: 15000 }); // profil provinsi memuat banyak berkas; mesin CI bisa lebih dari 5 detik
  await page.goto("/bioenergi?tab=alam");
  await expect(page.locator("#bn-alam-daftar article")).toHaveCount(n.solusi.length);
  await page.click('[data-gol="berbasis-alam"]');
  await expect(page.locator("#bn-alam-daftar article")).toHaveCount(n.solusi.filter((s) => s.golongan === "berbasis-alam").length);
});
test("potensi: tanpa nilai tidak diberi peringkat, angka pra-pemekaran ditandai, dan pilihan di peta ikut bahasa", async ({ page }) => {
  test.skip(!["dunia.json", "lapisan.json"].every(ada), "data potensi belum dibangun");
  await page.goto("/potensi?sd=laut");
  await expect(page.locator("#ptn-rinci .ptn-ringkas").first()).toContainText("belum ada");
  await page.goto("/potensi?prov=91&lap=surya");
  await expect(page.locator("#ptn-prov")).toContainText("sebelum pemekaran 2022");
  await expect(page.locator("#ptnPeta pattern#infArsir")).toHaveCount(1);
  if (process.env.E2E_FOTO) await page.locator("#ptnPeta").screenshot({ path: process.env.E2E_FOTO + "/ptn-koroplet.png" });
  await page.goto("/peta?l=potensi&sd=bayu");
  await expect(page.locator("#pnSd")).toBeInViewport({ timeout: 15000 });
  await expect(page.locator("#pnSd")).toHaveValue("bayu");
  if (process.env.E2E_FOTO) { await page.waitForTimeout(3000); await page.screenshot({ path: process.env.E2E_FOTO + "/ptn-peta.png" }); }
  await page.evaluate(async () => { const u = performance.getEntriesByType("resource").map((r) => r.name).find((n) => /\/i18n[^/]*\.js/.test(n)) || "/i18n.js"; await (await import(u)).gantiBahasa("en"); });
  await expect(page.locator("#pnSd option:checked")).toHaveText("Wind", { timeout: 15000 });
});
