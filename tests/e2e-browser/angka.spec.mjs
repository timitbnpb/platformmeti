// Uji alur brief butir 6 dan 7: "Angka bicara" dan bagian risiko terpasang lewat kerangka bersama (tanpa menyunting halaman),
// pembanding sektor di /risiko, tab Inovasi terapan dan Hibrida di /penerapan, tautan balik /program ke kajian. Jalankan lewat npm run uji:browser.
import { test, expect } from "@playwright/test";
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { BERKAS_KUE } from "./masuk-sekali.mjs";

const SANDI = process.env.E2E_SANDI;
test.skip(!SANDI, "jalankan lewat npm run uji:browser");
const DATA = join(dirname(fileURLToPath(import.meta.url)), "../../public/data");
const ada = (f) => existsSync(join(DATA, f));
const baca = (f) => JSON.parse(readFileSync(join(DATA, f), "utf8"));
const kue = SANDI ? JSON.parse(readFileSync(BERKAS_KUE, "utf8")) : {};
test.beforeEach(async ({ page }) => { await page.context().addCookies(kue.anggota); });
/* isi halaman masih tumbuh sesudah dimuat, jadi kaki digulir ulang sampai kartu muncul */
const keKaki = (page) => expect(async () => { await page.evaluate(() => document.getElementById("kaki").scrollIntoView()); await expect(page.locator("#abc .abc-kartu").first()).toBeVisible({ timeout: 1500 }); }).toPass({ timeout: 20000 });

test("angka bicara: tiga kartu berpaginasi di halaman berbutir, angka asli terlihat, metode bisa dibuka", async ({ page }) => {
  test.skip(!ada("angka_bicara.json"), "data angka bicara belum dibangun");
  const n = baca("angka_bicara.json").butir.filter((b) => b.halaman.includes("/surya") && !b.prov).length;
  await page.goto("/surya");
  await keKaki(page);
  await expect(page.locator("#abc .abc-kartu")).toHaveCount(Math.min(3, n));
  await expect(page.locator("#abc .abc-asli").first()).toBeVisible();
  await page.locator("#abc .abc-metode summary").first().click();
  await expect(page.locator("#abc .abc-metode p").first()).toBeVisible();
  if (n > 3) { const awal = await page.locator("#abc .abc-kalimat").first().textContent(); await page.click('#abcPag .jm-pag-b:not(.jm-pag-arah)[data-hal="2"]'); await expect(page.locator("#abc .abc-kalimat").first()).not.toHaveText(awal); }
});

test("angka bicara: halaman provinsi memakai butir provinsinya", async ({ page }) => {
  test.skip(!ada("angka_bicara.json"), "data angka bicara belum dibangun");
  const b = baca("angka_bicara.json").butir.find((x) => x.prov && x.halaman.includes("/wilayah"));
  test.skip(!b, "belum ada butir provinsi");
  await page.goto("/wilayah?prov=" + b.prov);
  await keKaki(page);
  await expect(page.locator("#abc .abc-kartu").first()).toBeVisible();
});

test("risiko sektor: bagian di halaman energi, matriks membuka risikonya; pembanding di /risiko", async ({ page }) => {
  test.skip(!ada("risiko_sektor.json"), "data risiko sektor belum dibangun");
  const D = baca("risiko_sektor.json");
  await page.goto("/surya#rsk");
  await expect(page.locator("#rsk .rsk-r")).toHaveCount(D.sektor.find((s) => s.kode === "surya").risiko.length);
  await expect(page.locator("#rsk .rsk-nilai .jm-pil")).toBeVisible();
  await page.locator("#rsk .rsk-titik").first().click();
  await expect(page.locator("#rsk .rsk-r[open]")).toHaveCount(1);
  await page.goto("/risiko#rsk");
  await expect(page.locator("#rsk-banding [data-rsk-sektor]")).toHaveCount(D.sektor.length);
  await page.locator('[data-rsk-sektor="bayu"]').click();
  await expect(page.locator("#rskRinci .rsk-matriks")).toBeVisible();
});

test("penerapan: katalog inovasi tersaring, jenis bukti terlihat; simulator hibrida berubah saat digeser", async ({ page }) => {
  test.skip(!ada("inovasi_terapan.json") || !ada("hibrida.json"), "data inovasi belum dibangun");
  await page.goto("/penerapan#inovasi");
  await expect(page.locator(".int-kartu").first()).toBeVisible();
  await expect(page.locator(".int-kartu .int-bukti .jm-pil").first()).toBeVisible();
  await page.fill("#intQ", "zzzz-tidak-ada");
  await expect(page.locator(".int-kartu")).toHaveCount(0);
  await page.click("#tab-hibrida");
  await expect(page.locator("#hbrGfCerdas svg.an-gf")).toBeVisible();
  const utama = page.locator("#hbrHasil .hbr-utama b"), awal = await utama.textContent();
  await page.locator("#hbr-diesel_kw").evaluate((el) => { el.value = el.min; el.dispatchEvent(new Event("input", { bubbles: true })); });
  await expect(utama).not.toHaveText(awal);
  await expect(page.locator('a[href*="in_plth_pantai_baru"]')).toHaveCount(1);
});

test("program: rincian menautkan kajiannya", async ({ page }) => {
  test.skip(!ada("kajian_program/indeks.json"), "data kajian belum dibangun");
  const p = baca("kajian_program/indeks.json").program.find((x) => x.program.length && x.kajian.length);
  await page.goto("/program/" + p.program[0]);
  await expect(page.locator(`#pg-lain a[href="/kajian-program?p=${p.kajian[0].kode}"]`)).toBeVisible();
});

test("tautan tetap: tombol alat berlabel, smelter kawasan dimuat saat didekati, lapisan ekosistem berlabel", async ({ page }) => {
  await page.goto("/surya");
  await expect(page.locator('a[href^="/alat-3d?kelompok="]')).not.toContainText("tl.");
  await page.goto("/kawasan/" + baca("hilirisasi.json").baris.find((b) => b.kawasan_id).kawasan_id);
  await expect(async () => { await page.locator("#k-tenant").scrollIntoViewIfNeeded(); await expect(page.locator("#smelter")).toBeVisible({ timeout: 1500 }); }).toPass({ timeout: 20000 });
  await page.goto("/meti-wilayah");
  await expect(page.locator("#kisi .mw-kartu .jm-bantu").first()).toContainText("bukan anggota METI");
  await page.goto("/ruang-analisis");
  await expect(page.locator(".ra-lima a")).toHaveCount(5);
});

test("tautan putaran lelang di ponsel: rincian terlihat, alamat bertahan, nama tampil di tab Diikuti /saya", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const p = baca("lelang.json").putaran.find((x) => x.id === "lel_cirata_2019");
  await page.goto("/lelang?putaran=" + p.id + "#putaran");
  await expect(page.locator("#pt-rinci h3")).toBeVisible();
  await expect(page).toHaveURL(new RegExp("putaran=" + p.id));
  await page.reload();
  await expect(page.locator("#pt-rinci h3")).toHaveText(p.nama);
  await page.locator("#pt-rinci [data-ikuti]").click();
  await expect(page.locator('#pt-rinci [data-ikuti][aria-pressed="true"]')).toBeVisible();
  await page.goto("/saya#diikuti");
  await expect(page.getByRole("link", { name: p.nama }).first()).toBeVisible();
});
