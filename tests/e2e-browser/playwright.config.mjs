import { defineConfig } from "@playwright/test";
// Dijalankan lewat tests/e2e-browser/jalan.mjs (menyiapkan wrangler dev + D1 lokal, lalu mengisi E2E_DASAR).
export default defineConfig({
  testDir: ".",
  workers: 4,
  globalSetup: "./masuk-sekali.mjs",
  retries: 0,
  timeout: 30000,
  outputDir: process.env.E2E_HASIL || "../../.wrangler/e2e-browser-hasil",
  reporter: [["list"]],
  use: {
    channel: process.env.E2E_KANAL || undefined, // E2E_KANAL=chrome memakai Chrome terpasang bila Chromium Playwright belum diunduh
    baseURL: process.env.E2E_DASAR, viewport: { width: 1440, height: 900 }, locale: "id-ID" },
  // alur jalan sendirian dulu (login via UI rentan beban paralel), lalu asap diparalelkan.
  // totp memakai CF-Connecting-IP uji tersendiri, jadi tiga masuknya tidak memakan jatah 10 masuk per 15 menit per IP milik setup dan alur.
  projects: [
    { name: "chromium", testMatch: "alur.spec.mjs", use: { browserName: "chromium" } },
    { name: "asap", testMatch: "asap.spec.mjs", dependencies: ["chromium"], use: { browserName: "chromium" } },
    { name: "kajian", testMatch: "kajian.spec.mjs", dependencies: ["chromium"], use: { browserName: "chromium" } },
    { name: "angka", testMatch: "angka.spec.mjs", dependencies: ["chromium"], use: { browserName: "chromium" } },
    { name: "uruguay", testMatch: "uruguay.spec.mjs", dependencies: ["chromium"], use: { browserName: "chromium" } },
    { name: "potensi", testMatch: "potensi.spec.mjs", dependencies: ["chromium"], use: { browserName: "chromium" } },
    { name: "laut", testMatch: "laut.spec.mjs", dependencies: ["chromium"], use: { browserName: "chromium" } },
    { name: "anggaran", testMatch: "anggaran.spec.mjs", dependencies: ["chromium"], use: { browserName: "chromium" } },
    { name: "isian", testMatch: "isian.spec.mjs", dependencies: ["chromium"], use: { browserName: "chromium" } },
    { name: "surat", testMatch: "surat-anggota-unit.spec.mjs", dependencies: ["chromium"], use: { browserName: "chromium" } },
    { name: "pwa", testMatch: "pwa.spec.mjs", dependencies: ["chromium"], use: { browserName: "chromium" } },
    { name: "peta-startup", testMatch: "peta_startup.spec.mjs", dependencies: ["chromium"], use: { browserName: "chromium" } },
    { name: "ukuran", testMatch: "ukuran.spec.mjs", dependencies: ["chromium"], use: { browserName: "chromium" } },
    { name: "geser", testMatch: "geser.spec.mjs", dependencies: ["chromium"], use: { browserName: "chromium" } },
    // sesudah geser dan ukuran: keduanya menyapu semua halaman beberapa menit dan membuat server lokal lambat, sehingga alur masuk melewati batas tunggu
    { name: "totp", testMatch: "totp.spec.mjs", dependencies: ["chromium", "geser", "ukuran"], use: { browserName: "chromium" } },
  ],
});
