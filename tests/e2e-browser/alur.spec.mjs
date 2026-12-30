// 10 alur utama di peramban nyata (Chromium) terhadap Worker lokal. Tiap uji menegaskan PERILAKU, bukan sekadar halaman terbuka.
// Akun fiktif (example.org) dibuat oleh jalan.mjs; sandi acak per proses lewat E2E_SANDI.
import { test, expect } from "@playwright/test";

const SANDI = process.env.E2E_SANDI;
const ANGGOTA = "anggota.contoh@example.org";
const SUPER = "super.contoh@example.org";
test.skip(!SANDI, "jalankan lewat npm run uji:browser");

// Masuk lewat API sekali per akun (laju masuk dibatasi per IP), cookie dipakai ulang di konteks baru; alur UI diuji di alur 2 dan 3.
const kue = new Map();
async function masukApi(page, surel) {
  if (!kue.has(surel)) {
    const r = await page.request.post("/api/masuk", { data: { surel, sandi: SANDI }, headers: { origin: process.env.E2E_DASAR, "x-pb": "1" } });
    expect(r.ok(), "masuk via API harus berhasil").toBeTruthy();
    kue.set(surel, (await page.context().cookies()).filter((c) => c.name === "sesi"));
  }
  await page.context().addCookies(kue.get(surel));
}
const setuju = (page) => page.locator("#setuju").check();

test("1. tamu: beranda ringkas terbuka (E-02), halaman isi dialihkan ke /masuk?ke=", async ({ page }) => {
  const r = await page.goto("/");
  expect(r.status()).toBe(200);
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('a[href^="/masuk"]').first()).toBeVisible();
  await page.goto("/proyek");
  await expect(page).toHaveURL(/\/masuk\?ke=%2Fproyek$/);
  await expect(page.locator("#form")).toBeVisible();
});

test("2. masuk dengan akun uji lalu kembali ke tujuan", async ({ page }) => {
  await page.goto("/masuk?ke=%2Fdirektori");
  await page.locator("#surel").fill(ANGGOTA);
  await page.locator("#sandi").fill(SANDI);
  await setuju(page);
  await page.locator("#kirim").click();
  await expect(page).toHaveURL(/\/direktori$/);
  const saya = await (await page.request.get("/api/saya")).json().catch(() => null);
  expect(saya, "sesi sah setelah masuk").toBeTruthy();
});

// Skrip belum atau gagal dimuat (jaringan lambat): isian rahasia tidak boleh terkirim lewat alamat halaman.
for (const [jalur, isian] of [["/masuk", "#sandi"], ["/aktivasi", "#baru"]])
  test(`2b. ${jalur}: tanpa skrip, Enter, klik, dan kirim paksa tidak menaruh sandi di alamat`, async ({ page }) => {
    await page.route(/\/masuk[^/]*\.js/, (r) => r.abort());
    const alamat = [];
    page.on("request", (r) => alamat.push(r.url()));
    await page.goto(jalur);
    await page.locator(isian).fill("rahasia-uji-12345");
    await expect(page.locator("#kirim")).toBeDisabled();
    await page.locator(isian).press("Enter");
    await page.locator("#kirim").click({ force: true });
    await page.evaluate(() => document.getElementById("form").submit()).catch(() => {});
    await page.waitForLoadState();
    expect([...alamat, page.url()].filter((u) => u.includes("rahasia-uji"))).toEqual([]);
  });

test("3. sandi salah menampilkan galat dan tidak masuk", async ({ page }) => {
  await page.goto("/masuk?ke=%2Fdirektori");
  await page.locator("#surel").fill(ANGGOTA);
  await page.locator("#sandi").fill("sandi-salah-sekali-12345");
  await setuju(page);
  await page.locator("#kirim").click();
  await expect(page.locator("#pesan [role=alert], #pesan .jm-pesan, #pesan > *").first()).toBeVisible();
  await expect(page).toHaveURL(/\/masuk/);
  const cookies = await page.context().cookies();
  expect(cookies.find((c) => c.name === "sesi"), "tidak boleh ada cookie sesi").toBeUndefined();
  const dir = await page.request.get("/direktori", { maxRedirects: 0 });
  expect(dir.status(), "tetap tamu: /direktori dialihkan").toBe(302);
});

test("4. skip link muncul di Tab pertama dan memindah fokus ke isi", async ({ page }) => {
  await masukApi(page, ANGGOTA);
  await page.goto("/direktori");
  const lewati = page.locator(".jm-lewati");
  await expect(lewati).toBeAttached();
  await page.keyboard.press("Tab");
  await expect(lewati).toBeFocused();
  await expect(lewati).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page.locator(".jm-isi-utama")).toBeFocused();
});

test("5. direktori: ganti tab lalu isi panel berubah", async ({ page }) => {
  await masukApi(page, ANGGOTA);
  await page.goto("/direktori");
  await expect(page.locator("#akTampil button[data-t=lembaga]")).toBeVisible();
  await expect(page.locator("#akTampil button[data-t=pakar]")).toHaveAttribute("aria-pressed", "true");
  await page.locator("#akTampil button[data-t=lembaga]").click();
  await expect(page.locator("#akTampil button[data-t=lembaga]")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#akv-lembaga")).toBeVisible();
  await expect(page.locator("#akIsi")).toBeHidden();
  await expect(page.locator("#akv-lembaga")).toContainText("Sensus organisasi");
  await expect(page.getByRole("group", { name: "Sub-tampilan lembaga" }).getByRole("button", { name: "Sensus" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("group", { name: "Sub-tampilan lembaga" }).getByRole("button", { name: "Daftar" }).click();
  await expect(page.locator("#akLL")).toContainText("ABB");   // lembaga dari berkas terbitan, bukan contoh
});

// Gaya peta tersebar di public/direktori.css dan public/direktori/lembaga.css; urutan yang salah membuat peta selebar 2px di ponsel tanpa galat apa pun.
for (const lebar of [1440, 390]) test(`peta organisasi selebar layar di ${lebar}px`, async ({ page }) => {
  await page.setViewportSize({ width: lebar, height: 844 });
  await masukApi(page, ANGGOTA);
  await page.goto("/direktori?tampil=lembaga");
  await page.getByRole("group", { name: "Sub-tampilan lembaga" }).getByRole("button", { name: "Peta" }).click();
  await expect.poll(async () => (await page.locator("#akv-lembaga .ak-pta").boundingBox())?.width ?? 0).toBeGreaterThan(lebar - 20);
});

test("6. paginasi bernomor: halaman 2 mengubah daftar dan aria-current", async ({ page }) => {
  await masukApi(page, ANGGOTA);
  await page.goto("/direktori");
  await page.locator("#akTampil button[data-t=lembaga]").click();
  await page.getByRole("group", { name: "Sub-tampilan lembaga" }).getByRole("button", { name: "Daftar" }).click();
  const nav = page.locator("#akLH");
  await expect(nav.locator("[aria-current=page]")).toHaveText("1");
  const sebelum = await page.locator("#akLL").innerText();
  await nav.getByRole("button", { name: "Halaman 2" }).click();
  await expect(nav.locator("[aria-current=page]")).toHaveText("2");
  await expect.poll(async () => page.locator("#akLL").innerText()).not.toBe(sebelum);
  await expect(page.locator("#akLL .ak-org").first()).toBeVisible();
});

test("7. Ctrl/Cmd+K membuka dialog pencarian, Esc menutup, fokus kembali", async ({ page }) => {
  await masukApi(page, ANGGOTA);
  await page.goto("/direktori");
  const pemicu = page.locator("#tema");
  await pemicu.focus();
  await page.keyboard.press("ControlOrMeta+k");
  const dlg = page.locator("dialog[open]").filter({ has: page.locator(".jm-cari-isi") });
  await expect(dlg).toBeVisible();
  await expect(dlg.locator(".jm-cari-isi")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dlg).toHaveCount(0);
  await expect(pemicu).toBeFocused();
});

test("8. ganti bahasa ke English mengubah teks kepala", async ({ page }) => {
  await masukApi(page, ANGGOTA);
  await page.goto("/direktori");
  await expect(page.locator(".jm-lewati")).toHaveText("Lewati ke isi");
  await page.locator("#bahasa").click();
  await page.locator("#bahasaMenu button[data-b=en]").click();
  await expect(page.locator(".jm-lewati")).toHaveText("Skip to content");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("9. tema gelap: data-theme berganti dan tersimpan", async ({ page }) => {
  await masukApi(page, ANGGOTA);
  await page.goto("/direktori");
  await page.evaluate(() => { try { localStorage.removeItem("jm-tema"); } catch {} document.documentElement.removeAttribute("data-theme"); });
  await page.emulateMedia({ colorScheme: "light" });
  await page.locator("#tema").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(await page.evaluate(() => localStorage.getItem("jm-tema"))).toBe("dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("10. /admin ditolak 403 untuk peran anggota (dan terbuka untuk super)", async ({ page }) => {
  await masukApi(page, ANGGOTA);
  const tolak = await page.goto("/admin");
  expect(tolak.status()).toBe(403);
  const ctx = await page.context().browser().newContext({ baseURL: process.env.E2E_DASAR });
  const p2 = await ctx.newPage();
  await masukApi(p2, SUPER);
  const boleh = await p2.goto("/admin");
  expect(boleh.status(), "pasangan terima: super boleh").toBe(200);
  await ctx.close();
});

test("11. pengurus: menu akun menaut ke /otorisasi, bukan /admin, dan Ulangi tur ada di /profil-saya", async ({ page }) => {
  await masukApi(page, "pengurus.contoh@example.org");
  expect((await page.request.get("/admin", { maxRedirects: 0 })).status(), "server menolak /admin bagi pengurus").toBe(403);
  await page.goto("/direktori");
  await page.locator("#akunBtn").click();
  const menu = page.locator("#akunMenu");
  await expect(menu.locator("#am-kerja")).toBeVisible();
  await expect(menu.locator("#am-kerja")).toHaveAttribute("href", "/otorisasi");
  await expect(menu.locator('a[href="/admin"]'), "tautan /admin tidak boleh ada bagi pengurus").toHaveCount(0);
  await page.goto("/profil-saya");
  await expect(page.locator('[data-aksi="tur"]')).toBeVisible();
});

test("12. kurator: tab Koreksi ada di /otorisasi dan memuat antrean dari server", async ({ page }) => {
  await masukApi(page, "kurator.contoh@example.org");
  const jawab = page.waitForResponse((r) => r.url().includes("/api/admin/koreksi?status=baru"));
  await page.goto("/otorisasi#koreksi");
  const tab = page.locator("#tab-koreksi");
  await expect(tab).toBeVisible();
  await expect(tab).toHaveAttribute("aria-selected", "true");
  expect((await jawab).status(), "server mengizinkan kurator membaca antrean koreksi").toBe(200);
  await expect(page.locator("#otPanel #kDaftar")).toBeVisible();
  await expect(page.locator("#otPanel #kDaftar .jm-hantu")).toHaveCount(0); // hantu diganti tabel atau keadaan kosong
  // pasangan tolak: anggota tidak mendapat tab itu
  const ctx = await page.context().browser().newContext({ baseURL: process.env.E2E_DASAR });
  const p2 = await ctx.newPage();
  await masukApi(p2, ANGGOTA);
  await p2.goto("/otorisasi");
  await expect(p2.locator("#tab-sah")).toBeVisible();
  await expect(p2.locator("#tab-koreksi")).toHaveCount(0);
  await ctx.close();
});

test("13. pengurus: tab agregat survei ada di /otorisasi, berlabel Draf; anggota tidak mendapat tab itu", async ({ page }) => {
  await masukApi(page, "pengurus.contoh@example.org");
  const jawab = page.waitForResponse((r) => r.url().includes("/api/survei-tahunan/agregat"));
  await page.goto("/otorisasi#survei");
  const tab = page.locator("#tab-survei");
  await expect(tab).toBeVisible();
  await expect(tab).toHaveAttribute("aria-selected", "true");
  expect((await jawab).status(), "server mengizinkan pengurus membaca agregat").toBe(200);
  await expect(page.locator("#otPanel #survei-agregat")).toBeVisible();
  await expect(page.locator("#otPanel .jm-hantu")).toHaveCount(0);
  await expect(page.locator("#otPanel .jm-pil-warn").first(), "label Draf").toBeVisible();
  // pasangan tolak: anggota tidak mendapat tab, dan server menolak rutenya
  const ctx = await page.context().browser().newContext({ baseURL: process.env.E2E_DASAR });
  const p2 = await ctx.newPage();
  await masukApi(p2, ANGGOTA);
  await p2.goto("/otorisasi#survei");
  await expect(p2.locator("#tab-sah")).toBeVisible();
  await expect(p2.locator("#tab-survei")).toHaveCount(0);
  expect((await p2.request.get("/api/survei-tahunan/agregat")).status()).toBe(403);
  await ctx.close();
});

test("INP kasar: klik tab dan paginasi memberi respons terlihat < 200 ms", async ({ page }) => {
  await masukApi(page, ANGGOTA);
  await page.goto("/direktori");
  await expect(page.locator("#akTampil button[data-t=lembaga]")).toBeVisible();
  // ukur dari klik (tepat sebelum dispatch) sampai bingkai tercat dengan perubahan tampak (aria-pressed / aria-current)
  // kondisi = selektor CSS yang harus muncul (CSP melarang eval)
  const ukur = (pemilih, kondisi) => page.evaluate(async ([p, k]) => {
    const el = document.querySelector(p);
    const t0 = performance.now();
    el.click();
    await new Promise((ok) => {
      const cek = () => (document.querySelector(k) ? ok() : requestAnimationFrame(cek));
      requestAnimationFrame(() => requestAnimationFrame(cek));
    });
    return performance.now() - t0;
  }, [pemilih, kondisi]);
  const tab = await ukur("#akTampil button[data-t=lembaga]", "#akTampil button[data-t=lembaga][aria-pressed=true]");
  await page.getByRole("group", { name: "Sub-tampilan lembaga" }).getByRole("button", { name: "Daftar" }).click();
  await expect(page.locator("#akLH").getByRole("button", { name: "Halaman 2" })).toBeVisible();
  const hal = await ukur("#akLH button[aria-label='Halaman 2']", "#akLH button[aria-label='Halaman 2'][aria-current=page]");
  console.log(`INP-kasar tab=${tab.toFixed(1)}ms paginasi=${hal.toFixed(1)}ms (batas 200)`);
  expect(tab).toBeLessThan(200);
  expect(hal).toBeLessThan(200);
});

test("jangkar di dalam tab gabungan tidak melempar ke tab pertama", async ({ page }) => {
  await masukApi(page, SUPER);
  await page.goto("/data");
  await page.locator("#tab-rekonsiliasi").click();
  await expect(page.locator("#tab-rekonsiliasi")).toHaveAttribute("aria-selected", "true");
  const panel = page.locator("#pnRekon");
  await expect.poll(() => panel.locator("[id]").count()).toBeGreaterThan(1);
  const id = await panel.locator("[id]").last().getAttribute("id");
  await page.evaluate((x) => { location.hash = x; }, id);
  await page.waitForTimeout(300);
  await expect(page.locator("#tab-rekonsiliasi")).toHaveAttribute("aria-selected", "true");
});
