/* PWA (G45-1601, 1602, 1605): tautan manifest, pendaftaran service worker sesudah halaman senggang, pemberitahuan versi baru,
   tombol pasang, dan pembersihan perangkat saat keluar akun. Dimuat malas oleh kepala.js hanya sesudah masuk (D19: /sw.js dan manifest di balik sesi). */
import { t } from "/i18n.js";

export const NAMA_DB = "jm-kta";   // sama dengan kta_dompet.js (uji tests/kta-dompet.test.mjs menjaga keduanya)
const bisaInstall = typeof Navigator !== "undefined" && typeof Navigator.prototype.install === "function";
let tunda = null, mintaMuat = false;

const tombolPasang = () => document.getElementById("am-pasang");
const segarkanTombol = () => { const b = tombolPasang(); if (b) b.hidden = !bisaPasang(); };
export const bisaPasang = () => bisaInstall || !!tunda;

if (typeof window !== "undefined") {
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); tunda = e; segarkanTombol(); });
  addEventListener("appinstalled", () => { tunda = null; const b = tombolPasang(); if (b) b.hidden = true; });
}

/** Panggil langsung dari penangan klik (aktivasi pengguna). Hasil: "ok", "batal", "gagal", atau "tak" (peramban tidak menawarkan pemasangan). */
export async function pasangApl() {
  if (bisaInstall) {
    try { await navigator.install(); return "ok"; } catch (e) { return e.name === "AbortError" ? "batal" : "gagal"; }
  }
  if (!tunda) return "tak";
  const p = tunda; tunda = null; segarkanTombol();   // peristiwa sekali pakai
  try { await p.prompt(); return (await p.userChoice).outcome === "accepted" ? "ok" : "batal"; } catch (e) { return "gagal"; }
}

function kabariVersi(reg) {
  if (!reg.waiting || !navigator.serviceWorker.controller || document.getElementById("jmVersi")) return;
  const w = document.createElement("div"), s = document.createElement("span"), b = document.createElement("button");
  w.id = "jmVersi"; w.className = "jm-versi"; w.setAttribute("role", "status");
  s.dataset.i18n = "pwa.versi"; s.textContent = t("pwa.versi");
  b.type = "button"; b.className = "jm-tbl jm-tbl-utama"; b.dataset.i18n = "pwa.muat"; b.textContent = t("pwa.muat");
  b.addEventListener("click", () => { b.setAttribute("aria-busy", "true"); mintaMuat = true; if (reg.waiting) reg.waiting.postMessage("lewati"); else location.reload(); });
  w.append(s, b); document.body.append(w);
}

/** Daftarkan /sw.js. Gagal (misalnya 302 ke /masuk karena sesi habis) dibiarkan: service worker lama tetap dipakai. */
export async function daftarSw() {
  if (!("serviceWorker" in navigator)) return null;
  try {
    const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
    const pantau = (sw) => sw?.addEventListener("statechange", () => { if (sw.state === "installed") kabariVersi(reg); });
    kabariVersi(reg); pantau(reg.installing);
    reg.addEventListener("updatefound", () => pantau(reg.installing));
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (mintaMuat) location.reload(); });
    return reg;
  } catch (e) { return null; }
}

/** Hapus semua yang disimpan aplikasi di perangkat ini: KTA offline (IndexedDB), cache kerangka, dan service worker.
    Dipanggil sebelum /api/keluar dan oleh tombol "Hapus data di perangkat ini". Paling lama 1,5 detik supaya keluar akun tidak tertahan. */
export async function bersihkanPerangkat() {
  const kerja = [];
  try { sessionStorage.clear(); } catch (e) {}
  if (globalThis.indexedDB) kerja.push(new Promise((ok) => { const r = indexedDB.deleteDatabase(NAMA_DB); r.onsuccess = r.onerror = r.onblocked = () => ok(); }));
  // service worker dilepas dulu, baru cache dihapus: unduhan yang masih jalan tidak mengisi cache lagi
  const lepas = navigator.serviceWorker ? navigator.serviceWorker.getRegistrations().then((r) => Promise.all(r.map((x) => x.unregister()))) : Promise.resolve();
  kerja.push(lepas);
  if (globalThis.caches) kerja.push(lepas.catch(() => {}).then(() => caches.keys()).then((k) => Promise.all(k.filter((n) => n.startsWith("jm-")).map((n) => caches.delete(n)))));
  await Promise.race([Promise.allSettled(kerja), new Promise((ok) => setTimeout(ok, 1500))]);
}

/** Dipanggil kepala.js sesudah menu akun terpasang. */
export function mulaiPwa() {
  if (!document.querySelector('link[rel="manifest"]')) {
    const l = document.createElement("link"); l.rel = "manifest"; l.href = "/manifest.webmanifest"; l.crossOrigin = "use-credentials";   // cookie sesi ikut (D19)
    document.head.append(l);
  }
  const b = tombolPasang();
  if (b) { segarkanTombol(); b.addEventListener("click", () => { pasangApl().then((h) => { if (h === "ok") b.hidden = true; }); }); }
  const senggang = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 3000 }) : (f) => setTimeout(f, 1200);
  senggang(daftarSw);
}
