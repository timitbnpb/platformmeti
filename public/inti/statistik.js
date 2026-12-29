/* Statistik pemakaian tanpa data pribadi: path tanpa query dan kata cari. Hormati Do Not Track dan GPC. */
const tolak = () => navigator.doNotTrack === "1" || window.doNotTrack === "1" || navigator.globalPrivacyControl === true;
function kirim(jenis, kunci, lain) {
  if (tolak() || !navigator.sendBeacon || !kunci) return;
  try { navigator.sendBeacon("/api/statistik", new Blob([JSON.stringify({ jenis, kunci, ...lain })], { type: "text/plain" })); } catch (e) { /* diam */ }
}
let sudah = false;
/* Halaman dibuka menumpang beacon sesi pertama (pantauSesi): satu permintaan dan satu tulisan laju lebih sedikit (REKOMENDASI-150 89). */
let hal = null;
export function catatHalaman() { if (sudah) return; sudah = true; if (!location.pathname.startsWith("/admin")) hal = location.pathname.slice(0, 120); }
// Kata terakhir diingat per tab: "lihat semua" dari kotak global membuka /cari?q= dengan kata yang sama, dan tidak dihitung dua kali.
export const catatCari = (q, kosong) => {
  const k = String(q || "").trim().toLowerCase().replace(/\s+/g, " ").slice(0, 80);
  if (k.length < 3) return;
  try { if (sessionStorage.getItem("jm-cari-catat") === k) return; sessionStorage.setItem("jm-cari-catat", k); } catch (e) { /* penyimpanan dilarang: tetap dicatat */ }
  kirim("cari", k, kosong && { kosong: 1 });
};

/* Kunjungan per sesi tab untuk tab Trafik /admin: tampilan, waktu aktif, dan tanda alat otomatis. Tanpa akun, tanpa isi layar, tanpa rekaman. */
const JEDA = 5, DIAM = 30e3, KIRIM = 60;
export function pantauSesi() {
  if (tolak() || !navigator.sendBeacon) return;
  let s; try { s = sessionStorage.getItem("jm-tr"); if (!s) { s = [...crypto.getRandomValues(new Uint8Array(8))].map((x) => x.toString(16).padStart(2, "0")).join(""); sessionStorage.setItem("jm-tr", s); } } catch (e) { kirim("halaman", hal); return; }
  let v = 1, aktif = 0, total = 0, ruas = [], akhir = Date.now(), skrip = 0, skripBaru = false;
  const w = navigator.webdriver ? 1 : 0;
  for (const n of ["pointerdown", "pointermove", "keydown", "scroll", "touchstart"]) addEventListener(n, () => { akhir = Date.now(); }, { passive: true, capture: true });
  addEventListener("pointerdown", (e) => { if (!e.isTrusted) { skrip = 1; skripBaru = true; } }, { passive: true, capture: true });
  const kirimSesi = () => {
    if (!v && !total) return;
    const r = ruas.slice(-24).map(([k, n]) => k + n).join("");
    try { navigator.sendBeacon("/api/trafik", new Blob([JSON.stringify({ s, v, a: aktif, t: total, r, w, k: skrip, ...(hal && { p: hal }) })], { type: "text/plain" })); } catch (e) { /* diam */ }
    v = 0; aktif = 0; total = 0; ruas = []; hal = null;
  };
  setInterval(() => {
    if (document.visibilityState !== "visible") return;
    const k = Date.now() - akhir > DIAM ? "d" : w || skripBaru ? "a" : "h";
    skripBaru = false; total += JEDA; if (k !== "d") aktif += JEDA;
    const x = ruas.at(-1); if (x?.[0] === k) x[1] += JEDA; else ruas.push([k, JEDA]);
    if (total >= KIRIM) kirimSesi();
  }, JEDA * 1000);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") kirimSesi(); });
  setTimeout(kirimSesi, 3000);
}
