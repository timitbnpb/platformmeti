// Surat, keanggotaan, dan unit (docs/perencanaan/SURAT-ANGGOTA-UNIT.md): sambungan antarbagian ujung ke ujung. Semua isi karangan.
// Ajuan calon pengurus masuk surat keputusan yang diberi nomor di Persuratan lalu tampil di akunnya dan di arsip; program kerja dan kewajiban tampil di kalender gabungan.
import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { BERKAS_KUE } from "./masuk-sekali.mjs";

const SANDI = process.env.E2E_SANDI, DASAR = process.env.E2E_DASAR;
test.skip(!SANDI, "jalankan lewat npm run uji:browser");
test.use({ serviceWorkers: "block" });
const kue = SANDI ? JSON.parse(readFileSync(BERKAS_KUE, "utf8")) : {};
const halaman = async (browser, peran) => {
  const k = await browser.newContext({ serviceWorkers: "block" }), p = await k.newPage(), galat = [];
  await k.addCookies(kue[peran]);
  p.on("pageerror", (e) => galat.push(e.message));
  p.on("console", (m) => { if (m.text().startsWith("i18n-luput")) galat.push(m.text()); });
  return { p, galat };
};
const kirim = async (p, url, data, method = "POST") => {
  const r = await p.request.fetch(url, { method, data, headers: { origin: DASAR, "x-pb": "1" } });
  expect(r.ok(), `${method} ${url} ${r.status()} ${await r.text()}`).toBeTruthy();
  return r.json();
};
const hari = (n) => new Date(Date.now() + 7 * 3600e3 + n * 86400e3).toISOString().slice(0, 10); // WIB

test("ajuan calon pengurus masuk surat keputusan bernomor, tampil di akunnya dan di arsip", async ({ browser }) => {
  const JABATAN = "Anggota komite karangan", PERIHAL = "Surat keputusan karangan uji peramban";
  const a = await halaman(browser, "anggota"), s = await halaman(browser, "super");

  await a.p.goto("/calon-pengurus");
  await a.p.selectOption('#cpgForm [name="lingkup"]', "komite");
  await a.p.fill('#cpgForm [name="jabatan"]', JABATAN);
  await a.p.fill('#cpgForm [name="alasan"]', "Alasan karangan untuk uji ujung ke ujung.");
  await a.p.locator('#cpgForm [type="submit"]').click();
  await expect(a.p.locator("#ajuan")).toContainText(JABATAN);
  const ajuan = (await (await s.p.request.get("/api/calon-pengurus")).json()).baris.find((x) => x.jabatan === JABATAN);

  const sk = await kirim(s.p, "/api/persuratan/keluar", { perihal: PERIHAL, templat: "sk_pengurus", tanggal: hari(0), isi: {
    tentang: "Susunan karangan", menimbang: ["Pertimbangan karangan"], mengingat: ["Dasar karangan"],
    susunan: [{ jabatan: JABATAN, nama: "Orang Karangan" }], masa_mulai: hari(0),
  } });
  await s.p.goto("/persuratan?bag=keluar&id=" + sk.id);
  await s.p.locator('[data-aksi="periksa"]').click();
  await s.p.locator('[data-aksi="nomor"]').click();
  await s.p.locator('dialog[open] [type="submit"]').click();
  await expect(s.p.locator('[data-aksi="kirim"]')).toBeVisible();
  const nomor = (await (await s.p.request.get("/api/persuratan/keluar/" + sk.id)).json()).nomor;
  expect(nomor).toMatch(/\/SK\/METI\//);

  await kirim(s.p, "/api/calon-pengurus/" + ajuan.id, { status: "diterima" }, "PATCH");
  await kirim(s.p, "/api/calon-pengurus/" + ajuan.id, { status: "masuk_sk", sk_id: sk.id }, "PATCH");
  await a.p.reload();
  await expect(a.p.locator("#sk")).toContainText(nomor);

  await s.p.goto("/persuratan?bag=arsip&cari=" + encodeURIComponent(PERIHAL));
  await expect(s.p.locator("[data-psr-isi]")).toContainText(nomor);
  expect([...a.galat, ...s.galat]).toEqual([]);
});

test("program kerja dan kewajiban tampil di papan dan di kalender gabungan", async ({ browser }) => {
  const PROGRAM = "Program karangan uji peramban", WAJIB = "Rapat Pleno karangan uji peramban";
  const a = await halaman(browser, "anggota"), s = await halaman(browser, "super");
  const { id } = await kirim(s.p, "/api/proker", { unit: "data", judul: PROGRAM, mulai: hari(1), selesai: hari(2), status: "disahkan" });
  await kirim(s.p, "/api/adart/kewajiban/baru", { kode: "pleno", judul: WAJIB, tanggal: hari(3) }, "PUT");

  await a.p.goto("/program-kerja");
  await expect(a.p.locator("#p-" + id)).toContainText(PROGRAM);

  const butir = (await (await s.p.request.get("/api/kalender-gabungan")).json()).butir.map((b) => b.judul).join("\n");
  expect(butir).toContain(PROGRAM);
  expect(butir).toContain(WAJIB);
  await s.p.goto("/kalender");
  await expect(s.p.locator("main")).toContainText(WAJIB);
  expect([...a.galat, ...s.galat]).toEqual([]);
});
