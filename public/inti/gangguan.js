/* /gangguan.html: disajikan Worker (src/tahan.js) dengan status 503 di alamat halaman yang diminta, jadi muat ulang membuka halaman aslinya. */
import { mulaiBahasa } from "/i18n.js";

document.getElementById("ggCoba").addEventListener("click", () => location.reload());
/* galat yang tetap muncul walau status sehat tidak boleh memuat ulang selamanya: paling banyak 2 kali per halaman dalam 10 menit */
const KUNCI = "jm-gg:" + location.pathname;
function bolehMuat() {
  try {
    const lama = JSON.parse(sessionStorage.getItem(KUNCI) || "[]").filter((x) => Date.now() - x < 600000);
    if (lama.length >= 2) return false;
    sessionStorage.setItem(KUNCI, JSON.stringify([...lama, Date.now()])); return true;
  } catch (e) { return false; }
}
const periksa = () => fetch("/api/status", { cache: "no-store" }).then((r) => { if (r.ok && bolehMuat()) location.reload(); }, () => {});
/* jeda diacak supaya semua peramban tidak kembali di detik yang sama */
setInterval(() => { if (!document.hidden) periksa(); }, 15000 + Math.random() * 5000);
try { await mulaiBahasa(); } catch (e) { /* kamus tidak terbaca: teks bawaan HTML */ }
