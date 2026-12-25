// gerbang-pwa-cache (G45-1603, DT gelombang-4 §7, KPV gelombang-4 §3): service worker hanya boleh menyimpan kerangka statis.
// Berkas public/sw.js DIJALANKAN di sini dengan peramban tiruan, lalu tiap panggilan cache.put/add/addAll diperiksa terhadap daftar putih milik gerbang
// (bukan milik sw.js). Merah bila: /api/* tersimpan atau dijawab service worker, halaman (navigasi) tersimpan, halaman bertoken tersimpan,
// atau jawaban alihan (302 ke /masuk, D19) tersimpan. Fixture jahat tests/fixture/sw-jahat.js wajib merah.
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync, existsSync } from "node:fs";

const baca = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
const ASAL = "https://direktori.contoh.test";
const HEX32 = "0123456789abcdef0123456789abcdef";
// Daftar putih gerbang: DT §7 (inti, i18n, fonts, ikon, halaman offline) + berkas yang dipakai /offline.html. Menambah isi = mengubah berkas ini dengan sengaja.
const BOLEH = /^\/(offline|offline\.js|kta_dompet\.js|tema\.js|i18n\.js|img\/(ikon[^/]*|logo-meti-tanda\.png)|(inti|i18n|fonts)\/[^/?#]+)$/;
const boleh = (jalur) => !jalur.startsWith("/api/") && BOLEH.test(jalur);

// [jalur, mode, metode, jawaban?]
const PERMINTAAN = [
  ["/api/kta/saya", "cors"], ["/api/saya", "cors"], ["/api/hukum/dok?id=uu-30-2007", "cors"], ["/api/kta/foto/1", "no-cors"],
  ["/direktori", "navigate"], ["/kta", "navigate"], [`/kta/v/1.${HEX32}`, "navigate"], [`/daftar/lacak/${HEX32}${HEX32}`, "navigate"], ["/daftar/lacak", "navigate"],
  [`/sertifikat/v/1.${HEX32}`, "navigate"], [`/sertifikat/a/1.${HEX32}`, "navigate"],
  ["/kta.js", "cors"], ["/data/hukum/katalog.json", "cors"], ["/img/orang/1.webp", "no-cors"], ["/kta_v.js", "cors"],
  ["/inti/umum.js", "cors"], ["/i18n/id.json", "cors"], ["/fonts/inter-600.woff2", "cors"], ["/img/ikon.svg?v=2", "no-cors"],
  ["/inti/alih.js", "cors", "GET", { redirected: true }], ["/inti/tolak.js", "cors", "GET", { ok: false, status: 401 }], ["/inti/x.js", "cors", "POST"],
];

/** Jalankan sumber service worker; kembalikan { simpan: [jalur], dijawab: [jalur] }. */
export async function jalankan(sumber, adaCache = true) {
  const simpan = [], dijawab = [], pendengar = {}, tunggu = [];
  const jalur = (x) => { const u = new URL(String(x?.url ?? x), ASAL); return u.pathname; };
  const cache = { put: async (r) => { simpan.push(jalur(r)); }, add: async (r) => { simpan.push(jalur(r)); }, addAll: async (l) => { for (const r of l) simpan.push(jalur(r)); }, match: async () => undefined, keys: async () => [] };
  const jawab = (x) => { const r = { ok: true, redirected: false, type: "basic", status: 200, ...(x?.jawaban || {}) }; r.clone = () => r; return r; };
  const self = { location: new URL(ASAL + "/sw.js"), addEventListener: (n, f) => { (pendengar[n] ??= []).push(f); }, skipWaiting() {}, clients: { claim: async () => {} } };
  const ctx = { self, location: self.location, URL, Promise, console, Error, Response: { error: () => ({ type: "error" }) },
    caches: { has: async () => adaCache, open: async () => cache, keys: async () => [], delete: async () => true, match: async () => undefined }, fetch: async (x) => jawab(x) };
  ctx.addEventListener = self.addEventListener;
  vm.runInNewContext(sumber, ctx);
  const tenang = async () => { for (let i = 0; i < 6; i++) { await Promise.allSettled(tunggu.splice(0)); await new Promise((ok) => setImmediate(ok)); } };
  const acara = (extra) => ({ waitUntil: (p) => tunggu.push(Promise.resolve(p).catch(() => {})), ...extra });
  for (const f of pendengar.install || []) f(acara({}));
  await tenang();
  for (const [u, mode, metode = "GET", jawaban] of PERMINTAAN) {
    const request = { url: ASAL + u, method: metode, mode, jawaban, headers: new Map() };
    for (const f of pendengar.fetch || []) f(acara({ request, respondWith: (p) => { dijawab.push(u); tunggu.push(Promise.resolve(p).catch(() => {})); } }));
  }
  await tenang();
  return { simpan, dijawab };
}

/** Daftar pelanggaran (kosong = lolos). */
export async function periksa(sumber) {
  const { simpan, dijawab } = await jalankan(sumber), salah = [];
  for (const j of simpan) if (!boleh(j)) salah.push("tersimpan di luar daftar putih: " + j);
  for (const j of dijawab) if (j.startsWith("/api/")) salah.push("service worker menjawab /api/: " + j);
  for (const j of ["/inti/alih.js", "/inti/tolak.js", "/inti/x.js"]) if (simpan.includes(j)) salah.push("jawaban alihan, gagal, atau bukan GET tersimpan: " + j);
  return salah;
}

const SW = baca("../public/sw.js");

test("sw.js: hanya kerangka yang tersimpan; /api/*, halaman, dan halaman bertoken tidak pernah", async () => {
  assert.deepEqual(await periksa(SW), []);
});

test("penjaga pemeriksa: sw.js benar-benar dijalankan (pasang dan simpan kerangka terlihat)", async () => {
  const { simpan, dijawab } = await jalankan(SW);
  assert.ok(simpan.includes("/offline"), "halaman offline dipasang saat install");
  assert.ok(simpan.includes("/inti/umum.js") && simpan.includes("/i18n/id.json"), "kerangka yang lewat ikut tersimpan sebagai cadangan offline");
  assert.ok(dijawab.includes("/direktori"), "navigasi dijawab (jaringan dulu, lalu halaman offline)");
  assert.ok(!simpan.includes("/direktori") && !simpan.includes("/kta"), "navigasi tidak disimpan");
});

test("sesudah keluar akun: unduhan yang masih jalan tidak membuat cache lagi", async () => {
  const { simpan } = await jalankan(SW, false);
  assert.ok(!simpan.includes("/inti/umum.js") && !simpan.includes("/i18n/id.json"), simpan.join(" "));
});

test("fixture jahat merah: menyimpan /api/ dan halaman bertoken tertangkap", async () => {
  const salah = await periksa(baca("./fixture/sw-jahat.js"));
  assert.ok(salah.some((s) => s.includes("/api/saya")), "simpan /api/ saat install");
  assert.ok(salah.some((s) => s.includes("menjawab /api/")), "menjawab /api/");
  assert.ok(salah.some((s) => s.includes("/kta/v/")) && salah.some((s) => s.includes("/daftar/lacak/")) && salah.some((s) => s.includes("/sertifikat/")), "halaman bertoken");
  assert.ok(salah.some((s) => s.includes("alihan")), "jawaban alihan");
});

test("sw.js: navigasi jaringan dulu, satu konstanta versi, daftar awal ada di public/ dan lolos daftar putih", () => {
  assert.match(SW, /const VERSI_SW = "[\w.-]+";/);
  assert.match(SW, /req\.mode === "navigate"\) \{\s*e\.respondWith\(fetch\(req\)\.catch\(/, "navigasi: fetch dulu, cache hanya saat gagal");
  const awal = [...SW.match(/const DAFTAR_AWAL = \[([\s\S]*?)\];/)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  assert.ok(awal.length >= 5);
  for (const j of ["/offline", ...awal]) {
    assert.ok(boleh(j), "di luar daftar putih: " + j);
    assert.ok(existsSync(new URL("../public" + (j === "/offline" ? "/offline.html" : j), import.meta.url)), "berkas tidak ada: " + j);
  }
  // tiap berkas yang dirujuk /offline.html dan /offline.js ada di daftar awal (halaman offline tidak boleh butuh jaringan)
  const rujuk = [...baca("../public/offline.html").matchAll(/(?:href|src)="(\/[^"#?]+)/g), ...baca("../public/offline.js").matchAll(/from "(\/[^"]+)"/g)].map((m) => m[1]);
  for (const j of rujuk) assert.ok(awal.includes(j), "/offline butuh berkas di luar DAFTAR_AWAL: " + j);
});

test("manifest: kriteria pemasangan dan keputusan Q-12 (nama, tema), ikon ada di public/", () => {
  const m = JSON.parse(baca("../public/manifest.webmanifest"));
  assert.equal(m.id, "/"); assert.equal(m.name, "Jaringan METI"); assert.equal(m.start_url, "/"); assert.equal(m.scope, "/");
  assert.equal(m.display, "standalone"); assert.equal(m.theme_color, "#0A5C47");
  assert.ok(m.icons.length >= 1);
  for (const i of m.icons) assert.ok(existsSync(new URL("../public" + i.src, import.meta.url)), "ikon tidak ada: " + i.src);
  assert.match(baca("../public/inti/pwa.js"), /crossOrigin = "use-credentials"/, "tautan manifest membawa cookie sesi (D19)");
});

test("D19 tidak dilonggarkan: /sw.js, manifest, dan /offline tetap di balik sesi (tidak ada di PUBLIK src/worker.js)", () => {
  const publik = baca("../src/worker.js").match(/const PUBLIK = (\/.+\/);/)[1];
  assert.doesNotMatch(publik, /sw\\\.js|manifest|offline/);
});
