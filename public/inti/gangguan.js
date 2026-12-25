/* /gangguan.html: disajikan Worker (src/tahan.js) dengan status 503 di alamat halaman yang diminta, jadi muat ulang membuka halaman aslinya. */
import { mulaiBahasa } from "/i18n.js";

document.getElementById("ggCoba").addEventListener("click", () => location.reload());
const periksa = () => fetch("/api/status", { cache: "no-store" }).then((r) => { if (r.ok) location.reload(); }, () => {});
/* jeda diacak supaya semua peramban tidak kembali di detik yang sama */
setInterval(() => { if (!document.hidden) periksa(); }, 15000 + Math.random() * 5000);
try { await mulaiBahasa(); } catch (e) { /* kamus tidak terbaca: teks bawaan HTML */ }
