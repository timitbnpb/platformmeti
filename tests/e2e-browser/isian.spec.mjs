// Isian data ujung ke ujung (docs/perencanaan/SISTEM-ISIAN.md): usulan anggota terbit di /p dan /proyek, minat tamu di /sponsor sampai ke admin, dan zip percakapan menjadi usulan.
// Semua nama, nomor, dan pesan karangan. Zip dibuat di sini supaya tidak ada berkas percakapan di repo.
import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { crc32 } from "node:zlib";
import { BERKAS_KUE } from "./masuk-sekali.mjs";

const SANDI = process.env.E2E_SANDI;
test.skip(!SANDI, "jalankan lewat npm run uji:browser");
test.use({ serviceWorkers: "block" }); // data terbitan harus datang dari Worker, bukan simpanan peramban
const kue = SANDI ? JSON.parse(readFileSync(BERKAS_KUE, "utf8")) : {};
const halaman = async (browser, peran) => {
  const k = await browser.newContext({ serviceWorkers: "block" }), p = await k.newPage(), galat = [];
  if (peran) await k.addCookies(kue[peran]);
  p.on("pageerror", (e) => galat.push(e.message));
  p.on("console", (m) => { if (m.text().startsWith("i18n-luput")) galat.push(m.text()); }); // teks yang tidak ikut kamus halaman atau kamus tabnya
  return { p, galat };
};

test("anggota mengusulkan proyek, admin menerbitkan, proyek tampil di /p dan /proyek", async ({ browser }) => {
  const NAMA = "PLTS Uji Isian Browser";
  const a = await halaman(browser, "anggota"), s = await halaman(browser, "super");
  await a.p.goto("/isi-data?jenis=proyek&baru=1");
  await a.p.fill('#idForm [name="nama"]', NAMA);
  await a.p.selectOption('#idForm [name="teknologi"]', "surya");
  await a.p.selectOption('#idForm [name="status"]', "konstruksi");
  await a.p.fill('#idForm [name="kapasitas"]', "12");
  await a.p.selectOption('#idForm [name="satuan"]', "MW");
  await a.p.selectOption('#idForm [name="prov"]', "32");
  await a.p.fill('#idForm [name="_sumber_url"]', "https://example.org/proyek-uji");
  await a.p.locator("#idKirim").click();
  await expect(a.p.locator('#idIsi [role="status"]')).toBeVisible();
  await expect(a.p.locator("#idSaya")).toContainText(NAMA);
  const adaDiData = async () => (await (await a.p.request.get("/data/proyek.json")).json()).baris.find((b) => b.nama === NAMA);
  expect(await adaDiData(), "usulan belum boleh terbit").toBeUndefined();

  await s.p.goto("/admin?tab=isian");
  await s.p.locator("#aiDaftar tr", { hasText: NAMA }).locator('[data-aksi="tinjau"]').click();
  await s.p.locator('#aiTinjau [data-aksi="terbit"]').click();
  await expect.poll(async () => (await adaDiData())?.id, { message: "proyek terbit di data" }).toMatch(/^isian-\d+$/);
  const id = (await adaDiData()).id;

  await a.p.goto("/p/" + id);
  await expect(a.p.locator("h1")).toContainText(NAMA);
  await a.p.goto("/proyek");
  await a.p.fill("#fq", NAMA);
  await expect(a.p.locator("#exDaftar")).toContainText(NAMA);
  expect([...a.galat, ...s.galat]).toEqual([]);
});

test("tamu mengirim minat di /sponsor lalu admin melihatnya", async ({ browser }) => {
  const LEMBAGA = "Lembaga Uji Sponsor (contoh)";
  const g = await halaman(browser), s = await halaman(browser, "super");
  await g.p.goto("/sponsor");
  await expect(g.p.locator("#kepala"), "kepala situs untuk tamu").not.toBeEmpty();
  await g.p.fill('#spo-form [name="lembaga"]', LEMBAGA);
  await g.p.fill('#spo-form [name="nama"]', "Tamu Contoh");
  await g.p.fill('#spo-form [name="surel"]', "tamu.contoh@example.org");
  await g.p.check("#setuju");
  await g.p.locator("#spo-kirim").click();
  await expect(g.p.locator('#spo-form-wadah [role="status"]')).toBeVisible();
  await s.p.goto("/admin?tab=sponsor");
  await expect(s.p.locator("[data-host]")).toContainText(LEMBAGA);
  expect([...g.galat, ...s.galat]).toEqual([]);
});

/* zip satu berkas tanpa kempa */
function zip(nama, teks) {
  const n = Buffer.from(nama), isi = Buffer.from(teks), u16 = (...x) => Buffer.from(x.flatMap((v) => [v & 255, v >> 8])), u32 = (...x) => Buffer.from(x.flatMap((v) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, v >>> 24]));
  const umum = Buffer.concat([u16(20, 0, 0, 0, 0), u32(crc32(isi), isi.length, isi.length), u16(n.length, 0)]);
  const lokal = Buffer.concat([u32(0x04034b50), umum, n, isi]), pusat = Buffer.concat([u32(0x02014b50), u16(20), umum, u16(0, 0, 0), u32(0, 0), n]);
  return Buffer.concat([lokal, pusat, u32(0x06054b50), u16(0, 0, 1, 1), u32(pusat.length, lokal.length), u16(0)]);
}

test("impor zip percakapan menghasilkan usulan", async ({ browser }) => {
  const { p, galat } = await halaman(browser, "super");
  const JUDUL = "Berita uji tentang tarif energi terbarukan di desa";
  await p.goto("/admin?tab=imporchat");
  await p.locator("#icBerkas").setInputFiles({ name: "chat.zip", mimeType: "application/zip", buffer: zip("_chat.txt", [
    "[20/12/26 08.01.10] Tokoh Fiktif Satu: Selamat pagi rekan",
    `[23/12/26 10.00.00] Tokoh Fiktif Satu: ${JUDUL} https://berita.example.org/a`,
  ].join("\r\n")) });
  await p.locator("#icButir tr", { hasText: JUDUL }).locator("[data-periksa]").click();
  const dlg = p.locator("dialog.bo-dlg[open]");
  await expect(dlg).toBeVisible();
  const hitung = async () => (await (await p.request.get("/api/admin/kotak?hitung=1")).json()).hitung.isian;
  const awal = await hitung();
  await dlg.locator("[type=submit]").click();
  await expect(p.locator("#icPesan")).not.toBeEmpty();
  expect(await hitung(), "usulan bertambah di antrean admin").toBe(awal + 1);
  expect(galat).toEqual([]);
});
