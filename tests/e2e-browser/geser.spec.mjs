// Isi halaman tidak boleh meloncat saat dimuat (Cumulative Layout Shift). Tempat isi yang datang belakangan disiapkan lebih dulu: tinggi akhirnya dicatat
// di data/tinggi_wadah.json, lalu scripts/mesin/bangun.mjs menjadikannya min-height sampai halaman selesai dimuat (kelas jm-tinggi-lepas, public/tema.js).
// Catat ulang sesudah susunan halaman berubah: TULIS_TINGGI=1 npm run uji:browser -- --project=geser
import { test, expect } from "@playwright/test";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { BERKAS_KUE } from "./masuk-sekali.mjs";

const TULIS = !!process.env.TULIS_TINGGI, BATAS = 0.2, MEDIAN = 0.05;
const LAYAR = TULIS ? { hp: [390, 844], lebar: [1440, 900] } : { hp: [390, 844] };
// halaman akun dan halaman bertoken punya susunan sendiri; halaman rinci isinya berbeda per alamat, jadi hanya jarak kepala dan kaki yang dicatat
const LEWATI = /^(offline|masuk|aktivasi|ganti-sandi|admin|kta_v|sertifikat_v|surat_v)$/, RINCI = /^(404|o|p|sistem|kawasan|anggota|media_baca|event_detail|video_detail|siaran-pers-rinci)$/;
test.skip(!process.env.E2E_SANDI, "jalankan lewat npm run uji:browser");

test("isi halaman tidak meloncat saat dimuat di ponsel", async ({ browser }) => {
  test.setTimeout(900000);
  const kue = JSON.parse(readFileSync(BERKAS_KUE, "utf8")).anggota, hasil = [], tinggi = {};
  const nama = readdirSync(new URL("../../public", import.meta.url)).filter((f) => f.endsWith(".html")).map((f) => f.slice(0, -5)).filter((f) => !LEWATI.test(f)).sort();
  const antre = nama.flatMap((n) => Object.keys(LAYAR).map((l) => [n, l]));
  const pekerja = async () => {
    for (let x; (x = antre.shift()); ) {
      const [n, l] = x, [width, height] = LAYAR[l];
      const k = await browser.newContext({ viewport: { width, height }, serviceWorkers: "block" });
      await k.addCookies(kue);
      const p = await k.newPage(), c = await k.newCDPSession(p);
      await c.send("Network.enable");
      await c.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 90000 }); // 4G lambat
      await p.addInitScript(() => {
        const g = (window.__g = { cls: 0, kecil: {} });
        new PerformanceObserver((d) => d.getEntries().forEach((e) => { if (!e.hadRecentInput) g.cls += e.value; })).observe({ type: "layout-shift", buffered: true });
        const LUAR = "header,footer,nav,dialog,script,#subnav,#remah,#pita";
        g.wadah = () => {
          const w = new Map(), tambah = (s, e) => { if (!w.has(s)) w.set(s, e); };
          for (const e of document.body.children) {
            if (e.matches(LUAR)) continue;
            tambah(e.id ? "#" + CSS.escape(e.id) : e.tagName === "MAIN" ? "main" : e.classList[0] ? "body>." + CSS.escape(e.classList[0]) : "", e);
            for (const x of e.querySelectorAll("div[id],section[id],nav[id]")) tambah("#" + CSS.escape(x.id), x);
          }
          for (const s of [".jm-kh", ".jm-kh-teks"]) { const e = document.querySelector(s); if (e) tambah(s, e); }
          w.delete(""); return w;
        };
        const catat = () => {
          if (document.body) for (const [s, e] of g.wadah()) { const t = e.offsetHeight; if (!(g.kecil[s] <= t)) g.kecil[s] = t; }
          const kaki = document.getElementById("kaki"); if (kaki?.offsetHeight && kaki.getBoundingClientRect().top < innerHeight) g.kaki = 1;
          requestAnimationFrame(catat);
        };
        requestAnimationFrame(catat);
      });
      if (TULIS) await p.route(/\/a\/t_[^/]*\.css$/, (r) => r.abort()); // yang dicatat keadaan tanpa tinggi cadangan
      await p.goto(n === "index" ? "/" : "/" + n);
      await p.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
      await p.waitForTimeout(400);
      const r = await p.evaluate(() => {
        const g = window.__g, akhir = {}, kepala = document.getElementById("kepala");
        for (const [s, e] of g.wadah()) { const k = e.getBoundingClientRect(), y = k.top + scrollY; if (k.height && y < 1000 && k.height > g.kecil[s] + 4) akhir[s] = Math.min(Math.floor(k.height), 1000); }
        let e = kepala?.nextElementSibling; // subnav dan remah disisipkan sesudah kepala
        while (e && (["subnav", "remah", "pita"].includes(e.id) || !e.offsetHeight)) e = e.nextElementSibling;
        const bawah = e && document.getElementById("remah") ? Math.round(e.getBoundingClientRect().top - kepala.getBoundingClientRect().bottom - parseFloat(getComputedStyle(e).marginTop)) : 0;
        if (bawah > 0 && !e.matches("main:is(.jm-halaman,.jm-wadah)")) akhir.kepala = bawah; // main sudah diberi jarak oleh inti/gaya.css
        if (g.kaki) akhir.kaki = 1; // kaki sempat terlihat sebelum isinya lengkap
        return { cls: g.cls, akhir };
      });
      hasil.push([n, l, r.cls]);
      if (RINCI.test(n)) for (const s of Object.keys(r.akhir)) if (s !== "kepala" && s !== "kaki") delete r.akhir[s];
      if (Object.keys(r.akhir).length) (tinggi[n] ??= {})[l] = r.akhir;
      await k.close();
    }
  };
  await Promise.all(Array.from({ length: 5 }, pekerja));
  hasil.sort((a, b) => b[2] - a[2]);
  console.log("halaman", nama.length, "median", hasil[hasil.length >> 1][2].toFixed(3), "terburuk", hasil.slice(0, 25).map(([n, l, v]) => `${n}/${l} ${v.toFixed(2)}`).join(", "));
  if (TULIS) return writeFileSync(new URL("../../data/tinggi_wadah.json", import.meta.url), "{\n" + nama.filter((n) => tinggi[n]).map((n) => `${JSON.stringify(n)}:${JSON.stringify(tinggi[n])}`).join(",\n") + "\n}\n");
  expect(hasil.filter((x) => x[2] > BATAS).map(([n, , v]) => `/${n} ${v.toFixed(2)}`)).toEqual([]);
  expect(hasil[hasil.length >> 1][2]).toBeLessThanOrEqual(MEDIAN);
});
