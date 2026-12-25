// Uji alur /energi-laut (E-51): enam tab, bagian dilipat, gambar cara kerja, saringan proyek, hitungan unit dan SROI, dan tahan kosong.
// Data dibaca dari public/data/energi_laut.json yang sudah terbit; hanya uji tahan kosong yang menolak permintaannya.
import { test, expect } from "@playwright/test";
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { BERKAS_KUE } from "./masuk-sekali.mjs";

const SANDI = process.env.E2E_SANDI;
test.skip(!SANDI, "jalankan lewat npm run uji:browser");
const AKAR = join(dirname(fileURLToPath(import.meta.url)), "../..");
const baca = (f) => JSON.parse(readFileSync(join(AKAR, f), "utf8"));
const ADA = existsSync(join(AKAR, "public/data/energi_laut.json"));
test.skip(!ADA, "data energi laut belum dibangun");
const D = ADA ? baca("public/data/energi_laut.json") : {};
const kue = SANDI ? JSON.parse(readFileSync(BERKAS_KUE, "utf8")) : {};
test.beforeEach(async ({ page }) => { await page.context().addCookies(kue.anggota); });

test("energi-laut: enam tab, kepala jujur soal kematangan, gambar cara kerja tiap teknologi", async ({ page }) => {
  await page.goto("/energi-laut");
  await expect(page.locator("#jmdTab [role=tab]")).toHaveCount(6);
  const jalan = D.indonesia.filter((p) => p.status === "beroperasi").length;
  await expect(page.locator("#elt-r-matang h2, #elt-r-matang h3").first()).toContainText(`${jalan} dari ${D.indonesia.length}`);
  await page.goto("/energi-laut?tab=teknologi");
  await expect(page.locator(".elt-tek")).toHaveCount(D.teknologi.length);
  await expect(page.locator(".elt-tek svg.elt-g")).toHaveCount(D.teknologi.length);
  await expect(page.locator("#elt-t-trlg svg").first()).toBeVisible();
});

test("energi-laut: saringan status proyek menyaring tabel, hitungan unit berlabel hipotesis", async ({ page }) => {
  await page.goto("/energi-laut?tab=indonesia");
  const henti = D.indonesia.filter((p) => p.status === "berhenti").length;
  await page.click('#elt-p-idf [data-k="berhenti"]');
  await expect(page.locator('#elt-p-idf [data-k="berhenti"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#elt-p-idt tbody tr")).toHaveCount(Math.min(henti, 8));
  await page.goto("/energi-laut?tab=unit");
  await expect(page.locator("#elt-u-layak .kjp-hasil")).toBeVisible();
  await expect(page.locator("#elt-u-npv svg").first()).toBeVisible();
  await expect(page.locator("#elt-u-sroig svg").first()).toBeVisible();
  await expect(page.locator('#elt-u-layak .jm-bukti[data-b="hip"]').first()).toBeVisible();
});

test("energi-laut: kebijakan, izin, pelaku, riset, dan isu tampil dari data; saringan jenis pelaku bekerja", async ({ page }) => {
  await page.goto("/energi-laut?tab=kebijakan");
  await expect(page.locator("#elt-a-kb .pnr-reg > li")).toHaveCount(D.kebijakan.length);
  await expect(page.locator("#elt-a-iz .pnr-langkah > li")).toHaveCount(D.izin.length);
  await page.goto("/energi-laut?tab=pelaku");
  await expect(page.locator("#elt-j-daftar article")).toHaveCount(D.pelaku.length);
  await page.click('#elt-j-f [data-k="kampus"]');
  await expect(page.locator("#elt-j-daftar article")).toHaveCount(D.pelaku.filter((p) => p.jenis === "kampus").length);
  await page.goto("/energi-laut?tab=isu");
  await expect(page.locator("#elt-i-isu .jm-md-isu")).toHaveCount(D.isu.length);
});

test.describe("tanpa data", () => {
  test.use({ serviceWorkers: "block" }); // pekerja layanan menjawab dari cache dan melewati page.route
  test("energi-laut: tanpa data gabungan halaman tetap tampil dan menulis belum tersedia", async ({ page }) => {
  await page.route(/energi_laut\.json/, (r) => r.fulfill({ status: 404, body: "" }));
  await page.goto("/energi-laut?tab=ombak");
  await expect(page.locator("#jmdTab [role=tab]")).toHaveCount(6);
  await expect(page.locator("#p-ombak .jm-kosong")).toBeVisible();
  await expect(page.locator("main .jm-galat")).toHaveCount(0);
});
});
