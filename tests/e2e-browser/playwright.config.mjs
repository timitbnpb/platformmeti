import { defineConfig } from "@playwright/test";
// Dijalankan lewat tests/e2e-browser/jalan.mjs (menyiapkan wrangler dev + D1 lokal, lalu mengisi E2E_DASAR).
export default defineConfig({
  testDir: ".",
  workers: 4,
  globalSetup: "./masuk-sekali.mjs",
  retries: 0,
  timeout: 30000,
  outputDir: "../../.wrangler/e2e-browser-hasil",
  reporter: [["list"]],
  use: { baseURL: process.env.E2E_DASAR, viewport: { width: 1440, height: 900 }, locale: "id-ID" },
  // alur jalan sendirian dulu (login via UI rentan beban paralel), lalu asap diparalelkan.
  projects: [
    { name: "chromium", testMatch: "alur.spec.mjs", use: { browserName: "chromium" } },
    { name: "asap", testMatch: "asap.spec.mjs", dependencies: ["chromium"], use: { browserName: "chromium" } },
    { name: "anggaran", testMatch: "anggaran.spec.mjs", dependencies: ["chromium"], use: { browserName: "chromium" } },
    { name: "pwa", testMatch: "pwa.spec.mjs", dependencies: ["chromium"], use: { browserName: "chromium" } },
  ],
});
