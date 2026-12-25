// Uji asap: SETIAP halaman HTML di public/ dibuka sebagai anggota dan super. Menangkap regresi "halaman kosong" (mis. id "isi" direbut skip link).
// Daftar dibangkitkan dari public/*.html. Akun fiktif dibuat oleh jalan.mjs; sandi lewat E2E_SANDI.
import { test, expect } from "@playwright/test";
import { readdirSync, readFileSync } from "node:fs";
import { BERKAS_KUE } from "./masuk-sekali.mjs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SANDI = process.env.E2E_SANDI;
test.skip(!SANDI, "jalankan lewat npm run uji:browser");
test.describe.configure({ mode: "parallel" });

// Dikecualikan: alur akun/publik tanpa kepala situs, token-bertanda, atau butuh parameter (dicakup varian dinamis di bawah).
const KECUALI = new Set(["masuk", "aktivasi", "ganti-sandi", "404", "kta_v", "sertifikat_v", "daftar", "langganan", "event_detail", "video_detail", "siaran-pers-rinci", "anggota", "o", "p", "wilayah", "sistem", "kawasan", "meti-wilayah-kelola"]);
const berkas = readdirSync(join(dirname(fileURLToPath(import.meta.url)), "../../public")).filter((f) => f.endsWith(".html")).map((f) => f.slice(0, -5));
const statis = berkas.filter((b) => !KECUALI.has(b)).map((b) => (b === "index" ? "/" : "/" + b));
const dinamis = ["/o/contoh-01", "/p/proyek-contoh-01", "/wilayah/31", "/wilayah?kab=3171", "/meti-wilayah/31", "/sistem/sistem-contoh-01", "/kawasan/kawasan-contoh-01"];
const HALAMAN = [...statis, ...dinamis];
// TEMUAN (pengecualian sementara): halaman ini membaca potret statis /data/{organisasi,proyek,sistem_pln,kawasan_industri}.json yang
// diunggah saat deploy dan TIDAK ada di repo, jadi di Worker lokal 404 (bukan regresi kode). Buka kembali bila seed lokal menyediakan potretnya.
const BUTUH_POTRET = /^\/(o|p|sistem|kawasan)\//;
// TEMUAN (pengecualian sementara, BUG NYATA): /regulasi kosong, pageerror "Cannot set properties of null (setting 'innerHTML')":
// public/regulasi.js memakai getElementById("isi"/"saring"/"tampil"/"hal") yang tidak ada di public/regulasi.html (kembaran regresi id "isi" gelombang 1).
const RUSAK = new Set([]); // kosong: /regulasi dipulihkan (kepala.js tidak lagi memberi <main> id "isi")
// Halaman khusus peran: anggota memang ditolak 403 (diharapkan), jadi hanya super yang dibuka.
const HANYA_SUPER = new Set(["/admin"]);

// Galat konsol yang diizinkan (tiap entri beralasan; dicatat sebagai temuan di laporan).
// Pencatat kunjungan dibatasi 120 (src/admin.js) dan 60 (src/trafik.js) per menit per IP; uji ini membuka ratusan halaman dari satu IP. Hanya jawaban 429 dari dua jalur itu yang dilewati.
const lajuCatat = (m) => /\b429\b/.test(m.text()) && /\/api\/(statistik|trafik)$/.test(m.location().url);
const IZIN = [
  /Content Security Policy|Content-Security-Policy|violat/i, // beacon/pelapor CSP
  /Failed to load resource.*(404|401|403)/i, // sumber opsional (tile peta, gambar, API kosong di seed); isi utama tetap ditegaskan lewat teks
];

test("penjaga: minimal 60 halaman dicakup", () => { expect(HALAMAN.length).toBeGreaterThanOrEqual(60); });

// Cookie sesi dari globalSetup (masuk-sekali.mjs): satu kali masuk per akun, bukan per worker (laju masuk per IP).
const kue = SANDI ? JSON.parse(readFileSync(BERKAS_KUE, "utf8")) : {};
const masuk = (page, peran) => page.context().addCookies(kue[peran]);

for (const peran of ["anggota", "super"]) {
  for (const jalur of HALAMAN) {
    if (peran === "anggota" && HANYA_SUPER.has(jalur)) continue;
    (BUTUH_POTRET.test(jalur) || RUSAK.has(jalur) ? test.fixme : test)(`${peran} ${jalur}`, async ({ page }) => {
      await masuk(page, peran);
      const galat = [];
      page.on("pageerror", (e) => galat.push("pageerror: " + e.message));
      page.on("console", (m) => { if (m.type() === "error" && !lajuCatat(m) && !IZIN.some((r) => r.test(m.text()))) galat.push("console.error: " + m.text().slice(0, 200) + " " + m.location().url); });
      const res = await page.goto(jalur, { waitUntil: "load" });
      expect(res.status(), "status " + jalur).toBe(200);
      await page.waitForLoadState("networkidle").catch(() => {});
      expect(galat, "galat peramban").toEqual([]);
      const isi = page.locator(".jm-isi-utama, main").first();
      await expect(isi, "isi utama ada").toBeAttached();
      await expect.poll(async () => ((await isi.innerText()).trim().length), { message: "teks terlihat di isi utama > 20", timeout: 8000 }).toBeGreaterThan(20);
      // teks rusak di layar (25 Des 2026: "[object Object]" di /karbon, "RUU EBET/undefined" di /berita); textContent ikut memeriksa panel yang belum dibuka
      expect((await isi.evaluate((el) => { const k = el.cloneNode(true); k.querySelectorAll("script,style").forEach((x) => x.remove()); return k.textContent; })).match(/.{0,40}(\[object \w+\]|\bundefined\b|\bNaN\b).{0,20}/g) ?? [], "teks rusak").toEqual([]);
      await expect(page.locator("header, #kepala, .jm-kepala").first(), "kepala situs").toBeAttached();
      await page.setViewportSize({ width: 375, height: 800 });
      // reflow setelah resize dinilai lewat poll (bukan tidur tetap); gagal bila lebar dokumen tetap melebihi viewport
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), { message: "gulir horizontal di 375px (px berlebih)", timeout: 3000 }).toBeLessThanOrEqual(0);
    });
  }
}

// Lowongan kosong (data/kerja.json 0 baris): muat() pernah berhenti di tengah, tab tak terbangun dan semua panel tetap hidden.
test("anggota /kerja tanpa lowongan: panel dan formulir pasang tampil", async ({ page }) => {
  await masuk(page, "anggota");
  await page.goto("/kerja", { waitUntil: "load" });
  await expect(page.locator("#kjP-lowongan")).toBeVisible();
  await expect(page.locator("#kjPasangW")).toBeVisible();
});
