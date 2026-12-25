// Uji alur tiga halaman E-46 sampai E-48: /penerapan (indeks ke rincian dan tab), /kajian-program (penggeser asumsi mengubah hasil),
// /kalkulator-dampak (isian menghasilkan NPV, baris SROI bisa ditambah dan dihapus, tersimpan di peramban). Jalankan lewat npm run uji:browser.
import { test, expect } from "@playwright/test";
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { BERKAS_KUE } from "./masuk-sekali.mjs";

const SANDI = process.env.E2E_SANDI;
test.skip(!SANDI, "jalankan lewat npm run uji:browser");
const DATA = join(dirname(fileURLToPath(import.meta.url)), "../../public/data");
const ada = (f) => existsSync(join(DATA, f));
const kue = SANDI ? JSON.parse(readFileSync(BERKAS_KUE, "utf8")) : {};
test.beforeEach(async ({ page }) => { await page.context().addCookies(kue.anggota); });

test("penerapan: indeks bisa dicari, rincian sektor membuka enam tab", async ({ page }) => {
  test.skip(!ada("penerapan/indeks.json"), "data penerapan belum dibangun");
  const sektor = JSON.parse(readFileSync(join(DATA, "penerapan/indeks.json"), "utf8")).sektor;
  await page.goto("/penerapan");
  await expect(page.locator(".pnr-sektor")).toHaveCount(sektor.length);
  await page.fill("#pnrQ", "zzzz-tidak-ada");
  await expect(page.locator(".pnr-sektor")).toHaveCount(0);
  await page.goto("/penerapan?s=" + sektor[0].id);
  await expect(page.locator("#pnrTab [role=tab]")).toHaveCount(6);
  await expect(page.locator(".pnr-rantai li")).toHaveCount(9);
  await page.click("#tab-terap");
  await expect(page.locator(".pnr-terap").first()).toBeVisible();
  await expect(page.locator("#pnrGfTek svg.jm-gf")).toBeVisible();
});

test("kajian-program: papan program, lalu penggeser asumsi mengubah hasil dan alamat", async ({ page }) => {
  test.skip(!ada("kajian_program/indeks.json"), "data kajian belum dibangun");
  const kode = JSON.parse(readFileSync(join(DATA, "kajian_program/indeks.json"), "utf8")).program.flatMap((p) => p.kajian)[0].kode;
  await page.goto("/kajian-program");
  await expect(page.locator(".kjp-prog")).toHaveCount(7);
  await page.goto(`/kajian-program?p=${kode}#model`);
  const utama = page.locator("#kjmUtama b");
  await expect(utama).not.toBeEmpty();
  const awal = await utama.textContent();
  const geser = page.locator(".kjp-geser input[type=range]").first();
  await geser.evaluate((el) => { el.value = el.max; el.dispatchEvent(new Event("input", { bubbles: true })); });
  await expect(page).toHaveURL(/[?&]a=/);
  await expect(page.locator("#kjmKipas svg.jm-gf")).toBeVisible();
  await expect(page.locator("#kjmTornado svg.jm-gf")).toBeVisible();
  await page.click('[data-kjm="reset"]');
  await expect(utama).toHaveText(awal);
  await expect(page).not.toHaveURL(/[?&]a=/);
});

test("kalkulator-dampak: isian menghasilkan NPV; baris SROI ditambah, dihapus, dan tersimpan", async ({ page }) => {
  await page.goto("/kalkulator-dampak");
  await expect(page.locator("#kdfHasil .jm-kosong")).toBeVisible();
  for (const [k, v] of [["capex_usd", "1000000"], ["produksi_tahun", "1000"], ["harga_jual_usd", "400"]]) await page.fill("#kdf-" + k, v);
  await expect(page.locator("#kdfHasil .kjp-hasil")).toBeVisible();
  await expect(page.locator("#kdfNpv svg.jm-gf")).toBeVisible();
  await page.click("#tab-sroi");
  await page.click('[data-kdp="tambah"]');
  await expect(page.locator(".kdp-baris")).toHaveCount(1);
  await page.fill("#kdr-0-hasil", "Listrik malam");
  await page.reload();
  await page.click("#tab-sroi");
  await expect(page.locator("#kdr-0-hasil")).toHaveValue("Listrik malam");
  await page.click("[data-hapus]");
  await expect(page.locator(".kdp-baris")).toHaveCount(0);
});

test("kalkulator-dampak: isian ekstrem dijepit, dan ubahan pada contoh bertahan sesudah muat ulang", async ({ page }) => {
  await page.goto("/kalkulator-dampak?contoh=psel");
  const umur = page.locator("#kdf-umur_tahun"), pajak = page.locator("#kdf-pajak");
  await expect(umur).toHaveValue(/\d/);
  await umur.fill("1000000000"); await umur.blur();
  await expect(umur).toHaveValue("100");
  await pajak.fill("999"); await pajak.blur();
  await expect(pajak).toHaveValue("100");
  await umur.fill("33"); await umur.blur();
  await expect(page).not.toHaveURL(/contoh=/);
  await page.reload();
  await expect(page.locator("#kdf-umur_tahun")).toHaveValue("33");
});

test("kajian-program: isian asumsi kosong diabaikan, isian ekstrem ditulis balik ke batasnya", async ({ page }) => {
  await page.goto("/kajian-program?p=plts-100gw#model");
  await page.locator("#kjmSemua > summary").click();
  const a = page.locator("#kjn-tambahan_maks_gw"), awal = await a.inputValue();
  await a.fill(""); await a.blur();
  await expect(a).toHaveValue(awal);
  await a.fill("1000000000000000"); await a.blur();
  await expect(a).toHaveValue(await a.getAttribute("max"));
});
