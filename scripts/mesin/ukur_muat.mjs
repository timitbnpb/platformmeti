#!/usr/bin/env node
// Ukur waktu buka halaman di Chrome sungguhan, jaringan ditiru 4G lambat (1,6 Mbps, 150 ms) dan CPU 4x lebih lambat.
//   UKUR_SUREL=... UKUR_SANDI=... node scripts/mesin/ukur_muat.mjs [--basis=http://localhost:8871] / /surya /proyek
// Tiap halaman dibuka dua kali: dingin (tanpa simpanan) lalu hangat. Kolom: ms sampai kepala tampil, LCP, KB terkirim, jumlah permintaan.
import { bukaPeramban, cariChrome } from "./_peramban.mjs";

const arg = process.argv.slice(2), basis = (arg.find((a) => a.startsWith("--basis=")) || "--basis=http://localhost:8871").slice(8);
const jalur = arg.filter((a) => a.startsWith("/")), { UKUR_SUREL: surel, UKUR_SANDI: sandi, UKUR_KUKI } = process.env;
if (!cariChrome() || !jalur.length || !(UKUR_KUKI || (surel && sandi))) { console.error("butuh Chrome, UKUR_SUREL dan UKUR_SANDI (atau UKUR_KUKI dari proses lain), dan minimal satu jalur"); process.exit(1); }
let kuki = UKUR_KUKI ? [UKUR_KUKI] : null;
if (!kuki) {
  const r = await fetch(basis + "/api/masuk", { method: "POST", headers: { "content-type": "application/json", origin: basis, "x-pb": "1" }, body: JSON.stringify({ surel, sandi }) });
  if (!r.ok) { console.error("gagal masuk", r.status); process.exit(1); }
  kuki = r.headers.getSetCookie().map((c) => c.split(";")[0]);
}
const P = await bukaPeramban();
const JEJAK = `window.__u={lcp:0,kepala:0};new PerformanceObserver(l=>{for(const e of l.getEntries())__u.lcp=e.startTime}).observe({type:"largest-contentful-paint",buffered:true});
new MutationObserver((_,o)=>{if(document.querySelector("#kepala .jm-merek")){__u.kepala=performance.now();o.disconnect()}}).observe(document,{childList:true,subtree:true});`;
try {
  for (const p of jalur) for (const mode of ["dingin", "hangat"]) {
    globalThis.__tab ??= null;
    if (mode === "dingin") {
      globalThis.__tab = await P.tab();
      const t = globalThis.__tab;
      for (const c of kuki) { const i = c.indexOf("="); await t.kirim("Network.setCookie", { url: basis, name: c.slice(0, i), value: c.slice(i + 1), path: "/", secure: c.startsWith("__") }); }
      await t.kirim("Network.enable"); await t.kirim("Page.enable");
      await t.kirim("Page.addScriptToEvaluateOnNewDocument", { source: JEJAK });
      await t.kirim("Network.clearBrowserCache");
      await t.kirim("Storage.clearDataForOrigin", { origin: basis, storageTypes: "service_workers,cache_storage,indexeddb" });
      await t.kirim("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 200e3, uploadThroughput: 90e3 });
      await t.kirim("Emulation.setCPUThrottlingRate", { rate: 4 });
    }
    const t = globalThis.__tab;
    await t.buka(basis + p, { ms: 60000 });
    await new Promise((o) => setTimeout(o, mode === "dingin" ? 6000 : 3000));
    const h = await t.eval(`(()=>{const e=performance.getEntriesByType("resource"),n=performance.getEntriesByType("navigation")[0];return{kepala:Math.round(__u.kepala),lcp:Math.round(__u.lcp),kb:Math.round((e.reduce((s,x)=>s+x.transferSize,0)+n.transferSize)/1024),n:e.length}})()`);
    console.log(`${p.padEnd(14)} ${mode.padEnd(7)} kepala ${String(h.kepala).padStart(6)} ms  LCP ${String(h.lcp).padStart(6)} ms  ${String(h.kb).padStart(5)} KB  ${h.n} permintaan`);
    if (mode === "hangat") await t.tutup();
  }
} finally { await P.tutup(); }
