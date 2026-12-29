// Masuk dua langkah (TOTP, sisa audit 29) dan layar sisa audit lain di peramban nyata terhadap Worker lokal.
// Kode TOTP DIHITUNG di sini dari rahasia yang ditampilkan layar (RFC 6238: HMAC-SHA-1, 30 detik, 6 angka), bukan ditiru.
// TOTP_RAHASIA server acak per proses (jalan.mjs). Akun khusus totp.contoh@example.org supaya akun uji lain tetap masuk satu langkah.
// Anggaran laju: /api/masuk 10 per 15 menit per IP (berkas ini memakai 3, di IP uji tersendiri), kode per akun 5 per 15 menit (berkas ini memakai 4).
// E2E_TANGKAP=<folder> ikut menyimpan tangkapan 1440 dan 375, terang dan gelap.
import { test, expect } from "@playwright/test";
import { createHmac } from "node:crypto";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { BERKAS_KUE } from "./masuk-sekali.mjs";

const SANDI = process.env.E2E_SANDI, AKUN = "totp.contoh@example.org", TANGKAP = process.env.E2E_TANGKAP;
test.skip(!SANDI, "jalankan lewat npm run uji:browser");
// Kunci laju terpisah dari spec lain: Worker lokal membaca CF-Connecting-IP (src/util.js ipHash), jadi tiga masuk di berkas ini
// tidak memakan jatah 10 masuk per 15 menit milik masuk-sekali.mjs dan alur.spec.mjs. Alamat dari rentang dokumentasi (RFC 5737).
test.use({ extraHTTPHeaders: { "cf-connecting-ip": "203.0.113.29" } });

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
function dariBase32(s) {
  let bit = 0, nilai = 0; const keluar = [];
  for (const c of s) { nilai = (nilai << 5) | B32.indexOf(c); bit += 5; if (bit >= 8) { keluar.push((nilai >>> (bit - 8)) & 255); bit -= 8; } }
  return Buffer.from(keluar);
}
function kodeTotp(rahasiaB32, langkah) {
  const m = Buffer.alloc(8); m.writeBigUInt64BE(BigInt(langkah));
  const h = createHmac("sha1", dariBase32(rahasiaB32)).update(m).digest(), o = h[19] & 15;
  return String((((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 1e6).padStart(6, "0");
}
const langkahKini = () => Math.floor(Date.now() / 30000);

async function tangkap(page, nama) {
  if (!TANGKAP) return;
  mkdirSync(TANGKAP, { recursive: true });
  const awal = page.viewportSize();
  for (const [lebar, tinggi] of [[1440, 900], [375, 812]]) for (const tema of ["light", "dark"]) {
    await page.setViewportSize({ width: lebar, height: tinggi });
    await page.emulateMedia({ colorScheme: tema });
    await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, tema);
    await page.screenshot({ path: join(TANGKAP, `${nama}-${lebar}-${tema === "light" ? "terang" : "gelap"}.png`) });
  }
  await page.evaluate(() => { delete document.documentElement.dataset.theme; });
  await page.emulateMedia({ colorScheme: null });
  await page.setViewportSize(awal);
}
const kue = (peran) => JSON.parse(readFileSync(BERKAS_KUE, "utf8"))[peran];
const isiMasuk = async (page) => {
  await page.goto("/masuk?ke=%2Fprofil-saya");
  await page.locator("#surel").fill(AKUN);
  await page.locator("#sandi").fill(SANDI);
  await page.locator("#setuju").check();
  await page.locator("#kirim").click();
};

const T = { rahasia: "", pulih: [], langkah: 0 };

test.describe.serial("masuk dua langkah", () => {
test("TOTP 1. aktifkan dari profil: QR dan kunci tampil, kode yang dihitung diterima, 10 kode pemulihan tampil sekali", async ({ page }) => {
  const r = await page.request.post("/api/masuk", { data: { surel: AKUN, sandi: SANDI }, headers: { origin: process.env.E2E_DASAR, "x-pb": "1" } });
  expect(r.ok(), "akun tanpa TOTP masuk satu langkah").toBeTruthy();
  expect((await r.json()).perlu_totp, "belum ada langkah kedua sebelum diaktifkan").toBeUndefined();
  await page.goto("/profil-saya#keamanan");
  const mulai = page.locator("[data-aksi=totp-mulai]");
  await expect(mulai).toBeVisible();
  await tangkap(page, "profil-keamanan-belum-aktif");
  await mulai.click();
  await expect(page.locator("#tpQr svg")).toBeVisible();
  T.rahasia = await page.locator("#tpKunci").getAttribute("data-kunci");
  expect(T.rahasia).toMatch(/^[A-Z2-7]{32}$/);
  const kode = page.locator("#tpKode");
  await expect(kode).toHaveAttribute("autocomplete", "one-time-code");
  await expect(kode).toHaveAttribute("inputmode", "numeric");
  await tangkap(page, "profil-totp-penyiapan");
  T.langkah = langkahKini() - 1;                      // langkah sebelumnya (toleransi server satu langkah): langkah kini tersisa untuk masuk nanti
  await kode.fill(kodeTotp(T.rahasia, T.langkah));
  await page.locator("#psDlg [type=submit]").click();
  const daftar = page.locator(".tp-pulih li");
  await expect(daftar).toHaveCount(10);
  T.pulih = await daftar.allTextContents();
  for (const k of T.pulih) expect(k).toMatch(/^[A-Z2-7]{5}-[A-Z2-7]{5}$/);
  await tangkap(page, "profil-totp-kode-pemulihan");
  // penjaga: menutup lewat X bertanya dulu; ditolak = dialog dan kodenya tetap ada
  page.once("dialog", (d) => d.dismiss());
  await page.locator("#psDlg [data-aksi=tutup]").first().click();
  await expect(daftar).toHaveCount(10);
  await page.locator("[data-aksi=totp-selesai]").click();
  await expect(page.locator("#pfTotp .jm-pil-ok")).toBeVisible();
  await expect(page.locator(".tp-pulih")).toHaveCount(0);   // sekali tampil: tidak ada lagi di halaman
  await tangkap(page, "profil-keamanan-aktif");
  await page.locator("[data-aksi=totp-matikan]").click();
  await expect(page.locator("#tpKode")).toBeFocused();
  await tangkap(page, "profil-totp-matikan");
});

test("TOTP 2. keluar lalu masuk: sandi saja belum membuat sesi, kode pemulihan menyelesaikan langkah kedua", async ({ page }) => {
  await isiMasuk(page);
  await expect(page.locator("#form2")).toBeVisible();
  await expect(page.locator("#kode")).toBeFocused();
  await expect(page.locator("#kode")).toHaveAttribute("autocomplete", "one-time-code");
  expect((await page.context().cookies()).find((c) => c.name === "sesi"), "sandi benar saja tidak boleh memberi cookie sesi").toBeUndefined();
  await tangkap(page, "masuk-langkah-dua");
  await page.locator("#cara").click();
  await expect(page.locator("#pulih")).toBeFocused();
  await tangkap(page, "masuk-kode-pemulihan");
  await page.locator("#pulih").fill(T.pulih[0].toLowerCase());   // huruf kecil pun diterima (server menormalkan)
  await page.locator("#kirim2").click();
  await expect(page).toHaveURL(/\/profil-saya$/);
  expect((await (await page.request.get("/api/saya")).json()).masuk, "sesi sah setelah langkah kedua").toBeTruthy();
});

test("TOTP 3. kode pemulihan sekali pakai: dipakai ulang ditolak dengan pesan, kode aplikasi yang dihitung meloloskan", async ({ page }) => {
  await isiMasuk(page);
  await expect(page.locator("#form2")).toBeVisible();
  await page.locator("#cara").click();
  await page.locator("#pulih").fill(T.pulih[0]);
  await page.locator("#kirim2").click();
  await expect(page.locator("#pesan2 [role=alert]")).toBeVisible();
  await expect(page.locator("#pulih")).toHaveAttribute("aria-invalid", "true");
  await expect(page).toHaveURL(/\/masuk/);
  expect((await page.context().cookies()).find((c) => c.name === "sesi"), "kode pemulihan bekas tidak boleh membuat sesi").toBeUndefined();
  await tangkap(page, "masuk-kode-pemulihan-ditolak");
  await page.locator("#cara").click();
  await expect(page.locator("#pesan2")).toBeEmpty();
  T.langkah = Math.max(langkahKini(), T.langkah + 1);   // server menolak langkah yang sudah dipakai
  await page.locator("#kode").fill(kodeTotp(T.rahasia, T.langkah));
  await page.locator("#kirim2").click();
  await expect(page).toHaveURL(/\/profil-saya$/);
  await page.goto("/profil-saya#keamanan");
  await expect(page.locator("#pfTotp .tp-aktif")).toContainText("9");   // satu kode pemulihan terpakai
});
}); // serial

// Sebab gagal "locator.click: Test timeout" di CI: isian dan centang sudah diisi sebelum masuk.js selesai, lalu skrip
// menimpa centang dengan nilai tersimpan (kosong) sehingga tombol Masuk aria-disabled selamanya. Di sini skripnya ditahan.
test("centang persetujuan sebelum skrip halaman selesai dimuat tidak dibuang", async ({ page }) => {
  let lepas; const tahan = new Promise((r) => { lepas = r; });
  await page.route("**/masuk.js", async (r) => { await tahan; await r.continue(); });
  await page.goto("/masuk", { waitUntil: "commit" });
  await page.locator("#setuju").check();
  lepas();
  await expect(page.locator("#kirim")).toBeEnabled();
  await expect(page.locator("#setuju")).toBeChecked();
});

test("fragmen #totp= (alur Google): tiket dibuang dari bilah alamat, langkah kedua tampil, tiket rusak diabaikan", async ({ page }) => {
  await page.goto("/masuk?ke=%2Fdirektori#totp=" + "a".repeat(64));
  await expect(page.locator("#form2")).toBeVisible();
  expect(new URL(page.url()).hash, "tiket tidak boleh tinggal di alamat").toBe("");
  await page.locator("#ulang").click();
  await expect(page.locator("#form")).toBeVisible();
  await expect(page.locator("#form2")).toBeHidden();
  await page.goto("/masuk#totp=bukan-tiket");
  await expect.poll(() => new URL(page.url()).hash, "fragmen rusak pun dibuang").toBe("");   // skrip modul selesai sesudah goto() kembali
  await expect(page.locator("#form")).toBeVisible();
  await expect(page.locator("#form2")).toBeHidden();
});

test("survei anggota tahunan di profil: isi sekali, kartu berubah menjadi sudah mengisi, berlabel draf", async ({ page }) => {
  await page.context().addCookies(kue("anggota"));
  await page.goto("/profil-saya");
  const buka = page.locator("#pfSamping [data-aksi=survei]");
  await expect(buka).toBeVisible();
  await expect(page.locator("#pfSamping .sv-draf")).toBeVisible();
  await tangkap(page, "survei-kartu-belum");
  await buka.click();
  await page.locator("#psDlg [type=submit]").click();              // kosong: ditolak di layar, fokus ke butir pertama
  await expect(page.locator("#psDlgPesan [role=alert]")).toBeVisible();
  await page.locator('#psDlg input[name=kepuasan][value="4"]').check({ force: true });
  await page.locator('#psDlg input[name=rekomendasi][value="9"]').check({ force: true });
  await page.locator("#svTantangan").selectOption("perizinan", { force: true });
  const manfaat = page.locator("#psDlg input[name=manfaat]");
  for (const i of [0, 1, 2]) await manfaat.nth(i).check({ force: true });
  await expect(manfaat.nth(3), "paling banyak tiga pilihan").toBeDisabled();
  await page.locator("#psDlg input[name=prioritas]").first().check({ force: true });
  await tangkap(page, "survei-formulir");
  await page.locator("#psDlg [type=submit]").click();
  await expect(page.locator("#psDlg")).toBeHidden();
  await expect(page.locator("#pfSamping .sv-kartu .ps-kta")).toBeVisible();
  const d = await (await page.request.get("/api/survei-tahunan")).json();
  expect(d.jawaban).toMatchObject({ kepuasan: 4, rekomendasi: 9, tantangan: "perizinan" });
  expect(d.jawaban.manfaat).toHaveLength(3);
  await tangkap(page, "survei-kartu-sudah");
});

test("admin statistik: laporan halaman tak terpakai bertabel, berpaginasi, 30 dan 90 hari", async ({ page }) => {
  await page.context().addCookies(kue("super"));
  const minta = [];
  page.on("request", (q) => { if (q.url().includes("/api/admin/lalin/tak-terpakai")) minta.push(new URL(q.url()).searchParams.get("hari")); });
  await page.goto("/admin?tab=statistik");
  const tak = page.locator("#sTak");
  await expect(tak.locator("table.jm-tabel tbody tr")).toHaveCount(10);
  await expect(tak.locator("[data-hal]").first()).toBeVisible();
  await tak.scrollIntoViewIfNeeded();
  await tangkap(page, "admin-halaman-tak-terpakai");
  await page.locator('[data-tp="90"]').click();
  await expect(page.locator('[data-tp="90"]')).toHaveAttribute("aria-selected", "true");
  await expect.poll(() => minta).toEqual(["30", "90"]);
  await expect(tak.locator("table.jm-tabel tbody tr")).toHaveCount(10);
});

test("laporkan angka dataset: badan POST /api/koreksi memuat entitas dataset, berkas, kolom, dan nilai yang tampil", async ({ page }) => {
  await page.context().addCookies(kue("anggota"));
  let badan = null;
  // server-nya diuji tests/e2e/sisa-audit.test.mjs (D1 nyata); di sini yang ditagih bentuk badan dari layar, tanpa menghabiskan laju koreksi 5 per jam
  await page.route("**/api/koreksi", async (r) => { badan = Object.fromEntries([...r.request().postDataBuffer().toString().matchAll(/name="([a-z_]+)"\r\n\r\n([^\r]*)/g)].map((m) => [m[1], m[2]])); await r.fulfill({ status: 201, contentType: "application/json", body: '{"id":1}' }); });
  await page.goto("/air-energi");
  const pil = page.locator('.jm-bukti[data-ke="dataset"]').first();
  await pil.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));   // gulir halus yang masih berjalan menutup tooltip (pendengar scroll)
  const tampil = await pil.getAttribute("data-kn");
  // arahkan penunjuk: tooltip bukti memuat aksi Laporkan angka ini; di mesin lambat tata letak yang masih bergeser menutupnya, jadi diarahkan ulang
  await expect(async () => {
    await page.mouse.move(0, 0);
    await pil.hover({ timeout: 2000 });
    await page.locator(".jm-bukti-tip [data-lapor]").click({ timeout: 1500 });
  }).toPass({ timeout: 20000 });
  await expect(page.locator("#korNow")).toHaveText(tampil);
  await page.locator("#korNilai").fill("0,5");
  await page.locator("#korAlasan").fill("Uji bentuk badan koreksi dataset.");
  await page.locator("#korSumber").fill("https://contoh.example/angka");
  await page.locator("#korDok").setInputFiles({ name: "bukti.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 uji") });
  await tangkap(page, "koreksi-angka-dataset");
  await page.locator("#korKirim").click();
  await expect.poll(() => badan).toMatchObject({ entitas: "dataset", entitas_id: "air_energi.json", kolom: "delta_cf_poin", nilai_tampil: tampil, nilai_usulan: "0,5" });
});
