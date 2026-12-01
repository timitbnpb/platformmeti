import { defineConfig } from "@playwright/test";
// Dijalankan lewat tests/e2e-browser/jalan.mjs (menyiapkan wrangler dev + D1 lokal, lalu mengisi E2E_DASAR).
export default defineConfig({
  testDir: ".",
  testMatch: "*.spec.mjs",
  workers: 1,
  retries: 0,
  timeout: 30000,
  outputDir: "../../.wrangler/e2e-browser-hasil",
  reporter: [["list"]],
  use: { baseURL: process.env.E2E_DASAR, viewport: { width: 1440, height: 900 }, locale: "id-ID" },
  projects: [{ name: "chromium", use: { browserName: "chromium" } }],
});
